<script lang="ts">
  import { Card } from "./globals/index.ts";

  // Placeholder. The header numbers are live so nothing is lost until the
  // graph exists.
  type Props = { summary?: string };
  let { summary }: Props = $props();
</script>

<Card title="Activity" icon="activity" subtitle={summary} padding="sm">
  <div class="placeholder">ActivityGraph</div>
</Card>

<style>
  .placeholder {
    display: grid;
    place-items: center;
    min-height: 7rem;
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-md);
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
</style>
