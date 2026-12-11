<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { LogicalSize } from "@tauri-apps/api/dpi";
  import { teamStatus, formatDuration } from "../lib/stores";
  import type {
    ActivityReport,
    ActivitySnapshot,
    NetworkConnection,
    NetworkReport,
    SessionRecord,
    TeamMember,
    TodayBreakdown,
    UserInfo,
    UserSummary,
  } from "../lib/types";
  import {
    Avatar,
    Badge,
    BarList,
    Button,
    Card,
    DataTable,
    EmptyState,
    MemberCard,
    Menu,
    PageHeader,
    PageShell,
    Pagination,
    SearchInput,
    SegmentedControl,
    Select,
    Stat,
    StatGroup,
    Switch,
    Tabs,
    TextField,
    type MenuItem,
  } from "./globals";

  type MainTab = "live" | "attendance" | "summary" | "activity" | "network";
  type DetailTab = "activity" | "network" | "breakdown";
  type Preset = "today" | "week" | "month" | "custom";
  type DailyRow = {
    user_id: string;
    user_name: string;
    user_email: string;
    date: string;
    first_clock_in: string;
    last_clock_out: string | null;
    gross_seconds: number;
    break_seconds: number;
    net_seconds: number;
    net_loss_seconds: number;
    time_loss_seconds: number;
    break_count: number;
    session_count: number;
    status: string;
  };

  let { onback }: { onback?: () => void } = $props();
  const offset = (5 * 60 + 45) * 60 * 1000;
  const tabs = [
    { id: "live", label: "Live" },
    { id: "attendance", label: "Attendance" },
    { id: "summary", label: "Summary" },
    { id: "activity", label: "Activity" },
    { id: "network", label: "Network" },
  ] as { id: MainTab; label: string }[];
  const detailTabs = [
    { id: "activity", label: "Activity" },
    { id: "network", label: "Network" },
    { id: "breakdown", label: "Breakdown" },
  ] as { id: DetailTab; label: string }[];
  const presets = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "custom", label: "Custom" },
  ] as { value: Preset; label: string }[];
  const size = 25;
  const today = () => new Date(Date.now() + offset).toISOString().slice(0, 10);
  const date = (iso: string) =>
    new Date(new Date(iso).getTime() + offset).toISOString().slice(0, 10);
  const time = (iso: string) =>
    new Date(new Date(iso).getTime() + offset).toISOString().slice(11, 16);
  const duration = (seconds: number) => formatDuration(seconds);
  const hours = (seconds: number) => (seconds / 3600).toFixed(2);
  const elapsed = (iso: string, now: number) =>
    duration(Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000)));
  const escape = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  let active = $state<MainTab>("live");
  const activeTabLabel = $derived(
    tabs.find((tab) => tab.id === active)?.label ?? "Live",
  );
  const navigationItems = $derived<MenuItem[]>(
    tabs.map((tab) => ({
      label: tab.label,
      icon: tab.id === active ? "check" : undefined,
      onselect: () => switchTab(tab.id),
    })),
  );
  let preset = $state<Preset>("today");
  let fromDate = $state(today());
  let toDate = $state(today());
  let selectedUser = $state("");
  let users = $state<UserInfo[]>([]);
  let members = $state<TeamMember[]>([]);
  let loadingLive = $state(true);
  let now = $state(Date.now());
  let selected = $state<TeamMember | null>(null);
  let snapshots = $state<ActivitySnapshot[]>([]);
  let connections = $state<NetworkConnection[]>([]);
  let breakdown = $state<TodayBreakdown | null>(null);
  let detail = $state<DetailTab>("activity");
  let detailLoading = $state(false);
  let externalBusy = $state(false);
  let liveFilter = $state("");
  let sessions = $state<SessionRecord[]>([]);
  let attendanceLoading = $state(false);
  let required = $state(0);
  let attendancePage = $state(0);
  let expanded = $state(false);
  let attendanceSort = $state<{
    key: keyof SessionRecord;
    dir: "asc" | "desc";
  } | null>(null);
  let summary = $state<UserSummary[]>([]);
  let summaryLoading = $state(false);
  let activityUser = $state("");
  let activity = $state<ActivityReport | null>(null);
  let activityLoading = $state(false);
  let network = $state<NetworkReport | null>(null);
  let networkLoading = $state(false);
  let networkFilter = $state("");
  let networkView = $state<"stats" | "table">("stats");
  let refreshTimer: ReturnType<typeof setInterval>;
  let tickerTimer: ReturnType<typeof setInterval>;

  const externalIds = $derived(
    new Set(
      users.filter((user) => user.is_external_staff).map((user) => user.id),
    ),
  );
  const sorted = $derived.by(() => {
    if (!attendanceSort) return [...sessions];
    const { key, dir } = attendanceSort;
    return [...sessions].sort(
      (a, b) =>
        String(a[key] ?? "").localeCompare(String(b[key] ?? ""), undefined, {
          numeric: true,
        }) * (dir === "asc" ? 1 : -1),
    );
  });
  const daily = $derived.by(() => {
    const groups = new Map<string, DailyRow>();
    for (const s of sessions) {
      const day = date(s.clock_in);
      const key = `${s.user_id}:${day}`;
      const row = groups.get(key);
      if (!row)
        groups.set(key, {
          user_id: s.user_id,
          user_name: s.user_name,
          user_email: s.user_email,
          date: day,
          first_clock_in: s.clock_in,
          last_clock_out: s.clock_out,
          gross_seconds: s.gross_seconds,
          break_seconds: s.break_seconds,
          net_seconds: s.net_seconds,
          net_loss_seconds: s.net_loss_seconds,
          time_loss_seconds: 0,
          break_count: s.break_count,
          session_count: 1,
          status: s.status,
        });
      else {
        row.first_clock_in =
          s.clock_in < row.first_clock_in ? s.clock_in : row.first_clock_in;
        row.last_clock_out =
          !s.clock_out || !row.last_clock_out
            ? null
            : s.clock_out > row.last_clock_out
              ? s.clock_out
              : row.last_clock_out;
        row.gross_seconds += s.gross_seconds;
        row.break_seconds += s.break_seconds;
        row.net_seconds += s.net_seconds;
        row.net_loss_seconds += s.net_loss_seconds;
        row.break_count += s.break_count;
        row.session_count += 1;
        if (s.status === "active") row.status = "active";
      }
    }
    for (const row of groups.values())
      row.time_loss_seconds = externalIds.has(row.user_id)
        ? 0
        : Math.max(0, required - row.net_seconds);
    return [...groups.values()];
  });
  const attendance = $derived(expanded ? sorted : daily);
  const pages = $derived(Math.max(1, Math.ceil(attendance.length / size)));
  const pageRows = $derived(
    attendance.slice(attendancePage * size, (attendancePage + 1) * size),
  );
  const sessionRows = $derived(
    pageRows
      .filter((row): row is SessionRecord => "session_id" in row)
      .map((row) => ({ ...row, date: date(row.clock_in) })),
  );
  const summaryRows = $derived(
    summary.map((row) => ({
      ...row,
      avg_daily_work: row.days_present
        ? Math.round(row.total_work_seconds / row.days_present)
        : 0,
    })),
  );
  const liveApps = $derived(usage(snapshots, (item) => item.active_app));
  const filteredConnections = $derived(
    connections.filter((row) =>
      `${row.process_name} ${row.remote_host} ${row.remote_ip}`
        .toLowerCase()
        .includes(liveFilter.toLowerCase()),
    ),
  );
  const filteredNetwork = $derived(
    (network?.records ?? []).filter((row) =>
      `${row.user_name} ${row.process_name} ${row.remote_host} ${row.remote_ip}`
        .toLowerCase()
        .includes(networkFilter.toLowerCase()),
    ),
  );
  function usage(
    items: ActivitySnapshot[],
    get: (item: ActivitySnapshot) => string,
  ) {
    const totals = new Map<string, number>();
    for (const item of items) {
      const key = get(item) || "Unknown";
      totals.set(key, (totals.get(key) ?? 0) + 1);
    }
    return [...totals]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value, display: duration(value) }))
      .slice(0, 8);
  }
  async function loadUsers() {
    try {
      users = await invoke<UserInfo[]>("get_all_users");
    } catch {
      users = [];
    }
  }
  async function refresh() {
    try {
      members = await invoke<TeamMember[]>("get_team_status");
      teamStatus.set(members);
      if (selected)
        selected =
          members.find((m) => m.session_id === selected?.session_id) ??
          selected;
    } catch {
      /* keep the last result */
    }
    loadingLive = false;
  }
  async function selectMember(member: TeamMember) {
    selected = member;
    detail = "activity";
    detailLoading = true;
    try {
      [snapshots, breakdown] = await Promise.all([
        invoke<ActivitySnapshot[]>("get_user_activity", {
          sessionId: member.session_id,
        }),
        invoke<TodayBreakdown>("get_user_today_breakdown", {
          userId: member.user_id,
        }),
      ]);
    } catch {
      snapshots = [];
      breakdown = null;
    }
    detailLoading = false;
  }
  async function loadConnections() {
    if (!selected) return;
    detailLoading = true;
    try {
      connections = await invoke<NetworkConnection[]>("get_user_network", {
        sessionId: selected.session_id,
      });
    } catch {
      connections = [];
    }
    detailLoading = false;
  }
  async function toggleExternal() {
    if (!selected || externalBusy) return;
    externalBusy = true;
    const next = !selected.is_external_staff;
    try {
      await invoke("set_user_external_staff", {
        userId: selected.user_id,
        isExternal: next,
      });
      selected = { ...selected, is_external_staff: next };
      await refresh();
    } catch {
      /* retain current state */
    }
    externalBusy = false;
  }
  async function loadAttendance() {
    attendanceLoading = true;
    try {
      sessions = await invoke<SessionRecord[]>("get_sessions_report", {
        fromDate,
        toDate,
        userId: selectedUser || null,
      });
    } catch {
      sessions = [];
    }
    attendanceLoading = false;
  }
  async function loadSummary() {
    summaryLoading = true;
    try {
      summary = await invoke<UserSummary[]>("get_time_summary", {
        fromDate,
        toDate,
        userId: selectedUser || null,
      });
    } catch {
      summary = [];
    }
    summaryLoading = false;
  }
  async function loadActivity() {
    const userId = activityUser || selectedUser;
    if (!userId) {
      activity = null;
      return;
    }
    activityLoading = true;
    try {
      activity = await invoke<ActivityReport>("get_activity_report", {
        fromDate,
        toDate,
        userId,
      });
    } catch {
      activity = null;
    }
    activityLoading = false;
  }
  async function loadNetwork() {
    networkLoading = true;
    try {
      network = await invoke<NetworkReport>("get_network_report", {
        fromDate,
        toDate,
        userId: selectedUser || null,
      });
    } catch {
      network = null;
    }
    networkLoading = false;
  }
  function apply() {
    attendancePage = 0;
    if (active === "attendance") loadAttendance();
    else if (active === "summary") loadSummary();
    else if (active === "activity") loadActivity();
    else if (active === "network") loadNetwork();
  }
  function switchTab(tab: MainTab) {
    active = tab;
    if (tab === "attendance" && !sessions.length) loadAttendance();
    if (tab === "summary" && !summary.length) loadSummary();
    if (tab === "activity" && !activity) loadActivity();
    if (tab === "network" && !network) loadNetwork();
  }
  function choosePreset(value: Preset) {
    preset = value;
    const d = new Date(Date.now() + offset);
    if (value === "today") fromDate = toDate = d.toISOString().slice(0, 10);
    if (value === "week") {
      const day = d.getUTCDay();
      fromDate = new Date(d.getTime() - (day === 0 ? 6 : day - 1) * 86400000)
        .toISOString()
        .slice(0, 10);
      toDate = d.toISOString().slice(0, 10);
    }
    if (value === "month") {
      fromDate = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
      toDate = d.toISOString().slice(0, 10);
    }
    if (value !== "custom") apply();
  }
  function sortBy(key: keyof SessionRecord) {
    attendanceSort =
      attendanceSort?.key === key
        ? { key, dir: attendanceSort.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" };
  }
  function exportAttendance() {
    const rows = expanded
      ? sorted.map((r) => [r.user_name, r.user_email, date(r.clock_in), time(r.clock_in), r.clock_out ? time(r.clock_out) : "", hours(r.gross_seconds), hours(r.break_seconds), hours(r.net_loss_seconds), hours(r.net_seconds), r.break_count, r.status, r.early_clockout_reason])
      : daily.map((r) => [r.user_name, r.user_email, r.date, time(r.first_clock_in), r.last_clock_out ? time(r.last_clock_out) : "", r.session_count, hours(r.gross_seconds), hours(r.break_seconds), hours(r.time_loss_seconds), hours(r.net_seconds), r.break_count, r.status]);
    const headers = expanded
      ? ["User", "Email", "Date (NPT)", "Clock In (NPT)", "Clock Out (NPT)", "Gross (h)", "Break (h)", "Idle (h)", "Net Work (h)", "Breaks", "Status", "Early Clock-Out Reason"]
      : ["User", "Email", "Date (NPT)", "First In (NPT)", "Last Out (NPT)", "Sessions", "Gross (h)", "Break (h)", "Time Loss (h)", "Net Work (h)", "Breaks", "Status"];
    download(`attendance_${expanded ? "sessions" : "daily"}_${fromDate}_to_${toDate}.csv`, [headers.join(","), ...rows.map((row) => row.map(escape).join(","))].join("\n"), "text/csv");
  }

  function download(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportAttendanceJson() {
    const suffix = expanded ? "sessions" : "daily";
    download(
      `attendance_${suffix}_${fromDate}_to_${toDate}.json`,
      JSON.stringify(attendance, null, 2),
      "application/json",
    );
  }
  function exportSummary() {
    const headers = ["User", "Email", "Days Present", "Sessions", "Total Work (h)", "Total Break (h)", "Total Gross (h)", "Total Time Loss (h)", "Avg Daily Work (h)"];
    const rows = summary.map((r) => [r.user_name, r.user_email, r.days_present, r.session_count, hours(r.total_work_seconds), hours(r.total_break_seconds), hours(r.total_gross_seconds), hours(r.total_time_loss_seconds), r.days_present ? hours(r.total_work_seconds / r.days_present) : "0.00"]);
    download(`summary_${fromDate}_to_${toDate}.csv`, [headers.join(","), ...rows.map((row) => row.map(escape).join(","))].join("\n"), "text/csv");
  }

  function exportSummaryJson() {
    download(
      `summary_${fromDate}_to_${toDate}.json`,
      JSON.stringify(summary, null, 2),
      "application/json",
    );
  }
  function exportNetwork() {
    const headers = ["Time (NPT)", "User", "Email", "Process", "Host", "IP", "Port"];
    const rows = filteredNetwork.map((r) => [formatDateTime(r.timestamp), r.user_name, r.user_email, r.process_name, r.remote_host, r.remote_ip, r.remote_port]);
    download(`network_${fromDate}_to_${toDate}.csv`, [headers.join(","), ...rows.map((row) => row.map(escape).join(","))].join("\n"), "text/csv");
  }

  function exportNetworkJson() {
    download(
      `network_${fromDate}_to_${toDate}.json`,
      JSON.stringify(network, null, 2),
      "application/json",
    );
  }

  function exportActivity() {
    if (!activity) return;
    const lines = [
      `"Total Keystrokes","${activity.total_keystrokes}"`,
      `"Total Clicks","${activity.total_clicks}"`,
      `"Idle %","${activity.idle_pct.toFixed(1)}%"`,
      `"In Call %","${activity.call_pct.toFixed(1)}%"`,
      `"Snapshots","${activity.total_snapshot_count}"`,
      "",
      "App,Seconds,Percentage",
      ...activity.top_apps.map((item) =>
        [item.app, item.seconds, `${item.pct.toFixed(1)}%`].map(escape).join(","),
      ),
      "",
      "Window Title,Seconds,Percentage",
      ...activity.top_windows.map((item) =>
        [item.app, item.seconds, `${item.pct.toFixed(1)}%`].map(escape).join(","),
      ),
    ];
    download(
      `activity_${fromDate}_to_${toDate}.csv`,
      lines.join("\n"),
      "text/csv",
    );
  }

  function exportActivityJson() {
    if (activity)
      download(
        `activity_${fromDate}_to_${toDate}.json`,
        JSON.stringify(activity, null, 2),
        "application/json",
      );
  }

  function statusTone(status: string): "success" | "warning" | "neutral" {
    return status === "active"
      ? "success"
      : status === "on_break"
        ? "warning"
        : "neutral";
  }
  onMount(async () => {
    try {
      await getCurrentWindow().setSize(new LogicalSize(1050, 700));
    } catch {
      /* best effort */
    }
    await loadUsers();
    try {
      required = await invoke<number>("get_required_seconds");
    } catch {
      required = 0;
    }
    await refresh();
    refreshTimer = setInterval(refresh, 30000);
    tickerTimer = setInterval(() => (now = Date.now()), 1000);
  });
  onDestroy(async () => {
    clearInterval(refreshTimer);
    clearInterval(tickerTimer);
    try {
      await getCurrentWindow().setSize(new LogicalSize(380, 660));
    } catch {
      /* best effort */
    }
  });
</script>

{#snippet attendanceCell(row, column)}
  {#if column.key === "user_name"}<strong>{row.user_name}</strong>
  {:else if column.key === "user_email"}<span>{row.user_email}</span>
  {:else if column.key === "date"}<span>{row.date}</span>
  {:else if column.key === "clock_in"}<span>{time(row.clock_in)}</span>
  {:else if column.key === "clock_out"}<span>{formatDateTime(row.clock_out)}</span>
  {:else if column.key === "first_clock_in"}<span>{time(row.first_clock_in)}</span>
  {:else if column.key === "last_clock_out"}<span>{time(row.last_clock_out)}</span>
  {:else if column.key === "gross_seconds"}<span>{duration(row.gross_seconds)}</span>
  {:else if column.key === "break_seconds"}<span>{duration(row.break_seconds)}</span>
  {:else if column.key === "net_loss_seconds"}<span>{duration(row.net_loss_seconds)}</span>
  {:else if column.key === "time_loss_seconds"}<span>{"user_id" in row && externalIds.has(row.user_id) ? "—" : duration(row.time_loss_seconds)}</span>
  {:else if column.key === "net_seconds"}<strong>{duration(row.net_seconds)}</strong>
  {:else if column.key === "status"}<Badge tone={statusTone(row.status)} size="sm" dot>{row.status}</Badge>
  {:else if column.key === "early_clockout_reason"}<span title={row.early_clockout_reason || undefined}>{row.early_clockout_reason ? "Reason" : "—"}</span>
  {:else if column.key === "session_count"}<span>{"session_count" in row ? row.session_count : "—"}</span>
  {:else if column.key === "break_count"}<span>{row.break_count}</span>
  {/if}
{/snippet}

{#snippet summaryCell(row, column)}
  {#if column.key === "user_name"}<strong>{row.user_name}</strong>
  {:else if column.key === "user_email"}<span>{row.user_email}</span>
  {:else if column.key === "days_present"}<span>{row.days_present}</span>
  {:else if column.key === "avg_daily_work"}<span>{duration(row.avg_daily_work)}</span>
  {:else if column.key === "session_count"}<span>{row.session_count}</span>
  {:else if column.key === "total_work_seconds"}<strong>{duration(row.total_work_seconds)}</strong>
  {:else if column.key === "total_break_seconds"}<span>{duration(row.total_break_seconds)}</span>
  {:else if column.key === "total_gross_seconds"}<span>{duration(row.total_gross_seconds)}</span>
  {:else if column.key === "total_time_loss_seconds"}<span>{externalIds.has(row.user_id) ? "—" : duration(row.total_time_loss_seconds)}</span>
  {/if}
{/snippet}

{#snippet networkCell(row, column)}
  {#if column.key === "timestamp"}<span>{formatDateTime(row.timestamp)}</span>
  {:else if column.key === "user_name"}<span>{row.user_name}</span>
  {:else if column.key === "user_email"}<span>{row.user_email}</span>
  {:else if column.key === "process_name"}<span title={row.process_name}>{row.process_name}</span>
  {:else if column.key === "remote_host"}<span title={row.remote_host}>{row.remote_host || row.remote_ip || "—"}</span>
  {:else if column.key === "remote_ip"}<span>{row.remote_ip || "—"}</span>
  {:else if column.key === "remote_port"}<span>{row.remote_port}</span>
  {/if}
{/snippet}

<div class="admin">
  <PageHeader title="Team" {onback} constrained>
    {#snippet actions()}
      <Menu items={navigationItems} align="end">
        {#snippet trigger(props)}
          <Button
            {...props}
            size="sm"
            variant="secondary"
            iconEnd="chevron-down"
          >
            {activeTabLabel}
          </Button>
        {/snippet}
      </Menu>
    {/snippet}
  </PageHeader>
  <div class="admin-body">
    <PageShell size="md" padding="md" gap="md">
      <div class="content">
        {#if active !== "live"}<Card
            variant="sunken"
            padding="sm"
            class="filter-card"
          >
            <div class="filter-heading">
              <span class="filter-title">Filters</span>
              <Button size="sm" variant="primary" icon="check" onclick={apply}>
                Apply
              </Button>
            </div>
            <div class="filter-controls">
              <div class="filter-wide">
                <Select
                  size="sm"
                  bind:value={preset}
                  label="Date range"
                  options={presets}
                  onchange={(event) =>
                    choosePreset(
                      (event.currentTarget as HTMLSelectElement)
                        .value as Preset,
                    )}
                />
              </div>
              {#if preset === "custom"}<TextField
                  type="date"
                  size="sm"
                  bind:value={fromDate}
                  max={toDate}
                  label="From"
                /><TextField
                  type="date"
                  size="sm"
                  bind:value={toDate}
                  min={fromDate}
                  max={today()}
                  label="To"
                />{/if}
              {#if active !== "activity"}<Select
                  size="sm"
                  bind:value={selectedUser}
                  label="User"
                  options={[
                    { value: "", label: "All Users" },
                    ...users.map((u) => ({ value: u.id, label: u.name })),
                  ]}
                />{/if}
              {#if active === "activity"}<Select
                  size="sm"
                  bind:value={activityUser}
                  label="Activity user"
                  options={[
                    { value: "", label: "Choose a user" },
                    ...users.map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.email})`,
                    })),
                  ]}
                  onchange={loadActivity}
                />{/if}
            </div>
          </Card>{/if}
        {#if active === "live"}
          {#if loadingLive}<EmptyState
              loading
              title="Loading…"
            />{:else if selected}<div class="toolbar">
              <div class="member-title">
                <Avatar
                  name={selected.user_name}
                  status={selected.status === "on_break" ? "break" : "active"}
                  size="sm"
                /><strong>{selected.user_name}</strong>
              </div>
              <div class="actions"><Button
                size="sm"
                variant="secondary"
                loading={externalBusy}
                onclick={toggleExternal}
              >
                {selected.is_external_staff
                  ? "External Staff"
                  : "Mark as External"}
              </Button></div>
            </div>
            <StatGroup layout="tiles" columns={4}>
              <Stat
                value={elapsed(selected.clock_in, now)}
                label="Since In"
                size="sm"
              /><Stat
                value={duration(selected.today_total_work_seconds)}
                label="Today Work"
                size="sm"
              /><Stat
                value={duration(selected.today_total_break_seconds)}
                label="Today Break"
                size="sm"
              /><Stat
                value={selected.is_external_staff
                  ? "—"
                  : duration(selected.today_time_loss_seconds)}
                label="Time Loss"
                size="sm"
                tone={selected.today_time_loss_seconds ? "danger" : "default"}
              />
            </StatGroup><Tabs
              tabs={detailTabs}
              value={detail}
              variant="pill"
              onchange={(tab) => {
                detail = tab;
                if (tab === "network" && !connections.length) loadConnections();
              }}
              label="Member details"
            />{#if detailLoading}<EmptyState
                loading
                title="Loading…"
              />{:else if detail === "activity"}<Card title="App usage">
                <BarList items={liveApps} empty="No activity data." />
              </Card>{:else if detail === "network"}<Card title="Connections">
                <SearchInput
                  size="sm"
                  bind:value={liveFilter}
                  placeholder="Filter host or process"
                /><DataTable
                  dense
                  rows={filteredConnections}
                  columns={[
                    { key: "timestamp", label: "Time" },
                    { key: "process_name", label: "Process" },
                    { key: "remote_host", label: "Host" },
                    { key: "remote_port", label: "Port" },
                  ]}
                />
              </Card>{:else}<Card title="Today breakdown">
                {#if breakdown?.sessions.length}{#each breakdown.sessions as item}<div
                      class="breakdown"
                    >
                      <strong>
                        {time(item.clock_in)}{item.clock_out
                          ? ` – ${time(item.clock_out)}`
                          : ""}
                      </strong><span>
                        Gross {duration(item.gross_seconds)} · Break {duration(
                          item.break_seconds,
                        )} · Net {duration(item.net_seconds)}
                      </span>
                    </div>{/each}{:else}<EmptyState
                    title="No sessions today."
                    size="sm"
                  />{/if}
              </Card>{/if}
          {:else if !members.length}<EmptyState
              title="No one is clocked in right now."
            />{:else}{#each members as member}<MemberCard
                name={member.user_name}
                email={member.user_email}
                status={member.status === "on_break" ? "break" : "active"}
                showAvatar={false}
                activity={member.active_window_title || member.active_app || "No active window"}
                stats={[
                  {
                    label: "Worked",
                    value: duration(member.today_total_work_seconds),
                  },
                  {
                    label: "Break",
                    value: duration(member.today_total_break_seconds),
                  },
                  {
                    label: "Time Left",
                    value: member.is_external_staff
                      ? "—"
                      : member.today_time_loss_seconds > 0
                        ? duration(member.today_time_loss_seconds)
                        : "—",
                    tone: member.today_time_loss_seconds > 0 ? "danger" : undefined,
                  },
                ]}
              >
                {#snippet actions()}<Button
                    size="sm"
                    variant="ghost"
                    iconEnd="chevron-right"
                    onclick={() => selectMember(member)}
                  >
                    View
                  </Button>{/snippet}
                {#snippet badges()}{#if member.is_external_staff}<Badge
                      variant="outline"
                      size="sm"
                    >
                      External
                    </Badge>{/if}{#if member.in_call}<Badge
                      tone="info"
                      icon="headphones"
                      size="sm"
                    >
                      In Call
                    </Badge>{/if}{/snippet}
              </MemberCard>{/each}{/if}
        {:else if active === "attendance"}<div class="toolbar attendance-toolbar">
            <span class="muted">
              {attendance.length}
              {expanded ? "sessions" : "records"}
            </span><Switch
              label="Show individual sessions"
              size="sm"
              bind:checked={expanded}
              onchange={() => (attendancePage = 0)}
            /><div class="actions"><Button
              size="sm"
              icon="download"
              disabled={!attendance.length}
              onclick={exportAttendance}
            >CSV</Button><Button
              size="sm"
              variant="ghost"
              icon="download"
              disabled={!attendance.length}
              onclick={exportAttendanceJson}
            >JSON</Button></div>
          </div>
          {#if attendanceLoading}<EmptyState
              loading
              title="Loading…"
            />{:else}<DataTable
              dense
              rows={expanded ? sessionRows : pageRows}
              sort={attendanceSort && {
                key: attendanceSort.key,
                dir: attendanceSort.dir,
              }}
              cell={attendanceCell}
              columns={expanded
                ? [
                    { key: "user_name", label: "User", sortable: true, sticky: true },
                    { key: "user_email", label: "Email" },
                    {
                      key: "date",
                      label: "Date (NPT)",
                      mono: true,
                      sortable: true,
                    },
                    { key: "clock_in", label: "Clock In", mono: true },
                    { key: "clock_out", label: "Clock Out", mono: true },
                    { key: "gross_seconds", label: "Gross", mono: true },
                    { key: "break_seconds", label: "Break", mono: true },
                    { key: "net_loss_seconds", label: "Idle", mono: true },
                    {
                      key: "net_seconds",
                      label: "Net Work",
                      mono: true,
                      sortable: true,
                    },
                    { key: "break_count", label: "Breaks", mono: true },
                    { key: "status", label: "Status" },
                    { key: "early_clockout_reason", label: "Reason" },
                  ]
                : [
                    { key: "user_name", label: "User", sticky: true },
                    { key: "user_email", label: "Email" },
                    { key: "date", label: "Date (NPT)", mono: true },
                    { key: "first_clock_in", label: "First In", mono: true },
                    { key: "last_clock_out", label: "Last Out", mono: true },
                    { key: "session_count", label: "Sessions", mono: true },
                    { key: "gross_seconds", label: "Gross", mono: true },
                    { key: "break_seconds", label: "Break", mono: true },
                    { key: "time_loss_seconds", label: "Time Loss", mono: true },
                    { key: "net_seconds", label: "Net Work", mono: true },
                    { key: "break_count", label: "Breaks", mono: true },
                    { key: "status", label: "Status" },
                  ]}
              rowKey={(row) =>
                "session_id" in row
                  ? row.session_id
                  : `${row.user_id}-${row.date}`}
            />{#if pages > 1}<Pagination
                bind:page={attendancePage}
                {pages}
                total={attendance.length}
                pageSize={size}
              />{/if}{/if}
        {:else if active === "summary"}<div class="toolbar">
            <span class="muted">{summary.length} users</span><div class="actions"><Button
              size="sm"
              icon="download"
              disabled={!summary.length}
              onclick={exportSummary}
            >CSV</Button><Button
              size="sm"
              variant="ghost"
              icon="download"
              disabled={!summary.length}
              onclick={exportSummaryJson}
            >JSON</Button></div>
          </div>
          {#if summaryLoading}<EmptyState
              loading
              title="Loading…"
            />{:else}<DataTable
              dense
              rows={summaryRows}
              cell={summaryCell}
              columns={[
                { key: "user_name", label: "User", sticky: true },
                { key: "user_email", label: "Email" },
                { key: "days_present", label: "Days Present", mono: true },
                { key: "session_count", label: "Sessions", mono: true },
                { key: "total_work_seconds", label: "Total Work", mono: true },
                { key: "total_break_seconds", label: "Total Break", mono: true },
                { key: "total_gross_seconds", label: "Total Gross", mono: true },
                { key: "total_time_loss_seconds", label: "Total Time Loss", mono: true },
                { key: "avg_daily_work", label: "Avg Daily Work", mono: true },
              ]}
            />{/if}
        {:else if active === "activity"}
          <div class="toolbar"><span class="muted">Activity Analytics</span><span class="actions"><Button size="sm" icon="download" variant="ghost" disabled={!activity} onclick={exportActivity}>CSV</Button><Button size="sm" icon="download" variant="ghost" disabled={!activity} onclick={exportActivityJson}>JSON</Button></span></div>
          {#if !activityUser && !selectedUser}<EmptyState
              title="Select a user above to see their activity analytics."
            />{:else if activityLoading}<EmptyState
              loading
              title="Loading activity data…"
            />{:else if !activity}<EmptyState
              title="No activity data found for the selected range."
            />{:else}<StatGroup layout="tiles" columns={6}>
              <Stat
                value={activity.session_count}
                label="Sessions"
                size="sm"
              /><Stat
                value={activity.total_keystrokes.toLocaleString()}
                label="Keystrokes"
                size="sm"
              /><Stat
                value={activity.total_clicks.toLocaleString()}
                label="Clicks"
                size="sm"
              /><Stat
                value={`${activity.idle_pct.toFixed(1)}%`}
                label="Idle"
                size="sm"
                tone={activity.idle_pct > 40 ? "danger" : "default"}
              /><Stat value={`${activity.call_pct.toFixed(1)}%`} label="In Call" size="sm" /><Stat value={activity.total_snapshot_count.toLocaleString()} label="Snapshots" size="sm" />
            </StatGroup><Card title={`App Usage (active time only) · ${activity.top_apps.length} total`}>
              <BarList
                items={activity.top_apps.map((a) => ({
                  label: a.app,
                  value: a.seconds,
                  display: `${duration(a.seconds)} (${a.pct.toFixed(1)}%)`,
                }))}
              />
            </Card><Card title={`Window Titles (active time only) · ${activity.top_windows.length} total`}>
              <BarList
                items={activity.top_windows.map((a) => ({
                  label: a.app,
                  value: a.seconds,
                  display: `${duration(a.seconds)} (${a.pct.toFixed(1)}%)`,
                }))}
              />
            </Card>{/if}
        {:else}<div class="toolbar">
            <SegmentedControl
              options={[
                { value: "stats", label: "Stats" },
                { value: "table", label: "Table" },
              ]}
              value={networkView}
              onchange={(value) => (networkView = value)}
              label="Network view"
              size="sm"
            />
            <span class="actions"><Button size="sm" icon="download" variant="ghost" disabled={!network} onclick={exportNetwork}>CSV</Button><Button size="sm" icon="download" variant="ghost" disabled={!network} onclick={exportNetworkJson}>JSON</Button></span>
          </div>
          {#if networkLoading}<EmptyState
              loading
              title="Loading…"
            />{:else if !network}<EmptyState
              title="No network data for the selected range."
            />{:else if networkView === "stats"}<Card
              title="Top domains / hosts"
            >
              <BarList
                items={network.top_hosts.map((r) => ({
                  label: r.name,
                  value: r.count,
                  display: String(r.count),
                }))}
              />
            </Card><Card title="Top processes">
              <BarList
                items={network.top_processes.map((r) => ({
                  label: r.name,
                  value: r.count,
                  display: String(r.count),
                }))}
                tone="info"
              />
            </Card>{:else}<SearchInput
              size="sm"
              bind:value={networkFilter}
              placeholder="Filter by host, IP, or process"
            /><DataTable
              dense
              rows={filteredNetwork}
              cell={networkCell}
              columns={[
                { key: "user_name", label: "User", sticky: true },
                { key: "user_email", label: "Email" },
                { key: "timestamp", label: "Time (NPT)", mono: true },
                { key: "process_name", label: "Process" },
                { key: "remote_host", label: "Host" },
                { key: "remote_ip", label: "IP", mono: true },
                { key: "remote_port", label: "Port", mono: true },
              ]}
            />{/if}{/if}
      </div>
    </PageShell>
  </div>
</div>

<style>
  .admin {
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .admin-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
  }
  .content {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-width: 0;
  }
  .toolbar,
  .member-title {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }
  .filter-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .filter-title {
    font-family: var(--font-heading);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-heading);
  }
  .filter-controls {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
    min-width: 0;
  }
  .filter-wide {
    grid-column: 1 / -1;
    min-width: 0;
  }
  .toolbar {
    justify-content: flex-start;
    flex-wrap: wrap;
  }
  .toolbar > .actions {
    margin-left: auto;
  }
  .attendance-toolbar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: var(--space-4);
  }
  .attendance-toolbar .actions {
    justify-self: end;
  }
  .member-title {
    flex: 1;
  }
  .actions {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .muted {
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
  }
  .breakdown {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--color-border);
    font-size: var(--text-2xs);
  }
  .breakdown:last-child {
    border-bottom: 0;
  }
  .breakdown span {
    color: var(--color-text-muted);
  }
  :global(.admin table) {
    min-width: 38rem;
  }
</style>
