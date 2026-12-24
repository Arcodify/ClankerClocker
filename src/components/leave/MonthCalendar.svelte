<script lang="ts">
  import { IconButton, Spinner } from "../globals/index.ts";
  import { formatMonth, type CellTone } from "../../lib/leave";

  type Props = {
    month: string;
    today: string;
    selected?: string;
    loading?: boolean;
    /** Fill colour for a date: leave status, holiday or day off. */
    toneOf: (date: string) => CellTone;
    /** Small dot under the number, e.g. worked time or several items. */
    markOf?: (date: string) => boolean;
    onmonth: (delta: number) => void;
    onselect: (date: string) => void;
  };
  let { month, today, selected = "", loading = false, toneOf, markOf, onmonth, onselect }: Props = $props();

  const WEEK = ["S", "M", "T", "W", "T", "F", "S"];

  const cells = $derived.by(() => {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const out: (string | null)[] = Array(first).fill(null);
    for (let d = 1; d <= count; d++) out.push(`${month}-${String(d).padStart(2, "0")}`);
    return out;
  });
</script>

<div class="calendar">
  <div class="calendar-head">
    <IconButton icon="chevron-left" label="Previous month" size="sm" onclick={() => onmonth(-1)} />
    <strong>{formatMonth(month)}</strong>
    {#if loading}<Spinner size="sm" />{/if}
    <IconButton icon="chevron-right" label="Next month" size="sm" onclick={() => onmonth(1)} />
  </div>
  <div class="grid" role="grid" aria-label={formatMonth(month)}>
    {#each WEEK as w, i (i)}
      <span class="weekday" aria-hidden="true">{w}</span>
    {/each}
    {#each cells as date, i (date ?? `blank-${i}`)}
      {#if date}
        <button
          type="button"
          class="day tone-{toneOf(date) || 'none'}"
          class:today={date === today}
          class:selected={date === selected}
          aria-pressed={date === selected}
          aria-label={date}
          onclick={() => onselect(date)}
        >
          {Number(date.slice(8))}
          {#if markOf?.(date)}<span class="mark" aria-hidden="true"></span>{/if}
        </button>
      {:else}
        <span></span>
      {/if}
    {/each}
  </div>
</div>

<style>
  .calendar {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .calendar-head {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .calendar-head strong {
    flex: 1;
    text-align: center;
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: var(--space-1);
  }
  .weekday {
    text-align: center;
    font-size: var(--text-xs);
    color: var(--color-text-subtle);
  }
  .day {
    position: relative;
    width: 100%;
    height: var(--space-10);
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    background: var(--color-surface-sunken);
    color: var(--color-text);
    font: inherit;
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: border-color var(--duration-fast) var(--ease-standard);
  }
  .day:hover {
    border-color: var(--color-border-strong);
  }
  .day:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
  }
  .day.today {
    font-weight: var(--font-weight-bold);
    border-color: var(--color-primary);
  }
  .day.selected {
    border-color: var(--color-text);
  }
  .tone-success {
    background: var(--color-success-subtle);
    color: var(--color-success-text);
  }
  .tone-warning {
    background: var(--color-warning-subtle);
    color: var(--color-warning-text);
  }
  .tone-danger {
    background: var(--color-danger-subtle);
    color: var(--color-danger-text);
  }
  .tone-info {
    background: var(--color-info-subtle);
    color: var(--color-info-text);
  }
  .tone-muted {
    background: transparent;
    color: var(--color-text-subtle);
  }
  .tone-holiday {
    background: transparent;
    color: var(--color-danger-text);
  }
  .mark {
    position: absolute;
    left: 50%;
    bottom: var(--space-1);
    width: var(--space-1);
    height: var(--space-1);
    border-radius: var(--radius-full);
    background: currentColor;
    transform: translateX(-50%);
    opacity: 0.6;
  }
</style>
