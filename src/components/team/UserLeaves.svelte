<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { Card, Stat, StatGroup } from "../globals/index.ts";
  import MonthCalendar from "../leave/MonthCalendar.svelte";
  import LeaveList from "../leave/LeaveList.svelte";
  import ActivityGraph from "../ActivityGraph.svelte";
  import { formatDuration as duration, isAdmin } from "../../lib/stores";
  import {
    formatBalance,
    formatMonth,
    formatWeekday,
    leaveGet,
    nptDate,
    shiftMonth,
    type CellTone,
    type EmployeeDetail,
    type HolidayYear,
  } from "../../lib/leave";
  import type { PayrollEntry } from "../../lib/payroll";
  import type { ActivityReport, SessionRecord, UserSummary } from "../../lib/types";
  import { keep, type Route } from "../../lib/router";

  type Props = { detail: EmployeeDetail; route: Extract<Route, { name: "user" }> };
  let { detail, route }: Props = $props();

  const initialMonth = () => route.month ?? nptDate().slice(0, 7);
  let month = $state(initialMonth());
  let selected = $state("");
  let loading = $state(false);
  let sessions = $state<SessionRecord[]>([]);
  let summary = $state<UserSummary | null>(null);
  let dayLoss = $state<UserSummary | null>(null);
  let activity = $state<ActivityReport | null>(null);
  let entry = $state<PayrollEntry | null>(null);
  let holidays = $state(new Set<string>());
  // Guards against a slow reply for a month or day no longer shown.
  let monthRequest = 0;
  let dayRequest = 0;

  const lastDay = (m: string) => {
    const [y, mm] = m.split("-").map(Number);
    return `${m}-${String(new Date(Date.UTC(y, mm, 0)).getUTCDate()).padStart(2, "0")}`;
  };
  const range = (fromDate: string, toDate: string) => ({ fromDate, toDate, userId: detail.user_id });
  const summaryFor = (fromDate: string, toDate: string) =>
    invoke<UserSummary[]>("get_time_summary", range(fromDate, toDate))
      .then((rows) => rows[0] ?? null)
      .catch(() => null);
  const activityFor = (fromDate: string, toDate: string) =>
    invoke<ActivityReport>("get_activity_report", range(fromDate, toDate)).catch(() => null);

  async function loadMonth() {
    const id = ++monthRequest;
    dayRequest++;
    loading = true;
    const from = `${month}-01`;
    const to = lastDay(month);
    const [rows, total, report, payslip, year] = await Promise.all([
      invoke<SessionRecord[]>("get_sessions_report", range(from, to)).catch(() => []),
      summaryFor(from, to),
      activityFor(from, to),
      $isAdmin ? leaveGet<PayrollEntry>(`/api/leave/payroll/entry?user=${detail.user_id}&month=${month}`).catch(() => null) : null,
      leaveGet<HolidayYear>(`/api/leave/holidays?year=${month.slice(0, 4)}`).catch(() => null),
    ]);
    if (id !== monthRequest) return;
    sessions = rows;
    summary = total;
    activity = report;
    entry = payslip;
    holidays = new Set((year?.items ?? []).filter((h) => !h.women_only || detail.profile.gender === "woman").flatMap((h) => h.dates));
    loading = false;
  }
  onMount(loadMonth);

  function changeMonth(delta: number) {
    month = shiftMonth(month, delta);
    keep(route, { month });
    selected = "";
    loadMonth();
  }

  async function select(day: string) {
    selected = selected === day ? "" : day;
    const id = ++dayRequest;
    dayLoss = null;
    activity = null;
    const [from, to] = selected ? [selected, selected] : [`${month}-01`, lastDay(month)];
    const [total, report] = await Promise.all([selected ? summaryFor(from, to) : null, activityFor(from, to)]);
    if (id !== dayRequest) return;
    dayLoss = total;
    activity = report;
  }

  const approved = $derived(detail.requests.filter((r) => r.status === "approved"));
  const leaveOn = (day: string) => approved.filter((r) => r.dates.includes(day)).reduce((n, r) => n + (r.half ? 0.5 : 1), 0);
  const inMonth = $derived(detail.requests.filter((r) => [...r.dates, ...r.skipped].some((d) => d.startsWith(month))));
  const worked = $derived(new Set(sessions.map((s) => nptDate(s.clock_in))));
  const offDay = (day: string) => holidays.has(day) || new Date(`${day}T00:00:00Z`).getUTCDay() === 6;

  function toneOf(day: string): CellTone {
    if (offDay(day)) return "holiday";
    const on = detail.requests.filter((r) => r.dates.includes(day));
    if (on.some((r) => r.status === "pending")) return "warning";
    if (on.some((r) => r.status === "approved")) return "success";
    if (on.some((r) => r.status === "rejected")) return "danger";
    return "";
  }

  let workedHours = $state<number | null>(null);
  onMount(async () => {
    if (!$isAdmin) return;
    workedHours = await leaveGet<{ rules: { workedHours: number } }>("/api/leave/payroll/config")
      .then((c) => c.rules.workedHours)
      .catch(() => null);
  });

  // One day, measured the way the payslip does: past working days with tracked
  // time, against the worked hours for the part of the day not on leave.
  const day = $derived.by(() => {
    if (!selected) return null;
    const mine = sessions.filter((s) => nptDate(s.clock_in) === selected);
    const work = mine.reduce((n, s) => n + s.net_seconds, 0);
    const share = Math.max(0, 1 - leaveOn(selected));
    const hoursPerDay = entry?.calc.freelancer ? 0 : (workedHours ?? 0);
    const standard = hoursPerDay * 3600 * share;
    const counts = !!standard && !!work && !offDay(selected) && selected < nptDate();
    return {
      work,
      rest: mine.reduce((n, s) => n + s.break_seconds, 0),
      present: work ? 1 : 0,
      leave: leaveOn(selected),
      overtime: counts ? Math.max(0, work - standard) : 0,
      tardiness: counts ? Math.max(0, standard - work) : 0,
    };
  });

  const leaveDays = $derived(
    approved.reduce((n, r) => n + r.dates.filter((d) => d.startsWith(month)).length * (r.half ? 0.5 : 1), 0),
  );
  const span = (seconds: number | undefined) => (seconds === undefined ? "—" : duration(Math.round(seconds)));
  const hoursText = (h: number | undefined) => (h === undefined ? "—" : duration(Math.round(h * 3600)));
  const loss = $derived(detail.is_external_staff ? undefined : (selected ? dayLoss : summary)?.total_time_loss_seconds);
  const label = $derived(selected ? formatWeekday(selected) : formatMonth(month));
