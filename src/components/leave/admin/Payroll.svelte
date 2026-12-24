<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Banner,
    Button,
    Card,
    EmptyState,
    GroupHeader,
    IconButton,
    ListRow,
    PageHeader,
    PageShell,
    TextField,
    toast,
  } from "../../globals/index.ts";
  import { errorText, formatDate, formatMonth, leaveGet, leaveSend, shiftMonth } from "../../../lib/leave";
  import { payrollStatusTone, rupees, type PayrollMonth, type PayrollRules } from "../../../lib/payroll";

  type Props = {
    month: string;
    onmonth: (month: string) => void;
    onback: () => void;
    onopen: (user: string, month: string) => void;
    onpayouts: (year: number) => void;
  };
  let { month, onmonth, onback, onopen, onpayouts }: Props = $props();

  // The parent remembers the month across screens; this view owns it while open.
  const initialMonth = () => month;
  let current = $state(initialMonth());
  let data = $state<PayrollMonth | null>(null);
  let error = $state("");
  let loading = $state(false);
  let rulesCollapsed = $state(true);
  let rules = $state<Record<keyof PayrollRules, string>>({
    workedHours: "",
    overtimeMultiplier: "",
    tdsPercent: "",
    tardinessGraceHours: "",
    paidHoursPerDay: "",
  });
  let savingRules = $state(false);

  const RULE_LABELS: Record<keyof PayrollRules, string> = {
    workedHours: "Worked hours per day (overtime and tardiness are measured against this)",
    overtimeMultiplier: "Overtime pay (× hourly rate)",
    tdsPercent: "TDS (% of NET PAY, paid instead of SSF)",
    tardinessGraceHours: "Tardiness forgiven each month (hours)",
    paidHoursPerDay: "Paid hours per day (Hourly Rate = Daily Rate ÷ this)",
  };

  async function load() {
    loading = true;
    try {
      data = await leaveGet<PayrollMonth>(`/api/leave/payroll/month${current ? `?month=${current}` : ""}`);
      current = data.month;
      onmonth(data.month);
      for (const k of Object.keys(rules) as (keyof PayrollRules)[]) rules[k] = String(data.rules[k]);
      error = "";
    } catch (err) {
      error = errorText(err);
    } finally {
      loading = false;
    }
  }
  onMount(load);

  function change(delta: number) {
    current = shiftMonth(data?.month ?? current, delta);
    load();
  }

  async function saveRules() {
    savingRules = true;
    try {
      const body = { rules: Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, Number(v)])) };
      const res = await leaveSend<{ version: number }>("PUT", "/api/leave/payroll/config", body);
      toast.success(`Payroll rules saved (version ${res.version}). Months already paid keep their rules.`);
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      savingRules = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Payroll" {onback} constrained>
    {#snippet actions()}
      <IconButton icon="chevron-left" label="Previous month" onclick={() => change(-1)} />
      <span class="month">{data ? formatMonth(data.month) : ""}</span>
      <IconButton icon="chevron-right" label="Next month" onclick={() => change(1)} />
    {/snippet}
  </PageHeader>
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if !data}
        <EmptyState
          icon={error ? "alert-circle" : "layers"}
          title={error ? "Couldn't load payroll" : "Loading…"}
          description={error || undefined}
          loading={!error}
        />
      {:else}
        {#if data.missing_profiles}
          <Banner tone="warning">
            {data.missing_profiles} account{data.missing_profiles === 1 ? " has" : "s have"} no employee profile and
            {data.missing_profiles === 1 ? " is" : " are"} left out. Add them under Employees.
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
              onclick={() => onopen(r.user, data!.month)}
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

        {#if data.payouts.length}
          <Card title="Leave payouts due this month" padding="none">
            {#each data.payouts as p (p.number)}
              <ListRow secondary={`${p.kind === "final" ? "Final settlement" : "Year end"} · due ${formatDate(p.due_date)}`}>
                {p.name}
                {#snippet trailing()}
                  <span class="amount">{rupees(p.gross)}</span>
                  <Badge size="sm" tone={p.frozen ? "success" : "warning"}>{p.frozen ? "Paid" : "Due"}</Badge>
                {/snippet}
              </ListRow>
            {/each}
            <div class="footer">
              <span>Payslips and payouts: <strong>{rupees(data.totals.combined)}</strong></span>
              <Button size="sm" onclick={() => onpayouts(Number(data!.month.slice(0, 4)))}>Leave payouts</Button>
            </div>
          </Card>
        {/if}

        <Card padding="none">
          <GroupHeader label="Payroll rules" bind:collapsed={rulesCollapsed} />
          {#if !rulesCollapsed}
            <div class="rules">
              {#each Object.keys(RULE_LABELS) as k (k)}
                <TextField
                  type="number"
                  min="0"
                  step="0.5"
                  size="sm"
                  label={RULE_LABELS[k as keyof PayrollRules]}
                  bind:value={rules[k as keyof PayrollRules]}
                />
              {/each}
              <Button variant="primary" block loading={savingRules} disabled={loading} onclick={saveRules}>
                Save payroll rules
              </Button>
            </div>
          {/if}
        </Card>
      {/if}
    </PageShell>
  </div>
</div>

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
  .amount {
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    border-top: 1px solid var(--color-border);
    font-size: var(--text-xs);
  }
  .rules {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: 0 var(--space-4) var(--space-4);
  }
</style>
