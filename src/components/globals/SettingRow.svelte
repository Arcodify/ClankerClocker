<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  /** Title + description on the left, a control (Button, Switch, Select) on the right.
   *  Stack several inside a Card with padding="none" for a settings list. */
  type Props = { title: string; description?: string; icon?: IconName; control?: Snippet; class?: string };
  let { title, description, icon, control, class: className = "" }: Props = $props();
</script>

<div class="sr cc-setting-row {className}">
  {#if icon}<span class="ico"><Icon name={icon} /></span>{/if}
  <div class="text">
    <div class="title">{title}</div>
    {#if description}<div class="desc">{description}</div>{/if}
  </div>
  {#if control}<div class="control">{@render control()}</div>{/if}
</div>

<style>
  .sr { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4) var(--space-5); }
  :global(.cc-setting-row + .cc-setting-row) { border-top: 1px solid var(--color-border); }
  .ico {
    display: grid; place-items: center; width: 36px; height: 36px; flex-shrink: 0; border-radius: var(--radius-md);
    background: var(--color-surface-sunken); color: var(--color-text-muted); font-size: var(--icon-lg);
  }
  .text { flex: 1; min-width: 0; }
  .title { font-size: var(--text-xs); font-weight: var(--font-weight-semibold); color: var(--color-text); }
  .desc { margin-top: 2px; font-size: var(--text-2xs); color: var(--color-text-muted); line-height: var(--leading-normal); max-width: 60ch; }
  .control { flex-shrink: 0; display: flex; align-items: center; gap: var(--space-2); }
</style>
