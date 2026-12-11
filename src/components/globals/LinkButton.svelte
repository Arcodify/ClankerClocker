<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  /** A <button> that reads as a link (in-app actions). Use a real <a> for URLs. */
  type Props = HTMLButtonAttributes & {
    tone?: "primary" | "muted" | "inherit";
    strong?: boolean;
    icon?: IconName;
    iconEnd?: IconName;
    size?: "xs" | "sm" | "md";
    children: Snippet;
  };
  let { tone = "primary", strong = false, icon, iconEnd, size = "md", type = "button", class: className = "", children, ...rest }: Props = $props();
</script>

<button {...rest} {type} class="lb {tone} {size} {className}" class:strong>
  {#if icon}<Icon name={icon} />{/if}{@render children()}{#if iconEnd}<Icon name={iconEnd} />{/if}
</button>

<style>
  .lb {
    display: inline-flex; align-items: center; gap: 0.3em;
    padding: 0; border: 0; background: none; cursor: pointer;
    font: inherit; font-weight: var(--font-weight-medium);
    text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 0.2em;
    border-radius: var(--radius-sm);
    transition: text-decoration-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
  }
  .xs { font-size: var(--text-3xs); gap: var(--space-1); }
  .sm { font-size: var(--text-2xs); }
  .lb:hover:not(:disabled) { text-decoration-color: currentColor; }
  .lb:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
  .primary { color: var(--color-primary-text); }
  .muted { color: var(--color-text-muted); }
  .muted:hover:not(:disabled) { color: var(--color-text); }
  .inherit { color: inherit; text-decoration-color: currentColor; }
  .strong { font-weight: var(--font-weight-semibold); }
  .lb:disabled { color: var(--color-text-disabled); cursor: not-allowed; }
</style>
