<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  /** Compact pill. Clickable when `onclick` is set (quick-start tasks, filters); removable when `onremove` is set (labels). */
  type Props = {
    icon?: IconName;
    selected?: boolean;
    disabled?: boolean;
    title?: string;
    onclick?: (e: MouseEvent) => void;
    onremove?: () => void;
    children: Snippet;
    class?: string;
  };
  let { icon, selected = false, disabled = false, title, onclick, onremove, children, class: className = "" }: Props = $props();
</script>

{#if onclick}
  <button type="button" class="chip clickable {className}" class:selected {disabled} {title} aria-pressed={selected || undefined} {onclick}>
    {#if icon}<span class="ico"><Icon name={icon} /></span>{/if}<span class="text">{@render children()}</span>
  </button>
{:else}
  <span class="chip {className}" class:selected {title}>
    {#if icon}<span class="ico"><Icon name={icon} /></span>{/if}<span class="text">{@render children()}</span>
    {#if onremove}
      <button type="button" class="x" aria-label="Remove" onclick={onremove} {disabled}><Icon name="x" /></button>
    {/if}
  </span>
{/if}

<style>
  .chip {
    display: inline-flex; align-items: center; gap: 6px; max-width: 260px; min-width: 0;
    height: 30px; padding: 0 var(--space-3);
    border: 1px solid var(--color-border); border-radius: var(--radius-full);
    background: var(--color-surface); color: var(--color-text);
    font-family: var(--font-body); font-size: var(--text-2xs); font-weight: var(--font-weight-medium);
    transition: border-color var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard);
  }
  .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ico { display: flex; color: var(--color-primary-text); font-size: var(--icon-sm); }
  .clickable { cursor: pointer; box-shadow: var(--shadow-xs); }
  .clickable:hover:not(:disabled) { border-color: var(--color-primary); }
  .clickable:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
  .clickable:disabled { cursor: not-allowed; color: var(--color-text-disabled); box-shadow: none; }
  .clickable:disabled .ico { color: inherit; }
  .selected { background: var(--color-primary-subtle); border-color: var(--color-primary); color: var(--color-primary-text); }
  .x {
    display: grid; place-items: center; width: 18px; height: 18px; margin-right: -6px; padding: 0;
    border: 0; border-radius: 50%; background: transparent; color: var(--color-text-subtle); cursor: pointer; font-size: 12px;
  }
  .x:hover { background: var(--color-surface-sunken); color: var(--color-text); }
  .x:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
</style>
