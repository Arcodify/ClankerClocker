<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "type" | "size"> & {
    checked?: boolean;
    label: string;
    description?: string;
    /** row: text left, switch right (settings lists) · inline: switch then label */
    layout?: "row" | "inline";
    /** Also print On / Off next to the switch. */
    showState?: boolean;
    /** Hides the visible label while preserving its accessible name. */
    labelHidden?: boolean;
    size?: "sm" | "md";
  };
  const uid = $props.id();
  let {
    checked = $bindable(false),
    label,
    description,
    layout = "row",
    showState = false,
    labelHidden = false,
    size = "md",
    disabled,
    id = uid,
    class: className = "",
    ...rest
  }: Props = $props();
</script>

<label class="sw {layout} {size} {className}" class:disabled class:label-hidden={labelHidden} for={id}>
  <span class="text">
    <span class="title">{label}</span>
    {#if description}<span class="desc" id="{id}-desc">{description}</span>{/if}
  </span>
  {#if showState}<span class="state" aria-hidden="true">{checked ? "On" : "Off"}</span>{/if}
  <input
    {...rest}
    {id}
    type="checkbox"
    role="switch"
    bind:checked
    {disabled}
    aria-describedby={description ? `${id}-desc` : undefined}
  />
</label>

<style>
  .sw { display: flex; align-items: center; gap: var(--space-3); cursor: pointer; min-width: 0; }
  .sw.inline { flex-direction: row-reverse; justify-content: flex-end; }
  .text { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .inline .text { flex: 0 1 auto; }
  .title { font-size: var(--text-xs); font-weight: var(--font-weight-medium); color: var(--color-text); line-height: var(--leading-snug); }
  .desc { font-size: var(--text-2xs); color: var(--color-text-muted); line-height: var(--leading-normal); }
  .state { font-size: var(--text-2xs); color: var(--color-text-muted); font-variant-numeric: tabular-nums; min-width: 2ch; }

  input {
    --w: 36px; --h: 20px; --k: 16px;
    appearance: none; -webkit-appearance: none; margin: 0; flex-shrink: 0;
    position: relative; width: var(--w); height: var(--h); border-radius: var(--radius-full);
    background: var(--color-border-strong); cursor: pointer;
    transition: background-color var(--duration-base) var(--ease-standard);
  }
  .sm input { --w: 30px; --h: 18px; --k: 14px; }
  input::after {
    content: ""; position: absolute; top: calc((var(--h) - var(--k)) / 2); left: calc((var(--h) - var(--k)) / 2);
    width: var(--k); height: var(--k); border-radius: 50%; background: #fff;
    box-shadow: 0 1px 2px rgb(15 18 16 / 0.25);
    transition: transform var(--duration-base) var(--ease-standard);
  }
  input:checked { background: var(--color-primary); }
  input:checked::after { transform: translateX(calc(var(--w) - var(--h))); }
  input:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
  .sw:hover input:not(:checked):not(:disabled) { background: var(--neutral-400); }

  .disabled { cursor: not-allowed; }
  .disabled .title { color: var(--color-text-disabled); }
  .label-hidden .text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  input:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
