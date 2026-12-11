<script lang="ts" generics="T extends Record<string, any>">
  import type { Snippet } from "svelte";
  import EmptyState from "./EmptyState.svelte";
  import Icon from "./Icon.svelte";

  type Column = {
    key: keyof T & string;
    label: string;
    align?: "left" | "right" | "center";
    /** Monospace + tabular numbers (times, durations, IDs). */
    mono?: boolean;
    width?: string;
    sortable?: boolean;
    /** Keeps this column visible while the table scrolls horizontally. */
    sticky?: boolean;
  };
  type Sort = { key: string; dir: "asc" | "desc" } | null;
  type Props = {
    columns: Column[];
    rows: T[];
    /** Custom cell renderer. Fall back to row[column.key] when it renders nothing for a column. */
    cell?: Snippet<[T, Column]>;
    rowKey?: (row: T, i: number) => string | number;
    onrowclick?: (row: T) => void;
    sort?: Sort;
    loading?: boolean;
    empty?: string;
    dense?: boolean;
    /** Max height before the body scrolls (header stays sticky). */
    maxHeight?: string;
    class?: string;
  };
  let {
    columns,
    rows,
    cell,
    rowKey = (_r, i) => i,
    onrowclick,
    sort = $bindable(null),
    loading = false,
    empty = "Nothing to show",
    dense = false,
    maxHeight,
    class: className = "",
  }: Props = $props();

  const sorted = $derived.by(() => {
    if (!sort) return rows;
    const { key, dir } = sort;
    const m = dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = a[key],
        y = b[key];
      if (x == null) return 1;
      if (y == null) return -1;
      return (
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), undefined, { numeric: true })) *
        m
      );
    });
  });

  function toggleSort(c: Column) {
    if (!c.sortable) return;
    sort =
      !sort || sort.key !== c.key
        ? { key: c.key, dir: "asc" }
        : sort.dir === "asc"
          ? { key: c.key, dir: "desc" }
          : null;
  }
</script>

<div class="wrap {className}" style:max-height={maxHeight}>
  <table class:dense class:clickable={!!onrowclick}>
    <thead>
      <tr>
        {#each columns as c (c.key)}
          {@const active = sort?.key === c.key}
          <th
            style:width={c.width}
            class={c.align ?? "left"}
            class:sticky={c.sticky}
            aria-sort={active
              ? sort?.dir === "asc"
                ? "ascending"
                : "descending"
              : undefined}
          >
            {#if c.sortable}
              <button
                type="button"
                class="sort"
                class:active
                onclick={() => toggleSort(c)}
              >
                {c.label}
                <Icon
                  name={active && sort?.dir === "desc"
                    ? "chevron-down"
                    : "chevron-up"}
                  size="var(--icon-sm)"
                  class="sort-ico"
                />
              </button>
            {:else}
              {c.label}
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    {#if !loading && sorted.length}
      <tbody>
        {#each sorted as row, i (rowKey(row, i))}
          <tr
            onclick={onrowclick ? () => onrowclick(row) : undefined}
            onkeydown={onrowclick
              ? (e) => e.key === "Enter" && onrowclick(row)
              : undefined}
            tabindex={onrowclick ? 0 : undefined}
          >
            {#each columns as c (c.key)}
              <td class={c.align ?? "left"} class:mono={c.mono} class:sticky={c.sticky}>
                {#if cell}{@render cell(row, c)}{:else}{row[c.key] ?? "—"}{/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    {/if}
  </table>
  {#if loading}
    <EmptyState loading title="Loading…" size="sm" />
  {:else if !sorted.length}
    <EmptyState title={empty} size="sm" />
  {/if}
</div>

<style>
  .wrap {
    overflow: auto;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: var(--text-2xs);
  }
  th {
    position: sticky;
    top: 0;
    z-index: 1;
    height: 36px;
    padding: 0 var(--space-4);
    background: var(--color-surface-sunken);
    border-bottom: 1px solid var(--color-border);
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-muted);
    letter-spacing: var(--tracking-wide);
    white-space: nowrap;
  }
  th.sticky,
  td.sticky {
    position: sticky;
    left: 0;
    background: var(--color-surface);
    z-index: 2;
    border-right: 1px solid var(--color-border);
  }
  th.sticky {
    background: var(--color-surface-sunken);
    z-index: 3;
  }
  td {
    height: 44px;
    padding: 0 var(--space-4);
    border-bottom: 1px solid var(--color-border);
    color: var(--color-text);
    vertical-align: middle;
  }
  .dense td {
    height: 34px;
  }
  .dense th {
    height: 30px;
  }
  tbody tr:last-child td {
    border-bottom: 0;
  }
  tbody tr {
    transition: background-color var(--duration-fast) var(--ease-standard);
  }
  tbody tr:hover {
    background: var(--color-surface-sunken);
  }
  .clickable tbody tr {
    cursor: pointer;
  }
  tbody tr:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--color-focus);
  }
  .left {
    text-align: left;
  }
  .right {
    text-align: right;
  }
  .center {
    text-align: center;
  }
  .mono {
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    font-variant-numeric: tabular-nums;
    color: var(--color-text-muted);
  }
  .sort {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    font: inherit;
    color: inherit;
    letter-spacing: inherit;
  }
  .sort:hover,
  .sort.active {
    color: var(--color-text);
  }
  .sort :global(.sort-ico) {
    opacity: 0;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
  .sort:hover :global(.sort-ico),
  .sort.active :global(.sort-ico) {
    opacity: 1;
  }
  .sort:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
    border-radius: var(--radius-sm);
  }
</style>
