<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";
  import StatusDot from "./StatusDot.svelte";
  import type { IconName } from "./icons";

  type Props = HTMLAttributes<HTMLElement> & {
    title?: string;
    /** Small muted text after the title ("live", "last 30s"). */
    subtitle?: string;
    icon?: IconName;
    /** Pulsing green dot after the title. */
    live?: boolean;
    /** Right side of the header. */
    actions?: Snippet;
    /** Inline content immediately after the title. */
    titleExtra?: Snippet;
    /** Pinned under the body, separated by a border. */
    footer?: Snippet;
    variant?: "default" | "sunken" | "outline";
    padding?: "none" | "sm" | "md" | "lg";
    /** Makes the whole card a hover target (pair with onclick / a link inside). */
    interactive?: boolean;
    children?: Snippet;
  };
  let {
    title,
    subtitle,
    icon,
    live = false,
    actions,
    titleExtra,
    footer,
    variant = "default",
    padding = "md",
    interactive = false,
    class: className = "",
    children,
    ...rest
  }: Props = $props();
</script>

<section {...rest} class="card {variant} p-{padding} {className}" class:interactive>
  {#if title || actions}
    <header>
      {#if title}
        <h3 class="title">
          {#if icon}<span class="ico"><Icon name={icon} /></span>{/if}
          {title}
          {#if subtitle}<span class="sub">{subtitle}</span>{/if}
          {#if live}<StatusDot status="active" pulse label="Live" />{/if}
          {#if titleExtra}<span class="title-extra">{@render titleExtra()}</span>{/if}
        </h3>
      {/if}
      {#if actions}<div class="actions">{@render actions()}</div>{/if}
    </header>
  {/if}
  {#if children}<div class="body">{@render children()}</div>{/if}
  {#if footer}<footer>{@render footer()}</footer>{/if}
</section>

<style>
  .card {
    --pad: var(--space-5);
    display: flex; flex-direction: column; gap: var(--space-3);
    padding: var(--pad);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xs);
    min-width: 0;
  }
  .p-none { --pad: 0; gap: 0; }
  .p-sm { --pad: var(--space-3); gap: var(--space-2); }
  .p-lg { --pad: var(--space-6); gap: var(--space-4); }
  .sunken { background: var(--color-surface-sunken); box-shadow: none; }
  .outline { background: transparent; box-shadow: none; }
  .interactive { cursor: pointer; transition: border-color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard); }
  .interactive:hover { border-color: var(--color-border-strong); box-shadow: var(--shadow-md); }
  .interactive:focus-visible { outline: none; box-shadow: var(--shadow-focus); }

  header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); min-height: 24px; }
  .p-none header { padding: var(--space-4) var(--space-5) 0; }
  .title {
    display: flex; align-items: center; gap: var(--space-2); min-width: 0;
    font-family: var(--font-heading); font-size: var(--text-xs); font-weight: var(--font-weight-heading);
    letter-spacing: 0; line-height: var(--leading-snug); color: var(--color-text);
  }
  .ico { display: flex; color: var(--color-text-subtle); font-size: var(--icon-md); }
  .sub { font-family: var(--font-body); font-weight: var(--font-weight-regular); font-size: var(--text-3xs); color: var(--color-text-subtle); }
  .title-extra { display: inline-flex; align-items: center; }
  .actions { display: flex; align-items: center; gap: var(--space-1); flex-shrink: 0; }
  .body { min-width: 0; }
  footer { margin: 0 calc(var(--pad) * -1) calc(var(--pad) * -1); padding: var(--space-3) var(--pad); border-top: 1px solid var(--color-border); }
</style>
