<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Banner,
    Button,
    Card,
    Checkbox,
    Dialog,
    EmptyState,
    IconButton,
    ListRow,
    PageHeader,
    PageShell,
    SegmentedControl,
    Select,
    TextField,
    toast,
  } from "../../globals/index.ts";
  import { errorText, formatDate, leaveGet, leaveSend, type Holiday, type HolidayYear } from "../../../lib/leave";

  type Props = { today: string; onback: () => void };
  let { today, onback }: Props = $props();

  // Props seed the form once; later changes to `today` don't reset it.
  const initial = () => ({ year: Number(today.slice(0, 4)), date: today });

  let year = $state(initial().year);
  let data = $state<HolidayYear | null>(null);
  let error = $state("");
  let loading = $state(false);

  let start = $state(initial().date);
  let days = $state("1");
  let name = $state("");
  let kind = $state<"public" | "closure">("public");
  let recurring = $state(false);
  let womenOnly = $state(false);
  // UI only: holidays have no religion on the server yet, so these aren't sent.
  let religionBased = $state(false);
  let religion = $state("");
  let saving = $state(false);
  let formError = $state("");
  let removing = $state<Holiday | null>(null);
  let removeBusy = $state(false);

  async function load() {
    loading = true;
    try {
      data = await leaveGet<HolidayYear>(`/api/leave/holidays?year=${year}`);
      error = "";
    } catch (err) {
      error = errorText(err);
    } finally {
      loading = false;
    }
  }
  onMount(load);

  function changeYear(delta: number) {
    year += delta;
    load();
  }

  async function add() {
    formError = "";
    saving = true;
    try {
      await leaveSend("POST", "/api/leave/holidays", {
        start,
        days: Number(days),
        name,
        kind,
        recurring,
        women_only: kind === "public" && womenOnly,
      });
      toast.success(`${kind === "public" ? "Public holiday" : "Office closure"} added`);
      name = "";
      days = "1";
      recurring = false;
      womenOnly = false;
      religionBased = false;
      religion = "";
      if (Number(start.slice(0, 4)) !== year) year = Number(start.slice(0, 4));
      await load();
    } catch (err) {
      formError = errorText(err);
    } finally {
      saving = false;
    }
  }

  async function remove() {
    if (!removing) return;
    removeBusy = true;
    try {
      await leaveSend("DELETE", `/api/leave/holidays/${removing.id}`);
      toast.success("Removed");
      removing = null;
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      removeBusy = false;
    }
  }

  function datesLabel(h: Holiday) {
    const d = h.dates;
    return d.length === 1 ? formatDate(d[0]) : `${formatDate(d[0])} – ${formatDate(d[d.length - 1])}`;
  }

  const kindOptions = [
    { value: "public" as const, label: "Public holiday" },
    { value: "closure" as const, label: "Office closure" },
  ];
  const religionOptions = [
    { value: "", label: "Select religion" },
    { value: "hindu", label: "Hinduism" },
    { value: "buddhist", label: "Buddhism" },
    { value: "christian", label: "Christianity" },
    { value: "muslim", label: "Islam" },
    { value: "kirat", label: "Kirat" },
    { value: "other", label: "Other" },
  ];
</script>

<div class="page">
  <PageHeader title="Holidays" {onback} constrained>
    {#snippet actions()}
      <IconButton icon="chevron-left" label="Previous year" onclick={() => changeYear(-1)} />
      <span class="year">{year}</span>
      <IconButton icon="chevron-right" label="Next year" onclick={() => changeYear(1)} />
    {/snippet}
  </PageHeader>
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if data && (data.public_days < data.baseline || data.women_days < data.baseline_women)}
        <Banner tone="warning" title="Below the Sec. 41 baseline">
          {year} has {data.public_days} public holidays ({data.women_days} for women). The Act sets at least
          {data.baseline} ({data.baseline_women} for women). Check it against the government's list.
        </Banner>
      {/if}

      <Card title={`${year} days off`} padding="none">
        {#if !data}
          <EmptyState
            size="sm"
            title={error ? "Couldn't load holidays" : "Loading…"}
            description={error || undefined}
            loading={!error}
          />
        {:else if data.items.length}
          {#each data.items as h (h.id)}
            <ListRow
              secondary={[datesLabel(h), h.kind === "closure" ? "closure" : "", h.women_only ? "women" : "", h.recurring ? "yearly" : ""]
                .filter(Boolean)
                .join(" · ")}
            >
              {h.name}
              {#snippet trailing()}
                {#if h.statutory}<Badge size="sm" tone="info">Statutory</Badge>{/if}
                {#if !h.statutory}
                  <IconButton icon="x" size="sm" label={`Remove ${h.name}`} onclick={() => (removing = h)} />
                {/if}
              {/snippet}
            </ListRow>
          {/each}
        {:else}
          <EmptyState size="sm" density="compact" title="No holidays this year" />
        {/if}
        <p class="note">Saturdays are always the weekly day off and aren't listed.</p>
      </Card>

      <Card title="Add a day off">
        <div class="stack">
          <SegmentedControl label="Kind" options={kindOptions} bind:value={kind} block size="sm" />
          <TextField label="Name" bind:value={name} placeholder={kind === "public" ? "Dashain" : "Year-end closure"} />
          <div class="two">
            <TextField type="date" label="Start" bind:value={start} />
            <TextField type="number" min="1" max="60" label="Days" bind:value={days} />
          </div>
          <Checkbox label="Repeats every year on the same date" bind:checked={recurring} />
          {#if kind === "public"}
            <Checkbox label="Women only" bind:checked={womenOnly} />
            <Checkbox label="Religion based" description="Limit this holiday to a specific religion." bind:checked={religionBased} />
            {#if religionBased}
              <Select label="Religion" options={religionOptions} bind:value={religion} />
            {/if}
          {/if}
          {#if formError}<p class="error" role="alert">{formError}</p>{/if}
          <Button variant="primary" block loading={saving} disabled={loading} onclick={add}>Add</Button>
        </div>
      </Card>
    </PageShell>
  </div>
</div>

<Dialog
  open={!!removing}
  title={`Remove ${removing?.name ?? ""}?`}
  description={removing?.recurring ? "It is removed from every year." : "Leave on these dates is recalculated."}
  confirmLabel="Remove"
  danger
  loading={removeBusy}
  onconfirm={remove}
  oncancel={() => (removing = null)}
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
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .note {
    margin: 0;
    padding: var(--space-2) var(--space-4) var(--space-3);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .error {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-danger-text);
  }
</style>
