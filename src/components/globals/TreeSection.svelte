<script lang="ts">
  import type { Snippet } from "svelte";

  /** Labelled block of TreeItems in a sidebar. `action` sits on the right of the label (filter, +). */
  type Props = {
    label?: string;
    action?: Snippet;
    children: Snippet;
    class?: string;
  };
  let { label, action, children, class: className = "" }: Props = $props();
</script>

<div class="ts {className}">
  {#if label || action}
    <div class="head">
      {#if label}<span class="label">{label}</span>{/if}
      {#if action}<span class="action">{@render action()}</span>{/if}
    </div>
  {/if}
  <div class="items">{@render children()}</div>
</div>

<style>
  .ts {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    min-height: 28px;
    padding: var(--space-2) var(--space-2) var(--space-1);
  }
  .label {
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-subtle);
  }
  .action {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  .items {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
</style>
