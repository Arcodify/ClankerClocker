<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    size?: "sm" | "md" | "lg" | "full";
    padding?: "none" | "sm" | "md" | "lg";
    gap?: "none" | "sm" | "md" | "lg";
    align?: "start" | "center";
    justify?: "start" | "center";
    children: Snippet;
    class?: string;
  };

  let {
    size = "md",
    padding = "md",
    gap = "none",
    align = "start",
    justify = "start",
    children,
    class: className = "",
  }: Props = $props();
</script>

<div
  class="shell {size} {padding} {gap} align-{align} justify-{justify} {className}"
>
  {@render children()}
</div>

<style>
  .shell {
    box-sizing: border-box;
    width: 100%;
    min-height: 100%;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }
  .sm {
    max-width: 24rem;
  }
  .md {
    max-width: 40rem;
  }
  .lg {
    max-width: 64rem;
  }
  .full {
    max-width: none;
  }
  .none {
    padding: 0;
  }
  .sm:not(.none) {
    padding: var(--space-3);
  }
  .md:not(.none) {
    padding: var(--space-4);
  }
  .lg:not(.none) {
    padding: var(--space-6);
  }
  .gap-none {
    gap: 0;
  }
  .gap-sm {
    gap: var(--space-2);
  }
  .gap-md {
    gap: var(--space-4);
  }
  .gap-lg {
    gap: var(--space-8);
  }
  .align-start {
    align-items: stretch;
  }
  .align-center {
    align-items: center;
  }
  .justify-start {
    justify-content: flex-start;
  }
  .justify-center {
    justify-content: center;
  }
</style>
