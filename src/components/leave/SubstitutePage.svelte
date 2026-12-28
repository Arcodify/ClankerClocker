<script lang="ts">
  import {
    Badge,
    Button,
    Card,
    EmptyState,
    IconButton,
    ListRow,
    PageHeader,
    PageShell,
    Textarea,
    TextField,
    toast,
  } from "../globals/index.ts";
  import {
    errorText,
    formatDate,
    leaveSend,
    statusLabel,
    statusTone,
    type LeaveMe,
    type WorkedDate,
  } from "../../lib/leave";

  type Props = {
    me: LeaveMe;
    onback: () => void;
    onuse: (entitlement: WorkedDate) => void;
    onchanged: () => void;
  };
  let { me, onback, onuse, onchanged }: Props = $props();

  // Latest Saturday on or before today: the usual worked day off.
  function lastSaturday() {
    const d = new Date(`${me.today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 1) % 7));
    return d.toISOString().slice(0, 10);
  }

  let dates = $state<string[]>([lastSaturday()]);
  let note = $state("");
  let saving = $state(false);
  let error = $state("");

  const worked = $derived(me.worked.slice().sort((a, b) => (a.worked_date < b.worked_date ? 1 : -1)));

  function secondary(w: WorkedDate) {
    if (w.usable) return `${w.remaining === 0.5 ? "Half day" : "1 day"} left · use by ${formatDate(w.deadline)}`;
    if (w.status === "approved" && w.remaining === 0) return "Used";
    if (w.status === "approved") return `Expired ${formatDate(w.deadline)}`;
    if (w.status === "pending") return `Waiting for review · expires ${formatDate(w.deadline)}`;
    return w.admin_note || statusLabel(w.status);
  }

  async function submit() {
    error = "";
    if (!note.trim()) {
      error = "Add a note explaining the work.";
      return;
    }
    saving = true;
    try {
      await leaveSend("POST", "/api/leave/worked", { dates, note });
      toast.success("Worked dates sent for review");
      dates = [lastSaturday()];
      note = "";
      onchanged();
    } catch (err) {
      error = errorText(err);
    } finally {
      saving = false;
    }
  }
</script>

<div class="page">
  <PageHeader title="Substitute Leave" {onback} constrained />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      <Card title="Your worked days off" padding="none">
        {#if worked.length}
          {#each worked as w (w.id)}
            <ListRow secondary={secondary(w)}>
              {formatDate(w.worked_date, true)}
              {#snippet trailing()}
                {#if w.usable}
                  <Button size="sm" variant="soft" onclick={() => onuse(w)}>Use</Button>
                {:else}
                  <Badge size="sm" tone={statusTone(w.status)}>{statusLabel(w.status)}</Badge>
                {/if}
              {/snippet}
            </ListRow>
          {/each}
        {:else}
          <EmptyState
            size="sm"
            icon="calendar"
            title="No worked days yet"
            description="Worked on a Saturday, public holiday or office closure? Claim it below."
          />
        {/if}
      </Card>

      <Card title="Claim worked days">
        <div class="stack">
          <p class="muted">
            Each approved day gives one day of Substitute Leave, to use within
            {me.rules.substitute.windowDays} days of the work.
          </p>
          {#each dates as _, i (i)}
            <div class="date-row">
              <div class="grow">
                <TextField type="date" label={`Worked date ${i + 1}`} max={me.today} bind:value={dates[i]} />
              </div>
              {#if dates.length > 1}
                <IconButton
                  icon="x"
                  label={`Remove worked date ${i + 1}`}
                  size="sm"
                  onclick={() => (dates = dates.filter((__, j) => j !== i))}
                />
              {/if}
            </div>
          {/each}
          <Button size="sm" variant="ghost" icon="plus" onclick={() => (dates = [...dates, me.today])}>
            Add another date
          </Button>
          <Textarea label="What did you work on?" rows={2} bind:value={note} required />
          {#if error}<p class="error" role="alert">{error}</p>{/if}
          <Button variant="primary" block loading={saving} onclick={submit}>Send for review</Button>
        </div>
      </Card>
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
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .date-row {
    display: flex;
    align-items: flex-end;
    gap: var(--space-2);
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .muted {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .error {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-danger-text);
  }
</style>
