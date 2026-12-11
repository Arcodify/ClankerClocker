<script lang="ts">
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  /** One-line "type and press Enter" input. Submit button appears once there's text. */
  type Props = {
    value?: string;
    placeholder?: string;
    icon?: IconName;
    submitLabel?: string;
    busy?: boolean;
    /** Adds a restrained primary border for the main task-entry field. */
    accent?: boolean;
    /** Left of the input (e.g. a project Select). */
    prefix?: Snippet;
    /** Right of the input when empty (e.g. a "Browse" button). */
    suffix?: Snippet;
    onsubmit: (value: string) => void;
    element?: HTMLInputElement;
    class?: string;
  };
  let {
    value = $bindable(""),
    element = $bindable(),
    placeholder = "Add…",
    icon = "plus",
    submitLabel = "Add",
    busy = false,
    accent = false,
    prefix,
    suffix,
    onsubmit,
    class: className = "",
  }: Props = $props();

  function submit() {
    const v = value.trim();
    if (!v || busy) return;
    onsubmit(v);
  }
</script>

<div class="qa {className}" class:busy class:accent>
  {#if prefix}<div class="prefix">{@render prefix()}</div>{/if}
  <div class="field">
    <span class="ico"><Icon name={icon} /></span>
    <input
      bind:this={element}
      bind:value
      {placeholder}
      disabled={busy}
      autocomplete="off"
      aria-label={placeholder}
      onkeydown={(e) => {
        if (e.key === "Enter") submit();
        if (e.key === "Escape") element?.blur();
      }}
    />
  </div>
  {#if value.trim()}
    <Button variant="primary" size="sm" loading={busy} onclick={submit}>
      {submitLabel}
    </Button>
  {:else if suffix}
    {@render suffix()}
  {/if}
</div>

<style>
  .qa {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 4px 4px 4px var(--space-1);
    background: var(--color-surface);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xs);
    transition:
      border-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard);
  }
  .qa:focus-within {
    border-color: var(--color-primary);
    box-shadow: var(--ring);
  }
  .accent {
    border-color: var(--color-border-strong);
    box-shadow: 0 0 0 1px var(--color-primary-subtle);
  }
  .prefix {
    display: flex;
    padding-left: var(--space-1);
  }
  .field {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding-left: var(--space-2);
  }
  .ico {
    display: flex;
    color: var(--color-text-subtle);
    font-size: var(--icon-md);
  }
  .qa:focus-within .ico {
    color: var(--color-primary-text);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 32px;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    font-family: var(--font-body);
    font-size: var(--text-xs);
    color: var(--color-text);
  }
  input::placeholder {
    color: var(--color-text-subtle);
  }
  input:focus-visible {
    box-shadow: none;
  }
  .busy {
    opacity: 0.8;
  }
</style>
