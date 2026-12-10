<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";
  import Kbd from "./Kbd.svelte";

  type Props = Omit<HTMLInputAttributes, "size" | "type"> & {
    value?: string;
    size?: "sm" | "md";
    /** Keys shown as a hint while empty, e.g. ["Ctrl", "K"]. Display only: bind the shortcut yourself. */
    shortcut?: string[];
    /** Accessible label (defaults to the placeholder). */
    label?: string;
    element?: HTMLInputElement;
  };
  let {
    value = $bindable(""),
    element = $bindable(),
    size = "md",
    shortcut,
    placeholder = "Search",
    label,
    class: className = "",
    onkeydown,
    ...rest
  }: Props = $props();

  function keydown(e: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    if (e.key === "Escape") {
      if (value) value = "";
      else element?.blur();
    }
    onkeydown?.(e);
  }
</script>

<div class="search {size} {className}" class:has-kbd={shortcut?.length}>
  <span class="ico"><Icon name="search" /></span>
  <input
    {...rest}
    bind:this={element}
    bind:value
    type="search"
    class="cc-control {size}"
    {placeholder}
    aria-label={label ?? placeholder}
    autocomplete="off"
    spellcheck="false"
    onkeydown={keydown}
  />
  {#if value}
    <button type="button" class="clear" aria-label="Clear search" onclick={() => { value = ""; element?.focus(); }}>
      <Icon name="x" />
    </button>
  {:else if shortcut?.length}
    <span class="kbd" aria-hidden="true">{#each shortcut as k}<Kbd>{k}</Kbd>{/each}</span>
  {/if}
</div>

<style>
  .search { position: relative; display: flex; align-items: center; min-width: 0; }
  .ico { position: absolute; left: var(--space-3); display: flex; color: var(--color-text-subtle); pointer-events: none; font-size: var(--icon-md); }
  .sm .ico { left: var(--space-2); font-size: var(--icon-sm); }
  input { padding-left: calc(var(--space-3) + var(--icon-md) + var(--space-2)); padding-right: var(--space-16); }
  .sm input { padding-left: calc(var(--space-2) + var(--icon-sm) + 6px); padding-right: var(--space-8); }
  input::-webkit-search-cancel-button { display: none; }
  .has-kbd input { padding-right: 76px; }
  .sm.has-kbd input { padding-right: 64px; }
  .kbd { position: absolute; right: var(--space-2); display: flex; gap: 2px; pointer-events: none; }
  .clear {
    position: absolute; right: 6px; display: grid; place-items: center; width: 22px; height: 22px;
    padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-text-subtle); cursor: pointer;
  }
  .clear:hover { background: var(--color-surface-sunken); color: var(--color-text); }
  .clear:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
</style>
