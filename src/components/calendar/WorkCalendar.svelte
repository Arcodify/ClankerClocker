<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import {
    Calendar,
    Card,
    toMinutes,
    viewDays,
    type CalendarBand,
    type CalendarEvent,
    type CalendarView,
  } from "../globals/index.ts";
  import { leaveGet, nptDate, type HolidayYear, type LeaveMe } from "../../lib/leave";
  import { fetchMe } from "../../lib/leave-me";
  import { ensureProjectMeta, statesByProject } from "../../lib/plane";
  import { activeTask, authToken, session, settings } from "../../lib/stores";
  import { go } from "../../lib/router";
  import type { BreakConfig, PlaneIssue, TimeLog } from "../../lib/types";

  /** The dashboard's calendar over the company's open hours: holidays and leave,
   *  Plane tasks by start and due date, scheduled breaks, and the tasks and
   *  breaks tracked. */
  const NPT_OFFSET_MINUTES = 345;

  let view = $state<CalendarView>("day");
  let date = $state<string>();
  let now = $state(Date.now());

  const days = $derived(viewDays(date ?? nptDate(now), view));
  // Strings, so the loads below rerun only when the visible days really change.
  const from = $derived(days[0]);
  const to = $derived(days[days.length - 1]);
  const signedIn = $derived(!!$authToken);

  let holidays = $state<HolidayYear["items"]>([]);
  let me = $state<LeaveMe | null>(null);
  let issues = $state<PlaneIssue[]>([]);
  let log = $state<TimeLog>({ tasks: [], breaks: [] });
  let breaks = $state<BreakConfig[]>([]);
  // Guard against a slow reply for days no longer shown.
  let daysRequest = 0;
  let logRequest = 0;

  async function loadDays(first: string, last: string, plane: boolean) {
    const id = ++daysRequest;
    const years = [...new Set([first.slice(0, 4), last.slice(0, 4)])];
    const [found, mine, assigned] = await Promise.all([
      Promise.all(years.map((y) => leaveGet<HolidayYear>(`/api/leave/holidays?year=${y}`).catch(() => null))),
      fetchMe().catch(() => null),
      plane ? invoke<PlaneIssue[]>("list_my_plane_issues").catch(() => [] as PlaneIssue[]) : [],
    ]);
    // States say which of the dated tasks are already finished.
    const dated = assigned.filter((i) => i.start_date || i.target_date);
    await Promise.all([...new Set(dated.map((i) => i.project))].map((p) => ensureProjectMeta(p).catch(() => {})));
    if (id !== daysRequest) return;
    holidays = found.flatMap((y) => y?.items ?? []);
    me = mine;
    issues = dated;
  }

  async function loadLog(first: string, last: string) {
    const id = ++logRequest;
    const reply = await invoke<TimeLog>("get_my_time_log", { fromDate: first, toDate: last }).catch(() => null);
    // A failed refresh keeps the last reading.
    if (id === logRequest && reply) log = reply;
  }

  $effect(() => {
    if (signedIn) loadDays(from, to, $settings.pm_enabled);
  });
  // Also after clocking, taking a break or switching task, and each minute.
  const status = $derived($session.status);
  const task = $derived($activeTask?.id);
  const minute = $derived(Math.floor(now / 60_000));
  $effect(() => {
    void [status, task, minute];
    if (signedIn) loadLog(from, to);
  });
  $effect(() => {
    if (signedIn)
      invoke<BreakConfig[]>("get_break_configs")
        .then((found) => (breaks = found))
        .catch(() => {});
  });
  onMount(() => {
    const timer = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(timer);
  });

  const ownHolidays = $derived(holidays.filter((h) => !h.women_only || me?.profile.gender === "woman"));
  const redDays = $derived(
    days.filter((day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 6 || ownHolidays.some((h) => h.dates.includes(day))),
  );

  // Whole hours that contain the opening times; a bad setting shows the day.
  const hours = $derived.by(() => {
    const start = Math.floor(toMinutes($settings.clock_in_time) / 60);
    const end = Math.ceil(toMinutes($settings.clock_out_time) / 60);
    return start >= 0 && end > start && end <= 24 ? { start, end } : { start: 0, end: 24 };
  });

  const clock = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  // Scheduled breaks, on working days. One without a set time isn't placed.
  const bands = $derived<CalendarBand[]>(
    days
      .filter((day) => !redDays.includes(day))
      .flatMap((date) =>
        breaks
          .filter((b) => b.auto_start_time)
          .map((b) => ({
            id: `${b.id}:${date}`,
            title: b.name,
            date,
            from: b.auto_start_time!,
            to: b.auto_end_time || clock(toMinutes(b.auto_start_time!) + b.duration_minutes),
          })),
      ),
  );

  const finished = (issue: PlaneIssue) =>
    ["completed", "cancelled"].includes($statesByProject[issue.project]?.find((s) => s.id === issue.state)?.group ?? "");
  const allDay = (id: string, title: string, day: string, tone: CalendarEvent["tone"]): CalendarEvent => ({
    id,
    title,
    start: day,
    end: day,
    allDay: true,
    tone,
  });

  const events = $derived.by(() => {
    const shown = new Set(days);
    const list: CalendarEvent[] = [];
    for (const h of ownHolidays)
      for (const day of h.dates.filter((d) => shown.has(d))) list.push(allDay(`holiday:${h.id}:${day}`, h.name, day, "danger"));
    for (const r of me?.requests ?? []) {
      if (r.status === "rejected") continue;
      const title = `${r.label}${r.half ? ` · ${r.half} half` : ""}${r.status === "pending" ? " (pending)" : ""}`;
      for (const day of r.dates.filter((d) => shown.has(d)))
        list.push(allDay(`leave:${r.id}:${day}`, title, day, r.status === "pending" ? "warning" : "success"));
    }
    for (const issue of issues.filter((i) => !finished(i))) {
      const due = issue.target_date;
      const start = issue.start_date;
      if (due && shown.has(due))
        list.push(allDay(`plane:${issue.id}:due`, start === due ? issue.name : `Due · ${issue.name}`, due, "info"));
      if (start && start !== due && shown.has(start))
        list.push(allDay(`plane:${issue.id}:start`, `Start · ${issue.name}`, start, "info"));
    }
    // Anything still running reaches to the present.
    const current = new Date(now).toISOString();
    for (const t of log.tasks)
      list.push({ id: `task:${t.id}`, title: t.name, start: t.started_at, end: t.ended_at ?? current, tone: "primary" });
    for (const b of log.breaks) {
      const kind = b.kind.replace(/[_-]+/g, " ");
      list.push({
        id: `break:${b.start}`,
        title: kind ? `${kind[0].toUpperCase()}${kind.slice(1)}` : "Break",
        start: b.start,
        end: b.end ?? current,
        tone: "warning",
        fullWidth: true,
      });
    }
    // A week across New Year gets both years' holidays, which can repeat one.
    return [...new Map(list.map((e) => [e.id, e])).values()];
  });

  function select(event: CalendarEvent) {
    const [kind, id] = event.id.split(":");
    if (kind === "leave") go({ name: "leaveDetail", id });
    if (kind === "plane") invoke("open_tasks_window").catch(() => {});
  }
</script>

<Card padding="sm">
  <Calendar
    {events}
    {redDays}
    {bands}
    startHour={hours.start}
    endHour={hours.end}
    bind:view
    bind:date
    utcOffsetMinutes={NPT_OFFSET_MINUTES}
    onselect={select}
  />
</Card>
