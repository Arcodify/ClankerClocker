<script lang="ts">
  import { Badge, Banner, Button, Card, PageHeader, PageShell, PropertyList, toast } from "../globals/index.ts";
  import DocumentPicker from "./DocumentPicker.svelte";
  import {
    errorText,
    formatDate,
    formatDays,
    formatRange,
    leaveUpload,
    statusLabel,
    statusTone,
    type LeaveRequest,
  } from "../../lib/leave";

  type Props = {
    req: LeaveRequest;
    onback: () => void;
    onextend: (req: LeaveRequest) => void;
    onchanged: () => void;
  };
  let { req, onback, onextend, onchanged }: Props = $props();

  let file = $state<File | null>(null);
  let uploading = $state(false);

  const needsDocument = $derived(
    req.status !== "rejected" && (req.evidence_requested || (req.document_required && !req.document_url)),
  );

  const items = $derived(
    [
      { label: "Dates", value: formatRange(req) },
      { label: "Days", value: formatDays(req.days, req.type === "mourning" ? "day" : "working day") },
      req.skipped.length
        ? { label: "Days off", value: `${req.skipped.map((d) => formatDate(d)).join(", ")} (not charged)` }
        : null,
      req.type === "mourning"
        ? { label: "Relation", value: `${req.relation_label}${req.religious ? " · religious mourning" : ""}` }
        : null,
      req.reason ? { label: "Reason", value: req.reason } : null,
      req.appointment ? { label: "Appointment", value: req.appointment } : null,
      req.document_required || req.document_url
        ? { label: "Document", value: req.document_url ? "Uploaded" : "Not uploaded yet" }
        : null,
      { label: "Requested", value: formatDate(req.created.slice(0, 10), true) },
    ].filter((x): x is { label: string; value: string } => !!x),
  );

  async function upload() {
    if (!file) return;
    uploading = true;
    try {
      await leaveUpload(`/api/leave/requests/${req.id}/document`, file);
      toast.success("Document uploaded");
      file = null;
      onchanged();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      uploading = false;
    }
  }
</script>

<div class="page">
  <PageHeader title={req.label} {onback} constrained />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      <div class="status">
        <Badge tone={statusTone(req.status)} dot>{statusLabel(req.status)}</Badge>
        {#if req.extends}<Badge>Extension</Badge>{/if}
      </div>

      {#if req.admin_note}
        <Banner tone={req.status === "rejected" ? "danger" : "info"} title="Note from your employer">
          {req.admin_note}
        </Banner>
      {/if}

      <Card padding="sm">
        <PropertyList {items} density="compact" />
      </Card>

      {#if needsDocument}
        <Card title={req.evidence_requested ? "New evidence requested" : "Doctor's note needed"} icon="alert-circle">
          <div class="stack">
            <DocumentPicker label="Document" bind:file required />
            <Button variant="primary" block loading={uploading} disabled={!file} onclick={upload}>
              Upload
            </Button>
          </div>
        </Card>
      {/if}

      {#if req.can_extend}
        <Button block icon="plus" onclick={() => onextend(req)}>Extend this leave</Button>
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
  .status {
    display: flex;
    gap: var(--space-2);
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
