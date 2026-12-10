<script lang="ts" generics="V extends string">
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  type Option = { value: V; label: string; icon?: IconName };
  type Props = {
    options: Option[];
    value?: V;
    /** Accessible name for the group. */
    label: string;
    size?: "sm" | "md";
    block?: boolean;
    onchange?: (value: V) => void;
    class?: string;
  };
  let { options, value = $bindable(), label, size = "md", block = false, onchange, class: className = "" }: Props = $props();

  let buttons: HTMLButtonElement[] = $state([]);

  function select(v: V) {
    value = v;
    onchange?.(v);
  }
  function keydown(e: KeyboardEvent, i: number) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + options.length) % options.length;
    select(options[next].value);
    buttons[next]?.focus();
  }
</script>

<div class="seg {size} {className}" class:block role="radiogroup" aria-label={label}>
  {#each options as o, i (o.value)}
    <button
      bind:this={buttons[i]}
      type="button"
      role="radio"
      aria-checked={value === o.value}
      tabindex={value === o.value || (value === undefined && i === 0) ? 0 : -1}
      class:active={value === o.value}
      onclick={() => select(o.value)}
      onkeydown={(e) => keydown(e, i)}
    >
      {#if o.icon}<Icon name={o.icon} />{/if}{o.label}
    </button>
  {/each}
</div>

<style>
  .seg {
    display: inline-flex; gap: 2px; padding: 3px;
    background: var(--color-surface-sunken); border: 1px solid var(--color-border); border-radius: var(--radius-md);
  }
  .block { display: flex; }
  .block button { flex: 1; }
  button {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    height: calc(var(--control-h-md) - 8px); padding: 0 var(--space-3);
    border: 0; border-radius: 6px; background: transparent; cursor: pointer; white-space: nowrap;
    font-family: var(--font-body); font-size: var(--text-2xs); font-weight: var(--font-weight-medium); color: var(--color-text-muted);
    transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard);
  }
  .sm button { height: calc(var(--control-h-sm) - 8px); padding: 0 var(--space-2); font-size: var(--text-3xs); }
  button:hover:not(.active) { color: var(--color-text); }
  button.active { background: var(--color-surface); color: var(--color-text); box-shadow: var(--shadow-sm); }
  button:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
</style>
