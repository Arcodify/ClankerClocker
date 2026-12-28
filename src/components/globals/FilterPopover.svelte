<script lang="ts">
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";
  import Menu from "./Menu.svelte";

  type Props = {
    open?: boolean;
    /** What is currently applied, shown beside the button. */
    summary?: string;
    /** Highlights the button: the filters differ from their default. */
    active?: boolean;
    children: Snippet;
  };
  let { open = $bindable(false), summary, active = false, children }: Props = $props();
</script>

<div class="row">
  <span class="summary">{summary}</span>
  <Menu items={[]} bind:open align="end" size="lg" heading="Filters">
    {#snippet trigger(props)}
      <Button {...props} size="sm" variant={active ? "soft" : "secondary"} icon="filter">Filters</Button>
    {/snippet}
    <div class="fields">{@render children()}</div>
  </Menu>
</div>

<style>
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .summary {
    min-width: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
