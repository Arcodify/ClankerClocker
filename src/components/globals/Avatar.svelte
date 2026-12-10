<script lang="ts">
  import StatusDot from "./StatusDot.svelte";
  import type { Status } from "./types";

  type Props = { name: string; src?: string; size?: "xs" | "sm" | "md" | "lg"; status?: Status; class?: string };
  let { name, src, size = "sm", status, class: className = "" }: Props = $props();

  // Stable on-brand tint per person.
  const TINTS = ["primary", "info", "warning", "neutral", "success"] as const;
  const tint = $derived(TINTS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length]);
  const initials = $derived(
    name
      .replace(/@.*/, "")
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join("") || "?",
  );
  let failed = $state(false);
</script>

<span class="av {size} {tint} {className}" title={name}>
  {#if src && !failed}
    <img {src} alt={name} onerror={() => (failed = true)} />
  {:else}
    <span aria-hidden="true">{initials}</span><span class="sr-only">{name}</span>
  {/if}
  {#if status}<span class="st"><StatusDot {status} size="sm" /></span>{/if}
</span>

<style>
  .av {
    --s: 24px;
    position: relative; display: inline-grid; place-items: center; flex-shrink: 0;
    width: var(--s); height: var(--s); border-radius: 50%;
    font-size: calc(var(--s) * 0.4); font-weight: var(--font-weight-semibold); line-height: 1; letter-spacing: 0.02em;
    background: var(--bg); color: var(--fg);
  }
  .xs { --s: 20px; }
  .md { --s: 32px; }
  .lg { --s: 40px; }
  img { width: 100%; height: 100%; border-radius: inherit; object-fit: cover; }
  .primary { --bg: var(--color-primary-subtle); --fg: var(--color-primary-text); }
  .success { --bg: var(--green-100); --fg: var(--green-800); }
  .info { --bg: var(--color-info-subtle); --fg: var(--color-info-text); }
  .warning { --bg: var(--color-warning-subtle); --fg: var(--color-warning-text); }
  .neutral { --bg: var(--color-surface-sunken); --fg: var(--color-text-muted); }
  .st { position: absolute; right: -1px; bottom: -1px; display: flex; padding: 2px; border-radius: 50%; background: var(--color-surface); }
</style>
