<script lang="ts">
  import type { Snippet } from "svelte";

  /** "Now tracking" strip: what you're on + its timer + actions (IconButtons, End Button). */
  type Props = {
    name: string;
    /** Mono key before the name, e.g. "CORE-142". */
    keyLabel?: string;
    label?: string;
    timer: string;
    timerPosition?: "start" | "end";
    size?: "sm" | "md";
    paused?: boolean;
    square?: boolean;
    actions?: Snippet;
    class?: string;
  };
  let {
    name,
    keyLabel,
    label = "Working on",
    timer,
    timerPosition = "end",
    size = "md",
    paused = false,
    square = false,
    actions,
    class: className = "",
  }: Props = $props();
  const timerParts = $derived.by(() => {
    const match = timer.match(/^(.*?)(:\d{2})$/);
    return match
      ? { main: match[1], seconds: match[2] }
      : { main: timer, seconds: "" };
  });
</script>

<div class="tb {size} {className}" class:paused class:square>
  {#if timerPosition === "start"}<span class="timer"><span class="timer-main">{timerParts.main}</span><span class="timer-seconds">{timerParts.seconds}</span></span>{/if}
  <div class="info">
  {#if label}<span class="label">{label}</span>{/if}
    <span class="name" title={name}>
      {#if keyLabel}<span class="key">{keyLabel}</span>{/if}{name}
    </span>
  </div>
  {#if timerPosition === "end"}<span class="timer">
    <span class="timer-main">{timerParts.main}</span><span
      class="timer-seconds"
    >
      {timerParts.seconds}
    </span>
  </span>{/if}
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</div>

<style>
  .tb {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    background: var(--color-primary-subtle);
    border: 1px solid var(--green-200);
    border-radius: var(--radius-lg);
  }
  :global([data-theme="dark"]) .tb {
    border-color: var(--green-900);
  }
  .paused {
    background: var(--color-warning-subtle);
    border-color: var(--color-warning);
  }
  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .label {
    font-size: 0.68rem;
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-wide);
    color: var(--color-primary-text);
  }
  .paused .label {
    color: var(--color-warning-text);
  }
  .sm {
    padding: var(--space-2) var(--space-3);
    gap: var(--space-3);
  }
  .sm .label {
    font-size: var(--text-3xs);
  }
  .sm .timer {
    font-size: var(--text-xs);
  }
  .name {
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .key {
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
    margin-right: var(--space-2);
  }
  .timer {
    display: inline-flex;
    align-items: baseline;
    font-family: var(--font-heading);
    font-size: var(--text-md);
    font-weight: var(--font-weight-regular);
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
    flex-shrink: 0;
  }
  .timer-seconds {
    margin-left: 0.08em;
    color: var(--color-text-subtle);
    font-size: 0.7em;
  }
  .actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: var(--space-2);
    flex-wrap: nowrap;
    white-space: nowrap;
  }
  .square { border-radius: 0; border-inline: 0; }
</style>
