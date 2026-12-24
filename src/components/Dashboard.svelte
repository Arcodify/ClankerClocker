<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { check as checkUpdate } from "@tauri-apps/plugin-updater";
  import { listen } from "@tauri-apps/api/event";
  import {
    session,
    latestActivity,
    networkFeed,
    formattedElapsed,
    formatDuration,
    elapsedSeconds,
    errorMessage,
    authToken,
    userId,
    isAdmin,
    userName,
    todayStats,
    leaveBadge,
  } from "../lib/stores";
  import type { BreakConfig, LiveCounters, TodayStats } from "../lib/types";
  import {
    Avatar,
    Banner,
    Button,
    Card,
    Dialog,
    EmptyState,
    IconButton,
    LinkButton,
    Menu,
    MetaRow,
    PageShell,
    Stat,
    StatGroup,
    StatusDot,
    Textarea,
    Timer,
    theme,
    toggleTheme,
    type MenuItem,
  } from "./globals/index.ts";
  import TaskPanel from "./TaskPanel.svelte";

  let { onsettings, onadmin, onleave, onabout, onlogin } = $props<{
    onsettings?: () => void;
    onadmin?: () => void;
    onleave?: () => void;
    onabout?: () => void;
    onlogin?: () => void;
  }>();
  let loading = $state(false);
  let showEarlyOutDialog = $state(false);
  let earlyOutDeficit = $state(0);
  let earlyOutReason = $state("");
  let breakConfigs = $state<BreakConfig[]>([]);
  let showActiveSessionDialog = $state(false);
  let activeSessionStartedAt = $state("");
  let clockingOut = $state(false);
  let frozenTotalTimeTodaySeconds = $state(0);
  let frozenTotalBreakTodaySeconds = $state(0);
  let liveCounters = $state<LiveCounters | null>(null);
  let updateVersion = $state<string | null>(null);
  let updateInstalling = $state(false);
  let updateDone = $state(false);
  let updateProgress = $state(0);
  let updateStatus = $state("");
  let showNetwork = $state(false);
  let unlisten: (() => void) | null = null;
  let statsInterval: ReturnType<typeof setInterval> | null = null;

  const totalTimeTodaySeconds = $derived($todayStats?.total_work_seconds ?? 0);
  const totalBreakTodaySeconds = $derived(
    $todayStats?.total_break_seconds ?? 0,
  );
  const sessionWorkSeconds = $derived(
    $session.status === "active"
      ? $elapsedSeconds
      : $session.status === "on_break" &&
          $session.break_start &&
          $session.clock_in
        ? Math.max(
            0,
            Math.floor(
              (new Date($session.break_start).getTime() -
                new Date($session.clock_in).getTime()) /
                1000,
            ) - $session.total_break_seconds,
          )
        : 0,
  );
  const currentBreakElapsed = $derived(
    $session.status === "on_break" ? $elapsedSeconds : 0,
  );
  const displayedTotalTimeTodaySeconds = $derived(
    clockingOut ? frozenTotalTimeTodaySeconds : totalTimeTodaySeconds,
  );
  const displayedTotalBreakTodaySeconds = $derived(
    clockingOut ? frozenTotalBreakTodaySeconds : totalBreakTodaySeconds,
  );
  const activeBreakConfig = $derived(
    $session.status === "on_break" && $session.break_name
      ? (breakConfigs.find((bc) => bc.name === $session.break_name) ?? null)
      : null,
  );
  const breakDurationSeconds = $derived(
    (activeBreakConfig?.duration_minutes ?? 0) * 60,
  );
  const breakRemaining = $derived(
    breakDurationSeconds > 0
      ? breakDurationSeconds - currentBreakElapsed
      : null,
  );
  const breakOvertime = $derived(breakRemaining !== null && breakRemaining < 0);
  const deficitSeconds = $derived($todayStats?.time_loss_seconds ?? 0);
  const isOffline = $derived(!$authToken);
  const avatarStatus = $derived(
    isOffline
      ? "offline"
      : $session.status === "active"
        ? "active"
        : $session.status === "on_break"
          ? "break"
          : "idle",
  );
  const monitoringWarning = $derived(
    $session.status !== "idle" &&
      liveCounters !== null &&
      !liveCounters.input_monitoring_active,
  );
  const isUnsyncedSession = $derived(
    $session.status !== "idle" &&
      !!$session.session_id &&
      $session.session_id.startsWith("local-"),
  );
  const platformName = $derived(
    navigator.userAgent.includes("Windows")
      ? "windows"
      : navigator.userAgent.includes("Mac")
        ? "macos"
        : "linux",
  );
  const monitoringWarningText = $derived(
    platformName === "windows"
      ? "Input monitoring looks inactive. Run the app as administrator and check whether antivirus is blocking the tray icon or input hooks."
      : platformName === "macos"
        ? "Input monitoring looks inactive. Grant Accessibility and Input Monitoring in System Settings -> Privacy & Security."
        : "Input monitoring looks inactive. Run: sudo usermod -aG input $USER, then log out/in.",
  );
  const activeSessionStartedLabel = $derived(
    activeSessionStartedAt
      ? new Date(activeSessionStartedAt).toLocaleString()
      : "another device",
  );
  const breakItems = $derived<MenuItem[]>(
    breakConfigs.map((bc) => ({
      label: formatBreakLabel(bc),
      icon: "coffee",
      onselect: () => startBreak(bc.type_key, bc.name),
    })),
  );

  $effect(() => {
    if ($session.status === "idle") {
      liveCounters = null;
      refreshTodayStats();
    }
  });

  onMount(async () => {
    await refreshTodayStats();
    await loadBreakConfigs();
    statsInterval = setInterval(refreshTodayStats, 30_000);
    unlisten = await listen<LiveCounters>(
      "live-counters",
      (e) => (liveCounters = e.payload),
    );
    checkUpdate()
      .then((update) => {
        if (update) updateVersion = update.version;
      })
      .catch(() => {});
  });

  onDestroy(() => {
    unlisten?.();
    if (statsInterval) clearInterval(statsInterval);
  });

  async function loadBreakConfigs() {
    try {
      breakConfigs = await invoke<BreakConfig[]>("get_break_configs");
    } catch (_) {
      breakConfigs = [
        {
          id: "1",
          name: "Short Break",
          type_key: "short",
          duration_minutes: 15,
          sort_order: 0,
          auto_start_enabled: false,
          auto_start_time: null,
          auto_end_time: null,
        },
        {
          id: "2",
          name: "Lunch",
          type_key: "lunch",
          duration_minutes: 30,
          sort_order: 1,
          auto_start_enabled: false,
          auto_start_time: null,
          auto_end_time: null,
        },
        {
          id: "3",
          name: "Other",
          type_key: "other",
          duration_minutes: 0,
          sort_order: 2,
          auto_start_enabled: false,
          auto_start_time: null,
          auto_end_time: null,
        },
      ];
    }
  }

  async function refreshTodayStats() {
    try {
      todayStats.set(await invoke<TodayStats>("get_today_stats"));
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
      } else errorMessage.set(msg);
    } finally {
      loading = false;
    }
  }

  async function clockOut() {
    if (deficitSeconds >= 60) {
      earlyOutDeficit = deficitSeconds;
      showEarlyOutDialog = true;
      invoke<TodayStats>("get_today_stats")
        .then((stats) => {
          todayStats.set(stats);
          if (showEarlyOutDialog && stats.time_loss_seconds >= 60)
            earlyOutDeficit = stats.time_loss_seconds;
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

  async function startBreak(breakType: string, breakName: string) {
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
              if (total > 0)
                updateProgress = Math.round((downloaded / total) * 100);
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
    const duration =
      config.duration_minutes > 0 ? ` (${config.duration_minutes}m)` : "";
    return config.auto_start_enabled &&
      config.auto_start_time &&
      config.auto_end_time
      ? `${config.name}${duration} · Auto ${config.auto_start_time}-${config.auto_end_time} NPT`
      : `${config.name}${duration}`;
  }
  function formatClock(totalSeconds: number): string {
    const sign = totalSeconds < 0 ? "-" : "";
    const abs = Math.abs(totalSeconds);
    const h = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const s = (abs % 60).toString().padStart(2, "0");
    return h > 0 ? `${sign}${h}:${m}:${s}` : `${sign}${m}:${s}`;
  }
  function formatCount(value: number): string {
    return value.toLocaleString();
  }
</script>

<div class="dashboard">
  <header class="dashboard-header">
    <div class="dashboard-header-inner">
      <Avatar
        name={$userName || (isOffline ? "Offline" : "User")}
        status={avatarStatus}
      />
      <div class="identity">
        <strong>{$userName || (isOffline ? "Offline" : "")}</strong>
      </div>
      {#if $session.status !== "idle"}<span class="live-indicator" title="Live">
          <StatusDot status="active" pulse size="sm" label="Live" />
        </span>{/if}
      <IconButton
        icon={theme.current === "dark" ? "sun" : "moon"}
        label={theme.current === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        onclick={toggleTheme}
      />
      <IconButton icon="info" label="About" onclick={onabout} />
      {#if isOffline}<IconButton
          icon="wifi-off"
          label="Log in"
          onclick={onlogin}
        />{/if}
      {#if !isOffline}<IconButton
          icon="calendar"
          label="Leave"
          indicator={$leaveBadge.action + ($isAdmin ? $leaveBadge.review : 0) > 0}
          onclick={onleave}
        />{/if}
      {#if $isAdmin}<IconButton
          icon="users"
          label="Team Status"
          onclick={onadmin}
        />{/if}
      {#if updateVersion}<IconButton
          icon="arrow-up"
          label={`Update to v${updateVersion}`}
          indicator
          disabled={updateInstalling}
          onclick={installUpdate}
        />{/if}
      <IconButton icon="sliders" label="Settings" onclick={onsettings} />
    </div>
  </header>

  {#if updateDone}<Banner
      tone="success"
      title="Update installed — restart the app to apply."
    />
  {:else if updateInstalling}<Banner
      tone="info"
      title={updateStatus}
      progress={updateProgress}
    />{/if}

  <div class="dashboard-body">
    <PageShell size="md" padding="md" gap="md">
      <Card padding="sm">
        <div class="timer-space">
          {#if $session.status === "on_break"}
            <Timer
              value={breakRemaining !== null
                ? formatClock(breakRemaining)
                : $formattedElapsed}
              tone={breakOvertime ? "overtime" : "break"}
              caption={`On break · ${$session.break_name}${breakOvertime ? " · overtime" : ""}`}
              captionPosition="above"
              captionTone="muted"
              meta={`Since ${formatClock(sessionWorkSeconds)}`}
              size="lg"
            />
          {:else if $session.status === "active"}
            <Timer
              value={$formattedElapsed}
              tone="active"
              caption="This Session"
              captionPosition="above"
              captionTone="muted"
              size="lg"
            />
          {:else}
            <Timer
              value={$formattedElapsed}
              tone="paused"
              caption="Not clocked in"
              captionPosition="above"
              captionTone="muted"
              size="lg"
            />
          {/if}
        </div>
      </Card>

      {#if isUnsyncedSession}
        <Banner tone="warning">
          You're clocked in on this device only — your admin can't see it yet. <LinkButton
            onclick={onsettings}
          >
            Log in
          </LinkButton> to sync it (your clocked-in time is kept, nothing is lost).
        </Banner>
      {/if}
      {#if monitoringWarning}<Banner tone="warning">
          {monitoringWarningText}
        </Banner>{/if}

      {#if $session.status !== "idle"}<TaskPanel />{/if}

      {#if $todayStats}
        <Card title="Today" icon="calendar" padding="sm">
          <StatGroup layout="grid" columns={3}>
            <Stat
              value={formatDuration(displayedTotalTimeTodaySeconds)}
              label="Worked"
              size="sm"
            />
            <Stat
              value={formatDuration(displayedTotalBreakTodaySeconds)}
              label="Break"
              size="sm"
            />
            <Stat
              value={deficitSeconds > 0 ? formatDuration(deficitSeconds) : "—"}
              label="Time Left"
              size="sm"
              tone={deficitSeconds > 0 ? "danger" : "muted"}
            />
          </StatGroup>
        </Card>
      {/if}

      {#if $session.status !== "idle" && (liveCounters !== null || $latestActivity)}
        <Card title="Activity" icon="activity" padding="sm">
          <StatGroup layout="row">
            <Stat
              value={formatCount(
                liveCounters?.keystrokes ?? $latestActivity?.keystrokes ?? 0,
              )}
              label="Keys"
              size="sm"
            />
            <Stat
              value={formatCount(
                liveCounters?.mouse_clicks ??
                  $latestActivity?.mouse_clicks ??
                  0,
              )}
              label="Clicks"
              size="sm"
            />
            <Stat
              value={liveCounters?.in_call || $latestActivity?.in_call
                ? "In Call"
                : `${liveCounters?.idle_seconds ?? $latestActivity?.idle_seconds ?? 0}s`}
              label={liveCounters?.in_call || $latestActivity?.in_call
                ? "Status"
                : "Idle Sec"}
              size="sm"
              tone={liveCounters?.in_call || $latestActivity?.in_call
                ? "info"
                : "default"}
            />
          </StatGroup>
        </Card>
      {/if}

      {#if $todayStats || $latestActivity || $networkFeed.length > 0}
        <div class="advanced-toggle">
          <LinkButton
            tone="muted"
            iconEnd={showNetwork ? "chevron-up" : "chevron-down"}
            onclick={() => (showNetwork = !showNetwork)}
          >
            Advanced
          </LinkButton>
        </div>
        {#if showNetwork}
          {#if $todayStats}
            <Card title="Today" icon="calendar" padding="sm">
              <StatGroup layout="grid" columns={3}>
                <Stat
                  value={$todayStats.session_count}
                  label={`Session${$todayStats.session_count !== 1 ? "s" : ""}`}
                  size="sm"
                />
                <Stat
                  value={$todayStats.break_count}
                  label={`Break${$todayStats.break_count !== 1 ? "s" : ""}`}
                  size="sm"
                />
                <Stat
                  value={formatDuration(displayedTotalBreakTodaySeconds)}
                  label="Break Time"
                  size="sm"
                />
              </StatGroup>
            </Card>
          {/if}
          {#if $session.status !== "idle" && (liveCounters?.active_app || $latestActivity?.active_app)}
            <Card title="Activity" icon="activity" padding="sm">
              <MetaRow
                icon="play"
                primary={liveCounters?.active_app ??
                  $latestActivity?.active_app ??
                  ""}
                secondary={liveCounters?.active_window ??
                  $latestActivity?.active_window ??
                  undefined}
              />
            </Card>
          {/if}
          {#if $session.status !== "idle" && $networkFeed.length > 0}
            <Card title="Network" subtitle="recent" icon="globe" padding="sm">
              {#each $networkFeed.slice(0, 7) as conn}<MetaRow
                  mono
                  icon="globe"
                  primary={conn.process_name || "?"}
                  secondary={`→ ${conn.remote_host || conn.remote_ip}:${conn.remote_port}`}
                />{/each}
            </Card>
          {/if}
        {/if}
      {/if}

      {#if $session.status === "idle" && !$todayStats}<Card padding="sm">
          <EmptyState
            size="sm"
            icon="clock"
            title="No sessions today yet"
            description="Clock in to start tracking."
          />
        </Card>{/if}
    </PageShell>
  </div>
</div>

<footer class="dashboard-footer">
  <div class="dashboard-footer-inner">
    {#if $session.status === "idle"}
      <Button
        variant="primary"
        icon="play"
        block
        {loading}
        onclick={() => clockIn()}
      >
        Clock In
      </Button>
    {:else if $session.status === "active"}
      <div class="action-grid">
        <Menu items={breakItems} placement="above" size="lg">
          {#snippet trigger(props)}<Button
              {...props}
              variant="warning"
              icon="coffee"
              iconEnd="chevron-down"
              block
            >
              Break
            </Button>{/snippet}
        </Menu>
        <Button
          variant="danger"
          icon="log-out"
          block
          {loading}
          onclick={clockOut}
        >
          Clock Out
        </Button>
      </div>
    {:else}
      <Button variant="warning" icon="play" block onclick={endBreak}>
        End Break
      </Button>
    {/if}
  </div>
</footer>

<Dialog
  open={showEarlyOutDialog}
  title="Clock out early?"
  description={`You have ${formatDuration(earlyOutDeficit)} of required work time remaining today. If you clock out now, the remaining time will be recorded as time loss.`}
  danger
  oncancel={() => (showEarlyOutDialog = false)}
>
  <Textarea
    bind:value={earlyOutReason}
    label="Reason (optional)"
    hint="This note will be visible to your admin."
    placeholder="Add a note about clocking out early"
    rows={3}
    resize="none"
  />
  {#snippet footer()}<Button
      variant="ghost"
      onclick={() => (showEarlyOutDialog = false)}
    >
      Keep working
    </Button><Button
      variant="danger"
      icon="log-out"
      onclick={() => {
        showEarlyOutDialog = false;
        doClockOut(earlyOutReason.trim() || null);
        earlyOutReason = "";
      }}
    >
      Clock out
    </Button>{/snippet}
</Dialog>
<Dialog
  open={showActiveSessionDialog}
  title="Session already active"
  description={`A session for your account is already active, started ${activeSessionStartedLabel}.\nEnd it and continue here?`}
  confirmLabel="End & Continue Here"
  cancelLabel="Cancel"
  danger
  onconfirm={() => clockIn(true)}
  oncancel={() => (showActiveSessionDialog = false)}
/>

<style>
  .dashboard {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .dashboard-header {
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface);
    flex-shrink: 0;
  }
  .dashboard-header-inner,
  .dashboard-footer-inner {
    box-sizing: border-box;
    width: 100%;
    max-width: 40rem;
    margin: 0 auto;
  }
  .dashboard-header-inner {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
  }
  .identity {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    line-height: var(--leading-snug);
  }
  .live-indicator {
    display: inline-flex;
    align-items: center;
    padding: var(--space-1);
    cursor: help;
  }
  .identity strong {
    color: var(--color-text);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-semibold);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dashboard-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .dashboard-body :global(.shell) {
    min-height: 100%;
  }
  .timer-space {
    display: flex;
    justify-content: center;
    padding: var(--space-2) 0;
  }
  .dashboard-footer {
    position: sticky;
    bottom: 0;
    z-index: var(--z-sticky);
    flex-shrink: 0;
    border-top: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
  }
  .dashboard-footer-inner {
    padding: var(--space-3) var(--space-4);
  }
  .action-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }
  .action-grid :global(.menu-root) {
    display: flex;
    min-width: 0;
  }
  .advanced-toggle {
    display: flex;
    justify-content: flex-start;
  }
  @media (max-width: 22rem) {
    .action-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
