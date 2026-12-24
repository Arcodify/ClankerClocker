<script lang="ts">
  import { onMount } from "svelte";
  import { get } from "svelte/store";
  import { invoke } from "@tauri-apps/api/core";
  import { listen } from "@tauri-apps/api/event";
  import {
    isPermissionGranted,
    requestPermission,
    sendNotification,
  } from "@tauri-apps/plugin-notification";
  import {
    session,
    latestActivity,
    networkFeed,
    settings,
    authToken,
    userId,
    isAdmin,
    userName,
    errorMessage,
    view,
    elapsedSeconds,
    todayStats,
    activeTask,
    taskElapsedSeconds,
    leaveBadge,
  } from "./lib/stores";
  import { leaveGet, type LeaveNotifications } from "./lib/leave";
  import type {
    SessionState,
    ActivitySnapshot,
    NetworkConnection,
    AppNotification,
    TimeLossPrompt,
    LiveCounters,
    TaskRecord,
  } from "./lib/types";
  import Login from "./components/Login.svelte";
  import Dashboard from "./components/Dashboard.svelte";
  import Settings from "./components/Settings.svelte";
  import About from "./components/About.svelte";
  import ApiKeys from "./components/ApiKeys.svelte";
  import AdminView from "./components/AdminView.svelte";
  import LeaveApp from "./components/leave/LeaveApp.svelte";
  import LeaveAdmin from "./components/leave/admin/LeaveAdmin.svelte";
  import {
    Banner,
    Button,
    Dialog,
    Toast,
    Toaster,
  } from "./components/globals/index.ts";
  import { formatDuration } from "./lib/stores";

  let ticker: ReturnType<typeof setInterval>;
  let showTimeLossDialog = $state(false);
  let timeLossDeficit = $state(0);

  // Only the latest notification is ever shown — stacking them was the
  // exact problem that got the old in-app cards removed. Auto-dismiss keeps
  // it from ever going stale if nobody's at the keyboard.
  let activeNotification = $state<AppNotification | null>(null);
  let notificationTimeout: ReturnType<typeof setTimeout>;
  function showNotificationBanner(n: AppNotification) {
    clearTimeout(notificationTimeout);
    activeNotification = null;
    // Re-triggers the banner's mount animation even if a notification of
    // the same kind is already showing.
    requestAnimationFrame(() => {
      activeNotification = n;
      notificationTimeout = setTimeout(
        () => (activeNotification = null),
        10_000,
      );
    });
  }

  // In-app test shortcuts: typing any sequence anywhere while the window has
  // focus fires an action — no OS-level grab needed, so this works fine
  // under Wayland compositors like Hyprland where tauri-plugin-global-shortcut
  // doesn't (see src-tauri git history).
  //   lestercity1 — one-off: records keystrokes/mouse clicks for 1 minute,
  //                 no push.
  //   lestercity2 — repeating: records continuously and pushes a snapshot to
  //                 PocketBase every 1 minute, until lestercity3 is typed or
  //                 the session clocks out.
  //   lestercity3 — stops the lestercity2 repeating push.
  const RECORD_SHORTCUT = "lestercity1";
  const PUSH_SHORTCUT = "lestercity2";
  const STOP_SHORTCUT = "lestercity3";
  const RECORDING_DURATION_MS = 60_000;
  let shortcutBuffer = "";

  async function notifySystem(title: string, body: string) {
    try {
      let permission = await isPermissionGranted();
      if (!permission) {
        const res = await requestPermission();
        permission = res === "granted";
      }
      if (permission) sendNotification({ title, body });
    } catch (_) {}
  }

  // Counters reset every ~30s server-side (Background::push_activity_snapshot
  // drains them for syncing), so `live-counters` values follow a sawtooth,
  // not a straight climb. Track deltas sample-to-sample instead of a single
  // start/end diff, and treat any decrease as "counter was drained" — the
  // new (lower) value is activity that happened entirely since the drain.
  let recording = false;
  let recordingHasBaseline = false;
  let recordingLastKeystrokes = 0;
  let recordingLastMouseClicks = 0;
  let recordedKeystrokes = 0;
  let recordedMouseClicks = 0;

  function onLiveCountersForRecording(payload: LiveCounters) {
    if (!recording) return;
    if (!recordingHasBaseline) {
      recordingHasBaseline = true;
      recordingLastKeystrokes = payload.keystrokes;
      recordingLastMouseClicks = payload.mouse_clicks;
      return;
    }
    recordedKeystrokes +=
      payload.keystrokes >= recordingLastKeystrokes
        ? payload.keystrokes - recordingLastKeystrokes
        : payload.keystrokes;
    recordedMouseClicks +=
      payload.mouse_clicks >= recordingLastMouseClicks
        ? payload.mouse_clicks - recordingLastMouseClicks
        : payload.mouse_clicks;
    recordingLastKeystrokes = payload.keystrokes;
    recordingLastMouseClicks = payload.mouse_clicks;
  }

  let repeatingPush = false;
  let repeatIntervalId: ReturnType<typeof setInterval> | null = null;

  function startRecording() {
    if (repeatingPush) {
      notifySystem(
        "recording unavailable",
        "a repeating push is active — press lestercity3 first",
      );
      return;
    }
    recording = true;
    recordingHasBaseline = false;
    recordedKeystrokes = 0;
    recordedMouseClicks = 0;
    notifySystem(
      "recording started",
      "capturing keystrokes and mouse clicks for 1 minute…",
    );
    setTimeout(() => {
      recording = false;
      notifySystem(
        "recording finished",
        `${recordedKeystrokes} keystrokes, ${recordedMouseClicks} mouse clicks in the last 1 min`,
      );
    }, RECORDING_DURATION_MS);
  }

  async function pushSnapshot(keystrokes: number, mouseClicks: number) {
    try {
      await invoke("push_test_activity_snapshot", { keystrokes, mouseClicks });
      notifySystem(
        "snapshot pushed",
        `sent ${keystrokes} keystrokes, ${mouseClicks} mouse clicks to PocketBase`,
      );
    } catch (err) {
      notifySystem("push failed", String(err));
    }
  }

  function startRepeatingPush() {
    if (repeatingPush) return;
    if (recording) {
      notifySystem(
        "push unavailable",
        "a one-off recording is in progress — wait for it to finish",
      );
      return;
    }
    repeatingPush = true;
    recording = true;
    recordingHasBaseline = false;
    recordedKeystrokes = 0;
    recordedMouseClicks = 0;
    notifySystem(
      "repeating push started",
      "sending keystrokes/mouse clicks to PocketBase every 1 min until lestercity3 or clock-out",
    );
    repeatIntervalId = setInterval(() => {
      const ks = recordedKeystrokes;
      const mc = recordedMouseClicks;
      // Reset the accumulation window for the next interval immediately —
      // onLiveCountersForRecording keeps accumulating into it while this push
      // is in flight, so no activity is dropped between intervals.
      recordedKeystrokes = 0;
      recordedMouseClicks = 0;
      pushSnapshot(ks, mc);
    }, RECORDING_DURATION_MS);
  }

  function stopRepeatingPush(reason: string) {
    if (!repeatingPush) return;
    repeatingPush = false;
    recording = false;
    if (repeatIntervalId !== null) {
      clearInterval(repeatIntervalId);
      repeatIntervalId = null;
    }
    notifySystem("repeating push stopped", reason);
  }

  function handleShortcutKeydown(e: KeyboardEvent) {
    if (e.key.length !== 1) return;
    const maxLen = Math.max(
      RECORD_SHORTCUT.length,
      PUSH_SHORTCUT.length,
      STOP_SHORTCUT.length,
    );
    shortcutBuffer = (shortcutBuffer + e.key).slice(-maxLen);
    if (shortcutBuffer.endsWith(RECORD_SHORTCUT)) {
      shortcutBuffer = "";
      startRecording();
    } else if (shortcutBuffer.endsWith(PUSH_SHORTCUT)) {
      shortcutBuffer = "";
      startRepeatingPush();
    } else if (shortcutBuffer.endsWith(STOP_SHORTCUT)) {
      shortcutBuffer = "";
      stopRepeatingPush("stopped via lestercity3");
    }
  }

  async function onTimeLossContinue() {
    showTimeLossDialog = false;
    // Session is already marked extended by the backend; this confirms it
    // (and re-applies it in case the earlier PocketBase PATCH failed).
    try {
      await invoke("extend_session");
    } catch (_) {}
  }

  async function onTimeLossClockOut() {
    showTimeLossDialog = false;
    try {
      await invoke("clock_out", { reason: null });
    } catch (_) {}
  }

  async function restoreAuthenticatedState() {
    try {
      const state = await invoke<SessionState>("get_session_state");
      console.log("Restored session:", state.status);
      session.set(state);
      if (state.status !== "idle" && state.clock_in) {
        if (state.status === "on_break" && state.break_start) {
          const breakStart = new Date(state.break_start).getTime();
          elapsedSeconds.set(
            Math.max(0, Math.floor((Date.now() - breakStart) / 1000)),
          );
        } else {
          const start = new Date(state.clock_in).getTime();
          const elapsed =
            Math.floor((Date.now() - start) / 1000) - state.total_break_seconds;
          elapsedSeconds.set(Math.max(0, elapsed));
        }
        startTicker();
      }

      const task = await invoke<TaskRecord | null>("get_active_task").catch(
        () => null,
      );
      activeTask.set(task);
    } catch (err) {
      console.warn("Failed to restore authenticated state:", err);
    }
  }

  onMount(() => {
    const reportWindowError = (event: ErrorEvent) => {
      invoke("record_frontend_diagnostic", {
        kind: "uncaught_error",
        message:
          event.error?.stack || event.message || "Unknown frontend error",
      }).catch(() => {});
    };
    const reportUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      invoke("record_frontend_diagnostic", {
        kind: "unhandled_rejection",
        message: reason?.stack || String(reason),
      }).catch(() => {});
    };
    window.addEventListener("error", reportWindowError);
    window.addEventListener("unhandledrejection", reportUnhandledRejection);

    console.log("App mounted");
    initialize()
      .then((authenticated) => {
        if (authenticated) return restoreAuthenticatedState();
      })
      .catch((err) => console.error("Initialize failed:", err));

    // Real-time events from Rust daemon
    const unlistens: Array<Promise<any>> = [
      // start_task/end_task broadcast this so the dashboard stays in sync
      // with tasks started or ended from the Tasks window.
      listen<TaskRecord | null>("task-changed", (e) =>
        activeTask.set(e.payload),
      ),
      listen<SessionState>("session-update", (e) => {
        session.set(e.payload);
        if (e.payload.status === "idle") {
          clearInterval(ticker);
          elapsedSeconds.set(0);
          activeTask.set(null);
          stopRepeatingPush("clocked out");
        } else if (e.payload.status === "on_break" && e.payload.break_start) {
          // The timer shows the current break's running duration (not counted
          // toward work time); the "active" branch below re-syncs from
          // clock_in once the break ends.
          const start = new Date(e.payload.break_start).getTime();
          elapsedSeconds.set(
            Math.max(0, Math.floor((Date.now() - start) / 1000)),
          );
          startTicker();
        } else if (e.payload.status === "active" && e.payload.clock_in) {
          const start = new Date(e.payload.clock_in).getTime();
          elapsedSeconds.set(
            Math.floor((Date.now() - start) / 1000) -
              e.payload.total_break_seconds,
          );
          startTicker();
        }
      }),
      listen<ActivitySnapshot>("activity-update", (e) => {
        latestActivity.set(e.payload);
      }),
      listen<NetworkConnection[]>("network-update", (e) => {
        networkFeed.update((feed) => [...e.payload, ...feed].slice(0, 50));
      }),
      listen<LiveCounters>("live-counters", (e) => {
        onLiveCountersForRecording(e.payload);
      }),
      listen<TimeLossPrompt>("time-loss-prompt", (e) => {
        timeLossDeficit = e.payload.deficit_seconds;
        showTimeLossDialog = true;
      }),
      listen<AppNotification>("app-notification", async (e) => {
        // Backend already shows+focuses the window and flashes the
        // taskbar/dock icon (src-tauri/src/lib.rs Background::notify) before
        // this fires, so the in-app banner below is what's actually seen.
        // The OS notification is a fallback for the rare case focus can't be
        // stolen. Sound is played backend-side (src-tauri/src/audio.rs).
        showNotificationBanner(e.payload);
        try {
          let permission = await isPermissionGranted();
          if (!permission) {
            const res = await requestPermission();
            permission = res === "granted";
          }
          if (permission) {
            sendNotification({ title: e.payload.title, body: e.payload.body });
          }
        } catch (_) {}
      }),
    ];

    window.addEventListener("keydown", handleShortcutKeydown);

    return () => {
      clearInterval(ticker);
      clearTimeout(notificationTimeout);
      unlistens.forEach((p) => p.catch(() => {}).then((u) => u && u()));
      window.removeEventListener("keydown", handleShortcutKeydown);
      window.removeEventListener("error", reportWindowError);
      window.removeEventListener(
        "unhandledrejection",
        reportUnhandledRejection,
      );
      if (repeatIntervalId !== null) clearInterval(repeatIntervalId);
    };
  });

  async function initialize(): Promise<boolean> {
    try {
      console.log("Invoking get_settings...");
      const saved = await invoke<any>("get_settings");
      console.log("Settings loaded", !!saved.pb_token);

      // Always restore connection and schedule data so the forms are pre-filled
      settings.update((s) => ({
        ...s,
        pb_url: saved.pb_url || "",
        pb_email: saved.pb_email || "",
        is_admin: !!saved.is_admin,
        clock_in_time: saved.clock_in_time || s.clock_in_time,
        clock_out_time: saved.clock_out_time || s.clock_out_time,
        auto_clock_out_enabled: saved.auto_clock_out_enabled !== false,
        diagnostics_enabled: !!saved.diagnostics_enabled,
        pm_enabled: !!saved.pm_enabled,
        pm_workspace_slug: saved.pm_workspace_slug || "",
        pm_base_url: saved.pm_base_url || "",
      }));

      if (saved.pb_token && saved.user_id) {
        authToken.set(saved.pb_token);
        userId.set(saved.user_id);
        userName.set(saved.user_name || saved.user_email);
        isAdmin.set(!!saved.is_admin);

        const authenticated = await refreshAuth();
        if (authenticated) {
          view.set("dashboard");
          return true;
        }
      }
      return false;
    } catch (err) {
      console.error("Initialize error:", err);
      return false;
    } finally {
      setInterval(refreshAuth, 300_000);
    }
  }

  function showLoginForExpiredAuth() {
    clearInterval(ticker);
    authToken.set("");
    userId.set("");
    userName.set("");
    isAdmin.set(false);
    session.set({
      status: "idle",
      session_id: null,
      clock_in: null,
      break_start: null,
      break_name: null,
      total_break_seconds: 0,
      break_count: 0,
    });
    activeTask.set(null);
    elapsedSeconds.set(0);
    view.set("login");
    errorMessage.set("Your login expired. Please sign in again.");
  }

  async function refreshAuth(): Promise<boolean> {
    try {
      const refreshed = await invoke<{
        token: string;
        user_name: string;
        user_email: string;
        is_admin: boolean;
        clock_in_time: string;
        clock_out_time: string;
        auto_clock_out_enabled: boolean;
      }>("refresh_auth_state");
      if (refreshed.token) authToken.set(refreshed.token);
      if (refreshed.user_name) userName.set(refreshed.user_name);
      isAdmin.set(refreshed.is_admin);
      settings.update((s) => ({
        ...s,
        is_admin: refreshed.is_admin,
        pb_email: refreshed.user_email || s.pb_email,
        clock_in_time: refreshed.clock_in_time || s.clock_in_time,
        clock_out_time: refreshed.clock_out_time || s.clock_out_time,
        auto_clock_out_enabled: refreshed.auto_clock_out_enabled,
      }));
      return true;
    } catch (err) {
      if (String(err).includes("AUTH_EXPIRED")) {
        showLoginForExpiredAuth();
        return false;
      }
      // A temporary network outage must not sign out a valid user.
      return true;
    }
  }

  function startTicker() {
    clearInterval(ticker);
    ticker = setInterval(() => {
      elapsedSeconds.update((s) => s + 1);
      if (get(activeTask)) taskElapsedSeconds.update((s) => s + 1);
    }, 1000);
  }

  // A task's own timer is seeded fresh from started_at whenever the active
  // task changes (started, switched, or ended) — same re-derive-from-
  // timestamp approach as the session timer, so it's correct immediately
  // rather than waiting for the next tick.
  $effect(() => {
    if ($activeTask) {
      const start = new Date($activeTask.started_at).getTime();
      taskElapsedSeconds.set(
        Math.max(0, Math.floor((Date.now() - start) / 1000)),
      );
    } else {
      taskElapsedSeconds.set(0);
    }
  });

  // Leave notifications: poll the server for decisions on my leave (and, for
  // admins, new requests) once a minute while signed in. The last-seen time
  // is kept per user so a restart doesn't replay old events; a first run
  // starts quiet.
  const LEAVE_POLL_MS = 60_000;
  const seenLeaveEvents = new Set<string>();

  // "Leave approved (2) · Leave rejected" for several updates at once.
  function summarizeTitles(titles: string[]) {
    const counts = new Map<string, number>();
    for (const t of titles) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts].map(([t, n]) => (n > 1 ? `${t} (${n})` : t)).join(" · ");
  }

  async function pollLeave(uid: string) {
    const key = `cc-leave-since:${uid}`;
    let since = "";
    try {
      since = localStorage.getItem(key) ?? "";
    } catch (_) {}
    let res: LeaveNotifications;
    try {
      res = await leaveGet<LeaveNotifications>(
        `/api/leave/notifications${since ? `?since=${encodeURIComponent(since)}` : ""}`,
      );
    } catch (_) {
      return; // offline or leave module not deployed: try again next tick
    }
    try {
      localStorage.setItem(key, res.now);
    } catch (_) {}
    leaveBadge.set(res.badge);
    const fresh = res.items.filter((i) => !seenLeaveEvents.has(i.id));
    fresh.forEach((i) => seenLeaveEvents.add(i.id));
    if (!fresh.length) return;
    const last = fresh[fresh.length - 1];
    const warn = fresh.some((i) => i.kind === "leave_rejected" || i.kind === "leave_evidence");
    showNotificationBanner({
      kind: warn ? "leave_warning" : "leave",
      title: fresh.length === 1 ? last.title : `${fresh.length} leave updates`,
      body: fresh.length === 1 ? last.body : summarizeTitles(fresh.map((i) => i.title)),
    });
    for (const i of fresh.slice(-3)) notifySystem(i.title, i.body);
  }

  $effect(() => {
    const uid = $userId;
    if (!$authToken || !uid) {
      leaveBadge.set({ action: 0, review: 0 });
      return;
    }
    pollLeave(uid);
    const timer = setInterval(() => pollLeave(uid), LEAVE_POLL_MS);
    return () => clearInterval(timer);
  });

  function onLoginDone() {
    view.set("dashboard");
  }

  function onSkip() {
    view.set("dashboard");
  }

  // Auto-dismiss error after 3.5s; a new message restarts the countdown.
  $effect(() => {
    if (!$errorMessage) return;
    const errorTimeout = setTimeout(() => errorMessage.set(""), 3500);
    return () => clearTimeout(errorTimeout);
  });
