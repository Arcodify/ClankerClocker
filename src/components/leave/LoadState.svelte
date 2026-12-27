<script lang="ts">
  import { Button, EmptyState } from "../globals/index.ts";

  /** Loading / failed-with-retry placeholder for a screen's data. */
  type Props = { error: string; failed: string; onretry: () => void };
  let { error, failed, onretry }: Props = $props();
</script>

<EmptyState
  icon={error ? "alert-circle" : undefined}
  title={error ? failed : "Loading…"}
  description={error || undefined}
  loading={!error}
>
  {#snippet action()}
    {#if error}<Button size="sm" onclick={onretry}>Try again</Button>{/if}
  {/snippet}
</EmptyState>
