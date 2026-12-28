<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Banner,
    Button,
    Card,
    EmptyState,
    ListRow,
    PageHeader,
    PageShell,
    Textarea,
    TextField,
    toast,
  } from "../../globals/index.ts";
  import { errorText, formatDate, leaveGet, leaveSend } from "../../../lib/leave";
  import {
    payrollStatusTone,
    payslipDocument,
    printDocument,
    rupees,
    type AttendanceKey,
    type PayrollEntry,
    type PayslipData,
  } from "../../../lib/payroll";

  type Props = { user: string; month: string; today: string; onback: () => void };
  let { user, month, today, onback }: Props = $props();

  const ATTENDANCE: { key: AttendanceKey; label: string }[] = [
    { key: "present", label: "Present days" },
    { key: "paid", label: "Paid leave days" },
    { key: "unpaid", label: "Unpaid leave days" },
    { key: "overtimeHours", label: "Overtime (hrs)" },
    { key: "tardinessHours", label: "Tardiness (hrs)" },
  ];
  const EXTRAS = [
    { key: "allowance", label: "Allowance" },
    { key: "bonus", label: "Bonus" },
    { key: "incentives", label: "Incentives" },
    { key: "advance", label: "Advance (deducted)" },
  ] as const;

  let entry = $state<PayrollEntry | null>(null);
  let error = $state("");
  let saving = $state(false);
  let paying = $state(false);
  let printing = $state("");
  let form = $state({
    allowance: "",
    bonus: "",
    incentives: "",
    advance: "",
    units: "",
    remarks: "",
    overrides: { present: "", paid: "", unpaid: "", overtimeHours: "", tardinessHours: "" } as Record<AttendanceKey, string>,
  });
  const initialDate = () => today;
  let payAmount = $state("");
  let payDate = $state(initialDate());

  function fill(e: PayrollEntry) {
    entry = e;
    const i = e.inputs;
    form.allowance = i.allowance ? String(i.allowance) : "";
    form.bonus = i.bonus ? String(i.bonus) : "";
    form.incentives = i.incentives ? String(i.incentives) : "";
    form.advance = i.advance ? String(i.advance) : "";
    form.units = i.units ? String(i.units) : "";
    form.remarks = i.remarks;
    for (const a of ATTENDANCE) form.overrides[a.key] = i.overrides[a.key] !== undefined ? String(i.overrides[a.key]) : "";
    payAmount = e.balance > 0 ? String(e.balance) : "";
  }

  async function load() {
    try {
      fill(await leaveGet<PayrollEntry>(`/api/leave/payroll/entry?user=${user}&month=${month}`));
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  async function save() {
    saving = true;
    try {
      const overrides: Partial<Record<AttendanceKey, number>> = {};
      for (const a of ATTENDANCE) if (form.overrides[a.key] !== "") overrides[a.key] = Number(form.overrides[a.key]);
      fill(
        await leaveSend<PayrollEntry>("PUT", "/api/leave/payroll/entry", {
          user,
          month,
          inputs: {
            allowance: Number(form.allowance) || 0,
            bonus: Number(form.bonus) || 0,
            incentives: Number(form.incentives) || 0,
            advance: Number(form.advance) || 0,
            units: Number(form.units) || 0,
            remarks: form.remarks,
            overrides,
          },
        }),
      );
      toast.success("Payslip updated");
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      saving = false;
    }
  }

  async function pay() {
    paying = true;
    try {
      fill(await leaveSend<PayrollEntry>("POST", "/api/leave/payroll/entry/pay", { user, month, amount: Number(payAmount), date: payDate }));
      toast.success("Payment recorded. Print the payslip to send it.");
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      paying = false;
    }
  }

  async function printPayslip(id: string) {
    printing = id;
    try {
      const data = await leaveGet<PayslipData>(`/api/leave/payroll/payments/${id}`);
      printDocument(payslipDocument(data));
      if (!data.sent_at) {
        await leaveSend("POST", `/api/leave/payroll/payments/${id}/sent`);
        await load();
      }
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      printing = "";
    }
  }

  const c = $derived(entry?.calc);
  const earnings = $derived(
    c
      ? [
          { label: c.freelancer ? `Salary (${c.units} ${c.rateBasis}s × ${rupees(c.rate ?? 0)})` : "Salary", value: c.salary },
          c.prevMonth ? { label: "Prev Month", value: c.prevMonth } : null,
          { label: "Allowance", value: c.allowance },
          { label: "Bonus", value: c.bonus },
          { label: "Incentives", value: c.incentives },
          c.freelancer ? null : { label: `Overtime (${c.used.overtimeHours} h)`, value: c.overtimeAmount },
        ].filter((x): x is { label: string; value: number } => !!x)
      : [],
  );
  const deductions = $derived(
    c
      ? [
          c.freelancer ? null : { label: `Unpaid leaves (${c.used.unpaid} days)`, value: c.unpaidAmount },
          c.adjustmentAmount ? { label: `Leave adjustment (${c.adjustmentDays} days)`, value: c.adjustmentAmount } : null,
          c.freelancer ? null : { label: `Tardiness (${c.used.tardinessHours} h)`, value: c.tardinessAmount },
          { label: "Advance", value: c.advance },
        ].filter((x): x is { label: string; value: number } => !!x)
      : [],
  );
</script>

<div class="page">
  <PageHeader
    title={entry ? `${entry.employee.name} · ${entry.month_label}` : "Payslip"}
    subtitle={entry ? `${entry.employee.employment_type}${entry.employee.designation ? ` · ${entry.employee.designation}` : ""}` : undefined}
    {onback}
    constrained
  />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if !entry || !c}
        <EmptyState
          icon={error ? "alert-circle" : "layers"}
          title={error ? "Couldn't load the payslip" : "Loading…"}
          description={error || undefined}
          loading={!error}
        />
      {:else}
        <div class="badges">
          <Badge tone={payrollStatusTone(entry.status)} dot>{entry.status}</Badge>
          {#if c.check || c.freelancer}<Badge tone="success">Check passes</Badge>{:else}<Badge tone="danger">Check fails</Badge>{/if}
        </div>

        {#if entry.frozen}
          <Banner tone="info" title="Frozen">
            The first payment froze this month on {formatDate(entry.frozen_at.slice(0, 10), true)}. It is never
            recalculated; corrections go on {entry.next_month_label}.
          </Banner>
        {/if}

        <Card title={c.freelancer ? "Work" : "Attendance"}>
          {#if c.freelancer}
            <div class="stack">
              <TextField
                type="number"
                min="0"
                step="0.5"
                label={c.rateBasis === "day" ? "Days worked" : "Hours worked"}
                hint={`${rupees(c.rate ?? 0)} per ${c.rateBasis}`}
                bind:value={form.units}
                disabled={entry.frozen}
              />
            </div>
          {:else}
            <div class="grid">
              {#each ATTENDANCE as a (a.key)}
                <TextField
                  type="number"
                  min="0"
                  step="0.5"
                  size="sm"
                  label={a.label}
                  placeholder={String(c.system[a.key])}
                  hint={form.overrides[a.key] !== "" ? `System: ${c.system[a.key]}` : "From tracked time"}
                  bind:value={form.overrides[a.key]}
                  disabled={entry.frozen}
                />
              {/each}
            </div>
            <p class="muted">
              Leave a field empty to use the system value. Check: {c.checkTotal} of {c.daysInMonth} days
              (present + leave + pending {c.pending} + days off {c.off}{c.notEmployed ? ` + not employed ${c.notEmployed}` : ""}).
            </p>
          {/if}
        </Card>

        <Card title="Extras">
          <div class="stack">
            <div class="grid">
              {#each EXTRAS as x (x.key)}
                <TextField type="number" min="0" size="sm" label={x.label} bind:value={form[x.key]} disabled={entry.frozen} />
              {/each}
            </div>
            <Textarea label="Remarks (printed on the payslip)" rows={2} bind:value={form.remarks} disabled={entry.frozen} />
            {#if !entry.frozen}
              <Button variant="primary" block loading={saving} onclick={save}>Update calculation</Button>
            {/if}
          </div>
        </Card>

        <Card title="Calculation" padding="none">
          <div class="calc">
            {#each earnings as row (row.label)}
              <div class="row"><span>{row.label}</span><span>{rupees(row.value)}</span></div>
            {/each}
            <div class="row total"><span>Total earnings</span><span>{rupees(c.totalEarnings)}</span></div>
            {#each deductions as row (row.label)}
              <div class="row"><span>{row.label}</span><span>{rupees(row.value)}</span></div>
            {/each}
            <div class="row total"><span>Total deductions</span><span>{rupees(c.totalDeductions)}</span></div>
            <div class="row"><span>NET PAY</span><span>{rupees(c.netPay)}</span></div>
            <div class="row"><span>TDS</span><span>{rupees(c.tds)}</span></div>
            <div class="row grand"><span>Gross Payment</span><span>{rupees(c.grossPayment)}</span></div>
            <p class="words">{c.grossPayWords}</p>
          </div>
        </Card>

        {#if c.notes.length}
          <Card title="System notes">
            <ul class="notes">
              {#each c.notes as n, i (i)}<li>{n}</li>{/each}
            </ul>
          </Card>
        {/if}

        <Card title="Payments" padding="none">
          {#each entry.payments as p (p.id)}
            <ListRow secondary={`${formatDate(p.paid_on, true)} · ${rupees(p.amount)}${p.sent_at ? "" : " · not sent"}`}>
              #{p.n}
              {#snippet trailing()}
                <Button size="sm" variant="ghost" icon="download" loading={printing === p.id} onclick={() => printPayslip(p.id)}>
                  PDF
                </Button>
              {/snippet}
            </ListRow>
          {:else}
            <p class="empty">No payments yet. The first payment freezes this month.</p>
          {/each}
          <div class="pay">
            {#if entry.carried_into}
              <p class="muted">The balance was carried into {entry.next_month_label} as Prev Month. Pay it there.</p>
            {:else if entry.balance > 0}
              <div class="grid">
                <TextField type="number" min="0" size="sm" label="Amount" hint={`Balance ${rupees(entry.balance)}`} bind:value={payAmount} />
                <TextField type="date" size="sm" label="Paid on" max={today} bind:value={payDate} />
              </div>
              <Button variant="primary" block loading={paying} disabled={!entry.can_pay} onclick={pay}>Record payment</Button>
              {#if !entry.can_pay}
                <p class="muted">Payment is blocked until the Check passes and NET PAY isn't negative.</p>
              {/if}
            {:else}
              <p class="muted">Paid in full.</p>
            {/if}
          </div>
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
  .badges {
    display: flex;
    gap: var(--space-2);
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .muted,
  .empty {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .muted {
    margin-top: var(--space-2);
  }
  .empty {
    padding: 0 var(--space-4) var(--space-2);
  }
  .calc {
    display: flex;
    flex-direction: column;
    padding: 0 var(--space-4) var(--space-3);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-1) 0;
  }
  .row span:first-child {
    color: var(--color-text-muted);
  }
  .row.total {
    border-top: 1px solid var(--color-border);
    margin-bottom: var(--space-2);
    font-weight: var(--font-weight-semibold);
  }
  .row.total span:first-child,
  .row.grand span:first-child {
    color: var(--color-text);
  }
  .row.grand {
    border-top: 1px solid var(--color-border-strong);
    font-size: var(--text-base);
    font-weight: var(--font-weight-bold);
  }
  .words {
    margin: 0;
    font-style: italic;
    color: var(--color-text-muted);
  }
  .notes {
    margin: 0;
    padding-left: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .pay {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    border-top: 1px solid var(--color-border);
  }
</style>
