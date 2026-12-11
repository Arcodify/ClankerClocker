<script lang="ts">
  import IconButton from "./IconButton.svelte";

  type Props = {
    /** 0-based. */
    page?: number;
    pages: number;
    /** With pageSize, shows "26–50 of 132" instead of "Page 2 of 6". */
    total?: number;
    pageSize?: number;
    onchange?: (page: number) => void;
    class?: string;
  };
  let { page = $bindable(0), pages, total, pageSize, onchange, class: className = "" }: Props = $props();

  function go(p: number) {
    page = Math.max(0, Math.min(pages - 1, p));
    onchange?.(page);
  }
  const text = $derived(
    total !== undefined && pageSize
      ? `${total === 0 ? 0 : page * pageSize + 1}–${Math.min(total, (page + 1) * pageSize)} of ${total}`
      : `Page ${pages === 0 ? 0 : page + 1} of ${pages}`,
  );
</script>

<nav class="pg {className}" aria-label="Pagination">
  <span class="info" aria-live="polite">{text}</span>
  <IconButton icon="chevron-left" label="Previous page" size="md" variant="secondary" disabled={page <= 0} onclick={() => go(page - 1)} />
  <IconButton icon="chevron-right" label="Next page" size="md" variant="secondary" disabled={page >= pages - 1} onclick={() => go(page + 1)} />
</nav>

<style>
  .pg { display: inline-flex; align-items: center; gap: var(--space-1); }
  .info { margin-right: var(--space-2); font-size: var(--text-2xs); color: var(--color-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>
