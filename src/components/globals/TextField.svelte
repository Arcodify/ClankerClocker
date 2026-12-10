<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Field from "./Field.svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  type Props = Omit<HTMLInputAttributes, "size"> & {
    value?: string | number | null;
    label?: string;
    hint?: string;
    error?: string;
    size?: "sm" | "md" | "lg";
    /** Leading icon inside the input. */
    icon?: IconName;
    /** Content inside the input on the right (unit, button…). */
    trailing?: Snippet;
    /** Right side of the label row. */
    aside?: Snippet;
    element?: HTMLInputElement;
  };

  let {
    value = $bindable(""),
    element = $bindable(),
    label,
    hint,
    error,
    size = "md",
    icon,
    trailing,
    aside,
    required,
    id,
    class: className = "",
    ...rest
  }: Props = $props();
</script>

<Field {label} {hint} {error} {aside} required={!!required} {id} class={className}>
  {#snippet children({ id, describedBy, invalid })}
    <div class="wrap" class:has-icon={icon} class:has-trailing={trailing}>
      {#if icon}<span class="lead"><Icon name={icon} /></span>{/if}
      <input
        {...rest}
        bind:this={element}
        bind:value
        {id}
        {required}
        class="cc-control {size}"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      {#if trailing}<span class="trail">{@render trailing()}</span>{/if}
    </div>
  {/snippet}
</Field>

<style>
  .wrap { position: relative; display: flex; align-items: center; }
  .lead, .trail { position: absolute; display: flex; align-items: center; color: var(--color-text-subtle); pointer-events: none; }
  .lead { left: var(--space-3); font-size: var(--icon-md); }
  .trail { right: var(--space-2); pointer-events: auto; font-size: var(--text-2xs); }
  .has-icon :global(input) { padding-left: calc(var(--space-3) + var(--icon-md) + var(--space-2)); }
  .has-trailing :global(input) { padding-right: var(--space-12); }
</style>
