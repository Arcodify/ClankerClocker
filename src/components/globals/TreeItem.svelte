<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  /**
   * Sidebar navigation row. Nest children for expandable groups.
   *   <TreeItem label="ClankerClocker" prefix="CORE" expandable bind:expanded>
   *     <TreeItem label="Sprint 24" icon="cycle" depth={1} />
   *   </TreeItem>
   */
  type Props = {
    label: string;
    icon?: IconName;
    /** Small mono prefix (project identifier). */
    prefix?: string;
    active?: boolean;
    /** Dimmed (completed cycles, archived). */
    muted?: boolean;
    depth?: number;
    expandable?: boolean;
    expanded?: boolean;
    /** Right side, shown on hover/active (e.g. open-external IconButton). */
    trailing?: Snippet;
    /** Right side, always visible (e.g. a Count). */
    meta?: Snippet;
    onclick?: () => void;
    children?: Snippet;
  };
  let {
    label,
    icon,
    prefix,
    active = false,
    muted = false,
    depth = 0,
    expandable = false,
    expanded = $bindable(false),
    trailing,
    meta,
    onclick,
    children,
  }: Props = $props();
</script>

<div class="ti" class:active class:muted style:--depth={depth}>
  {#if expandable}
    <button type="button" class="caret" aria-label={expanded ? `Collapse ${label}` : `Expand ${label}`} aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
      <Icon name={expanded ? "chevron-down" : "chevron-right"} />
    </button>
  {:else}
    <span class="caret-space"></span>
  {/if}
  <button type="button" class="main" aria-current={active ? "page" : undefined} onclick={onclick ?? (() => expandable && (expanded = !expanded))} title={label}>
    {#if icon}<span class="ico"><Icon name={icon} /></span>{/if}
    {#if prefix}<span class="prefix">{prefix}</span>{/if}
    <span class="label">{label}</span>
  </button>
  {#if meta}<span class="meta">{@render meta()}</span>{/if}
  {#if trailing}<span class="trail">{@render trailing()}</span>{/if}
</div>
{#if children && (!expandable || expanded)}
  <div role="group">{@render children()}</div>
{/if}

<style>
  .ti {
    position: relative; display: flex; align-items: center; gap: 2px;
    min-height: 32px; padding: 0 var(--space-1) 0 calc(var(--space-1) + var(--depth) * 16px);
    border-radius: var(--radius-md); color: var(--color-text-muted);
    transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
  }
  .ti:hover { background: var(--color-surface-sunken); color: var(--color-text); }
  .active { background: var(--color-primary-subtle); color: var(--color-primary-text); }
  .active:hover { background: var(--color-primary-subtle); color: var(--color-primary-text); }
  .muted { opacity: 0.6; }
  .caret, .caret-space { width: 20px; flex-shrink: 0; }
  .caret {
    display: grid; place-items: center; height: 20px; padding: 0; border: 0; border-radius: var(--radius-sm);
    background: transparent; color: var(--color-text-subtle); cursor: pointer; font-size: var(--icon-sm);
  }
  .caret:hover { background: var(--color-border); color: var(--color-text); }
  .main {
    flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--space-2); height: 32px; padding: 0 var(--space-1);
    border: 0; background: transparent; color: inherit; cursor: pointer; text-align: left;
    font-family: var(--font-body); font-size: var(--text-xs); font-weight: var(--font-weight-medium);
  }
  .ico { display: flex; font-size: var(--icon-md); color: var(--color-text-subtle); }
  .active .ico { color: inherit; }
  .prefix { font-family: var(--font-mono); font-size: 0.68rem; color: var(--color-text-subtle); letter-spacing: 0.02em; }
  .label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { display: flex; padding-right: var(--space-1); }
  .trail { display: flex; opacity: 0; transition: opacity var(--duration-fast) var(--ease-standard); }
  .ti:hover .trail, .ti:focus-within .trail, .active .trail { opacity: 1; }
  button:focus-visible { outline: none; box-shadow: var(--shadow-focus); border-radius: var(--radius-sm); }
</style>
