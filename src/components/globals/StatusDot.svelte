<script lang="ts">
  import type { Status } from "./types";

  type Props = { status: Status; pulse?: boolean; size?: "sm" | "md" | "lg"; label?: string; class?: string };
  let { status, pulse = false, size = "md", label, class: className = "" }: Props = $props();
</script>

<span class="dot {status} {size} {className}" class:pulse role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}></span>

<style>
  .dot { position: relative; display: inline-block; flex-shrink: 0; border-radius: 50%; background: currentColor; }
  .sm { width: 6px; height: 6px; }
  .md { width: 8px; height: 8px; }
  .lg { width: 10px; height: 10px; }
  .active { color: var(--color-success); }
  .break { color: var(--color-warning); }
  .danger { color: var(--color-danger); }
  .call { color: var(--color-info); }
  .idle { color: var(--neutral-400); }
  .offline { color: var(--neutral-400); background: transparent; box-shadow: inset 0 0 0 1.5px currentColor; }
  .pulse::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit; background: currentColor;
    animation: dot-pulse 1.8s var(--ease-out) infinite;
  }
  @keyframes dot-pulse { 0% { transform: scale(1); opacity: 0.55; } 100% { transform: scale(2.8); opacity: 0; } }
</style>
