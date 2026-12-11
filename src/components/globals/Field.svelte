<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";

  /**
   * Label + control + hint/error wrapper. Used by TextField, Select, Textarea.
   * Wrap any custom control with it: the snippet receives the ids for a11y wiring.
   */
  type Props = {
    label?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    id?: string;
    /** Optional element on the right of the label (e.g. a LinkButton). */
    aside?: Snippet;
    class?: string;
    children: Snippet<[{ id: string; describedBy: string | undefined; invalid: boolean }]>;
  };
  const uid = $props.id();
  let { label, hint, error, required = false, id = uid, aside, class: className = "", children }: Props = $props();

  const msgId = $derived(error || hint ? `${id}-msg` : undefined);
</script>

<div class="field {className}">
  {#if label || aside}
    <div class="top">
      {#if label}<label for={id}>{label}{#if required}<span class="req" aria-hidden="true">*</span>{/if}</label>{/if}
      {#if aside}<span class="aside">{@render aside()}</span>{/if}
    </div>
  {/if}
  {@render children({ id, describedBy: msgId, invalid: !!error })}
  {#if error}
    <p class="msg error" id={msgId}><Icon name="alert-circle" />{error}</p>
  {:else if hint}
    <p class="msg" id={msgId}>{hint}</p>
  {/if}
</div>

<style>
  .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .top { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-2); }
  label { font-size: var(--text-2xs); font-weight: var(--font-weight-medium); color: var(--color-text); line-height: var(--leading-snug); }
  .req { color: var(--color-danger-text); margin-left: 2px; }
  .aside { font-size: var(--text-2xs); }
  .msg { margin: 0; display: flex; align-items: center; gap: 5px; font-size: var(--text-3xs); line-height: var(--leading-snug); color: var(--color-text-muted); }
  .msg.error { color: var(--color-danger-text); }
</style>
