<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import ProgressBar from "./ProgressBar.svelte";
  import type { IconName } from "./icons";

  type Tone = "info" | "success" | "warning" | "danger" | "neutral";
  type Props = {
    tone?: Tone;
    title?: string;
    /** Overrides the tone's default icon. Pass `null` to hide it. */
    icon?: IconName | null;
    /** 0–100: adds a progress bar (downloads, syncs). */
    progress?: number;
    /** Right-aligned action (Button / LinkButton). */
    action?: Snippet;
    ondismiss?: () => void;
    children?: Snippet;
    class?: string;
  };
  let { tone = "info", title, icon, progress, action, ondismiss, children, class: className = "" }: Props = $props();

  const DEFAULT_ICON: Record<Tone, IconName> = { info: "info", success: "check-circle", warning: "alert", danger: "alert-circle", neutral: "info" };
  const ico = $derived(icon === null ? null : (icon ?? DEFAULT_ICON[tone]));
</script>

<div class="banner {tone} {className}" role={tone === "danger" ? "alert" : "status"}>
  {#if ico}<span class="ico"><Icon name={ico} /></span>{/if}
  <div class="content">
    {#if title}<div class="title">{title}</div>{/if}
    {#if children}<div class="text">{@render children()}</div>{/if}
    {#if progress !== undefined}
      <div class="prog">
        <ProgressBar value={progress} size="xs" tone={tone === "neutral" ? "primary" : tone === "success" ? "primary" : tone} label={title ?? "Progress"} />
        <span>{Math.round(progress)}%</span>
      </div>
    {/if}
  </div>
  {#if action}<div class="action">{@render action()}</div>{/if}
  {#if ondismiss}<IconButton icon="x" label="Dismiss" size="sm" onclick={ondismiss} class="dismiss" />{/if}
</div>

<style>
  .banner {
    --fg: var(--color-text-muted); --bg: var(--color-surface-sunken); --accent: var(--color-border-strong);
    display: flex; align-items: flex-start; gap: var(--space-3);
    padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background: var(--bg); color: var(--fg);
    box-shadow: inset 3px 0 0 var(--accent);
    font-size: var(--text-2xs); line-height: var(--leading-normal);
  }
  .info { --fg: var(--color-info-text); --bg: var(--color-info-subtle); --accent: var(--color-info); }
  .success { --fg: var(--color-success-text); --bg: var(--color-success-subtle); --accent: var(--color-success); }
  .warning { --fg: var(--color-warning-text); --bg: var(--color-warning-subtle); --accent: var(--color-warning); }
  .danger { --fg: var(--color-danger-text); --bg: var(--color-danger-subtle); --accent: var(--color-danger); }
  .ico { display: flex; padding-top: 2px; font-size: var(--icon-md); }
  .content { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .title { font-weight: var(--font-weight-semibold); }
  .text :global(strong) { font-weight: var(--font-weight-semibold); }
  .prog { display: flex; align-items: center; gap: var(--space-3); margin-top: var(--space-2); font-variant-numeric: tabular-nums; font-size: var(--text-3xs); }
  .action { flex-shrink: 0; align-self: center; }
  .banner :global(.dismiss) { margin: -2px -2px 0 0; color: inherit; }
</style>
