<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Button,
    Card,
    Checkbox,
    Dialog,
    EmptyState,
    IconButton,
    ListRow,
    Menu,
    PageHeader,
    PageShell,
    Select,
    SegmentedControl,
    Tabs,
    TextField,
    Textarea,
    toast,
    type MenuItem,
  } from "../../globals/index.ts";
  import MonthCalendar from "../MonthCalendar.svelte";
  import { leaveBadge } from "../../../lib/stores";
  import ReviewRequest from "./ReviewRequest.svelte";
  import Holidays from "./Holidays.svelte";
  import LeaveRules from "./LeaveRules.svelte";
  import Employees from "./Employees.svelte";
  import Payroll from "./Payroll.svelte";
  import PayrollEntry from "./PayrollEntry.svelte";
  import LeavePayouts from "./LeavePayouts.svelte";
  import {
    errorText,
    formatDate,
    formatHours,
    formatRange,
    formatWeekday,
    leaveGet,
    leaveSend,
    shiftMonth,
    statusLabel,
    statusTone,
    type AdminOverview,
    type CellTone,
    type LeaveRequest,
    type WorkedDate,
  } from "../../../lib/leave";

  type Props = { onback: () => void };
  let { onback }: Props = $props();

  type Tab = "calendar" | "all" | "substitute" | "holidays";
  type Screen =
    | { name: "main" }
    | { name: "review"; id: string; from: "main" | "employees" }
    | { name: "employees" }
    | { name: "holidays" }
    | { name: "holidayList" }
    | { name: "rules" }
    | { name: "payroll" }
    | { name: "payrollEntry"; user: string; month: string }
    | { name: "payouts"; year: number; from: "main" | "payroll" };

  let screen = $state<Screen>({ name: "main" });
  // Remembered so returning from an employee's payslip keeps the month.
  let payrollMonth = $state("");
  let tab = $state<Tab>("all");
  let data = $state<AdminOverview | null>(null);
  let month = $state("");
  let loading = $state(false);
  let error = $state("");
  let selected = $state("");
  let statusFilter = $state("all");
  let rejecting = $state<WorkedDate | null>(null);
  let rejectNote = $state("");
  let workedBusy = $state("");
  const initialMonth = (() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const pad = (value: number) => String(value).padStart(2, "0");
    return {
      start: `${year}-${pad(month + 1)}-01`,
      end: `${year}-${pad(month + 1)}-${pad(new Date(year, month + 1, 0).getDate())}`,
    };
  })();
  let requestUserFilter = $state("all");
  let requestDateStart = $state(initialMonth.start);
  let requestDateEnd = $state(initialMonth.end);
  let holidayMode = $state<"single" | "range">("single");
  let holidayStart = $state("");
  let holidayEnd = $state("");
  let holidayName = $state("");
  let holidayWomenOnly = $state(false);
  let holidayReligionBased = $state(false);
  let holidayReligion = $state("");
  let holidayYear = $state(String(new Date().getFullYear()));
  const holidayYearOptions = Array.from({ length: 11 }, (_, i) => {
    const year = new Date().getFullYear() - 5 + i;
    return { value: String(year), label: String(year) };
  });

  async function load() {
    loading = true;
    try {
      data = await leaveGet<AdminOverview>(`/api/leave/admin/overview${month ? `?month=${month}` : ""}`);
      month = data.month;
      const review = data.pending.length + data.worked.length;
      leaveBadge.update((b) => ({ ...b, review }));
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

  async function decideWorked(w: WorkedDate, action: "approve" | "reject", note = "") {
    workedBusy = w.id;
    try {
      await leaveSend("POST", `/api/leave/admin/worked/${w.id}/decide`, { action, note });
      toast.success(action === "approve" ? "Worked date approved" : "Worked date rejected");
      rejecting = null;
      rejectNote = "";
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      workedBusy = "";
    }
  }

  const substituteCount = $derived(data?.worked.length ?? 0);
  const tabs = $derived([
    { id: "calendar" as Tab, label: "Calendar" },
    { id: "all" as Tab, label: "All requests" },
    { id: "substitute" as Tab, label: "Substitute", count: substituteCount || undefined },
    { id: "holidays" as Tab, label: "Holidays" },
  ]);
  const menuItems: MenuItem[] = [
    { label: "Employees", icon: "users", onselect: () => (screen = { name: "employees" }) },
    { label: "Holidays", icon: "calendar", onselect: () => (screen = { name: "holidays" }) },
    { label: "Leave rules", icon: "sliders", onselect: () => (screen = { name: "rules" }) },
    "separator",
    { label: "Payroll", icon: "layers", onselect: () => (screen = { name: "payroll" }) },
    {
      label: "Leave payouts",
      icon: "download",
      onselect: () => (screen = { name: "payouts", year: Number((data?.today ?? new Date().toISOString()).slice(0, 4)), from: "main" }),
    },
  ];
  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];

  const dayMap = $derived(new Map((data?.calendar ?? []).map((d) => [d.date, d])));
  const selectedDay = $derived(selected ? dayMap.get(selected) ?? null : null);
  const requestUserOptions = $derived([
    { value: "all", label: "All users" },
    ...Array.from(
      new Map((data?.requests ?? []).map((r) => [r.user, { value: r.user, label: r.user_name ?? r.user }])).values(),
    ).sort((a, b) => a.label.localeCompare(b.label)),
  ]);
  const filtered = $derived(
    (data?.requests ?? []).filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (requestUserFilter !== "all" && r.user !== requestUserFilter) return false;
      const start = requestDateStart <= requestDateEnd ? requestDateStart : requestDateEnd;
      const end = requestDateStart <= requestDateEnd ? requestDateEnd : requestDateStart;
      return r.dates.some((date) => date >= start && date <= end);
    }),
  );

  function toneOf(date: string): CellTone {
    const day = dayMap.get(date);
    if (!day) return "";
    if (day.items.some((i) => i.status === "pending")) return "warning";
    if (day.items.length) return "success";
    if (day.holiday) return "info";
    if (day.saturday) return "muted";
    return "";
  }

  function secondary(r: LeaveRequest) {
    return `${r.label} · ${formatRange(r)}`;
  }

  function review(id: string, from: "main" | "employees" = "main") {
    screen = { name: "review", id, from };
  }
