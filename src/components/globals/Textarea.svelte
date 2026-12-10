<script lang="ts">
  import type { HTMLTextareaAttributes } from "svelte/elements";
  import Field from "./Field.svelte";

  type Props = HTMLTextareaAttributes & {
    value?: string;
    label?: string;
    hint?: string;
    error?: string;
    /** Show "n / maxlength" under the field when maxlength is set. */
    counter?: boolean;
    element?: HTMLTextAreaElement;
  };
  let {
    value = $bindable(""),
    element = $bindable(),
    label,
    hint,
    error,
    counter = false,
    rows = 3,
    id,
    required,
    maxlength,
    class: className = "",
    ...rest
  }: Props = $props();
</script>

<Field {label} {hint} {error} required={!!required} {id} class={className}>
  {#snippet children({ id, describedBy, invalid })}
    <textarea
      {...rest}
      bind:this={element}
      bind:value
      {id}
      {rows}
      {required}
      {maxlength}
      class="cc-control"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    ></textarea>
    {#if counter && maxlength}
      <span class="count">{value?.length ?? 0} / {maxlength}</span>
    {/if}
  {/snippet}
</Field>

<style>
  .count { align-self: flex-end; margin-top: -2px; font-size: var(--text-3xs); color: var(--color-text-subtle); font-variant-numeric: tabular-nums; }
</style>
