<script lang="ts">
  import type { Snippet } from "svelte";
  import IconButton from "./IconButton.svelte";

  /** Label → value pairs (issue properties, session details). `content` wins over `value`.
   *  `secret` masks the value behind an eye button. */
  type Item = { label: string; value?: string | number | null; content?: Snippet; secret?: boolean };
  type Props = { items: Item[]; labelWidth?: string; density?: "default" | "compact"; class?: string };
  let { items, labelWidth = "112px", density = "default", class: className = "" }: Props = $props();

  let shown = $state<Record<string, boolean>>({});
</script>

<dl class="pl {density} {className}" style:--lw={labelWidth}>
  {#each items as it (it.label)}
    <dt>{it.label}</dt>
    <dd>
      {#if it.content}
        {@render it.content()}
      {:else if it.value === undefined || it.value === null || it.value === ""}
        <span class="none">—</span>
      {:else if it.secret}
        <span class="secret">{shown[it.label] ? it.value : "••••••••"}</span>
        <IconButton
          size="sm"
          icon={shown[it.label] ? "eye-off" : "eye"}
          label={`${shown[it.label] ? "Hide" : "Show"} ${it.label}`}
          onclick={() => (shown[it.label] = !shown[it.label])}
        />
      {:else}
        {it.value}
      {/if}
    </dd>
  {/each}
</dl>

<style>
  .pl { display: grid; grid-template-columns: var(--lw) minmax(0, 1fr); margin: 0; font-size: var(--text-xs); }
  dt, dd { display: flex; align-items: center; min-height: 36px; margin: 0; }
  dt { font-size: var(--text-2xs); color: var(--color-text-muted); }
  dd { gap: var(--space-2); color: var(--color-text); min-width: 0; }
  .none { color: var(--color-text-subtle); }
  .secret { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .compact { row-gap: var(--space-1); align-items: baseline; }
  .compact dt, .compact dd { min-height: 0; }
</style>
