<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Banner,
    Button,
    Card,
    Dialog,
    EmptyState,
    IconButton,
    ListRow,
    PageHeader,
    PageShell,
    TextField,
    toast,
  } from "../../globals/index.ts";
  import { errorText, formatBalance, formatDate, leaveGet, leaveSend } from "../../../lib/leave";
  import { payoutDocument, printDocument, rupees, type LeavePayout } from "../../../lib/payroll";

  type Props = { year: number; onback: () => void };
  let { year, onback }: Props = $props();

  const initialYear = () => year;
  let current = $state(initialYear());
  let items = $state<LeavePayout[] | null>(null);
  let today = $state("");
  let error = $state("");
  let loading = $state(false);
  let paying = $state<LeavePayout | null>(null);
  let payDate = $state("");
  let payBusy = $state(false);
  let payAllOpen = $state(false);
  let payAllBusy = $state(false);

  async function load() {
    loading = true;
    try {
      const res = await leaveGet<{ year: number; today: string; items: LeavePayout[] }>(`/api/leave/payroll/payouts?year=${current}`);
      items = res.items;
      today = res.today;
      error = "";
    } catch (err) {
      error = errorText(err);
    } finally {
      loading = false;
    }
  }
  onMount(load);

  function changeYear(delta: number) {
    current += delta;
    load();
  }

  const due = $derived((items ?? []).filter((x) => !x.frozen && x.payable));
  const dueTotal = $derived(due.reduce((n, x) => n + x.gross, 0));

  function status(x: LeavePayout) {
    if (x.frozen) return { tone: "success" as const, label: x.sent_at ? "Paid · sent" : "Paid" };
    if (x.payable) return { tone: "warning" as const, label: "Due" };
    return { tone: "neutral" as const, label: "Projected" };
  }

  function openPay(x: LeavePayout) {
    paying = x;
    payDate = today;
  }

  async function payOne() {
    if (!paying) return;
    payBusy = true;
    try {
      await leaveSend("POST", "/api/leave/payroll/payouts/pay", { user: paying.user, kind: paying.kind, year: paying.year, date: payDate });
      toast.success(`${paying.name}'s payout recorded. Print the slip to send it.`);
      paying = null;
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      payBusy = false;
    }
  }

  async function payAll() {
    payAllBusy = true;
    try {
      const res = await leaveSend<{ paid: string[]; failed: string[] }>("POST", "/api/leave/payroll/payouts/pay-due", { year: current });
      if (res.paid.length) toast.success(`Paid ${res.paid.length} payout${res.paid.length === 1 ? "" : "s"}`);
      for (const f of res.failed) toast.danger(f);
      payAllOpen = false;
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      payAllBusy = false;
    }
  }

  async function printSlip(x: LeavePayout) {
    if (!x.id) return;
    try {
      const data = await leaveGet<LeavePayout>(`/api/leave/payroll/payouts/${x.id}`);
      printDocument(payoutDocument(data));
      if (!data.sent_at) {
        await leaveSend("POST", `/api/leave/payroll/payouts/${x.id}/sent`);
        await load();
      }
    } catch (err) {
      toast.danger(errorText(err));
    }
  }
</script>

<div class="page">
  <PageHeader title="Leave payouts" {onback} constrained>
    {#snippet actions()}
      <IconButton icon="chevron-left" label="Previous year" onclick={() => changeYear(-1)} />
      <span class="year">{current}</span>
      <IconButton icon="chevron-right" label="Next year" onclick={() => changeYear(1)} />
    {/snippet}
  </PageHeader>
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      <Banner tone="info">
        Sec. 49: General and Sick days above the caps at the leave year end, and the whole balance on an employee's
        last day, paid at basic remuneration. They are paid here, never on the monthly payslip.
      </Banner>

      {#if due.length > 1}
        <Button variant="primary" block onclick={() => (payAllOpen = true)}>
          Pay all due ({due.length}) · {rupees(dueTotal)}
        </Button>
      {/if}

      <Card padding="none">
        {#if !items}
          <EmptyState size="sm" title={error ? "Couldn't load payouts" : "Loading…"} description={error || undefined} loading={!error} />
        {:else}
          {#each items as x (x.number)}
            {@const st = status(x)}
            <ListRow
              secondary={`${x.kind === "final" ? "Final" : "Year end"} · ${formatDate(x.due_date)} · ${formatBalance(x.days)} days · ${rupees(x.gross)}`}
            >
              {x.name}
              {#snippet trailing()}
                <Badge size="sm" tone={st.tone}>{st.label}</Badge>
                {#if x.frozen}
                  <Button size="sm" variant="ghost" icon="download" onclick={() => printSlip(x)}>PDF</Button>
                {:else if x.payable}
                  <Button size="sm" variant="soft" disabled={loading} onclick={() => openPay(x)}>Pay</Button>
                {/if}
              {/snippet}
            </ListRow>
          {:else}
            <EmptyState size="sm" density="compact" title={`No leave payouts in ${current}`} />
          {/each}
        {/if}
      </Card>
    </PageShell>
  </div>
</div>

<Dialog
  open={!!paying}
  title={paying ? `Pay ${paying.name}'s ${paying.kind === "final" ? "final settlement" : `year-end ${paying.year}`} payout?` : ""}
  description={paying
    ? `General ${formatBalance(paying.general)} + Sick ${formatBalance(paying.sick)} days · ${rupees(paying.amount)} less TDS ${rupees(paying.tds)} = ${rupees(paying.gross)}. Paying freezes it.`
    : ""}
  confirmLabel="Record payment"
  loading={payBusy}
  onconfirm={payOne}
  oncancel={() => (paying = null)}
>
  <TextField type="date" label="Paid on" min={paying?.due_date} max={today} bind:value={payDate} />
</Dialog>

<Dialog
  open={payAllOpen}
  title={`Pay all ${due.length} due payouts?`}
  description={`${rupees(dueTotal)} in total, dated today. Each is frozen and gets its own slip.`}
  confirmLabel="Pay all"
  loading={payAllBusy}
  onconfirm={payAll}
  oncancel={() => (payAllOpen = false)}
/>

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
  .year {
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }
</style>
