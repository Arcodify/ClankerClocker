<script lang="ts">
  import {
    Banner,
    Button,
    Card,
    Checkbox,
    PageHeader,
    PageShell,
    SegmentedControl,
    Select,
    Textarea,
    TextField,
    toast,
  } from "../globals/index.ts";
  import DocumentPicker from "./DocumentPicker.svelte";
  import {
    addDays,
    errorText,
    formatDate,
    formatDays,
    leaveSend,
    leaveUpload,
    type Half,
    type LeaveMe,
    type LeaveRequest,
    type LeaveType,
    type Preview,
    type WorkedDate,
  } from "../../lib/leave";

  type Props = {
    type: LeaveType;
    me: LeaveMe;
    extendsReq?: LeaveRequest | null;
    entitlement?: WorkedDate | null;
    onback: () => void;
    ondone: () => void;
  };
  let { type, me, extendsReq = null, entitlement = null, onback, ondone }: Props = $props();

  const LABELS: Record<LeaveType, string> = {
    general: "General Leave",
    sick: "Sick Leave",
    mourning: "Mourning Leave",
    substitute: "Substitute Leave",
  };

  function initialFrom() {
    if (type === "general") return addDays(me.today, me.rules.general.noticeDays);
    if (type === "substitute" && entitlement) return addDays(entitlement.worked_date, 1) > me.today ? addDays(entitlement.worked_date, 1) : me.today;
    return me.today;
  }

  let from = $state(initialFrom());
  let days = $state("1");
  let half = $state<Half>("");
  let reason = $state("");
  let appointment = $state("");
  let relation = $state("spouse");
  let religious = $state(false);
  let file = $state<File | null>(null);
  let submitting = $state(false);
  let submitError = $state("");
  let preview = $state<Preview | null>(null);
  let previewError = $state("");

  const isExtension = $derived(!!extendsReq);
  const canHalf = $derived(type !== "mourning");
  const aheadDays = $derived(Math.round((Date.parse(from) - Date.parse(me.today)) / 86400000));
  const plannedSick = $derived(type === "sick" && !isExtension && aheadDays > me.rules.sick.appointmentAfterDays);
  const mourningBasis = $derived.by(() => {
    if (relation === "spouse" || religious) return "statutory";
    const parent = ["father", "mother", "father_in_law", "mother_in_law"].includes(relation);
    return parent && me.profile.gender === "woman" && me.profile.married ? "statutory" : "other";
  });
  const showDays = $derived(
    !half &&
      (type === "general" ||
        (type === "sick" && (isExtension || plannedSick)) ||
        (type === "mourning" && mourningBasis === "other")),
  );
  const title = $derived(isExtension ? `Extend ${LABELS[type]}` : LABELS[type]);

  const relationOptions = $derived(Object.entries(me.relations).map(([value, label]) => ({ value, label })));
  const halfOptions = [
    { value: "" as Half, label: "Full day" },
    { value: "first" as Half, label: "First half" },
    { value: "second" as Half, label: "Second half" },
  ];

  function payload() {
    return {
      type,
      from: isExtension ? "" : from,
      days: half ? 1 : Number(days) || 0,
      half,
      reason: type === "mourning" ? "" : reason,
      appointment: plannedSick ? appointment : "",
      extends: extendsReq?.id ?? "",
      relation: type === "mourning" ? relation : "",
      religious: type === "mourning" ? religious : false,
      entitlement: entitlement?.id ?? "",
    };
  }

  // Server-side dry run: shows the computed dates and the rule that blocks the
  // request, if any. The reason is left out so the check runs while typing.
  $effect(() => {
    const body = { ...payload(), reason: "-" };
    const timer = setTimeout(async () => {
      try {
        preview = await leaveSend<Preview>("POST", "/api/leave/preview", body);
        previewError = "";
      } catch (err) {
        preview = null;
        previewError = errorText(err);
      }
    }, 300);
    return () => clearTimeout(timer);
  });

  async function submit() {
    submitError = "";
    if (type !== "mourning" && !reason.trim()) {
      submitError = "Add a reason.";
      return;
    }
    submitting = true;
    try {
      if (file) await leaveUpload("/api/leave/requests", file, payload());
      else await leaveSend("POST", "/api/leave/requests", payload());
      toast.success(`${LABELS[type]} requested`);
      ondone();
    } catch (err) {
      submitError = errorText(err);
    } finally {
      submitting = false;
    }
  }

  const datesSummary = $derived.by(() => {
    if (!preview?.dates.length) return "";
    const d = preview.dates;
    const range = d.length === 1 ? formatDate(d[0]) : `${formatDate(d[0])} – ${formatDate(d[d.length - 1])}`;
    const unit = type === "mourning" ? "day" : "working day";
    return `${range} · ${half ? formatDays(0.5, unit) : formatDays(d.length, unit)}`;
  });
