<script lang="ts">
  import { onMount } from "svelte";
  import { open } from "@tauri-apps/plugin-shell";
  import {
    Badge,
    Banner,
    Button,
    Card,
    Checkbox,
    Page,
    PropertyList,
    Textarea,
    TextField,
    toast,
  } from "../globals/index.ts";
  import DocumentPicker from "./DocumentPicker.svelte";
  import LoadState from "./LoadState.svelte";
  import { isAdmin, isStaff, settings, userId } from "../../lib/stores";
  import {
    errorText,
    formatBalance,
    formatDate,
    formatDays,
    formatRange,
    formatWeekday,
    leaveGet,
    leaveSend,
    leaveUpload,
    statusLabel,
    statusTone,
    type LeaveRequest,
  } from "../../lib/leave";
  import { fetchMe } from "../../lib/leave-me";
  import { back, go } from "../../lib/router";

  let { id }: { id: string } = $props();

  let req = $state<LeaveRequest | null>(null);
  let error = $state("");
  let note = $state("");
  let notAccepted = $state<string[]>([]);
  let rescheduling = $state(false);
  let from = $state("");
  let days = $state("1");
  let busy = $state("");
  let actionError = $state("");
  let file = $state<File | null>(null);
  let uploading = $state(false);

  async function load() {
    try {
      const found = $isStaff
        ? await leaveGet<LeaveRequest>(`/api/leave/admin/requests/${id}`)
        : (await fetchMe()).requests.find((r) => r.id === id);
      if (!found) throw new Error("Leave not found.");
      req = found;
      from = found.from;
      days = String(Math.max(1, Math.ceil(found.days)));
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  const owner = $derived(req?.user === $userId);
  const pending = $derived(req?.status === "pending");
  const approved = $derived(req?.status === "approved");
  const isRight = $derived(req?.kind === "right");
  // Managers review other people's leave, never their own.
  const reviewer = $derived($isAdmin || ($isStaff && !owner));
  const canDecide = $derived(reviewer && pending);
  const canMarkDates = $derived(canDecide && (req?.type === "sick" || req?.type === "mourning"));
  const reschedulable = $derived(req?.type === "general" || (req?.type === "mourning" && req?.basis === "other"));
  const canExtend = $derived(owner && approved && req?.type === "sick" && req.can_extend);
  const needsDocument = $derived(
    !!req && owner && req.status !== "rejected" && (req.evidence_requested || (req.document_required && !req.document_url)),
  );
  const hasActions = $derived(!!req && (reviewer ? pending || approved : owner && (pending || canExtend)));
  const paidCount = $derived(req?.allocation?.filter((a) => a.paid).reduce((n, a) => n + a.amount, 0) ?? 0);
  const unpaidCount = $derived(req?.allocation?.filter((a) => !a.paid).reduce((n, a) => n + a.amount, 0) ?? 0);

  const items = $derived.by(() => {
    if (!req) return [];
    const unit = req.type === "mourning" ? "day" : "working day";
    const out: { label: string; value: string }[] = [];
    if ($isStaff) out.push({ label: "Employee", value: req.user_name ?? "" });
    out.push({ label: "Dates", value: formatRange(req) }, { label: "Days", value: formatDays(req.days, unit) });
    if (req.skipped.length) out.push({ label: "Days off", value: `${req.skipped.map((d) => formatDate(d)).join(", ")} (not charged)` });
    if (req.worked_date) out.push({ label: "Worked date", value: formatDate(req.worked_date, true) });
    if (req.type === "mourning") {
      out.push({
        label: "Relation",
        value: `${req.relation_label}${req.religious ? " · religious mourning" : ""} · ${req.basis === "statutory" ? "statutory (13 days)" : "other"}`,
      });
    }
    if (req.reason) out.push({ label: "Reason", value: req.reason });
    if (req.appointment) out.push({ label: "Appointment", value: req.appointment });
    if (req.document_required || req.document_url) {
      out.push({ label: "Document", value: req.document_url ? "Uploaded" : "Not uploaded yet" });
    }
    out.push({ label: "Requested", value: formatDate(req.created.slice(0, 10), true) });
    if (req.balance) {
      out.push({ label: "Balances", value: `General ${formatBalance(req.balance.general)} · Sick ${formatBalance(req.balance.sick)}` });
    }
    return out;
  });

  function toggleDate(date: string, on: boolean) {
    notAccepted = on ? [...notAccepted, date] : notAccepted.filter((d) => d !== date);
  }

  async function decide(action: "approve" | "reject" | "request_evidence" | "reschedule") {
    if (!req) return;
    actionError = "";
    busy = action;
    try {
      await leaveSend("POST", `/api/leave/admin/requests/${req.id}/decide`, {
        action,
        note,
        not_accepted: action === "approve" ? notAccepted : [],
        from,
        days: Number(days),
      });
      toast.success(
        action === "request_evidence" ? "Evidence requested" : action === "reject" ? "Leave rejected" : "Leave approved",
      );
      back();
    } catch (err) {
      actionError = errorText(err);
    } finally {
      busy = "";
    }
  }

  async function upload() {
    if (!req || !file) return;
    uploading = true;
    try {
      await leaveUpload(`/api/leave/requests/${req.id}/document`, file);
      toast.success("Document uploaded");
      file = null;
      await load();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      uploading = false;
    }
  }

  // The server can't delete, revoke or move decided leave yet.
  const unavailable = (what: string) => toast.warning(`${what} isn't available yet`);

  function openDocument() {
    if (req?.document_url) open(`${$settings.pb_url.replace(/\/$/, "")}${req.document_url}`);
  }
</script>

<Page title={req?.label ?? "Leave"} subtitle={$isStaff ? req?.user_name : undefined} onback={back} footer={hasActions ? actionButtons : undefined}>
  {#if !req}
    <LoadState {error} failed="Couldn't load the request" onretry={load} />
  {:else}
    <div class="badges">
      <Badge tone={statusTone(req.status)} dot>{statusLabel(req.status)}</Badge>
      <Badge tone={isRight ? "info" : "neutral"}>{isRight ? "Right" : "Facility"}</Badge>
      {#if req.extends}<Badge>Extension</Badge>{/if}
      {#if req.evidence_requested}<Badge tone="danger">Evidence requested</Badge>{/if}
    </div>

    {#if canDecide && isRight}
      <Banner tone="info">
        {req.type === "sick" ? "Sick leave" : "Statutory mourning leave"} is a right and can't be refused. If the
        evidence isn't valid, request new evidence or mark dates as not accepted.
      </Banner>
    {/if}
    {#if req.admin_note}
      <Banner tone={req.status === "rejected" ? "danger" : "info"} title={$isStaff ? "Admin note" : "Note from your employer"}>
        {req.admin_note}
      </Banner>
    {/if}

    <Card padding="sm">
      <PropertyList {items} density="compact" />
      {#if req.document_url}
        <div class="doc"><Button size="sm" icon="external" onclick={openDocument}>Open document</Button></div>
      {/if}
    </Card>

    {#if needsDocument}
      <Card title={req.evidence_requested ? "New evidence requested" : "Doctor's note needed"} icon="alert-circle">
        <div class="stack">
          <DocumentPicker label="Document" bind:file required />
          <Button variant="primary" block loading={uploading} disabled={!file} onclick={upload}>Upload</Button>
        </div>
      </Card>
    {/if}

    {#if $isAdmin || canMarkDates}
      <Card title={$isAdmin ? "Pay allocation" : "Dates"} padding="none">
        {#if $isAdmin}
          <p class="alloc-summary">
            {formatDays(paidCount)} paid · {formatDays(unpaidCount)} unpaid{pending ? " (provisional)" : ""}
          </p>
        {/if}
        {#each req.allocation ?? [] as a (a.date)}
          <div class="alloc-row">
            <div class="alloc-head">
              <strong>{formatWeekday(a.date)}{a.amount === 0.5 ? " · half" : ""}</strong>
              {#if $isAdmin}<Badge size="sm" tone={a.paid ? "success" : "danger"}>{a.paid ? "Paid" : "Unpaid"}</Badge>{/if}
            </div>
            {#if $isAdmin}<span class="alloc-reason">{a.reason}</span>{/if}
            {#if canMarkDates}
              <Checkbox
                label="Not accepted"
                checked={notAccepted.includes(a.date)}
                onchange={(e) => toggleDate(a.date, (e.currentTarget as HTMLInputElement).checked)}
              />
            {/if}
          </div>
        {:else}
          <p class="alloc-summary">No leave dates</p>
        {/each}
      </Card>
    {/if}

    {#if canDecide}
      <Card title="Decision">
        <div class="stack">
          {#if canMarkDates && notAccepted.length}
            <p class="muted">
              {req.type === "sick"
                ? "Not-accepted sick dates are unpaid and still use the sick balance."
                : "Not-accepted mourning dates are charged to General Leave."}
            </p>
          {/if}
          {#if rescheduling}
            <div class="two">
              <TextField type="date" label="New start" bind:value={from} />
              <TextField type="number" min="1" label={req.type === "mourning" ? "Days" : "Working days"} bind:value={days} />
            </div>
          {/if}
          <Textarea
            label="Note to the employee"
            hint="Required to reject, reschedule, request evidence or mark dates not accepted."
            rows={2}
            bind:value={note}
          />
          {#if actionError}<p class="error" role="alert">{actionError}</p>{/if}
        </div>
      </Card>
    {/if}
  {/if}
</Page>

{#snippet actionButtons()}
  {#if canDecide && rescheduling}
    <Button variant="ghost" onclick={() => (rescheduling = false)}>Cancel</Button>
    <Button variant="primary" loading={busy === "reschedule"} onclick={() => decide("reschedule")}>Approve new dates</Button>
  {:else if canDecide}
    {#if isRight || req?.document_required}
      <Button loading={busy === "request_evidence"} onclick={() => decide("request_evidence")}>Request evidence</Button>
    {/if}
    {#if !isRight}
      <Button variant="danger-outline" loading={busy === "reject"} onclick={() => decide("reject")}>Reject</Button>
    {/if}
    {#if reschedulable}
      <Button onclick={() => (rescheduling = true)}>Reschedule</Button>
    {/if}
    {#if owner}
      <Button variant="danger-outline" onclick={() => unavailable("Deleting leave")}>Delete</Button>
    {/if}
    <Button variant="primary" loading={busy === "approve"} onclick={() => decide("approve")}>Approve</Button>
  {:else}
    {#if reviewer && approved}
      {#if !isRight}
        <Button variant="danger-outline" onclick={() => unavailable("Revoking leave")}>Revoke</Button>
      {/if}
      <Button onclick={() => unavailable("Rescheduling approved leave")}>Reschedule</Button>
    {/if}
    {#if owner && pending}
      <Button variant="danger-outline" onclick={() => unavailable("Deleting leave")}>Delete</Button>
      <Button onclick={() => unavailable("Rescheduling your leave")}>Reschedule</Button>
    {/if}
    {#if canExtend && req}
      {@const sick = req}
      <Button icon="plus" onclick={() => go({ name: "leaveForm", type: sick.type, extendsReq: sick })}>Extend this leave</Button>
    {/if}
  {/if}
{/snippet}

<style>
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .doc {
    margin-top: var(--space-2);
  }
  .alloc-summary {
    margin: 0;
    padding: 0 var(--space-4) var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .alloc-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-4);
    border-top: 1px solid var(--color-border);
    font-size: var(--text-xs);
  }
  .alloc-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .alloc-reason {
    color: var(--color-text-muted);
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