</script>

{#if screen.name === "review"}
  {@const from = screen.from}
  <ReviewRequest
    id={screen.id}
    onback={() => (screen = { name: from === "employees" ? "employees" : "main" })}
    ondone={() => {
      screen = { name: from === "employees" ? "employees" : "main" };
      load();
    }}
  />
{:else if screen.name === "employees"}
  <Employees onback={() => (screen = { name: "main" })} onreview={(id) => review(id, "employees")} />
{:else if screen.name === "holidays"}
  <Holidays today={data?.today ?? new Date().toISOString().slice(0, 10)} onback={() => { screen = { name: "main" }; load(); }} />
{:else if screen.name === "holidayList"}
  <div class="page">
    <PageHeader title="All holidays" onback={() => (screen = { name: "main" })} constrained />
    <div class="page-body">
      <PageShell size="md" padding="md" gap="md">
        <Select label="Year" options={holidayYearOptions} bind:value={holidayYear} />
      </PageShell>
    </div>
  </div>
{:else if screen.name === "payroll"}
  <Payroll
    month={payrollMonth}
    onmonth={(m) => (payrollMonth = m)}
    onback={() => (screen = { name: "main" })}
    onopen={(user, month) => (screen = { name: "payrollEntry", user, month })}
    onpayouts={(year) => (screen = { name: "payouts", year, from: "payroll" })}
  />
{:else if screen.name === "payrollEntry"}
  <PayrollEntry
    user={screen.user}
    month={screen.month}
    today={data?.today ?? new Date().toISOString().slice(0, 10)}
    onback={() => (screen = { name: "payroll" })}
  />
{:else if screen.name === "payouts"}
  {@const back = screen.from}
  <LeavePayouts year={screen.year} onback={() => (screen = { name: back === "payroll" ? "payroll" : "main" })} />
{:else if screen.name === "rules"}
  <LeaveRules onback={() => { screen = { name: "main" }; load(); }} />
{:else}
  <div class="page">
    <PageHeader title="Team leave" {onback} constrained>
      {#snippet actions()}
        <IconButton icon="refresh" label="Refresh" onclick={load} disabled={loading} />
        <Menu items={menuItems} align="end">
          {#snippet trigger(props)}<IconButton {...props} icon="more" label="More" />{/snippet}
        </Menu>
      {/snippet}
    </PageHeader>
    <div class="tabs"><Tabs {tabs} bind:value={tab} label="Leave views" /></div>
    <div class="page-body">
      <PageShell size="md" padding="md" gap="md">
        {#if !data}
          <EmptyState
            icon={error ? "alert-circle" : "calendar"}
            title={error ? "Couldn't load leave" : "Loading…"}
            description={error || undefined}
            loading={!error}
          >
            {#snippet action()}
              {#if error}<Button size="sm" onclick={load}>Try again</Button>{/if}
            {/snippet}
          </EmptyState>
        {:else if tab === "substitute"}
          <!--
          <Card title="Leave requests" padding="none">
            {#each data.pending as r (r.id)}
              <ListRow secondary={secondary(r)} onclick={() => review(r.id)}>
                {r.user_name}
                {#snippet trailing()}
                  {#if r.evidence_requested}<Badge size="sm" tone="danger">Evidence</Badge>{/if}
                  {#if r.document_required && !r.document_url}<Badge size="sm" tone="warning">No note</Badge>{/if}
                  <Badge size="sm" tone={r.kind === "right" ? "info" : "neutral"}>
                    {r.kind === "right" ? "Right" : "Facility"}
                  </Badge>
                {/snippet}
              </ListRow>
            {:else}
              <EmptyState size="sm" density="compact" icon="check-circle" title="No pending leave" />
            {/each}
          </Card>
          -->

          <Card title="Substitute worked dates" padding="none">
            {#each data.worked as w (w.id)}
              <div class="worked">
                <div class="worked-main">
                  <strong>{w.user_name} · {formatWeekday(w.worked_date)}</strong>
                  <span>{w.day_off || "Working day"} · {w.note}</span>
                  {#if w.tracked_seconds}
                    <span>{formatHours(w.tracked_seconds)} tracked that day</span>
                  {:else}
                    <span class="untracked">No tracked time that day</span>
                  {/if}
                  <span>Expires {formatDate(w.deadline)}</span>
                </div>
                <div class="worked-actions">
                  <Button size="sm" variant="ghost" disabled={workedBusy === w.id} onclick={() => (rejecting = w)}>
                    Reject
                  </Button>
                  <Button size="sm" variant="primary" loading={workedBusy === w.id} onclick={() => decideWorked(w, "approve")}>
                    Approve
                  </Button>
                </div>
              </div>
            {:else}
              <EmptyState size="sm" density="compact" title="No worked dates to validate" />
            {/each}
          </Card>
        {:else if tab === "calendar"}
          <Card padding="sm">
            <MonthCalendar
              {month}
              today={data.today}
              {selected}
              {loading}
              {toneOf}
              markOf={(d) => (dayMap.get(d)?.items.length ?? 0) > 1}
              onmonth={changeMonth}
              onselect={(d) => (selected = selected === d ? "" : d)}
            />
          </Card>
          {#if selectedDay}
            <Card title={formatWeekday(selectedDay.date)} subtitle={selectedDay.holiday?.name ?? (selectedDay.saturday ? "Weekly off" : undefined)} padding="none">
              {#each selectedDay.items as item (item.id)}
                <ListRow secondary={`${item.label}${item.half ? ` · ${item.half} half` : ""}`} onclick={() => review(item.id)}>
                  {item.user_name}
                  {#snippet trailing()}
                    <Badge size="sm" tone={item.paid ? "success" : "danger"}>{item.paid ? "Paid" : "Unpaid"}</Badge>
                    <Badge size="sm" tone={statusTone(item.status)}>{statusLabel(item.status)}</Badge>
                  {/snippet}
                </ListRow>
              {:else}
                <EmptyState size="sm" density="compact" title="Nobody on leave" />
              {/each}
            </Card>
          {/if}
        {:else if tab === "holidays"}
          <Card title="Add holiday">
            <div class="holiday-form">
              <TextField label="Holiday name" bind:value={holidayName} placeholder="Holiday name" />
              <SegmentedControl
                label="Date type"
                options={[{ value: "single", label: "Single day" }, { value: "range", label: "Date range" }]}
                bind:value={holidayMode}
                block
              />
              <div class="holiday-dates">
                <TextField type="date" label={holidayMode === "single" ? "Date" : "Start date"} bind:value={holidayStart} />
                {#if holidayMode === "range"}
                  <TextField type="date" label="End date" bind:value={holidayEnd} />
                {/if}
              </div>
              <p class="holiday-hint">Holidays can be added for working days only.</p>
              <Checkbox label="Female only" bind:checked={holidayWomenOnly} />
              <Checkbox label="Religion based" description="Limit this holiday to a specific religion." bind:checked={holidayReligionBased} />
              {#if holidayReligionBased}
                <Select
                  label="Religion"
                  options={[
                    { value: "", label: "Select religion" },
                    { value: "hindu", label: "Hinduism" },
                    { value: "buddhist", label: "Buddhism" },
                    { value: "christian", label: "Christianity" },
                    { value: "muslim", label: "Islam" },
                    { value: "kirat", label: "Kirat" },
                    { value: "other", label: "Other" },
                  ]}
                  bind:value={holidayReligion}
                />
              {/if}
              <Button variant="primary" block>Add holiday</Button>
            </div>
          </Card>
        {:else}
          <div class="request-filters">
            <div class="request-filter-row">
              <Select label="User" options={requestUserOptions} bind:value={requestUserFilter} size="sm" />
              <Select label="Status" options={statusOptions} bind:value={statusFilter} size="sm" />
            </div>
            <div class="request-date-range">
              <TextField type="date" label="From" bind:value={requestDateStart} size="sm" />
              <TextField type="date" label="To" bind:value={requestDateEnd} size="sm" />
            </div>
          </div>
          <Card padding="none">
            {#each filtered as r (r.id)}
              <ListRow secondary={secondary(r)} onclick={() => review(r.id)}>
                {r.user_name}
                {#snippet trailing()}
                  <Badge size="sm" tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>
                {/snippet}
              </ListRow>
            {:else}
              <EmptyState size="sm" density="compact" title="No requests" />
            {/each}
          </Card>
        {/if}
      </PageShell>
    </div>
    {#if tab === "holidays"}
      <footer class="holidays-footer">
        <div class="holidays-footer-inner">
          <Button block onclick={() => (screen = { name: "holidayList" })}>All holidays</Button>
        </div>
      </footer>
    {/if}
  </div>
{/if}

<Dialog
  open={!!rejecting}
  title="Reject this worked date?"
  confirmLabel="Reject"
  danger
  loading={!!rejecting && workedBusy === rejecting.id}
  onconfirm={() => rejecting && decideWorked(rejecting, "reject", rejectNote)}
  oncancel={() => (rejecting = null)}
>
  <Textarea label="Note to the employee" rows={2} bind:value={rejectNote} required />
</Dialog>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .tabs {
    padding: 0 var(--space-4);
  }
  .page-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .holidays-footer {
    position: sticky;
    bottom: 0;
    z-index: var(--z-sticky);
    flex-shrink: 0;
    border-top: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
  }
  .holidays-footer-inner {
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4);
  }
  .holiday-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .holiday-dates {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
    gap: var(--space-2);
  }
  .holiday-hint {
    margin: calc(var(--space-2) * -1) 0 0;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
  .request-filters {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .request-filter-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }
  .request-date-range {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }
  .worked {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3);
    border-top: 1px solid var(--color-border);
  }
  .worked:first-child {
    border-top: 0;
  }
  .worked-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-size: var(--text-xs);
  }
  .worked-main span {
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
  .worked-main .untracked {
    color: var(--color-danger-text);
  }
  .worked-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }
</style>
