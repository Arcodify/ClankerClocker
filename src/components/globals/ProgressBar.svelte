<script lang="ts">
  type Props = {
    value?: number;
    max?: number;
    tone?: "primary" | "warning" | "danger" | "info" | "neutral";
    size?: "xs" | "sm" | "md";
    /** Required for a11y unless the bar is purely decorative inside a labelled row. */
    label?: string;
    /** Unknown progress: animated stripe. */
    indeterminate?: boolean;
    class?: string;
  };
  let { value = 0, max = 100, tone = "primary", size = "sm", label, indeterminate = false, class: className = "" }: Props = $props();
  const pct = $derived(Math.max(0, Math.min(100, (value / max) * 100)));
</script>

<div
  class="track {size} {tone} {className}"
  class:indeterminate
  role="progressbar"
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={max}
  aria-valuenow={indeterminate ? undefined : value}
>
  <div class="fill" style:width={indeterminate ? undefined : `${pct}%`}></div>
</div>

<style>
  .track { position: relative; width: 100%; overflow: hidden; border-radius: var(--radius-full); background: var(--color-surface-sunken); }
  .xs { height: 4px; }
  .sm { height: 6px; }
  .md { height: 10px; }
  .fill { height: 100%; border-radius: inherit; background: var(--bar); transition: width var(--duration-slow) var(--ease-standard); }
  .primary { --bar: var(--color-primary); }
  .warning { --bar: var(--color-warning); }
  .danger { --bar: var(--color-danger); }
  .info { --bar: var(--color-info); }
  .neutral { --bar: var(--neutral-400); }
  .indeterminate .fill { width: 35%; animation: slide 1.2s var(--ease-standard) infinite; }
  @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(300%); } }
</style>
