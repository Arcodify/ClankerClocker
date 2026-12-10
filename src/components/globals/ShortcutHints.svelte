<script lang="ts">
  import Kbd from "./Kbd.svelte";

  type Props = { items: { keys: string[]; label: string }[]; layout?: "row" | "column"; class?: string };
  let { items, layout = "row", class: className = "" }: Props = $props();
</script>

<ul class="hints {layout} {className}">
  {#each items as h (h.label)}
    <li><span class="keys">{#each h.keys as k}<Kbd>{k}</Kbd>{/each}</span><span>{h.label}</span></li>
  {/each}
</ul>

<style>
  .hints { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-4); font-size: var(--text-2xs); color: var(--color-text-muted); }
  .column { flex-direction: column; }
  li { display: inline-flex; align-items: center; gap: var(--space-2); }
  .keys { display: inline-flex; gap: 3px; }
  .column .keys { min-width: 72px; }
</style>
