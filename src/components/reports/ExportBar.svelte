<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "../globals/index.ts";

  type Props = { disabled: boolean; oncsv: () => void; onjson: () => void; children?: Snippet };
  let { disabled, oncsv, onjson, children }: Props = $props();
</script>

<div class="bar">
  <div class="lead">{@render children?.()}</div>
  <Button size="sm" icon="download" {disabled} onclick={oncsv}>CSV</Button>
  <Button size="sm" variant="ghost" icon="download" {disabled} onclick={onjson}>JSON</Button>
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
  .lead {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    font-size: var(--text-2xs);
    color: var(--color-text-muted);
  }
</style>
