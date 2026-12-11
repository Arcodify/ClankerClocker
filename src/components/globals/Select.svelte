<script lang="ts" generics="V extends string | number">
  import type { Snippet } from "svelte";
  import type { HTMLSelectAttributes } from "svelte/elements";
  import Field from "./Field.svelte";
  import Icon from "./Icon.svelte";

  type Option = { value: V; label: string; disabled?: boolean };
  type Props = Omit<HTMLSelectAttributes, "size" | "value"> & {
    value?: V;
    /** Pass options, or render <option>s as children. */
    options?: Option[];
    label?: string;
    hint?: string;
    error?: string;
    size?: "sm" | "md";
    /** Highlights the select: use for filters that differ from their default. */
    active?: boolean;
    /** Shrink to content instead of filling the row. */
    inline?: boolean;
    children?: Snippet;
  };

  let {
    value = $bindable(),
    options,
    label,
    hint,
    error,
    size = "md",
    active = false,
    inline = false,
    id,
    class: className = "",
    children,
    ...rest
  }: Props = $props();
</script>

{#snippet control(fid: string | undefined, describedBy: string | undefined, invalid: boolean)}
  <div class="wrap" class:inline>
    <select
      {...rest}
      bind:value
      id={fid}
      class="cc-control {size}"
      class:active
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    >
      {#if options}
        {#each options as o (o.value)}<option value={o.value} disabled={o.disabled}>{o.label}</option>{/each}
      {:else if children}
        {@render children()}
      {/if}
    </select>
    <span class="chev"><Icon name="chevron-down" /></span>
  </div>
{/snippet}

{#if label || hint || error}
  <Field {label} {hint} {error} {id} class={className}>
    {#snippet children({ id, describedBy, invalid })}{@render control(id, describedBy, invalid)}{/snippet}
  </Field>
{:else}
  <div class={className} style:display={inline ? "inline-flex" : undefined}>{@render control(id, undefined, false)}</div>
{/if}

<style>
  .wrap { position: relative; display: flex; align-items: center; }
  .wrap.inline { display: inline-flex; }
  select { cursor: pointer; padding-right: calc(var(--space-3) + var(--icon-md) + var(--space-1)); text-overflow: ellipsis; }
  .inline select { width: auto; }
  select.sm { padding-right: calc(var(--space-2) + var(--icon-sm) + var(--space-1)); }
  .chev { position: absolute; right: var(--space-3); display: flex; pointer-events: none; color: var(--color-text-subtle); font-size: var(--icon-md); }
  select.sm + .chev { right: var(--space-2); font-size: var(--icon-sm); }
  select.active { border-color: var(--color-primary); background: var(--color-primary-subtle); color: var(--color-primary-text); font-weight: var(--font-weight-medium); }
  select.active + .chev { color: var(--color-primary-text); }
</style>
