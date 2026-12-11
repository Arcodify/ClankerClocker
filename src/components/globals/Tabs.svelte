<script lang="ts" generics="V extends string">
  import Count from "./Count.svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  type Tab = { id: V; label: string; count?: number; icon?: IconName; disabled?: boolean };
  type Props = {
    tabs: Tab[];
    value?: V;
    /** line: page-level navigation · pill: compact switcher inside cards/panels */
    variant?: "line" | "pill";
    label?: string;
    onchange?: (id: V) => void;
    class?: string;
  };
  let { tabs, value = $bindable(), variant = "line", label = "Tabs", onchange, class: className = "" }: Props = $props();

  let els: HTMLButtonElement[] = $state([]);

  function select(id: V) {
    value = id;
    onchange?.(id);
  }
  function keydown(e: KeyboardEvent, i: number) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    let n = i;
    for (let k = 0; k < tabs.length; k++) {
      n = (n + dir + tabs.length) % tabs.length;
      if (!tabs[n].disabled) break;
    }
    select(tabs[n].id);
    els[n]?.focus();
  }
</script>

<div class="tabs {variant} {className}" role="tablist" aria-label={label}>
  {#each tabs as t, i (t.id)}
    {@const on = value === t.id}
    <button
      bind:this={els[i]}
      type="button"
      role="tab"
      aria-selected={on}
      tabindex={on ? 0 : -1}
      disabled={t.disabled}
      class:on
      onclick={() => select(t.id)}
      onkeydown={(e) => keydown(e, i)}
    >
      {#if t.icon}<Icon name={t.icon} />{/if}
      {t.label}
      {#if t.count !== undefined}<Count value={t.count} tone={on ? "primary" : "neutral"} />{/if}
    </button>
  {/each}
</div>

<style>
  .tabs { display: flex; min-width: 0; overflow-x: auto; scrollbar-width: none; }
  button {
    display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
    border: 0; background: none; cursor: pointer; white-space: nowrap;
    font-family: var(--font-body); font-weight: var(--font-weight-medium); color: var(--color-text-muted);
    transition: color var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard);
  }
  button:hover:not(:disabled):not(.on) { color: var(--color-text); }
  button:disabled { color: var(--color-text-disabled); cursor: not-allowed; }
  button:focus-visible { outline: none; box-shadow: var(--shadow-focus); }

  .line { gap: var(--space-5); border-bottom: 1px solid var(--color-border); }
  .line button { height: 40px; padding: 0 2px; margin-bottom: -1px; border-bottom: 2px solid transparent; font-size: var(--text-xs); border-radius: 0; }
  .line button.on { color: var(--color-text); border-bottom-color: var(--color-primary); }

  .pill { gap: 2px; }
  .pill button { height: 28px; padding: 0 var(--space-3); border-radius: var(--radius-full); font-size: var(--text-2xs); }
  .pill button:hover:not(:disabled):not(.on) { background: var(--color-surface-sunken); }
  .pill button.on { background: var(--color-primary-subtle); color: var(--color-primary-text); }
</style>
