<script lang="ts">
  import type { Snippet } from "svelte";
  import PageFooter from "./PageFooter.svelte";
  import PageHeader from "./PageHeader.svelte";
  import PageShell from "./PageShell.svelte";

  /** Full-height screen: header, scrolling body, optional tabs and footer. */
  type Props = {
    title: string;
    subtitle?: string;
    onback?: () => void;
    actions?: Snippet;
    /** Pinned under the header (tabs). */
    subheader?: Snippet;
    /** Pinned at the bottom (primary actions). */
    footer?: Snippet;
    children: Snippet;
  };
  let { title, subtitle, onback, actions, subheader, footer, children }: Props = $props();
</script>

<div class="page">
  <PageHeader {title} {subtitle} {onback} {actions} constrained />
  {#if subheader}<div class="subheader">{@render subheader()}</div>{/if}
  <div class="body">
    <PageShell size="md" padding="md" gap="md">{@render children()}</PageShell>
  </div>
  {#if footer}<PageFooter>{@render footer()}</PageFooter>{/if}
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .subheader {
    padding: 0 var(--space-4);
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
</style>
