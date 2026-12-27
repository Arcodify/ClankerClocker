<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";

  type Props = Omit<HTMLInputAttributes, "type" | "size"> & {
    checked?: boolean;
    indeterminate?: boolean;
    label?: string;
    description?: string;
    /** Circular box, for an on/off option in a legend or toolbar. */
    round?: boolean;
  };
  const uid = $props.id();
  let {
    checked = $bindable(false),
    indeterminate = $bindable(false),
    label,
    description,
    round = false,
    disabled,
    id = uid,
    class: className = "",
    ...rest
  }: Props = $props();
</script>

<label class="cb {className}" class:disabled class:round for={id}>
  <span class="box">
    <input {...rest} {id} type="checkbox" bind:checked bind:indeterminate {disabled} aria-describedby={description ? `${id}-desc` : undefined} />
    <span class="mark" aria-hidden="true">
      {#if indeterminate}<span class="dash"></span>{:else if checked}<Icon name="check" strokeWidth={3} />{/if}
    </span>
  </span>
  {#if label || description}
    <span class="text">
      {#if label}<span class="title">{label}</span>{/if}
      {#if description}<span class="desc" id="{id}-desc">{description}</span>{/if}
    </span>
  {/if}
</label>

<style>
  .cb { display: inline-flex; align-items: flex-start; gap: var(--space-2); cursor: pointer; }
  .box { position: relative; width: 18px; height: 18px; flex-shrink: 0; margin-top: 1px; }
  input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: inherit; }
  .mark {
    position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none;
    border: 1.5px solid var(--color-border-strong); border-radius: 5px; background: var(--color-surface);
    color: var(--color-on-primary); font-size: 12px;
    transition: background-color var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard);
  }
  .round .mark { border-radius: var(--radius-full); }
  .cb:hover .mark { border-color: var(--neutral-400); }
  input:checked + .mark, input:indeterminate + .mark { background: var(--color-primary); border-color: var(--color-primary); }
  input:focus-visible + .mark { box-shadow: var(--shadow-focus); }
  .dash { width: 8px; height: 2px; border-radius: 1px; background: currentColor; }
  .text { display: flex; flex-direction: column; gap: 2px; }
  .title { font-size: var(--text-xs); color: var(--color-text); line-height: 1.35; }
  .desc { font-size: var(--text-2xs); color: var(--color-text-muted); }
  .disabled { cursor: not-allowed; opacity: 0.55; }
</style>
