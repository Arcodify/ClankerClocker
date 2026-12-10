<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import type { ToastTone } from "./toast-store.svelte";

  /** One toast. Usually rendered by <Toaster />, but usable on its own. */
  type Props = { tone?: ToastTone; title?: string; message: string; ondismiss?: () => void; class?: string };
  let { tone = "neutral", title, message, ondismiss, class: className = "" }: Props = $props();
  const ICON: Record<ToastTone, IconName> = { neutral: "info", success: "check-circle", warning: "alert", danger: "alert-circle" };
</script>

<div class="toast {tone} {className}" role={tone === "danger" ? "alert" : "status"}>
  <span class="ico"><Icon name={ICON[tone]} /></span>
  <div class="text">
    {#if title}<strong>{title}</strong>{/if}
    <span>{message}</span>
  </div>
  {#if ondismiss}
    <button type="button" class="x" aria-label="Dismiss" onclick={ondismiss}><Icon name="x" /></button>
  {/if}
</div>

<style>
  .toast {
    display: flex; align-items: flex-start; gap: var(--space-3);
    width: min(380px, calc(100vw - 32px));
    padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
    background: var(--neutral-900); color: var(--neutral-100);
    border: 1px solid rgb(255 255 255 / 0.06);
    border-radius: var(--radius-lg); box-shadow: var(--shadow-lg);
    font-size: var(--text-2xs); line-height: var(--leading-normal);
    animation: cc-pop-in var(--duration-base) var(--ease-out);
  }
  .ico { display: flex; padding-top: 2px; font-size: var(--icon-md); color: var(--neutral-400); }
  .success .ico { color: var(--green-400); }
  .warning .ico { color: #F2C14E; }
  .danger .ico { color: #F28B8B; }
  .text { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  strong { color: var(--neutral-0); font-weight: var(--font-weight-semibold); }
  .x {
    display: grid; place-items: center; width: 24px; height: 24px; padding: 0; margin: -2px -2px 0 0;
    border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--neutral-400); cursor: pointer;
  }
  .x:hover { background: rgb(255 255 255 / 0.08); color: var(--neutral-0); }
  .x:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--green-400); }
</style>
