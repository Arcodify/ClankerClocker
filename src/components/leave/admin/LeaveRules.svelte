<script lang="ts">
  import { onMount } from "svelte";
  import { Badge, Button, Card, EmptyState, PageHeader, PageShell, TextField, toast } from "../../globals/index.ts";
  import { errorText, leaveGet, leaveSend, type LeaveRules } from "../../../lib/leave";

  type Props = { onback: () => void };
  let { onback }: Props = $props();

  type Group = keyof LeaveRules;
  type RulesResponse = { rules: LeaveRules; version: number; defaults: LeaveRules };

  // One card per leave type, with the Sec. 51 kind shown on each.
  const GROUPS: { id: Group; title: string; kind: string; note: string; fields: Record<string, string> }[] = [
    {
      id: "general",
      title: "General Leave",
      kind: "Facility",
      note: "Sec. 43 Home Leave. One day per 20 present days (160 accrual hours); excess over the cap is paid out at year end (Sec. 49).",
      fields: { presentDaysPerDay: "Present days per day earned", cap: "Accumulation cap (days)", noticeDays: "Days of notice" },
    },
    {
      id: "sick",
      title: "Sick Leave",
      kind: "Right",
      note: "Sec. 44. One day credited on the 1st of each month; excess over the cap is paid out at year end.",
      fields: {
        joinCutoffDay: "Joining on or before this day earns that month's credit",
        cap: "Accumulation cap (days)",
        backDays: "Days back it can start",
        aheadDays: "Days ahead it can start",
        appointmentAfterDays: "Appointment details needed beyond (days ahead)",
        plannedMaxDays: "Planned sick leave, max days",
        noteRunDays: "Doctor's note from (days in a row)",
      },
    },
    {
      id: "mourning",
      title: "Mourning Leave",
      kind: "Right / facility",
      note: "Sec. 48. Statutory cases are a right; other relations are a facility.",
      fields: {
        statutoryDays: "Statutory days",
        otherPaidDays: "Other relation: days paid without approval",
        otherMaxDays: "Other relation: max days",
        backDays: "Days back it can start",
      },
    },
    {
      id: "substitute",
      title: "Substitute Leave",
      kind: "Facility",
      note: "Sec. 42. For work on a Saturday, public holiday or office closure.",
      fields: { windowDays: "Use within (days of the work)", maxConsecutive: "Max days in a row" },
    },
    {
      id: "year",
      title: "Leave year",
      kind: "Sec. 50",
      note: "Each year on this date, General and Sick days above the caps are paid out. Keep 31 December if the employment contract uses the calendar year.",
      fields: { endMonth: "Year ends: month (1–12)", endDay: "Year ends: day" },
    },
    {
      id: "public",
      title: "Public Leave",
      kind: "Granted",
      note: "Sec. 41. Baseline used for the warning on the Holidays screen.",
      fields: { baseline: "Public holidays per year", baselineWomen: "For women" },
    },
  ];

  let values = $state<Record<string, Record<string, string>>>({});
  let version = $state(0);
  let error = $state("");
  let saving = $state(false);

  async function load() {
    try {
      const res = await leaveGet<RulesResponse>("/api/leave/config");
      version = res.version;
      const next: Record<string, Record<string, string>> = {};
      for (const g of GROUPS) {
        next[g.id] = {};
        for (const key of Object.keys(g.fields)) {
          next[g.id][key] = String((res.rules[g.id] as Record<string, number>)[key]);
        }
      }
      values = next;
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  async function save() {
    saving = true;
    try {
      const rules: Record<string, Record<string, number>> = {};
      for (const [group, fields] of Object.entries(values)) {
        rules[group] = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, Number(v)]));
      }
      const res = await leaveSend<RulesResponse>("PUT", "/api/leave/config", { rules });
      version = res.version;
      toast.success(`Leave rules saved (version ${res.version})`);
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      saving = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Leave rules" subtitle={version ? `Version ${version}` : undefined} {onback} constrained />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if !Object.keys(values).length}
        <EmptyState
          icon={error ? "alert-circle" : "sliders"}
          title={error ? "Couldn't load the rules" : "Loading…"}
          description={error || undefined}
          loading={!error}
        />
      {:else}
        {#each GROUPS as g (g.id)}
          <Card title={g.title}>
            {#snippet titleExtra()}<Badge size="sm">{g.kind}</Badge>{/snippet}
            <div class="fields">
              <p class="note">{g.note}</p>
              {#each Object.entries(g.fields) as [key, label] (key)}
                <TextField type="number" min="0" size="sm" {label} bind:value={values[g.id][key]} />
              {/each}
            </div>
          </Card>
        {/each}
        <Button variant="primary" block loading={saving} onclick={save}>Save rules</Button>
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
  .note {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
