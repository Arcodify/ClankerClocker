<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { check as checkUpdate } from "@tauri-apps/plugin-updater";
  import { listen } from "@tauri-apps/api/event";
  import {
    session, latestActivity, networkFeed,
    formattedElapsed, formatDuration, elapsedSeconds,
    errorMessage, authToken, userId, isAdmin, userName,
    todayStats,
  } from "../lib/stores";
  import type { BreakConfig, LiveCounters, TodayStats } from "../lib/types";
  import { Button, Dialog, Textarea } from "./globals/index.ts";
  import TaskPanel from "./TaskPanel.svelte";

  const dispatch = createEventDispatcher();
  let loading = false;
  let showBreakMenu = false;
  let showEarlyOutDialog = false;
  let earlyOutDeficit = 0;
  let earlyOutReason = "";
  let breakConfigs: BreakConfig[] = [];
  let showActiveSessionDialog = false;
  let activeSessionStartedAt = "";

  // Today's work and time loss are server-authoritative. The backend includes
  // the open session through "now", so the employee and admin use identical
  // totals rather than combining different local timers and cached settings.
  $: totalTimeTodaySeconds = $todayStats?.total_work_seconds ?? 0;
  $: totalBreakTodaySeconds = $todayStats?.total_break_seconds ?? 0;

  // Kept only for the session timer and active-break countdown. These values
  // never participate in today's totals or Time Loss.
  $: sessionWorkSeconds = $session.status === "active"
    ? $elapsedSeconds
    : $session.status === "on_break" && $session.break_start && $session.clock_in
      ? Math.max(0, Math.floor(
          (new Date($session.break_start).getTime() - new Date($session.clock_in).getTime()) / 1000
        ) - $session.total_break_seconds)
      : 0;
  $: currentBreakElapsed = $session.status === "on_break" ? $elapsedSeconds : 0;

  // Keep the last visible values during the clock-out request so the summary
  // does not briefly change before its authoritative refresh completes.
  let clockingOut = false;
  let frozenTotalTimeTodaySeconds = 0;
  let frozenTotalBreakTodaySeconds = 0;
  $: displayedTotalTimeTodaySeconds = clockingOut
    ? frozenTotalTimeTodaySeconds
    : totalTimeTodaySeconds;
  $: displayedTotalBreakTodaySeconds = clockingOut
    ? frozenTotalBreakTodaySeconds
    : totalBreakTodaySeconds;

  // Current break countdown: counts down from the break type's configured
  // duration; breaks with no configured duration (e.g. "Other") have no
  // target, so the timer falls back to counting up instead.
  $: activeBreakConfig = $session.status === "on_break" && $session.break_name
    ? breakConfigs.find((bc) => bc.name === $session.break_name) ?? null
    : null;
  $: breakDurationSeconds = (activeBreakConfig?.duration_minutes ?? 0) * 60;
  $: breakRemaining = breakDurationSeconds > 0 ? breakDurationSeconds - currentBreakElapsed : null;
  $: breakOvertime = breakRemaining !== null && breakRemaining < 0;

  $: deficitSeconds = $todayStats?.time_loss_seconds ?? 0;

  $: activeSessionStartedLabel = activeSessionStartedAt
    ? new Date(activeSessionStartedAt).toLocaleString()
    : "another device";

  let liveCounters: LiveCounters | null = null;
  let unlisten: (() => void) | null = null;
  let statsInterval: ReturnType<typeof setInterval> | null = null;

  let updateVersion: string | null = null;
  let updateInstalling = false;
  let updateDone = false;
  let updateProgress = 0;
  let updateStatus = "";

  $: isOffline = !$authToken;
  $: statusColor = $session.status === "active" ? "#22c55e" : $session.status === "on_break" ? "#f59e0b" : "#6b7280";
  $: statusLabel = $session.status === "active" ? "Clocked In" : $session.status === "on_break" ? "On Break" : "Clocked Out";
  $: breakSubtitle = $session.break_count > 0
    ? `${$session.break_count} break${$session.break_count > 1 ? "s" : ""} · ${formatDuration($session.total_break_seconds)} break time`
    : null;

  $: monitoringWarning = $session.status !== "idle" && liveCounters !== null
    && !liveCounters.input_monitoring_active;

  // A session started via clock_in's offline fallback (no auth token at the
  // time — e.g. Skip on the login screen, or a stale token that just got
  // cleared) only exists on this machine until the backend syncs it up on
  // next login. Flag it so it isn't silently invisible to the admin.
  $: isUnsyncedSession = $session.status !== "idle"
    && !!$session.session_id
    && $session.session_id.startsWith("local-");
  $: platformName = navigator.userAgent.includes("Windows")
    ? "windows"
    : navigator.userAgent.includes("Mac")
      ? "macos"
      : "linux";
  $: monitoringWarningText = platformName === "windows"
    ? "Input monitoring looks inactive. Run the app as administrator and check whether antivirus is blocking the tray icon or input hooks."
    : platformName === "macos"
      ? "Input monitoring looks inactive. Grant Accessibility and Input Monitoring in System Settings -> Privacy & Security."
      : "Input monitoring looks inactive. Run: sudo usermod -aG input $USER, then log out/in.";

  onMount(async () => {
    await refreshTodayStats();
    await loadBreakConfigs();

    // Match the admin live refresh cadence. This changes only display data;
    // the calculation itself remains in the backend.
    statsInterval = setInterval(refreshTodayStats, 30_000);

    unlisten = await listen<LiveCounters>("live-counters", (e) => {
      liveCounters = e.payload;
    });

    checkUpdate().then(update => {
      if (update) updateVersion = update.version;
    }).catch(() => {});
  });

  onDestroy(() => {
    unlisten?.();
    if (statsInterval) clearInterval(statsInterval);
  });

  $: if ($session.status === "idle") {
    liveCounters = null;
    refreshTodayStats();
  }

  async function loadBreakConfigs() {
    try {
      breakConfigs = await invoke<BreakConfig[]>("get_break_configs");
    } catch (_) {
      breakConfigs = [
        { id: "1", name: "Short Break", type_key: "short", duration_minutes: 15, sort_order: 0, auto_start_enabled: false, auto_start_time: null, auto_end_time: null },
        { id: "2", name: "Lunch", type_key: "lunch", duration_minutes: 30, sort_order: 1, auto_start_enabled: false, auto_start_time: null, auto_end_time: null },
        { id: "3", name: "Other", type_key: "other", duration_minutes: 0, sort_order: 2, auto_start_enabled: false, auto_start_time: null, auto_end_time: null },
      ];
    }
  }

  async function refreshTodayStats() {
    try {
      const stats = await invoke<typeof $todayStats>("get_today_stats");
      todayStats.set(stats);
    } catch (_) {}
  }

  async function clockIn(force = false) {
    loading = true;
    try {
      await invoke("clock_in", {
        userId: $userId || "offline",
        pbToken: $authToken || "",
        force,
      });
      liveCounters = {
        keystrokes: 0,
        mouse_clicks: 0,
        mouse_distance_px: 0,
        idle_seconds: 0,
        active_app: "",
        active_window: "",
        input_monitoring_active: true,
      };
      showActiveSessionDialog = false;
      setTimeout(refreshTodayStats, 500);
    } catch (e) {
      const msg = String(e);
      const marker = "SESSION_ALREADY_ACTIVE|";
      if (msg.includes(marker)) {
        activeSessionStartedAt = msg.slice(msg.indexOf(marker) + marker.length);
        showActiveSessionDialog = true;
      } else {
        errorMessage.set(msg);
      }
    } finally {
      loading = false;
    }
  }

  function onActiveSessionConfirm() {
    clockIn(true);
  }

  async function clockOut() {
    // Clocking out with unfulfilled hours goes through a confirmation dialog
    // where the employee can leave a reason for the admin. The deficit comes
    // from the periodically-refreshed store — fetching fresh stats here made
    // the dialog take up to a minute to appear on a slow connection.
    if (deficitSeconds >= 60) {
      earlyOutDeficit = deficitSeconds;
      showEarlyOutDialog = true;
      invoke<TodayStats>("get_today_stats")
        .then((stats) => {
          todayStats.set(stats);
          const fresh = stats.time_loss_seconds;
          if (showEarlyOutDialog && fresh >= 60) {
            earlyOutDeficit = fresh;
          }
        })
        .catch(() => {});
      return;
    }
    await doClockOut(null);
  }

  async function doClockOut(reason: string | null) {
    loading = true;
    frozenTotalTimeTodaySeconds = totalTimeTodaySeconds;
    frozenTotalBreakTodaySeconds = totalBreakTodaySeconds;
    clockingOut = true;
    try {
      await invoke("clock_out", { reason });
      await refreshTodayStats();
    } catch (e) {
      errorMessage.set(String(e));
    } finally {
      loading = false;
      clockingOut = false;
    }
  }

  function onEarlyOutConfirm() {
    showEarlyOutDialog = false;
    doClockOut(earlyOutReason.trim() || null);
    earlyOutReason = "";
  }

  async function startBreak(breakType: string, breakName: string) {
    showBreakMenu = false;
    try {
      await invoke("start_break", { breakType, breakName });
    } catch (e) {
      errorMessage.set(String(e));
    }
  }

  async function endBreak() {
    try {
      await invoke("end_break");
    } catch (e) {
      errorMessage.set(String(e));
    }
  }

  function breakIcon(typeKey: string): string {
    switch (typeKey) {
      case "short": return "☕";
      case "lunch": return "🍽";
      default: return "⏸";
    }
  }

  function fmtNum(n: number): string {
    return n.toLocaleString();
  }

  function formatClock(totalSeconds: number): string {
    const sign = totalSeconds < 0 ? "-" : "";
    const abs = Math.abs(totalSeconds);
    const h = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60).toString().padStart(2, "0");
    const s = (abs % 60).toString().padStart(2, "0");
    return h > 0 ? `${sign}${h}:${m}:${s}` : `${sign}${m}:${s}`;
  }

  async function installUpdate() {
    if (!updateVersion || updateInstalling) return;
    updateInstalling = true;
    updateProgress = 0;
    updateStatus = "Starting download...";
    
    try {
      const update = await checkUpdate();
      if (update) {
        let downloaded = 0;
        let total = 0;

        await update.downloadAndInstall((event) => {
          switch (event.event) {
            case "Started":
              total = event.contentLength || 0;
              updateStatus = "Downloading...";
              break;
            case "Progress":
              downloaded += event.chunkLength;
              if (total > 0) {
                updateProgress = Math.round((downloaded / total) * 100);
              }
              break;
            case "Finished":
              updateStatus = "Installing...";
              updateProgress = 100;
              break;
          }
        });
        
        updateDone = true;
        updateVersion = null;
        updateStatus = "Update complete!";
      }
    } catch (e) {
      errorMessage.set("Update failed: " + String(e));
      updateStatus = "Error updating";
    } finally {
      updateInstalling = false;
    }
  }

  function formatBreakLabel(config: BreakConfig): string {
    const duration = config.duration_minutes > 0 ? ` (${config.duration_minutes}m)` : "";
    if (config.auto_start_enabled && config.auto_start_time && config.auto_end_time) {
      return `${config.name}${duration} · Auto ${config.auto_start_time}-${config.auto_end_time} NPT`;
    }
    return `${config.name}${duration}`;
  }
