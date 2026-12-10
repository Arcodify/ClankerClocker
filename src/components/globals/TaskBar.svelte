<script lang="ts">
  import type { Snippet } from "svelte";

  /** "Now tracking" strip: what you're on + its timer + actions (IconButtons, End Button). */
  type Props = {
    name: string;
    /** Mono key before the name, e.g. "CORE-142". */
    keyLabel?: string;
    label?: string;
    timer: string;
    paused?: boolean;
    actions?: Snippet;
    class?: string;
  };
  let { name, keyLabel, label = "Working on", timer, paused = false, actions, class: className = "" }: Props = $props();
</script>

<div class="tb {className}" class:paused>
  <span class="pulse" aria-hidden="true"></span>
  <div class="info">
    <span class="label">{label}</span>
    <span class="name" title={name}>{#if keyLabel}<span class="key">{keyLabel}</span>{/if}{name}</span>
  </div>
  <span class="timer">{timer}</span>
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</div>

<style>
  .tb {
    display: flex; align-items: center; gap: var(--space-3);
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    background: var(--color-primary-subtle); border: 1px solid var(--green-200); border-radius: var(--radius-lg);
  }
  :global([data-theme="dark"]) .tb { border-color: var(--green-900); }
  .pulse { position: relative; width: 8px; height: 8px; border-radius: 50%; background: var(--color-primary); flex-shrink: 0; }
  .pulse::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--color-primary); animation: tb-pulse 1.8s var(--ease-out) infinite; }
  @keyframes tb-pulse { from { transform: scale(1); opacity: 0.6; } to { transform: scale(2.8); opacity: 0; } }
  .paused { background: var(--color-warning-subtle); border-color: var(--color-warning); }
  .paused .pulse { background: var(--color-warning); }
  .paused .pulse::after { display: none; }
  .info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .label { font-size: 0.68rem; font-weight: var(--font-weight-semibold); text-transform: uppercase; letter-spacing: var(--tracking-wide); color: var(--color-primary-text); }
  .paused .label { color: var(--color-warning-text); }
  .name { font-size: var(--text-xs); font-weight: var(--font-weight-medium); color: var(--color-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .key { font-family: var(--font-mono); font-size: var(--text-3xs); color: var(--color-text-subtle); margin-right: var(--space-2); }
  .timer { font-family: var(--font-heading); font-size: var(--text-md); font-weight: var(--font-weight-regular); font-variant-numeric: tabular-nums; color: var(--color-text); }
  .actions { display: flex; align-items: center; gap: 2px; }
</style>
