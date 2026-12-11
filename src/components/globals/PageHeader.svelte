<script lang="ts">
  import type { Snippet } from "svelte";
  import IconButton from "./IconButton.svelte";

  type Props = {
    title: string;
    /** Muted line under the title. */
    subtitle?: string;
    /** Small mono tag next to the title (e.g. "v1.2.9"). */
    tag?: string;
    /** Shows a back arrow. */
    onback?: () => void;
    backLabel?: string;
    actions?: Snippet;
    /** Sticks to the top with a translucent background. */
    sticky?: boolean;
    /** Constrains the header content to the standard page width. */
    constrained?: boolean;
    class?: string;
  };
  let {
    title,
    subtitle,
    tag,
    onback,
    backLabel = "Back",
    actions,
    sticky = false,
    constrained = false,
    class: className = "",
  }: Props = $props();
</script>

<header class="ph {className}" class:sticky>
  <div class="inner" class:constrained>
    {#if onback}<IconButton
        icon="arrow-left"
        label={backLabel}
        onclick={onback}
      />{/if}
    <div class="titles">
      <div class="row">
        <h1>{title}</h1>
        {#if tag}<span class="tag">{tag}</span>{/if}
      </div>
      {#if subtitle}<p>{subtitle}</p>{/if}
    </div>
    {#if actions}<div class="actions">{@render actions()}</div>{/if}
  </div>
</header>

<style>
  .ph {
    min-height: 56px;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-bg);
  }
  .sticky {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background: color-mix(in srgb, var(--color-bg) 85%, transparent);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }
  @supports not (background: color-mix(in srgb, red 50%, blue)) {
    .sticky {
      background: var(--color-bg);
    }
  }
  .titles {
    flex: 1;
    min-width: 0;
  }
  .inner {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 56px;
    padding: var(--space-3) var(--space-4);
    box-sizing: border-box;
    width: 100%;
    margin: 0 auto;
  }
  .inner.constrained {
    max-width: 40rem;
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  h1 {
    font-family: var(--font-heading);
    font-size: var(--text-md);
    font-weight: var(--font-weight-heading);
    letter-spacing: 0;
    line-height: var(--leading-snug);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tag {
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
    padding: 1px 6px;
    border-radius: var(--radius-sm);
    background: var(--color-surface-sunken);
  }
  p {
    margin: 1px 0 0;
    font-size: var(--text-2xs);
    color: var(--color-text-muted);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    flex-shrink: 0;
  }
</style>
