<script lang="ts">
  import { Badge, EmptyState, ListRow } from "../globals/index.ts";
  import { formatDays, formatRange, statusLabel, statusTone, type LeaveRequest } from "../../lib/leave";
  import { go } from "../../lib/router";

  type Props = {
    requests: LeaveRequest[];
    /** Title rows with the employee's name (team views). */
    withUser?: boolean;
    empty?: string;
  };
  let { requests, withUser = false, empty = "No leave" }: Props = $props();

  function secondary(r: LeaveRequest) {
    if (withUser) return `${r.label} · ${formatRange(r)}`;
    return r.days === 0.5 ? formatRange(r) : `${formatRange(r)} · ${formatDays(r.days)}`;
  }
</script>

{#each requests as r (r.id)}
  <ListRow secondary={secondary(r)} onclick={() => go({ name: "leaveDetail", id: r.id })}>
    {withUser ? r.user_name : r.label}
    {#snippet trailing()}
      <Badge size="sm" tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>
    {/snippet}
  </ListRow>
{:else}
  <EmptyState size="sm" density="compact" title={empty} />
{/each}