</script>

<main>
  {#if activeNotification}
    {#key activeNotification}
      <div class="notification-toast-pos">
        <Banner
          tone={activeNotification.kind === "idle_clockout" ||
          activeNotification.kind === "scheduled_clockout"
            ? "danger"
            : activeNotification.kind.endsWith("warning")
              ? "warning"
              : "info"}
          title={activeNotification.title}
          ondismiss={() => (activeNotification = null)}
        >
          {activeNotification.body}
        </Banner>
      </div>
    {/key}
  {/if}

  {#if $view === "login"}
    <Login ondone={onLoginDone} onskip={onSkip} />
  {:else if $view === "dashboard"}
    <Dashboard
      onsettings={() => view.set("settings")}
      onadmin={() => view.set("admin")}
      onleave={() => view.set("leave")}
      onabout={() => view.set("about")}
      onlogin={() => view.set("login")}
    />
  {:else if $view === "admin"}
    <AdminView onback={() => view.set("dashboard")} />
  {:else if $view === "leave"}
    <LeaveApp onback={() => view.set("dashboard")} onadmin={() => view.set("leaveAdmin")} />
  {:else if $view === "leaveAdmin"}
    <LeaveAdmin onback={() => view.set("leave")} />
  {:else if $view === "about"}
    <About onback={() => view.set("dashboard")} />
  {:else if $view === "apiKeys"}
    <ApiKeys onback={() => view.set("settings")} />
  {:else}
    <Settings onback={() => view.set("dashboard")} />
  {/if}

  {#if $errorMessage}
    <div class="error-pos">
      <Toast tone="danger" message={$errorMessage} />
    </div>
  {/if}

  <Dialog
    open={showTimeLossDialog}
    title="Office time is over"
    description={`Your office time has finished, but you have ${formatDuration(timeLossDeficit)} of time loss today.\nDo you want to keep working now to complete your hours?`}
    oncancel={() => (showTimeLossDialog = false)}
  >
    {#snippet footer()}
      <Button variant="ghost" onclick={onTimeLossClockOut}>Clock Out</Button>
      <Button variant="primary" onclick={onTimeLossContinue}>
        Keep Working
      </Button>
    {/snippet}
  </Dialog>

  <Toaster />
</main>

<style>
  :global(body) {
    background: var(--color-bg);
    color: var(--color-text);
    font-family: var(--font-body);
    height: 100vh;
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
  }
  main {
    height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .error-pos {
    position: fixed;
    bottom: var(--space-5);
    left: 50%;
    transform: translateX(-50%);
    z-index: var(--z-toast);
  }

  .notification-toast-pos {
    position: fixed;
    top: var(--space-3);
    left: var(--space-3);
    right: var(--space-3);
    z-index: var(--z-toast);
    pointer-events: none;
  }

  .notification-toast-pos :global(.banner) {
    pointer-events: auto;
  }
</style>
