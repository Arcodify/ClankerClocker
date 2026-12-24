<script lang="ts">
  import { onMount } from "svelte";
  import { open } from "@tauri-apps/plugin-shell";
  import {
    Badge,
    Banner,
    Button,
    Card,
    Checkbox,
    EmptyState,
    PageHeader,
    PageShell,
    PropertyList,
    Textarea,
    TextField,
    toast,
  } from "../../globals/index.ts";
  import { settings } from "../../../lib/stores";
  import {
    errorText,
    formatBalance,
    formatDate,
    formatDays,
    formatRange,
    formatWeekday,
    leaveGet,
    leaveSend,
    statusLabel,
    statusTone,
    type LeaveRequest,
  } from "../../../lib/leave";

  type Props = { id: string; onback: () => void; ondone: () => void };
  let { id, onback, ondone }: Props = $props();

  let req = $state<LeaveRequest | null>(null);
  let error = $state("");
  let note = $state("");
  let notAccepted = $state<string[]>([]);
  let rescheduling = $state(false);
  let from = $state("");
  let days = $state("1");
  let busy = $state("");
  let actionError = $state("");

  async function load() {
    try {
      req = await leaveGet<LeaveRequest>(`/api/leave/admin/requests/${id}`);
      from = req.from;
      days = String(Math.max(1, Math.ceil(req.days)));
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  const pending = $derived(req?.status === "pending");
  const isRight = $derived(req?.kind === "right");
  const canMarkDates = $derived(pending && (req?.type === "sick" || req?.type === "mourning"));
  const canReschedule = $derived(
    pending && (req?.type === "general" || (req?.type === "mourning" && req?.basis === "other")),
  );
  const paidCount = $derived(req?.allocation?.filter((a) => a.paid).reduce((n, a) => n + a.amount, 0) ?? 0);
  const unpaidCount = $derived(req?.allocation?.filter((a) => !a.paid).reduce((n, a) => n + a.amount, 0) ?? 0);

  const items = $derived.by(() => {
    if (!req) return [];
    const unit = req.type === "mourning" ? "day" : "working day";
    const out: { label: string; value: string }[] = [
      { label: "Employee", value: req.user_name ?? "" },
      { label: "Dates", value: formatRange(req) },
      { label: "Days", value: formatDays(req.days, unit) },
    ];
    if (req.skipped.length) out.push({ label: "Days off", value: req.skipped.map((d) => formatDate(d)).join(", ") });
    if (req.worked_date) out.push({ label: "Worked date", value: formatDate(req.worked_date, true) });
    if (req.type === "mourning") {
      out.push({
        label: "Relation",
        value: `${req.relation_label}${req.religious ? " · religion requires mourning" : ""} · ${req.basis === "statutory" ? "statutory (13 days)" : "other"}`,
      });
    }
    if (req.reason) out.push({ label: "Employee note", value: req.reason });
    if (req.appointment) out.push({ label: "Appointment", value: req.appointment });
    if (req.document_required || req.document_url) {
      out.push({ label: "Document", value: req.document_url ? "Uploaded" : "Required, not uploaded yet" });
    }
    if (req.admin_note) out.push({ label: "Admin note", value: req.admin_note });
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
      ondone();
    } catch (err) {
      actionError = errorText(err);
    } finally {
      busy = "";
    }
  }

  function openDocument() {
    if (req?.document_url) open(`${$settings.pb_url.replace(/\/$/, "")}${req.document_url}`);
  }
</script>

<div class="page">
  <PageHeader title={req ? `${req.user_name} · ${req.label}` : "Leave request"} {onback} constrained />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if !req}
        <EmptyState
          icon={error ? "alert-circle" : "calendar"}
          title={error ? "Couldn't load the request" : "Loading…"}
          description={error || undefined}
          loading={!error}
        />
      {:else}
        <div class="badges">
          <Badge tone={statusTone(req.status)} dot>{statusLabel(req.status)}</Badge>
          <Badge tone={isRight ? "info" : "neutral"}>{isRight ? "Right" : "Facility"}</Badge>
          {#if req.extends}<Badge>Extension</Badge>{/if}
          {#if req.evidence_requested}<Badge tone="danger">Evidence requested</Badge>{/if}
        </div>

        {#if pending && isRight}
          <Banner tone="info">
            {req.type === "sick" ? "Sick leave" : "Statutory mourning leave"} is a right and can't be refused. If the
            evidence isn't valid, request new evidence or mark dates as not accepted.
          </Banner>
        {/if}

        <Card padding="sm">
          <PropertyList items={items} density="compact" />
          {#if req.document_url}
            <div class="doc"><Button size="sm" icon="external" onclick={openDocument}>Open document</Button></div>
          {/if}
        </Card>

        <Card title="Pay allocation" padding="none">
          <p class="alloc-summary">
            {formatDays(paidCount)} paid · {formatDays(unpaidCount)} unpaid{pending ? " (provisional)" : ""}
          </p>
          {#each req.allocation ?? [] as a (a.date)}
            <div class="alloc-row">
              <div class="alloc-head">
                <strong>{formatWeekday(a.date)}{a.amount === 0.5 ? " · half" : ""}</strong>
                <Badge size="sm" tone={a.paid ? "success" : "danger"}>{a.paid ? "Paid" : "Unpaid"}</Badge>
              </div>
              <span class="alloc-reason">{a.reason}</span>
              {#if canMarkDates}
                <Checkbox
                  label="Not accepted"
                  checked={notAccepted.includes(a.date)}
                  onchange={(e) => toggleDate(a.date, (e.currentTarget as HTMLInputElement).checked)}
                />
              {/if}
            </div>
          {:else}
            <EmptyState size="sm" density="compact" title="No leave dates" />
          {/each}
        </Card>

        {#if pending}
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
              <div class="buttons">
                {#if rescheduling}
                  <Button variant="ghost" onclick={() => (rescheduling = false)}>Cancel</Button>
                  <Button variant="primary" loading={busy === "reschedule"} onclick={() => decide("reschedule")}>
                    Approve new dates
                  </Button>
                {:else}
                  {#if isRight || req.document_required}
                    <Button loading={busy === "request_evidence"} onclick={() => decide("request_evidence")}>
                      Request evidence
                    </Button>
                  {/if}
                  {#if !isRight}
                    <Button variant="danger-outline" loading={busy === "reject"} onclick={() => decide("reject")}>
                      Reject
                    </Button>
                  {/if}
                  {#if canReschedule}
                    <Button onclick={() => (rescheduling = true)}>Reschedule</Button>
                  {/if}
                  <Button variant="primary" loading={busy === "approve"} onclick={() => decide("approve")}>
                    Approve
                  </Button>
                {/if}
              </div>
            </div>
          </Card>
        {/if}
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
  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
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
