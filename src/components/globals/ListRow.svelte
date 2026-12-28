<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  /**
   * Selectable row for dense lists (issues, members).
   *   leading  → priority / avatar / checkbox
   *   children → title (truncates)
   *   trailing → badges, avatars, timestamps
   */
  type Props = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onclick" | "ondblclick"> & {
    selected?: boolean;
    /** Currently tracked: green accent bar. */
    tracking?: boolean;
    density?: "default" | "compact";
    indent?: number;
    leading?: Snippet;
    trailing?: Snippet;
    /** Muted mono key before the title (e.g. "CORE-142"). */
    keyLabel?: string;
    /** Muted text after the title. */
    secondary?: string;
    onclick?: () => void;
    ondblclick?: () => void;
    children: Snippet;
    class?: string;
  };
  let {
    selected = false,
    tracking = false,
    density = "default",
    indent = 0,
    leading,
    trailing,
    keyLabel,
    secondary,
    onclick,
    ondblclick,
    children,
    class: className = "",
    ...rest
  }: Props = $props();
</script>

<div
  {...rest}
  class="lr {density} {className}"
  class:selected
  class:tracking
  style:--indent={indent}
  role="option"
  aria-selected={selected}
  tabindex={selected ? 0 : -1}
  {onclick}
  {ondblclick}
  onkeydown={(e) => e.key === "Enter" && onclick?.()}
>
  {#if leading}<span class="lead">{@render leading()}</span>{/if}
  {#if keyLabel}<span class="key">{keyLabel}</span>{/if}
  <span class="title">{@render children()}</span>
  {#if secondary}<span class="secondary">{secondary}</span>{/if}
  {#if trailing}<span class="trail">{@render trailing()}</span>{/if}
</div>

<style>
  .lr {
    position: relative; display: flex; align-items: center; gap: var(--space-3);
    min-height: 40px; padding: 0 var(--space-4) 0 calc(var(--space-4) + var(--indent) * 20px);
    border-bottom: 1px solid var(--color-border);
    font-size: var(--text-xs); color: var(--color-text); cursor: pointer;
    transition: background-color var(--duration-fast) var(--ease-standard);
  }
  .lr:hover { background: var(--color-surface-sunken); }
  .selected, .selected:hover { background: var(--color-primary-subtle); }
  .tracking::before { content: ""; position: absolute; left: 0; top: 6px; bottom: 6px; width: 3px; border-radius: 0 3px 3px 0; background: var(--color-primary); }
  .lr:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--color-focus); }
  .lead, .trail { display: flex; align-items: center; gap: var(--space-2); flex-shrink: 0; }
  .trail { margin-left: auto; }
  .key { flex-shrink: 0; font-family: var(--font-mono); font-size: var(--text-3xs); color: var(--color-text-subtle); min-width: 64px; }
  .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: var(--font-weight-medium); }
  /* Secondary only takes the space left after the title (basis 0), so names
     stay whole and the secondary text truncates first. */
  .secondary { min-width: 0; flex: 1 1 0%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-subtle); font-size: var(--text-2xs); }
  .compact { min-height: 36px; gap: var(--space-2); padding-left: calc(var(--space-3) + var(--indent) * var(--space-4)); padding-right: var(--space-3); }
  .compact .key { min-width: 56px; font-size: 0.8em; }
  .compact .title { font-weight: var(--font-weight-regular); color: var(--color-text); }
  .compact.selected .title { color: var(--color-text); }
</style>