</script>

<Card padding="sm">
  <MonthCalendar
    {month}
    today={nptDate()}
    {selected}
    {loading}
    {toneOf}
    markOf={(d) => worked.has(d)}
    onmonth={changeMonth}
    onselect={select}
  />
</Card>

<ActivityGraph
  userId={detail.user_id}
  from={selected || (month === nptDate().slice(0, 7) ? nptDate() : "")}
/>

<span class="range">{label}</span>
<StatGroup layout="tiles" columns={4}>
  <Stat size="sm" label="Work" value={span(day ? day.work : summary?.total_work_seconds)} />
  <Stat size="sm" label="Break" value={span(day ? day.rest : summary?.total_break_seconds)} />
  <Stat size="sm" label="Time Loss" value={span(loss)} tone={loss ? "danger" : "default"} />
  <Stat size="sm" label="Idle %" value={activity?.total_snapshot_count ? `${activity.idle_pct.toFixed(1)}%` : "—"} />
</StatGroup>
<StatGroup layout="tiles" columns={$isAdmin ? 4 : 2}>
  <Stat size="sm" label="Days present" value={day ? day.present : (summary?.days_present ?? "—")} />
  <Stat size="sm" label="Leave days" value={day ? day.leave : leaveDays} />
  {#if $isAdmin}
    <Stat size="sm" label="Tardiness" value={day ? span(day.tardiness) : hoursText(entry?.calc.used.tardinessHours)} />
    <Stat size="sm" label="Overtime" value={day ? span(day.overtime) : hoursText(entry?.calc.used.overtimeHours)} />
  {/if}
</StatGroup>

<Card padding="sm" title="Leave balance" subtitle="current">
  <StatGroup layout="row">
    <Stat size="sm" label="General" value={formatBalance(detail.balance.general)} />
    <Stat size="sm" label="Sick" value={formatBalance(detail.balance.sick)} />
    <Stat size="sm" label="Substitute" value={formatBalance(detail.balance.substitute)} />
  </StatGroup>
</Card>

<Card padding="none">
  <LeaveList requests={inMonth} empty="No leave this month" />
</Card>

<style>
  .range {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
