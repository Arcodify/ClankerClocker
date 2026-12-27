<script lang="ts">
  import type { Snippet } from "svelte";

  /** Action bar pinned under a page's scroll area. Buttons share the width. */
  type Props = { children: Snippet; class?: string };
  let { children, class: className = "" }: Props = $props();
</script>

<footer class="pf {className}">
  <div class="inner">{@render children()}</div>
</footer>

<style>
  .pf {
    position: sticky;
    bottom: 0;
    z-index: var(--z-sticky);
    flex-shrink: 0;
    border-top: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
  }
  .inner {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    box-sizing: border-box;
    width: 100%;
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4);
  }
  .inner > :global(*) {
    flex: 1 1 0;
    min-width: max-content;
  }
</style>
