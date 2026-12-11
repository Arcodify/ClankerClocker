<script lang="ts">
  /** Ranked horizontal bars (top apps, top hosts). Bars are relative to the largest value unless `max` is given. */
  type Item = { label: string; value: number; display?: string; sublabel?: string };
  type Props = {
    items: Item[];
    max?: number;
    limit?: number;
    tone?: "primary" | "info" | "neutral";
    /** Shown when items is empty. */
    empty?: string;
    class?: string;
  };
  let { items, max, limit, tone = "primary", empty = "No data yet", class: className = "" }: Props = $props();

  const shown = $derived(limit ? items.slice(0, limit) : items);
  const top = $derived(max ?? Math.max(1, ...items.map((i) => i.value)));
</script>

{#if shown.length}
  <ol class="bl {tone} {className}">
    {#each shown as it (it.label)}
      <li>
        <div class="bar" style:width="{Math.max(2, (it.value / top) * 100)}%"></div>
        <span class="label" title={it.label}>{it.label}{#if it.sublabel}<span class="sub">{it.sublabel}</span>{/if}</span>
        <span class="val">{it.display ?? it.value}</span>
      </li>
    {/each}
  </ol>
{:else}
  <p class="empty">{empty}</p>
{/if}

<style>
  .bl { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  li {
    position: relative; display: flex; align-items: center; gap: var(--space-3);
    min-height: 32px; padding: 0 var(--space-3); border-radius: var(--radius-sm); overflow: hidden;
    font-size: var(--text-2xs);
  }
  .bar { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: var(--bar-bg); transition: width var(--duration-slow) var(--ease-standard); }
  .primary { --bar-bg: var(--color-primary-subtle); }
  .info { --bar-bg: var(--color-info-subtle); }
  .neutral { --bar-bg: var(--color-surface-sunken); }
  .label { position: relative; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--color-text); font-weight: var(--font-weight-medium); }
  .sub { margin-left: var(--space-2); color: var(--color-text-subtle); font-weight: var(--font-weight-regular); }
  .val { position: relative; flex-shrink: 0; color: var(--color-text-muted); font-variant-numeric: tabular-nums; }
  .empty { margin: 0; font-size: var(--text-2xs); color: var(--color-text-subtle); }
</style>
