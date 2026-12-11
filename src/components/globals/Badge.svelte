<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import type { Tone } from "./types";
  type Props = {
    tone?: Tone;
    /** soft: tinted (default) · outline: border only · solid: filled, high emphasis */
    variant?: "soft" | "outline" | "solid";
    size?: "sm" | "md";
    dot?: boolean;
    icon?: IconName;
    title?: string;
    children: Snippet;
    class?: string;
  };
  let { tone = "neutral", variant = "soft", size = "md", dot = false, icon, title, children, class: className = "" }: Props = $props();
</script>

<span class="badge {tone} {variant} {size} {className}" {title}>
  {#if dot}<span class="d" aria-hidden="true"></span>{/if}
  {#if icon}<Icon name={icon} />{/if}
  {@render children()}
</span>

<style>
  .badge {
    --fg: var(--color-text-muted); --bg: var(--color-surface-sunken); --solid: var(--neutral-700); --on-solid: #fff;
    display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
    height: 22px; padding: 0 var(--space-2);
    border-radius: var(--radius-full);
    font-family: var(--font-body); font-size: var(--text-3xs); font-weight: var(--font-weight-medium);
    line-height: 1; white-space: nowrap;
    color: var(--fg); background: var(--bg);
  }
  .sm { height: 18px; padding: 0 6px; font-size: 0.72rem; gap: 4px; }
  .success { --fg: var(--color-success-text); --bg: var(--color-success-subtle); --solid: var(--color-success); --on-solid: var(--green-950); }
  .warning { --fg: var(--color-warning-text); --bg: var(--color-warning-subtle); --solid: var(--color-warning); --on-solid: var(--neutral-950); }
  .danger { --fg: var(--color-danger-text); --bg: var(--color-danger-subtle); --solid: var(--danger-700); --on-solid: #fff; }
  .info { --fg: var(--color-info-text); --bg: var(--color-info-subtle); --solid: var(--info-700); --on-solid: #fff; }
  .primary { --fg: var(--color-primary-text); --bg: var(--color-primary-subtle); --solid: var(--color-primary); --on-solid: var(--color-on-primary); }
  .outline { background: transparent; box-shadow: inset 0 0 0 1px var(--color-border-strong); }
  .solid { background: var(--solid); color: var(--on-solid); }
  .d { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
</style>
