<script lang="ts">
  import { onMount } from "svelte";
  import { Badge, Button, Card, IconButton, Page } from "../globals/index.ts";
  import MonthCalendar from "./MonthCalendar.svelte";
  import LeaveList from "./LeaveList.svelte";
  import LoadState from "./LoadState.svelte";
  import { isAdmin, leaveBadge } from "../../lib/stores";
  import {
    errorText,
    formatHours,
    formatWeekday,
    shiftMonth,
    statusLabel,
    statusTone,
    type CalendarDay,
    type CellTone,
    type LeaveMe,
  } from "../../lib/leave";
  import { fetchMe } from "../../lib/leave-me";
  import { back, go, keep, type Route } from "../../lib/router";

  let { route }: { route: Extract<Route, { name: "leave" }> } = $props();

  const initialMonth = () => route.month ?? "";
  let month = $state(initialMonth());
  let me = $state<LeaveMe | null>(null);
  let loading = $state(false);
  let error = $state("");
  let selected = $state("");

  async function load() {
    loading = true;
    try {
      me = await fetchMe(month);
      month = me.month;
      keep(route, { month });
      error = "";
    } catch (err) {
      error = errorText(err);
    } finally {
      loading = false;
    }
  }
  onMount(load);

  function changeMonth(delta: number) {
    month = shiftMonth(month, delta);
    selected = "";
    load();
  }

  const inMonth = $derived(
    (me?.requests ?? []).filter((r) => [...r.dates, ...r.skipped].some((d) => d.startsWith(month))),
  );
  const dayMap = $derived(new Map((me?.calendar ?? []).map((d) => [d.date, d])));
  const selectedDay = $derived(selected ? (dayMap.get(selected) ?? null) : null);

  function toneOf(date: string): CellTone {
    const day = dayMap.get(date);
    if (!day) return "";
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (day.holiday || weekday === 6) return "holiday";
    if (day.leaves.some((l) => l.status === "pending")) return "warning";
    if (day.leaves.some((l) => l.status === "approved")) return "success";
    if (day.leaves.some((l) => l.status === "rejected")) return "danger";
    if (day.leaves.length) return "muted";
    if (day.off) return "muted";
    return "";
  }

  function dayText(day: CalendarDay): string {
    if (day.holiday && day.off) return day.holiday.name;
    if (day.off) return "Weekly off";
    if (day.work_seconds > 0) return `Worked ${formatHours(day.work_seconds)}`;
    return day.date > (me?.today ?? "") ? "Working day" : "No tracked time";
  }
</script>

<Page title="Leave" onback={back} footer={me ? footerButtons : undefined}>
  {#snippet actions()}
    <IconButton icon="refresh" label="Refresh" onclick={load} disabled={loading} />
    {#if $isAdmin}<IconButton
        icon="users"
        label="Team leave"
        indicator={$leaveBadge.review > 0}
        onclick={() => go({ name: "teamLeave" })}
      />{/if}
  {/snippet}

  {#if !me}
    <LoadState {error} failed="Couldn't load leave" onretry={load} />
  {:else}
    <Card padding="sm">
      <MonthCalendar
        {month}
        today={me.today}
        {selected}
        {loading}
        {toneOf}
        markOf={(d) => (dayMap.get(d)?.work_seconds ?? 0) > 0}
        onmonth={changeMonth}
        onselect={(d) => (selected = selected === d ? "" : d)}
      />
      {#if selectedDay}
        <div class="day-detail" aria-live="polite">
          <strong>{formatWeekday(selectedDay.date)}</strong>
          {#if !selectedDay.leaves.length || selectedDay.off}<span>{dayText(selectedDay)}</span>{/if}
          {#each selectedDay.leaves as l (l.id)}
            <button type="button" class="day-leave" onclick={() => go({ name: "leaveDetail", id: l.id })}>
              <span>{l.label}{l.half ? ` (${l.half} half)` : ""}</span>
              <Badge size="sm" tone={statusTone(l.status)}>{statusLabel(l.status)}</Badge>
            </button>
          {/each}
        </div>
      {/if}
    </Card>

    <Card padding="none">
      <LeaveList requests={inMonth} empty="No leave this month" />
    </Card>
  {/if}
</Page>

{#snippet footerButtons()}
  <Button variant="primary" onclick={() => go({ name: "leaveRequest" })}>Request Leaves</Button>
  <Button onclick={() => go({ name: "allLeaves", scope: "mine" })}>My Leaves</Button>
{/snippet}

<style>
  .day-detail {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
    font-size: var(--text-xs);
  }
  .day-detail > span {
    color: var(--color-text-muted);
  }
  .day-leave {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-1) 0;
    border: 0;
    background: none;
    color: var(--color-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .day-leave:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
    border-radius: var(--radius-sm);
  }
</style>
