<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { MenuItem } from "./types";

  type TriggerProps = {
    onclick: () => void;
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls": string;
  };
  type Props = {
    items: MenuItem[];
    open?: boolean;
    align?: "start" | "end";
    placement?: "below" | "above";
    size?: "md" | "lg";
    /** Spread `props` onto your trigger: {#snippet trigger(props)}<Button {...props}>…</Button>{/snippet} */
    trigger: Snippet<[TriggerProps]>;
    /** Optional heading inside the panel. */
    heading?: string;
    children?: Snippet;
    class?: string;
  };
  let {
    items,
    open = $bindable(false),
    align = "start",
    placement = "below",
    size = "md",
    trigger,
    heading,
    children,
    class: className = "",
  }: Props = $props();

  const uid = $props.id();
  let root: HTMLDivElement | undefined = $state();
  let panel: HTMLDivElement | undefined = $state();

  const itemEls = () => [
    ...(panel?.querySelectorAll<HTMLButtonElement>(
      "button[role=menuitem]:not(:disabled)",
    ) ?? []),
  ];

  $effect(() => {
    if (!open) return;
    queueMicrotask(() => itemEls()[0]?.focus() ?? panel?.querySelector<HTMLElement>("select, input, button")?.focus());
    const onDown = (e: PointerEvent) => {
      if (root && !root.contains(e.target as Node)) open = false;
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  });

  function close(refocus = true) {
    open = false;
    if (refocus)
      root?.querySelector<HTMLElement>("[aria-haspopup=menu]")?.focus();
  }
  // A panel with form content: leave Tab and arrow keys to the fields, and
  // close once focus moves outside.
  function focusout(e: FocusEvent) {
    if (children && e.relatedTarget && !root?.contains(e.relatedTarget as Node)) open = false;
  }
  function keydown(e: KeyboardEvent) {
    if (children && e.key !== "Escape" && (e.target as Element).getAttribute("role") !== "menuitem") return;
    const els = itemEls();
    const i = els.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      els[(i + 1) % els.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      els[(i - 1 + els.length) % els.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      els[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      els[els.length - 1]?.focus();
    } else if (e.key === "Tab") close(false);
  }
  function select(it: Exclude<MenuItem, "separator">) {
    close();
    it.onselect();
  }
</script>

<div class="menu-root {size} {className}" bind:this={root} onfocusout={focusout}>
  {@render trigger({
    onclick: () => (open = !open),
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": uid,
  })}
  {#if open}
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div
      class="panel {align} {placement}"
      id={uid}
      role={children ? "dialog" : "menu"}
      tabindex="-1"
      bind:this={panel}
      onkeydown={keydown}
    >
      {#if heading}<div class="heading">{heading}</div>{/if}
      {#if children}<div class="content">{@render children()}</div>{/if}
      {#each items as it, i (i)}
        {#if it === "separator"}
          <div class="sep" role="separator"></div>
        {:else}
          <button
            type="button"
            role="menuitem"
            class:danger={it.danger}
            disabled={it.disabled}
            onclick={() => select(it)}
          >
            {#if it.icon}<span class="ico"><Icon name={it.icon} /></span>{/if}
            <span class="label">{it.label}</span>
            {#if it.hint}<span class="hint">{it.hint}</span>{/if}
          </button>
        {/if}
      {/each}
    </div>
  {/if}
</div>

<style>
  .menu-root {
    position: relative;
    display: inline-flex;
  }
  .panel {
    position: absolute;
    top: calc(100% + 6px);
    z-index: var(--z-dropdown);
    min-width: 220px;
    padding: var(--space-1);
    display: flex;
    flex-direction: column;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    animation: cc-pop-in var(--duration-fast) var(--ease-out);
  }
  .start {
    left: 0;
    transform-origin: top left;
  }
  .end {
    right: 0;
    transform-origin: top right;
  }
  .above {
    top: auto;
    bottom: calc(100% + 6px);
    transform-origin: bottom left;
  }
  .above.end {
    transform-origin: bottom right;
  }
  .lg .panel {
    min-width: 18rem;
  }
  .lg .panel button {
    height: auto;
    min-height: 40px;
    padding-top: var(--space-2);
    padding-bottom: var(--space-2);
    line-height: var(--leading-snug);
  }
  .heading {
    padding: var(--space-2) var(--space-3) var(--space-1);
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-subtle);
  }
  .content { padding: var(--space-2) var(--space-3); }
  button {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    height: 34px;
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    cursor: pointer;
    text-align: left;
    font-family: var(--font-body);
    font-size: var(--text-xs);
    color: var(--color-text);
  }
  button:hover:not(:disabled),
  button:focus-visible {
    outline: none;
    background: var(--color-surface-sunken);
  }
  button:disabled {
    color: var(--color-text-disabled);
    cursor: not-allowed;
  }
  .ico {
    display: flex;
    font-size: var(--icon-md);
    color: var(--color-text-subtle);
  }
  .label {
    flex: 1;
  }
  .hint {
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
    font-variant-numeric: tabular-nums;
  }
  .danger {
    color: var(--color-danger-text);
  }
  .danger .ico {
    color: inherit;
  }
  .sep {
    height: 1px;
    margin: var(--space-1) calc(var(--space-1) * -1);
    background: var(--color-border);
  }
</style>
