<script lang="ts">
  import { onMount } from "svelte";
  import { Badge, Button, Card, Dialog, EmptyState, Page, Textarea, toast } from "../../globals/index.ts";
  import LoadState from "../LoadState.svelte";
  import { isAdmin, userId } from "../../../lib/stores";
  import {
    errorText,
    formatDate,
    formatDays,
    formatHours,
    formatWeekday,
    leaveGet,
    leaveSend,
    statusLabel,
    statusTone,
    type AdminOverview,
    type EmployeeDetail,
    type WorkedDate,
  } from "../../../lib/leave";
  import { back } from "../../../lib/router";

  /** Without `user`: everyone's pending worked dates. With it: all of theirs. */
  let { user }: { user?: string } = $props();

  let worked = $state<WorkedDate[] | null>(null);
  let subtitle = $state<string | undefined>(undefined);
  let error = $state("");
  let busy = $state("");
  let confirming = $state<{ item: WorkedDate; action: "reject" | "revoke" } | null>(null);
  let note = $state("");

  async function load() {
    try {
      if (user) {
        const detail = await leaveGet<EmployeeDetail>(`/api/leave/admin/employees/${user}`);
        subtitle = detail.name;
        worked = detail.worked;
      } else worked = (await leaveGet<AdminOverview>("/api/leave/admin/overview")).worked;
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  async function decide(w: WorkedDate, action: "approve" | "reject" | "revoke", text = "") {
    busy = w.id;
    try {
      await leaveSend("POST", `/api/leave/admin/worked/${w.id}/decide`, { action, note: text });
      toast.success(`Worked date ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "revoked"}`);
      confirming = null;
      note = "";
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      busy = "";
    }
  }
</script>

<Page title="Substitute worked dates" {subtitle} onback={back}>
  {#if !worked}
    <LoadState {error} failed="Couldn't load worked dates" onretry={load} />
  {:else}
    <Card padding="none">
      {#each worked as w (w.id)}
        <div class="worked">
          <div class="worked-main">
            <strong>{w.user_name ? `${w.user_name} · ` : ""}{formatWeekday(w.worked_date)}</strong>
            <span>{[w.day_off, w.note].filter(Boolean).join(" · ")}</span>
            {#if w.tracked_seconds}
              <span>{formatHours(w.tracked_seconds)} tracked that day</span>
            {:else}
              <span class="untracked">No tracked time that day</span>
            {/if}
            <span>
              {w.status === "approved" ? `Use by ${formatDate(w.deadline)}, ${formatDays(w.remaining)} left` : `Expires ${formatDate(w.deadline)}`}
            </span>
          </div>
          <div class="worked-actions">
            {#if !$isAdmin && w.user === $userId}
              <Badge size="sm" tone={statusTone(w.status)}>{statusLabel(w.status)}</Badge>
            {:else if w.status === "pending"}
              <Button size="sm" variant="ghost" disabled={busy === w.id} onclick={() => (confirming = { item: w, action: "reject" })}>
                Reject
              </Button>
              <Button size="sm" variant="primary" loading={busy === w.id} onclick={() => decide(w, "approve")}>Approve</Button>
            {:else}
              <Badge size="sm" tone={statusTone(w.status)}>{statusLabel(w.status)}</Badge>
              {#if w.revocable}
                <Button size="sm" variant="ghost" onclick={() => (confirming = { item: w, action: "revoke" })}>Revoke</Button>
              {/if}
            {/if}
          </div>
        </div>
      {:else}
        <EmptyState size="sm" density="compact" title={user ? "No worked dates" : "No worked dates to validate"} />
      {/each}
    </Card>
  {/if}
</Page>

<Dialog
  open={!!confirming}
  title={confirming?.action === "revoke" ? "Revoke this worked date?" : "Reject this worked date?"}
  description={confirming?.action === "revoke" ? "The employee loses this day of Substitute Leave." : undefined}
  confirmLabel={confirming?.action === "revoke" ? "Revoke" : "Reject"}
  danger
  loading={!!confirming && busy === confirming.item.id}
  onconfirm={() => confirming && decide(confirming.item, confirming.action, note)}
  oncancel={() => (confirming = null)}
>
  <Textarea label="Note to the employee" rows={2} bind:value={note} required />
</Dialog>

<style>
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
    align-items: center;
    gap: var(--space-2);
  }
</style>
