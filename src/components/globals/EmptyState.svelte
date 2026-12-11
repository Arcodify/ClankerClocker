<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import Spinner from "./Spinner.svelte";
  import type { IconName } from "./icons";

  type Props = {
    title: string;
    description?: string;
    icon?: IconName;
    loading?: boolean;
    action?: Snippet;
    /** sm: inline in a card/table · md: fills a pane */
    size?: "sm" | "md";
    density?: "default" | "compact";
    bordered?: boolean;
    class?: string;
  };
  let { title, description, icon, loading = false, action, size = "md", density = "default", bordered = false, class: className = "" }: Props = $props();
</script>

<div class="empty {size} {density} {className}" class:bordered role={loading ? "status" : undefined}>
  {#if loading}
    <Spinner size={size === "sm" ? "md" : "lg"} label={title} />
  {:else if icon}
    <span class="ico"><Icon name={icon} /></span>
  {/if}
  <div class="title">{title}</div>
  {#if description}<p>{description}</p>{/if}
  {#if action}<div class="action">{@render action()}</div>{/if}
</div>

<style>
  .empty {
    display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    gap: var(--space-2); padding: var(--space-10) var(--space-6); color: var(--color-text-muted);
  }
  .sm { padding: var(--space-6) var(--space-4); gap: var(--space-1); }
  .bordered { border: 1px dashed var(--color-border-strong); border-radius: var(--radius-lg); }
  .empty :global(.spinner) { color: var(--color-primary); margin-bottom: var(--space-1); }
  .ico {
    display: grid; place-items: center; width: 44px; height: 44px; margin-bottom: var(--space-1);
    border-radius: var(--radius-lg); background: var(--color-surface-sunken); color: var(--color-text-subtle); font-size: var(--icon-lg);
  }
  .sm .ico { width: 36px; height: 36px; }
  .title { font-size: var(--text-xs); font-weight: var(--font-weight-semibold); color: var(--color-text); }
  .sm .title { font-size: var(--text-2xs); font-weight: var(--font-weight-medium); }
  .compact { flex-direction: row; justify-content: flex-start; text-align: left; gap: var(--space-2); padding: var(--space-2) var(--space-3); }
  .compact .ico { width: var(--icon-lg); height: var(--icon-lg); margin-bottom: 0; border-radius: var(--radius-sm); font-size: var(--icon-sm); }
  .compact .title { font-size: var(--text-3xs); }
  p { margin: 0; max-width: 40ch; font-size: var(--text-2xs); line-height: var(--leading-normal); }
  .action { margin-top: var(--space-2); }
</style>
