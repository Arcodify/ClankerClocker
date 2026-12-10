<script lang="ts">
  import type { Snippet } from "svelte";

  /** Label → value pairs (issue properties, session details). `content` wins over `value`. */
  type Item = { label: string; value?: string | number | null; content?: Snippet };
  type Props = { items: Item[]; labelWidth?: string; class?: string };
  let { items, labelWidth = "112px", class: className = "" }: Props = $props();
</script>

<dl class="pl {className}" style:--lw={labelWidth}>
  {#each items as it (it.label)}
    <dt>{it.label}</dt>
    <dd>
      {#if it.content}{@render it.content()}{:else if it.value !== undefined && it.value !== null && it.value !== ""}{it.value}{:else}<span class="none">—</span>{/if}
    </dd>
  {/each}
</dl>

<style>
  .pl { display: grid; grid-template-columns: var(--lw) minmax(0, 1fr); margin: 0; font-size: var(--text-xs); }
  dt, dd { display: flex; align-items: center; min-height: 36px; margin: 0; }
  dt { font-size: var(--text-2xs); color: var(--color-text-muted); }
  dd { gap: var(--space-2); color: var(--color-text); min-width: 0; }
  .none { color: var(--color-text-subtle); }
</style>
