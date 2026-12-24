<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Button,
    Card,
    EmptyState,
    IconButton,
    ListRow,
    PageHeader,
    PageShell,
  } from "../globals/index.ts";
  import MonthCalendar from "./MonthCalendar.svelte";
  import RequestForm from "./RequestForm.svelte";
  import LeaveDetail from "./LeaveDetail.svelte";
  import SubstitutePage from "./SubstitutePage.svelte";
  import { isAdmin, leaveBadge } from "../../lib/stores";
  import {
    errorText,
    formatDays,
    formatHours,
    formatRange,
    formatWeekday,
    leaveGet,
    shiftMonth,
    statusLabel,
    statusTone,
    type CalendarDay,
    type CellTone,
    type LeaveMe,
    type LeaveRequest,
    type LeaveType,
    type WorkedDate,
  } from "../../lib/leave";

  type Props = { onback: () => void; onadmin: () => void };
  let { onback, onadmin }: Props = $props();

  type Screen =
    | { name: "home" }
    | { name: "request" }
    | { name: "list" }
    | { name: "detail"; id: string }
    | {
        name: "form";
        type: LeaveType;
        extendsReq?: LeaveRequest;
        entitlement?: WorkedDate;
      }
    | { name: "substitute" };

  let screen = $state<Screen>({ name: "home" });
  let me = $state<LeaveMe | null>(null);
  let month = $state("");
  let loading = $state(false);
  let error = $state("");
  let selected = $state("");

  async function load() {
    loading = true;
    try {
      me = await leaveGet<LeaveMe>(
        `/api/leave/me${month ? `?month=${month}` : ""}`,
      );
      month = me.month;
      const action = me.requests.filter(
        (r) =>
          r.status === "pending" &&
          (r.evidence_requested || (r.document_required && !r.document_url)),
      ).length;
      leaveBadge.update((b) => ({ ...b, action }));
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

  function done() {
    screen = { name: "home" };
    load();
  }

  const detailReq = $derived(
    screen.name === "detail"
      ? (me?.requests.find((r) => r.id === (screen as { id: string }).id) ??
          null)
      : null,
  );
  const recent = $derived(me?.requests.slice(0, 3) ?? []);
  const dayMap = $derived(
    new Map((me?.calendar ?? []).map((d) => [d.date, d])),
  );
  const selectedDay = $derived(
    selected ? (dayMap.get(selected) ?? null) : null,
  );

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

  function secondary(r: LeaveRequest) {
    return r.days === 0.5
      ? formatRange(r)
      : `${formatRange(r)} · ${formatDays(r.days)}`;
  }
</script>

{#if screen.name === "form" && me}
  <RequestForm
    type={screen.type}
    {me}
    extendsReq={screen.extendsReq}
    entitlement={screen.entitlement}
    onback={() => (screen = { name: "home" })}
    ondone={done}
  />
{:else if screen.name === "detail" && detailReq}
  <LeaveDetail
    req={detailReq}
    onback={() => (screen = { name: "list" })}
    onextend={(r) => (screen = { name: "form", type: r.type, extendsReq: r })}
    onchanged={load}
  />
{:else if screen.name === "substitute" && me}
  <SubstitutePage
    {me}
    onback={() => (screen = { name: "home" })}
    onuse={(w) =>
      (screen = { name: "form", type: "substitute", entitlement: w })}
    onchanged={load}
  />
{:else}
  <div class="page">
    <PageHeader
      title={screen.name === "list"
        ? "All leaves"
        : screen.name === "request"
          ? "Request leave"
          : "Leave"}
      onback={screen.name === "list" || screen.name === "request"
        ? () => (screen = { name: "home" })
        : onback}
      constrained
    >
      {#snippet actions()}
        <IconButton
          icon="refresh"
          label="Refresh"
          onclick={load}
          disabled={loading}
        />
        {#if $isAdmin}<IconButton
            icon="users"
            label="Team leave"
            indicator={$leaveBadge.review > 0}
            onclick={onadmin}
          />{/if}
      {/snippet}
    </PageHeader>
    <div class="page-body">
      <PageShell size="md" padding="md" gap="md">
        {#if !me}
          <EmptyState
            icon={error ? "alert-circle" : "calendar"}
            title={error ? "Couldn't load leave" : "Loading leave…"}
            description={error || undefined}
            loading={!error}
          >
            {#snippet action()}
              {#if error}<Button size="sm" onclick={load}>
                  Try again
                </Button>{/if}
            {/snippet}
          </EmptyState>
        {:else if screen.name === "list"}
          <Card padding="none">
            {#if me.requests.length}
              {#each me.requests as r (r.id)}
                <ListRow
                  secondary={secondary(r)}
                  onclick={() => (screen = { name: "detail", id: r.id })}
                >
                  {r.label}
                  {#snippet trailing()}
                    <Badge size="sm" tone={statusTone(r.status)}>
                      {statusLabel(r.status)}
                    </Badge>
                  {/snippet}
                </ListRow>
              {/each}
            {:else}
              <EmptyState size="sm" icon="calendar" title="No leave yet" />
            {/if}
          </Card>
        {:else if screen.name === "request"}
          <div class="request-actions">
            <Button
              variant="primary"
              onclick={() => (screen = { name: "form", type: "general" })}
            >
              General Leave
            </Button>
            <Button
              variant="primary"
              onclick={() => (screen = { name: "form", type: "sick" })}
            >
              Sick Leave
            </Button>
            <span class="label">Other leave</span>
            <Button
              onclick={() => (screen = { name: "form", type: "mourning" })}
            >
              Mourning
            </Button>
            <Button onclick={() => (screen = { name: "substitute" })}>
              Substitute
            </Button>
          </div>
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
                {#if !selectedDay.leaves.length || selectedDay.off}<span>
                    {dayText(selectedDay)}
                  </span>{/if}
                {#each selectedDay.leaves as l (l.id)}
                  <button
                    type="button"
                    class="day-leave"
                    onclick={() => (screen = { name: "detail", id: l.id })}
                  >
                    <span>{l.label}{l.half ? ` (${l.half} half)` : ""}</span>
                    <Badge size="sm" tone={statusTone(l.status)}>
                      {statusLabel(l.status)}
                    </Badge>
                  </button>
                {/each}
              </div>
            {/if}
          </Card>

          <!--
          <Card padding="sm" title="Days available">
            <StatGroup layout="row">
              <Stat size="sm" label="General" value={formatBalance(me.balance.general)} />
              <Stat size="sm" label="Sick" value={formatBalance(me.balance.sick)} />
              <Stat size="sm" label="Substitute" value={formatBalance(me.balance.substitute)} />
            </StatGroup>
          </Card>
          -->

          <!-- <Card title="Leave activity" padding="none">
            {#if recent.length}
              {#each recent as r (r.id)}
                <ListRow secondary={secondary(r)} onclick={() => (screen = { name: "detail", id: r.id })}>
                  {r.label}
                  {#snippet trailing()}
                    {#if r.evidence_requested}<Badge size="sm" tone="danger">Evidence</Badge>{/if}
                    <Badge size="sm" tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>
                  {/snippet}
                </ListRow>
              {/each}
            {:else}
              <EmptyState size="sm" density="compact" title="No leave requested yet" />
            {/if}
          </Card> -->
        {/if}
      </PageShell>
    </div>
    {#if screen.name === "home"}
      <footer class="leave-footer">
        <div class="leave-footer-inner primary-actions">
          <Button
            variant="primary"
            block
            onclick={() => (screen = { name: "request" })}
          >
            Request Leaves
          </Button>
          <Button block onclick={() => (screen = { name: "list" })}>
            My Leaves
          </Button>
        </div>
      </footer>
    {/if}
  </div>
{/if}

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .page-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .leave-footer {
    position: sticky;
    bottom: 0;
    z-index: var(--z-sticky);
    flex-shrink: 0;
    border-top: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
  }
  .leave-footer-inner {
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4);
  }
  .request-actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .primary-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .label {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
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