</script>

<div class="page">
  <PageHeader {title} {onback} constrained />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if type === "sick" && !isExtension}
        <Banner tone="info" title="Sudden illness?">
          Tell your manager by the fastest way you can (phone or chat), then request the day here.
        </Banner>
      {/if}
      {#if type === "substitute" && entitlement}
        <Banner tone="info">
          For your work on {formatDate(entitlement.worked_date)}. Use it by {formatDate(entitlement.deadline, true)}.
        </Banner>
      {/if}

      <Card>
        <div class="form">
          {#if isExtension && extendsReq}
            <p class="muted">Continues from {formatDate(extendsReq.to)}.</p>
          {:else}
            <TextField type="date" label={type === "substitute" ? "Date" : "From"} bind:value={from} required />
          {/if}

          {#if type === "mourning"}
            <Select label="Relation" options={relationOptions} bind:value={relation} />
            <Checkbox
              label="My religion requires me to observe mourning"
              bind:checked={religious}
            />
          {/if}

          {#if canHalf && !isExtension}
            <SegmentedControl label="Length" options={halfOptions} bind:value={half} block size="sm" />
          {/if}

          {#if showDays}
            <TextField
              type="number"
              label={type === "mourning" ? "Days" : "Working days"}
              min="1"
              max={type === "mourning" ? me.rules.mourning.otherMaxDays : undefined}
              bind:value={days}
              hint={type === "mourning"
                ? `Up to ${me.rules.mourning.otherMaxDays} days. Your employer approves anything beyond ${me.rules.mourning.otherPaidDays}.`
                : plannedSick
                  ? `Up to ${me.rules.sick.plannedMaxDays} days for a booked appointment.`
                  : undefined}
            />
          {/if}

          {#if type === "mourning" && mourningBasis === "statutory"}
            <p class="muted">{me.rules.mourning.statutoryDays} days from the start date.</p>
          {/if}

          {#if plannedSick}
            <TextField
              label="Appointment details"
              placeholder="Doctor or clinic, date and time"
              bind:value={appointment}
              required
            />
          {/if}

          {#if type !== "mourning"}
            <Textarea label="Reason" rows={2} bind:value={reason} required />
          {/if}

          {#if preview?.document_required}
            <DocumentPicker
              label="Doctor's note"
              hint={`Needed for ${me.rules.sick.noteRunDays} or more sick days in a row.`}
              bind:file
              required
            />
          {/if}

          {#if datesSummary}
            <div class="summary" aria-live="polite">
              <span>Dates</span><strong>{datesSummary}</strong>
            </div>
          {/if}
          {#if previewError}
            <p class="error" aria-live="polite">{previewError}</p>
          {/if}
          {#if submitError}
            <p class="error" role="alert">{submitError}</p>
          {/if}
        </div>
      </Card>

      <Button
        variant="primary"
        block
        loading={submitting}
        disabled={!!previewError || submitting || (preview?.document_required && !file)}
        onclick={submit}
      >
        Submit request
      </Button>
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
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .muted {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .summary {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-surface-sunken);
    font-size: var(--text-xs);
  }
  .summary span {
    color: var(--color-text-muted);
  }
  .error {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-danger-text);
  }
</style>
