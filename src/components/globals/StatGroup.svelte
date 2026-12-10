<script lang="ts">
  import type { Snippet } from "svelte";

  /** Lays out <Stat>s. row: evenly spaced with dividers · grid: N columns · tiles: each stat in its own tile. */
  type Props = { layout?: "row" | "grid" | "tiles"; columns?: number; children: Snippet; class?: string };
  let { layout = "row", columns = 4, children, class: className = "" }: Props = $props();
</script>

<div class="sg {layout} {className}" style:--cols={columns}>
  {@render children()}
</div>

<style>
  .sg { display: grid; gap: var(--space-4); }
  .row { grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 0; }
  .row > :global(*) { padding: 0 var(--space-4); }
  .row > :global(* + *) { border-left: 1px solid var(--color-border); }
  .row > :global(:first-child) { padding-left: 0; }
  .grid { grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); }
  .tiles { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--space-2); }
  .tiles > :global(*) { padding: var(--space-3) var(--space-4); background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-md); }
</style>
