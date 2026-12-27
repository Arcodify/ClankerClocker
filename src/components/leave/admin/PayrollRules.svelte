<script lang="ts">
  import { onMount } from "svelte";
  import { Button, Card, Page, TextField, toast } from "../../globals/index.ts";
  import LoadState from "../LoadState.svelte";
  import { errorText, leaveGet, leaveSend } from "../../../lib/leave";
  import type { PayrollRules } from "../../../lib/payroll";
  import { back } from "../../../lib/router";

  const RULE_LABELS: Record<keyof PayrollRules, string> = {
    workedHours: "Worked hours per day (overtime and tardiness are measured against this)",
    overtimeMultiplier: "Overtime pay (× hourly rate)",
    tdsPercent: "TDS (% of NET PAY, paid instead of SSF)",
    tardinessGraceHours: "Tardiness forgiven each month (hours)",
    paidHoursPerDay: "Paid hours per day (Hourly Rate = Daily Rate ÷ this)",
  };

  let rules = $state<Record<keyof PayrollRules, string> | null>(null);
  let error = $state("");
  let saving = $state(false);

  async function load() {
    try {
      const res = await leaveGet<{ rules: PayrollRules }>("/api/leave/payroll/config");
      rules = Object.fromEntries(
        Object.keys(RULE_LABELS).map((k) => [k, String(res.rules[k as keyof PayrollRules])]),
      ) as Record<keyof PayrollRules, string>;
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  async function save() {
    if (!rules) return;
    saving = true;
    try {
      const body = { rules: Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, Number(v)])) };
      const res = await leaveSend<{ version: number }>("PUT", "/api/leave/payroll/config", body);
      toast.success(`Payroll rules saved (version ${res.version}). Months already paid keep their rules.`);
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      saving = false;
    }
  }
</script>

<Page title="Payroll rules" onback={back}>
  {#if !rules}
    <LoadState {error} failed="Couldn't load payroll rules" onretry={load} />
  {:else}
    <Card>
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
        <Button variant="primary" block loading={saving} onclick={save}>Save payroll rules</Button>
      </div>
    </Card>
  {/if}
</Page>

<style>
  .rules {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
