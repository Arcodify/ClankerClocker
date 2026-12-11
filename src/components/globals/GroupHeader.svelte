<script lang="ts">
  import type { Snippet } from "svelte";
  import Count from "./Count.svelte";
  import Icon from "./Icon.svelte";

  /** Collapsible header above a group of ListRows (issue state groups). */
  type StateDot = "backlog" | "unstarted" | "started" | "completed" | "cancelled";
  type Props = {
    label: string;
    count?: number;
    collapsed?: boolean;
    density?: "default" | "compact";
    state?: StateDot;
    actions?: Snippet;
    onclick?: () => void;
    class?: string;
  };
  let { label, count, collapsed = $bindable(false), density = "default", state, actions, onclick, class: className = "" }: Props = $props();
</script>

<div class="gh {density} {className}">
  <button type="button" class="toggle" aria-expanded={!collapsed} onclick={() => { collapsed = !collapsed; onclick?.(); }}>
    <span class="caret"><Icon name={collapsed ? "chevron-right" : "chevron-down"} /></span>
    {#if state}<span class="sd {state}" aria-hidden="true"></span>{/if}
    <span class="label">{label}</span>
    {#if count !== undefined}<Count value={count} />{/if}
  </button>
  {#if actions}<span class="actions">{@render actions()}</span>{/if}
</div>

<style>
  .gh {
    position: sticky; top: 0; z-index: 1;
    display: flex; align-items: center; gap: var(--space-2);
    padding: 0 var(--space-2) 0 var(--space-2);
    background: var(--color-surface-sunken); border-bottom: 1px solid var(--color-border);
  }
  .toggle {
    flex: 1; display: flex; align-items: center; gap: var(--space-2); height: 34px; padding: 0 var(--space-2);
    border: 0; background: transparent; cursor: pointer; text-align: left;
    font-family: var(--font-body); font-size: var(--text-2xs); font-weight: var(--font-weight-semibold); color: var(--color-text);
  }
  .toggle:focus-visible { outline: none; box-shadow: var(--shadow-focus); border-radius: var(--radius-sm); }
  .caret { display: flex; color: var(--color-text-subtle); font-size: var(--icon-sm); }
  .actions { display: flex; align-items: center; gap: var(--space-1); }

  /* Plane-style state glyphs */
  .sd { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }
  .backlog { border: 1.5px dashed var(--neutral-400); }
  .unstarted { border: 1.5px solid var(--neutral-500); }
  .started { border: 1.5px solid var(--color-warning); background: conic-gradient(var(--color-warning) 0 50%, transparent 50% 100%); }
  .completed { background: var(--color-success); box-shadow: inset 0 0 0 3px var(--color-surface-sunken); border: 1.5px solid var(--color-success); }
  .cancelled { background: var(--neutral-400); }
  .compact .toggle { height: 30px; gap: var(--space-1); padding-inline: var(--space-1); font-size: var(--text-3xs); }
  .compact { padding-inline: var(--space-2); }
</style>
