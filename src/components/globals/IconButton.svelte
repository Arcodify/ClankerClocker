<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  type Props = HTMLButtonAttributes & {
    icon: IconName;
    /** Required: used for aria-label and the tooltip. */
    label: string;
    size?: "sm" | "md" | "lg";
    variant?: "ghost" | "secondary" | "success-outline" | "danger";
    active?: boolean;
    /** Small dot in the corner, e.g. "update available". */
    indicator?: boolean;
  };

  let {
    icon,
    label,
    size = "md",
    variant = "ghost",
    active = false,
    indicator = false,
    type = "button",
    class: className = "",
    ...rest
  }: Props = $props();
</script>

<button
  {...rest}
  {type}
  class="ib {size} {variant} {className}"
  class:active
  aria-label={label}
  title={label}
  aria-pressed={active || undefined}
>
  <Icon name={icon} size="var(--ib-icon)" />
  {#if indicator}<span class="indicator" aria-hidden="true"></span>{/if}
</button>

<style>
  .ib {
    --s: var(--control-h-md);
    --ib-icon: var(--icon-md);
    position: relative;
    display: inline-grid;
    place-items: center;
    width: var(--s);
    height: var(--s);
    padding: 0;
    flex-shrink: 0;
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      color var(--duration-fast) var(--ease-standard);
  }
  .sm {
    --s: 1.75rem;
    --ib-icon: var(--icon-sm);
    border-radius: var(--radius-sm);
  }
  .md {
    --s: var(--control-h-sm);
  }
  .lg {
    --s: var(--control-h-md);
    --ib-icon: var(--icon-lg);
  }

  .ghost:hover:not(:disabled) {
    background: var(--color-surface-sunken);
    color: var(--color-text);
  }
  .secondary {
    background: var(--color-surface);
    border-color: var(--color-border-strong);
    box-shadow: var(--shadow-xs);
    color: var(--color-text);
  }
  .secondary:hover:not(:disabled) {
    background: var(--color-surface-sunken);
  }
  .danger {
    color: var(--color-danger-text);
    border-color: var(--color-danger);
    background: transparent;
  }
  .success-outline {
    color: var(--color-success-text);
    border-color: var(--color-success);
    background: transparent;
  }
  .success-outline:hover:not(:disabled) {
    background: var(--color-success-subtle);
  }
  .danger:hover:not(:disabled) {
    background: var(--color-danger-subtle);
  }
  .active {
    background: var(--color-primary-subtle);
    color: var(--color-primary-text);
  }
  .ib:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
  }
  .ib:disabled {
    color: var(--color-text-disabled);
    cursor: not-allowed;
    background: transparent;
  }

  .indicator {
    position: absolute;
    top: 5px;
    right: 5px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--color-primary);
    box-shadow: 0 0 0 2px var(--color-surface);
  }
</style>
