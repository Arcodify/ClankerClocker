<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { Badge, DataTable, EmptyState, Pagination, Switch } from "../globals/index.ts";
  import ActivityGraph from "../ActivityGraph.svelte";
  import ExportBar from "./ExportBar.svelte";
  import { csv, download, hours } from "./export";
  import { formatDuration as duration } from "../../lib/stores";
  import { nptDate as date, nptTime as time } from "../../lib/leave";
  import type { SessionRecord, UserInfo } from "../../lib/types";

  /** Everyone's when `userId` is empty; one user's also gets the graph. */
  type Props = { from: string; to: string; userId: string };
  let { from, to, userId }: Props = $props();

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
  type Row = SessionRecord | DailyRow;

  const size = 25;
  let sessions = $state<SessionRecord[]>([]);
  let externalIds = $state(new Set<string>());
  let required = $state(0);
  let loading = $state(true);
  let page = $state(0);
  let expanded = $state(false);

  onMount(async () => {
    const [users, seconds, rows] = await Promise.all([
      invoke<UserInfo[]>("get_all_users").catch(() => [] as UserInfo[]),
      invoke<number>("get_required_seconds").catch(() => 0),
      invoke<SessionRecord[]>("get_sessions_report", { fromDate: from, toDate: to, userId: userId || null }).catch(
        () => [] as SessionRecord[],
      ),
    ]);
    externalIds = new Set(users.filter((u) => u.is_external_staff).map((u) => u.id));
    required = seconds;
    sessions = rows;
    loading = false;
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
        row.first_clock_in = s.clock_in < row.first_clock_in ? s.clock_in : row.first_clock_in;
        row.last_clock_out =
          !s.clock_out || !row.last_clock_out ? null : s.clock_out > row.last_clock_out ? s.clock_out : row.last_clock_out;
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
      row.time_loss_seconds = externalIds.has(row.user_id) ? 0 : Math.max(0, required - row.net_seconds);
    return [...groups.values()];
  });
  const rows = $derived<Row[]>(expanded ? sessions : daily);
  const pages = $derived(Math.max(1, Math.ceil(rows.length / size)));
  const pageRows = $derived(rows.slice(page * size, (page + 1) * size));
  const tableRows = $derived(
    expanded ? pageRows.map((row) => ({ ...(row as SessionRecord), date: date((row as SessionRecord).clock_in) })) : pageRows,
  );

  const rowKey = (row: any) => ("session_id" in row ? row.session_id : `${row.user_id}-${row.date}`);
  const tone = (status: string) => (status === "active" ? "success" : status === "on_break" ? "warning" : "neutral");

  const allColumns = $derived(
    expanded
      ? [
          { key: "user_name", label: "User", sortable: true, sticky: true },
          { key: "user_email", label: "Email" },
          { key: "date", label: "Date (NPT)", mono: true, sortable: true },
          { key: "clock_in", label: "Clock In", mono: true },
          { key: "clock_out", label: "Clock Out", mono: true },
          { key: "gross_seconds", label: "Gross", mono: true },
          { key: "break_seconds", label: "Break", mono: true },
          { key: "net_loss_seconds", label: "Idle", mono: true },
          { key: "net_seconds", label: "Net Work", mono: true, sortable: true },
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
        ],
  );

  // One person's table has no need to name them on every row.
  const columns = $derived(
    userId
      ? allColumns.filter((c) => c.key !== "user_name" && c.key !== "user_email").map((c) => ({ ...c, sticky: c.key === "date" }))
      : allColumns,
  );

  function text(row: any, key: string): string {
    if (key === "clock_in" || key === "first_clock_in") return time(row[key]);
    if (key === "clock_out" || key === "last_clock_out") return row[key] ? time(row[key]) : "—";
    if (key === "time_loss_seconds" && externalIds.has(row.user_id)) return "—";
    if (key.endsWith("_seconds")) return duration(row[key]);
    if (key === "early_clockout_reason") return row[key] || "—";
    return String(row[key] ?? "—");
  }

  function exportCsv() {
    const body = expanded
      ? sessions.map((r) => [r.user_name, r.user_email, date(r.clock_in), time(r.clock_in), r.clock_out ? time(r.clock_out) : "", hours(r.gross_seconds), hours(r.break_seconds), hours(r.net_loss_seconds), hours(r.net_seconds), r.break_count, r.status, r.early_clockout_reason])
      : daily.map((r) => [r.user_name, r.user_email, r.date, time(r.first_clock_in), r.last_clock_out ? time(r.last_clock_out) : "", r.session_count, hours(r.gross_seconds), hours(r.break_seconds), hours(r.time_loss_seconds), hours(r.net_seconds), r.break_count, r.status]);
    const headers = expanded
      ? ["User", "Email", "Date (NPT)", "Clock In (NPT)", "Clock Out (NPT)", "Gross (h)", "Break (h)", "Idle (h)", "Net Work (h)", "Breaks", "Status", "Early Clock-Out Reason"]
      : ["User", "Email", "Date (NPT)", "First In (NPT)", "Last Out (NPT)", "Sessions", "Gross (h)", "Break (h)", "Time Loss (h)", "Net Work (h)", "Breaks", "Status"];
    download(`attendance_${expanded ? "sessions" : "daily"}_${from}_to_${to}.csv`, csv(headers, body), "text/csv");
  }

  function exportJson() {
    download(
      `attendance_${expanded ? "sessions" : "daily"}_${from}_to_${to}.json`,
      JSON.stringify(rows, null, 2),
      "application/json",
    );
  }
</script>

{#if userId}<ActivityGraph {userId} {from} {to} />{/if}

<ExportBar disabled={!rows.length} oncsv={exportCsv} onjson={exportJson}>
  <span>{rows.length} {expanded ? "sessions" : "records"}</span>
</ExportBar>
<Switch label="Show individual sessions" size="sm" bind:checked={expanded} onchange={() => (page = 0)} />

{#if loading}
  <EmptyState loading title="Loading…" />
{:else if !rows.length}
  <EmptyState title="No attendance in this range." />
{:else}
  <DataTable dense rows={tableRows} {columns} {cell} {rowKey} />
{/if}
{#if pages > 1}<Pagination bind:page {pages} total={rows.length} pageSize={size} />{/if}

{#snippet cell(row: any, column: any)}
  {#if column.key === "user_name"}<strong>{row.user_name}</strong>
  {:else if column.key === "net_seconds"}<strong>{text(row, column.key)}</strong>
  {:else if column.key === "status"}<Badge tone={tone(row.status)} size="sm" dot>{row.status}</Badge>
  {:else if column.key === "early_clockout_reason"}<span title={row.early_clockout_reason || undefined}>{row.early_clockout_reason ? "Reason" : "—"}</span>
  {:else}<span class="nowrap">{text(row, column.key)}</span>{/if}
{/snippet}

<style>
  .nowrap {
    white-space: nowrap;
  }
</style>
