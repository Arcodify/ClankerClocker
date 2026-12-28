<script lang="ts">
  import { onMount } from "svelte";
  import { Badge, Banner, Card, EmptyState, IconButton, LinkButton, ListRow, Page } from "../../globals/index.ts";
  import LoadState from "../LoadState.svelte";
  import { errorText, formatMonth, leaveGet, shiftMonth } from "../../../lib/leave";
  import { payrollStatusTone, rupees, type PayrollMonth } from "../../../lib/payroll";
  import { back, go, keep, type Route } from "../../../lib/router";

  let { route }: { route: Extract<Route, { name: "payroll" }> } = $props();

  const initialMonth = () => route.month ?? "";
  let current = $state(initialMonth());
  let data = $state<PayrollMonth | null>(null);
  let error = $state("");

  async function load() {
    try {
      data = await leaveGet<PayrollMonth>(`/api/leave/payroll/month${current ? `?month=${current}` : ""}`);
      current = data.month;
      keep(route, { month: data.month });
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  function change(delta: number) {
    current = shiftMonth(data?.month ?? current, delta);
    load();
  }
</script>

<Page title="Payroll" onback={back}>
  {#snippet actions()}
    <IconButton icon="chevron-left" label="Previous month" onclick={() => change(-1)} />
    <span class="month">{data ? formatMonth(data.month) : ""}</span>
    <IconButton icon="chevron-right" label="Next month" onclick={() => change(1)} />
  {/snippet}

  {#if !data}
    <LoadState {error} failed="Couldn't load payroll" onretry={load} />
  {:else}
    {#if data.missing_profiles}
      <Banner tone="warning">
        {data.missing_profiles} account{data.missing_profiles === 1 ? " has" : "s have"} no employee profile and
        {data.missing_profiles === 1 ? " is" : " are"} left out. Add them from
        <LinkButton onclick={() => go({ name: "team" })}>Team</LinkButton>.
      </Banner>
    {/if}

    <Card title="Payslips">
      <div class="totals">
        <div><span>Gross due</span><strong>{rupees(data.totals.gross)}</strong></div>
        <div><span>Paid</span><strong>{rupees(data.totals.paid)}</strong></div>
        <div><span>Balance</span><strong>{rupees(data.totals.balance)}</strong></div>
      </div>
    </Card>

    <Card padding="none">
      {#each data.rows as r (r.user)}
        <ListRow
          secondary={r.paid && r.balance > 0 ? `${rupees(r.balance)} left` : rupees(r.gross)}
          onclick={() => go({ name: "payslip", user: r.user, month: data!.month, today: data!.today })}
        >
          {r.name}
          {#snippet trailing()}
            {#if r.unsent}<Badge size="sm" tone="warning" title="Payslips not sent">{r.unsent} unsent</Badge>{/if}
            <Badge size="sm" tone={payrollStatusTone(r.status)}>{r.status}</Badge>
          {/snippet}
        </ListRow>
      {:else}
        <EmptyState size="sm" density="compact" title="Nobody employed this month" />
      {/each}
    </Card>
  {/if}
</Page>

<style>
  .month {
    font-size: var(--text-sm-up);
    font-weight: var(--font-weight-semibold);
    white-space: nowrap;
  }
  .totals {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  .totals div {
    display: flex;
    justify-content: space-between;
  }
  .totals span {
    color: var(--color-text-muted);
  }
</style>