</script>

<div class="dashboard">
  <!-- Header -->
  <header>
    <div class="status-dot" style="background:{statusColor}"></div>
    <span class="status-label">{statusLabel}</span>
    <span class="user-name">{$userName || ($isOffline ? "Offline" : "")}</span>
    {#if isOffline}
      <button class="badge badge-offline" on:click={() => dispatch("settings")} title="Connect">
        offline
      </button>
    {/if}
    {#if $isAdmin}
      <button class="icon-btn" on:click={() => dispatch("admin")} title="Team Status">👥</button>
    {/if}
    {#if updateVersion}
      <button class="icon-btn update-btn" on:click={installUpdate} disabled={updateInstalling} title="Update to v{updateVersion}">
        {updateInstalling ? "…" : "↑"}
      </button>
    {/if}
    <button class="icon-btn" on:click={() => dispatch("settings")} title="Settings">⚙</button>
  </header>

  {#if updateDone}
    <div class="update-banner success">Update installed — restart the app to apply.</div>
  {:else if updateInstalling}
    <div class="update-banner">
      <div class="update-info">
        <span>{updateStatus}</span>
        <span>{updateProgress}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width: {updateProgress}%"></div>
      </div>
    </div>
  {/if}

  <div class="body">
    <!-- Timer -->
    <div class="timer-block">
      {#if $session.status === "on_break"}
        <div class="timer" class:overtime={breakOvertime}>
          {breakRemaining !== null ? formatClock(breakRemaining) : $formattedElapsed}
        </div>
        <div class="timer-sub break-sub">
          {#if breakDurationSeconds > 0}
            {breakOvertime ? `${$session.break_name} · over time` : `${$session.break_name} remaining`}
          {:else}
            On Break · {$session.break_name}
          {/if}
        </div>
        <div class="timer-session-paused">Session paused at {formatClock(sessionWorkSeconds)}</div>
      {:else if $session.status === "active"}
        <div class="timer">{$formattedElapsed}</div>
        <div class="timer-sub">{breakSubtitle || "This session"}</div>
      {:else}
        <div class="timer">{$formattedElapsed}</div>
        <div class="timer-sub">Ready to clock in</div>
      {/if}
    </div>

    <!-- Unsynced session warning -->
    {#if isUnsyncedSession}
      <div class="warn-banner">
        ⚠ You're clocked in on this device only — your admin can't see it yet.
        <button class="warn-link" on:click={() => dispatch("settings")}>Log in</button>
        to sync it (your clocked-in time is kept, nothing is lost).
      </div>
    {/if}

    <!-- Monitoring warning -->
    {#if monitoringWarning}
      <div class="warn-banner">
        ⚠ {monitoringWarningText}
      </div>
    {/if}

    <!-- Action buttons -->
    <div class="actions">
      {#if $session.status === "idle"}
        <button class="btn btn-in" on:click={() => clockIn()} disabled={loading}>
          {loading ? "…" : "Clock In"}
        </button>
      {:else if $session.status === "active"}
        <div class="btn-row">
          <div class="break-wrap">
            <button class="btn btn-break" on:click={() => (showBreakMenu = !showBreakMenu)}>
              Break ▾
            </button>
            {#if showBreakMenu}
              <div class="break-menu">
                {#each breakConfigs as bc}
                  <button on:click={() => startBreak(bc.type_key, bc.name)}>
                    {breakIcon(bc.type_key)} {formatBreakLabel(bc)}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
          <button class="btn btn-out" on:click={clockOut} disabled={loading}>
            {loading ? "…" : "Clock Out"}
          </button>
        </div>
      {:else}
        <button class="btn btn-resume" on:click={endBreak}>End Break</button>
      {/if}
    </div>

    {#if $session.status !== "idle"}
      <TaskPanel />
    {/if}

    <!-- Today's Summary -->
    {#if $todayStats}
      <div class="card">
        <div class="card-title">Today</div>
        <div class="today-grid">
          <div class="today-stat">
            <span class="ts-val">{$todayStats.session_count}</span>
            <span class="ts-lbl">session{$todayStats.session_count !== 1 ? "s" : ""}</span>
          </div>
          <div class="today-stat">
            <span class="ts-val">{formatDuration(displayedTotalTimeTodaySeconds)}</span>
            <span class="ts-lbl">worked</span>
          </div>
          <div class="today-stat">
            <span class="ts-val">{$todayStats.break_count}</span>
            <span class="ts-lbl">break{$todayStats.break_count !== 1 ? "s" : ""}</span>
          </div>
          <div class="today-stat">
            <span class="ts-val">{formatDuration(displayedTotalBreakTodaySeconds)}</span>
            <span class="ts-lbl">break time</span>
          </div>
        </div>
        {#if $todayStats.required_seconds > 0}
          <div class="timeloss-row" class:deficit={deficitSeconds > 0}>
            <span class="tl-lbl">Time loss today</span>
            <span class="tl-val">{deficitSeconds > 0 ? formatDuration(deficitSeconds) : "none"}</span>
            <span class="tl-req">of {formatDuration($todayStats.required_seconds)} required</span>
          </div>
        {/if}
      </div>
    {/if}

    <!-- Live Activity (updated every 5s) -->
    {#if $session.status !== "idle" && liveCounters !== null}
      <div class="card">
        <div class="card-title">
          Activity
          <span class="card-sub">live</span>
          <span class="live-dot"></span>
        </div>
        <div class="stat-row">
          <div class="stat">
            <span class="sv">{fmtNum(liveCounters.keystrokes)}</span>
            <span class="sl">keys</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat">
            <span class="sv">{fmtNum(liveCounters.mouse_clicks)}</span>
            <span class="sl">clicks</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat">
            {#if liveCounters.in_call}
              <span class="sv in-call">In Call</span>
            {:else}
              <span class="sv">{liveCounters.idle_seconds}s</span>
            {/if}
            <span class="sl">{liveCounters.in_call ? "status" : "idle"}</span>
          </div>
        </div>
        {#if liveCounters.active_app}
          <div class="active-app-row">
            <span class="app-icon">▶</span>
            <span class="app-name">{liveCounters.active_app}</span>
            {#if liveCounters.active_window && liveCounters.active_window !== liveCounters.active_app}
              <span class="win-title">— {liveCounters.active_window}</span>
            {/if}
          </div>
        {/if}
      </div>
    {:else if $session.status !== "idle" && $latestActivity}
      <!-- Fallback to last 30s snapshot if live not yet received -->
      <div class="card">
        <div class="card-title">Activity <span class="card-sub">last 30s</span></div>
        <div class="stat-row">
          <div class="stat">
            <span class="sv">{fmtNum($latestActivity.keystrokes)}</span>
            <span class="sl">keys</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat">
            <span class="sv">{fmtNum($latestActivity.mouse_clicks)}</span>
            <span class="sl">clicks</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat">
            {#if $latestActivity.in_call}
              <span class="sv in-call">In Call</span>
            {:else}
              <span class="sv">{$latestActivity.idle_seconds}s</span>
            {/if}
            <span class="sl">{$latestActivity.in_call ? "status" : "idle"}</span>
          </div>
        </div>
        {#if $latestActivity.active_app}
          <div class="active-app-row">
            <span class="app-icon">▶</span>
            <span class="app-name">{$latestActivity.active_app}</span>
            {#if $latestActivity.active_window && $latestActivity.active_window !== $latestActivity.active_app}
              <span class="win-title">— {$latestActivity.active_window}</span>
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    <!-- Network feed -->
    {#if $session.status !== "idle" && $networkFeed.length > 0}
      <div class="card">
        <div class="card-title">Network <span class="card-sub">recent</span></div>
        <div class="net-list">
          {#each $networkFeed.slice(0, 7) as conn}
            <div class="net-row">
              <span class="net-proc">{conn.process_name || "?"}</span>
              <span class="net-arrow">→</span>
              <span class="net-host">{conn.remote_host || conn.remote_ip}</span>
              <span class="net-port">:{conn.remote_port}</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    {#if $session.status === "idle" && !$todayStats}
      <div class="idle-hint">
        No sessions today yet. Clock in to start tracking.
      </div>
    {/if}
  </div>
</div>

<!-- Close break menu on outside click -->
{#if showBreakMenu}
  <div class="overlay" on:click={() => (showBreakMenu = false)} role="presentation"></div>
{/if}

<Dialog
  open={showEarlyOutDialog}
  title="Clocking out early"
  description={`You still have ${formatDuration(earlyOutDeficit)} of time loss today — it will be recorded and visible to your admin.\nWant to add a reason? (optional)`}
  danger={true}
  oncancel={() => (showEarlyOutDialog = false)}
>
  <Textarea bind:value={earlyOutReason} placeholder="Reason (optional)…" />
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (showEarlyOutDialog = false)}>Stay Clocked In</Button>
    <Button variant="danger" onclick={onEarlyOutConfirm}>Clock Out</Button>
  {/snippet}
</Dialog>

<Dialog
  open={showActiveSessionDialog}
  title="Session already active"
  description={`A session for your account is already active, started ${activeSessionStartedLabel}.\nEnd it and continue here?`}
  confirmLabel="End & Continue Here"
  cancelLabel="Cancel"
  danger={true}
  onconfirm={onActiveSessionConfirm}
  oncancel={() => (showActiveSessionDialog = false)}
/>

<style>
  .dashboard { display: flex; flex-direction: column; height: 100vh; }

  header {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 12px 16px;
    border-bottom: 1px solid #16161e;
    flex-shrink: 0;
  }
  .status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; transition: background 0.3s; }
  .status-label { font-size: 12px; font-weight: 600; color: #7070a0; }
  .user-name { flex: 1; font-size: 12px; color: #4a4a62; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .icon-btn {
    background: none; border: none; color: #4a4a62;
    font-size: 15px; cursor: pointer; padding: 3px 5px;
    border-radius: 4px; line-height: 1; flex-shrink: 0;
  }
  .icon-btn:hover { color: #c0c0d0; background: #1e1e2a; }
  .update-btn { color: #22c55e; }
  .update-btn:hover { color: #4ade80; background: #0f2a1a; }
  .update-banner {
    margin: 8px 12px 0;
    padding: 10px 12px;
    background: #0f172a;
    border: 1px solid #1e293b;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }
  .update-banner.success {
    background: #062016;
    border-color: #065f46;
    color: #34d399;
    font-size: 11px;
    padding: 8px 12px;
  }
  .update-info {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: #94a3b8;
    font-weight: 600;
  }
  .progress-bar {
    height: 4px;
    background: #1e293b;
    border-radius: 2px;
    overflow: hidden;
  }
  .progress-fill {
    height: 100%;
    background: #3b82f6;
    transition: width 0.3s ease;
  }

  .badge {
    font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;
    padding: 2px 6px; border-radius: 3px; cursor: pointer; border: none;
  }
  .badge-offline { background: #1c1a10; border: 1px solid #3a2e00; color: #8a6a00; }
  .badge-offline:hover { border-color: #f59e0b; color: #f59e0b; }

  .body {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 0 12px;
  }
  .body::-webkit-scrollbar { width: 3px; }
  .body::-webkit-scrollbar-track { background: transparent; }
  .body::-webkit-scrollbar-thumb { background: #2a2a36; border-radius: 2px; }

  .timer-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 28px 16px 16px;
  }
  .timer {
    font-size: 54px;
    font-weight: 200;
    letter-spacing: 3px;
    font-variant-numeric: tabular-nums;
    color: #f0f0f8;
    line-height: 1;
  }
  .timer-sub { margin-top: 6px; font-size: 12px; color: #5a5a72; }
  .break-sub { color: #f59e0b; }
  .timer.overtime { color: #ef4444; }
  .timer-session-paused { margin-top: 3px; font-size: 10px; color: #3a3a52; }

  .warn-banner {
    margin: 0 12px;
    padding: 8px 12px;
    background: #1a120a;
    border: 1px solid #4a2800;
    border-radius: 8px;
    font-size: 11px;
    color: #c06a00;
    line-height: 1.5;
  }
  .warn-link {
    background: none;
    border: none;
    padding: 0;
    margin: 0 2px;
    font: inherit;
    font-weight: 700;
    color: #f59e0b;
    text-decoration: underline;
    cursor: pointer;
  }
  .warn-link:hover { color: #fbbf24; }
  .actions {
    display: flex;
    justify-content: center;
    padding: 0 16px 4px;
  }
  .btn {
    padding: 10px 32px;
    border-radius: 8px;
    border: none;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-in { background: #22c55e; color: #080c10; min-width: 150px; }
  .btn-in:hover:not(:disabled) { background: #16a34a; }
  .btn-out { background: #ef4444; color: white; }
  .btn-out:hover:not(:disabled) { background: #dc2626; }
  .btn-break { background: #1e1e2c; color: #c0a000; border: 1px solid #3a3000; font-size: 13px; padding: 10px 18px; }
  .btn-break:hover { background: #252530; }
  .btn-resume { background: #f59e0b; color: #080c10; min-width: 150px; font-weight: 700; }
  .btn-resume:hover { background: #d97706; }

  .btn-row { display: flex; gap: 8px; }
  .break-wrap { position: relative; }
  .break-menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    background: #16161e;
    border: 1px solid #2a2a38;
    border-radius: 8px;
    overflow: hidden;
    z-index: 20;
    min-width: 160px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  }
  .break-menu button {
    display: block; width: 100%;
    padding: 9px 14px; text-align: left;
    background: none; border: none;
    color: #c0c0d0; font-size: 13px; cursor: pointer;
  }
  .break-menu button:hover { background: #252532; }

  .overlay {
    position: fixed; inset: 0; z-index: 10;
  }

  /* Cards */
  .card {
    margin: 0 12px;
    background: #111118;
    border: 1px solid #1a1a24;
    border-radius: 10px;
    padding: 11px 14px;
  }
  .card-title {
    font-size: 10px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.8px;
    color: #4a4a62; margin-bottom: 10px;
    display: flex; align-items: center; gap: 6px;
  }
  .card-sub { color: #2e2e42; font-weight: 400; text-transform: none; letter-spacing: 0; }

  .live-dot {
    width: 5px; height: 5px; border-radius: 50%;
    background: #22c55e;
    animation: pulse 2s ease-in-out infinite;
    margin-left: auto;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }

  /* Today grid */
  .today-grid {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 4px;
  }
  .today-stat {
    display: flex; flex-direction: column; align-items: center;
    background: #0e0e16; border-radius: 6px; padding: 8px 4px;
  }
  /* Time loss gets its own full-width line under the stat grid */
  .timeloss-row {
    display: flex; align-items: baseline; gap: 8px;
    margin-top: 6px; padding: 8px 10px;
    background: #0e0e16; border-radius: 6px;
    border-left: 3px solid #2a2a3a;
  }
  .timeloss-row.deficit {
    background: rgba(245, 158, 11, 0.07);
    border-left-color: #f59e0b;
  }
  .tl-lbl { font-size: 10px; color: #4a4a62; text-transform: uppercase; letter-spacing: 0.4px; }
  .tl-val { font-size: 15px; font-weight: 600; color: #8a8aa0; font-variant-numeric: tabular-nums; margin-left: auto; }
  .timeloss-row.deficit .tl-val { color: #f59e0b; }
  .tl-req { font-size: 10px; color: #4a4a62; }
  .ts-val { font-size: 18px; font-weight: 600; color: #e0e0ec; font-variant-numeric: tabular-nums; }
  .ts-lbl { font-size: 9px; color: #4a4a62; text-transform: uppercase; letter-spacing: 0.4px; margin-top: 2px; }

  /* Activity stats */
  .stat-row {
    display: flex;
    align-items: center;
    gap: 0;
    margin-bottom: 10px;
  }
  .stat { flex: 1; display: flex; flex-direction: column; align-items: center; }
  .sv { font-size: 20px; font-weight: 600; color: #d8d8ec; font-variant-numeric: tabular-nums; }
  .sv.in-call { font-size: 13px; color: #38bdf8; }
  .sl { font-size: 9px; color: #4a4a62; text-transform: uppercase; letter-spacing: 0.4px; }
  .stat-divider { width: 1px; height: 28px; background: #1e1e2a; flex-shrink: 0; }

  .active-app-row {
    display: flex; align-items: center; gap: 6px;
    font-size: 11px; color: #606078;
    border-top: 1px solid #1a1a24; padding-top: 8px;
    overflow: hidden;
  }
  .app-icon { color: #22c55e; font-size: 9px; flex-shrink: 0; }
  .app-name { color: #9090b0; font-weight: 500; flex-shrink: 0; }
  .win-title { color: #4a4a62; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* Network */
  .net-list { display: flex; flex-direction: column; gap: 5px; }
  .net-row { display: flex; align-items: center; gap: 5px; font-size: 11px; }
  .net-proc {
    color: #7878a0; font-weight: 600;
    min-width: 70px; max-width: 70px;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .net-arrow { color: #2e2e42; flex-shrink: 0; }
  .net-host { flex: 1; color: #a0a0bc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .net-port { color: #3a3a52; flex-shrink: 0; }

  .idle-hint {
    margin: 20px 16px;
    font-size: 12px;
    color: #3a3a52;
    text-align: center;
    line-height: 1.6;
  }
</style>
