<script lang="ts">
  import Avatar from "./Avatar.svelte";

  type Person = { name: string; src?: string };
  type Props = { people: Person[]; max?: number; size?: "xs" | "sm" | "md"; class?: string };
  let { people, max = 3, size = "sm", class: className = "" }: Props = $props();
  const shown = $derived(people.slice(0, max));
  const rest = $derived(people.length - shown.length);
</script>

<span class="stack {size} {className}" title={people.map((p) => p.name).join(", ")}>
  {#each shown as p (p.name)}<span class="ring"><Avatar name={p.name} src={p.src} {size} /></span>{/each}
  {#if rest > 0}<span class="ring more">+{rest}</span>{/if}
</span>

<style>
  .stack { display: inline-flex; align-items: center; }
  .ring { display: inline-flex; border-radius: 50%; box-shadow: 0 0 0 2px var(--color-surface); }
  .ring + .ring { margin-left: -6px; }
  .more {
    display: inline-grid; place-items: center; height: 24px; min-width: 24px; padding: 0 4px;
    background: var(--color-surface-sunken); color: var(--color-text-muted); font-size: 0.65rem; font-weight: var(--font-weight-semibold);
    border-radius: var(--radius-full);
  }
  .xs .more { height: 20px; min-width: 20px; }
  .md .more { height: 32px; min-width: 32px; font-size: var(--text-3xs); }
</style>
