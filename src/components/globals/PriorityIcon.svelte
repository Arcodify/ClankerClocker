<script lang="ts">
  import type { Priority } from "./types";

  /** Signal-bar priority glyph. urgent = filled alert square. */
  type Props = { priority?: Priority | null; showLabel?: boolean; class?: string };
  let { priority = "none", showLabel = false, class: className = "" }: Props = $props();
  const p = $derived(priority ?? "none");
  const level = $derived({ urgent: 3, high: 3, medium: 2, low: 1, none: 0 }[p]);
  const LABEL: Record<Priority, string> = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low", none: "No priority" };
</script>

<span class="prio {p} {className}" title={LABEL[p]}>
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    {#if p === "urgent"}
      <rect x="1" y="1" width="14" height="14" rx="3.5" fill="currentColor" />
      <path d="M8 4.5v4.2M8 11.2v.3" stroke="var(--color-surface)" stroke-width="1.8" stroke-linecap="round" />
    {:else if p === "none"}
      {#each [2.5, 6.75, 11] as x}<rect {x} y="7.25" width="2.5" height="1.5" rx="0.75" fill="currentColor" />{/each}
    {:else}
      {#each [0, 1, 2] as i}
        <rect x={2 + i * 4.5} y={10 - i * 3.5} width="3" height={4 + i * 3.5} rx="1" fill="currentColor" opacity={i < level ? 1 : 0.25} />
      {/each}
    {/if}
  </svg>
  {#if showLabel}<span>{LABEL[p]}</span>{:else}<span class="sr-only">{LABEL[p]}</span>{/if}
</span>

<style>
  .prio { display: inline-flex; align-items: center; gap: 6px; font-size: var(--text-2xs); flex-shrink: 0; }
  svg { flex-shrink: 0; }
  .urgent { color: var(--color-danger); }
  .high { color: var(--color-warning-text); }
  .medium { color: var(--color-text-muted); }
  .low { color: var(--color-text-subtle); }
  .none { color: var(--color-text-disabled); }
  .prio span:not(.sr-only) { color: var(--color-text); }
</style>
