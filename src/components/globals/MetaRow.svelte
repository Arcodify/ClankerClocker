<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  /** One compact line: icon · primary · muted secondary (truncates) · trailing. For feeds and "now active" rows. */
  type Props = { icon?: IconName; primary: string; secondary?: string; mono?: boolean; trailing?: Snippet; class?: string };
  let { icon, primary, secondary, mono = false, trailing, class: className = "" }: Props = $props();
</script>

<div class="mr {className}" class:mono title={secondary ? `${primary} ${secondary}` : primary}>
  {#if icon}<span class="ico"><Icon name={icon} /></span>{/if}
  <span class="p">{primary}</span>
  {#if secondary}<span class="s">{secondary}</span>{/if}
  {#if trailing}<span class="t">{@render trailing()}</span>{/if}
</div>

<style>
  .mr { display: flex; align-items: center; gap: var(--space-2); min-width: 0; min-height: 28px; font-size: var(--text-2xs); }
  .mono { font-family: var(--font-mono); font-size: var(--text-3xs); }
  .ico { display: flex; color: var(--color-text-subtle); font-size: var(--icon-sm); }
  .p { flex-shrink: 0; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: var(--font-weight-medium); color: var(--color-text); }
  .s { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-muted); }
  .t { margin-left: auto; flex-shrink: 0; color: var(--color-text-subtle); }
</style>
