<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import Icon from "./Icon.svelte";
  import Spinner from "./Spinner.svelte";
  import type { IconName } from "./icons";

  type Props = HTMLButtonAttributes & {
    /** primary: the one main action · secondary: default · soft: tinted green · ghost: low emphasis
     *  danger: destructive confirm · warning: soft amber (breaks) */
    variant?:
      | "primary"
      | "secondary"
      | "soft"
      | "success-outline"
      | "ghost"
      | "danger"
      | "danger-outline"
      | "warning";
    size?: "sm" | "md" | "lg";
    icon?: IconName;
    iconEnd?: IconName;
    /** Shows a spinner in place of the icon, keeps width, disables the button. */
    loading?: boolean;
    block?: boolean;
    children?: Snippet;
  };

  let {
    variant = "secondary",
    size = "md",
    icon,
    iconEnd,
    loading = false,
    block = false,
    disabled,
    type = "button",
    class: className = "",
    children,
    ...rest
  }: Props = $props();
</script>

<button
  {...rest}
  {type}
  class="btn {variant} {size} {className}"
  class:block
  disabled={disabled || loading}
  aria-busy={loading || undefined}
>
  {#if loading}
    <Spinner size="sm" label="Working" />
  {:else if icon}
    <Icon name={icon} size="var(--icon-size)" />
  {/if}
  {#if children}<span class="label">{@render children()}</span>{/if}
  {#if iconEnd}<Icon name={iconEnd} size="var(--icon-size)" />{/if}
</button>

<style>
  .btn {
    --h: var(--control-h-md);
    --icon-size: var(--icon-md);
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    height: var(--h);
    padding: 0 var(--space-4);
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    font-family: var(--font-body);
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard),
      transform var(--duration-fast) var(--ease-standard);
  }
  .btn:active:not(:disabled) {
    transform: translateY(1px);
  }
  .btn:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
  }
  .label {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm {
    --h: var(--control-h-sm);
    --icon-size: var(--icon-sm);
    padding: 0 var(--space-3);
    font-size: var(--text-2xs);
    gap: var(--space-1);
  }
  .lg {
    --h: var(--control-h-lg);
    --icon-size: var(--icon-lg);
    padding: 0 var(--space-6);
    font-size: var(--text-base);
    border-radius: var(--radius-lg);
  }
  .block {
    display: flex;
    width: 100%;
  }

  .primary {
    background: var(--color-primary);
    color: var(--color-on-primary);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.22),
      0 1px 2px rgb(9 37 17 / 0.18);
  }
  .primary:hover:not(:disabled) {
    background: var(--color-primary-hover);
  }
  .primary:active:not(:disabled) {
    background: var(--color-primary-active);
  }

  .secondary {
    background: var(--color-surface);
    border-color: var(--color-border-strong);
    color: var(--color-text);
    box-shadow: var(--shadow-xs);
  }
  .secondary:hover:not(:disabled) {
    background: var(--color-surface-sunken);
  }

  .soft {
    background: var(--color-primary-subtle);
    color: var(--color-primary-text);
  }
  .soft:hover:not(:disabled) {
    border-color: var(--color-primary);
  }

  .success-outline {
    background: transparent;
    border-color: var(--color-success);
    color: var(--color-success-text);
  }
  .success-outline:hover:not(:disabled) {
    background: var(--color-success-subtle);
  }

  .ghost {
    background: transparent;
    color: var(--color-text-muted);
  }
  .ghost:hover:not(:disabled) {
    background: var(--color-surface-sunken);
    color: var(--color-text);
  }

  .danger {
    background: var(--danger-700);
    color: var(--color-on-danger);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.15);
  }
  .danger:hover:not(:disabled) {
    background: var(--danger-500);
  }
  .danger-outline {
    background: transparent;
    border-color: var(--color-danger);
    color: var(--color-danger-text);
  }
  .danger-outline:hover:not(:disabled) {
    background: var(--color-danger-subtle);
  }

  .warning {
    background: var(--color-warning-subtle);
    color: var(--color-warning-text);
    border-color: var(--color-warning);
  }
  .warning:hover:not(:disabled) {
    background: var(--color-warning);
    color: var(--neutral-950);
  }

  .btn:disabled {
    cursor: not-allowed;
    background: var(--color-surface-sunken);
    border-color: transparent;
    color: var(--color-text-disabled);
    box-shadow: none;
  }
  .btn[aria-busy="true"] {
    cursor: progress;
  }
</style>
