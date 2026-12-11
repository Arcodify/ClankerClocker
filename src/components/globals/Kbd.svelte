<script lang="ts">
  import type { Snippet } from "svelte";
  let { children }: { children: Snippet } = $props();
</script>

<kbd>{@render children()}</kbd>

<style>
  kbd {
    display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px;
    font-family: var(--font-body); font-size: 0.7rem; font-weight: var(--font-weight-medium); line-height: 1;
    color: var(--color-text-muted); background: var(--color-surface);
    border: 1px solid var(--color-border-strong); border-bottom-width: 2px; border-radius: 5px;
  }
</style>
