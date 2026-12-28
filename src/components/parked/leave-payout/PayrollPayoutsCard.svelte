<script lang="ts">
  import { Badge, Button, Card, ListRow } from "../../globals/index.ts";
  import { formatDate } from "../../../lib/leave";
  import { rupees, type PayrollMonth } from "../../../lib/payroll";

  type Props = { data: PayrollMonth; onpayouts: (year: number) => void };
  let { data, onpayouts }: Props = $props();
</script>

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
      <Button size="sm" onclick={() => onpayouts(Number(data.month.slice(0, 4)))}>Leave payouts</Button>
    </div>
  </Card>
{/if}

<style>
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
</style>
