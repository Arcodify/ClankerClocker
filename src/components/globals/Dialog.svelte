<script lang="ts">
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";
  import IconButton from "./IconButton.svelte";

  /**
   * Modal built on native <dialog> (focus trap, Esc, top layer and focus restore come free).
   * Simple confirms: pass confirmLabel (+ secondaryLabel). Custom layouts: pass `footer`.
   */
  type Props = {
    open?: boolean;
    title: string;
    description?: string;
    children?: Snippet;
    footer?: Snippet;
    confirmLabel?: string;
    cancelLabel?: string;
    secondaryLabel?: string;
    secondaryDanger?: boolean;
    /** Confirm becomes a danger button. */
    danger?: boolean;
    /** Spinner on confirm, blocks dismissal. */
    loading?: boolean;
    size?: "sm" | "md" | "lg";
    /** Esc / backdrop click / ✕ close the dialog (calls oncancel). */
    dismissible?: boolean;
    onconfirm?: () => void;
    onsecondary?: () => void;
    oncancel?: () => void;
  };
  let {
    open = $bindable(false),
    title,
    description,
    children,
    footer,
    confirmLabel,
    cancelLabel = "Cancel",
    secondaryLabel,
    secondaryDanger = false,
    danger = false,
    loading = false,
    size = "sm",
    dismissible = true,
    onconfirm,
    onsecondary,
    oncancel,
  }: Props = $props();

  const uid = $props.id();
  let el: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  });

  function cancel() {
    if (loading) return;
    open = false;
    oncancel?.();
  }
</script>

<dialog
  bind:this={el}
  class={size}
  aria-labelledby="{uid}-title"
  aria-describedby={description ? `${uid}-desc` : undefined}
  oncancel={(e) => {
    e.preventDefault();
    if (dismissible) cancel();
  }}
  onclick={(e) => {
    if (dismissible && e.target === el) cancel();
  }}
  onclose={() => (open = false)}
>
  <div class="panel">
    <header>
      <h2 id="{uid}-title">{title}</h2>
      {#if dismissible}<IconButton
          icon="x"
          label="Close"
          size="sm"
          onclick={cancel}
        />{/if}
    </header>
    {#if description}<p class="desc" id="{uid}-desc">{description}</p>{/if}
    {#if children}<div class="body">{@render children()}</div>{/if}
    {#if footer}
      <footer>{@render footer()}</footer>
    {:else if confirmLabel}
      <footer>
        <Button variant="ghost" onclick={cancel} disabled={loading}>
          {cancelLabel}
        </Button>
        {#if secondaryLabel}<Button
            variant={secondaryDanger ? "danger-outline" : "secondary"}
            onclick={onsecondary}
            disabled={loading}
          >
            {secondaryLabel}
          </Button>{/if}
        <Button
          variant={danger ? "danger" : "primary"}
          {loading}
          onclick={onconfirm}
        >
          {confirmLabel}
        </Button>
      </footer>
    {/if}
  </div>
</dialog>

<style>
  dialog {
    width: min(var(--w), calc(100vw - 32px));
    max-height: calc(100vh - 64px);
    padding: 0;
    border: 0;
    border-radius: var(--radius-xl);
    background: var(--color-surface);
    color: var(--color-text);
    box-shadow:
      var(--shadow-lg),
      0 0 0 1px var(--color-border);
    overflow: auto;
  }
  .sm {
    --w: 420px;
  }
  .md {
    --w: 560px;
  }
  .lg {
    --w: 760px;
  }
  dialog[open] {
    animation: cc-pop-in var(--duration-base) var(--ease-out);
  }
  dialog::backdrop {
    background: rgb(15 18 16 / 0.5);
    backdrop-filter: blur(2px);
    animation: cc-fade-in var(--duration-base) var(--ease-out);
  }
  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-5) var(--space-6) var(--space-6);
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }
  header :global(button) {
    margin: -4px -8px 0 0;
  }
  h2 {
    font-family: var(--font-heading);
    font-size: var(--text-md);
    font-weight: var(--font-weight-heading);
    letter-spacing: 0;
    line-height: var(--leading-snug);
  }
  .desc {
    margin: 0;
    font-size: var(--text-xs);
    line-height: var(--leading-normal);
    color: var(--color-text-muted);
    white-space: pre-line;
  }
  .body {
    font-size: var(--text-xs);
  }
  footer {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }
</style>
