<script lang="ts">
  import Toast from "./Toast.svelte";
  import { toasts } from "./toast-store.svelte";

  /** Mount once near the app root. Shows toasts pushed with `toast(...)`. */
  type Props = { position?: "bottom" | "top" };
  let { position = "bottom" }: Props = $props();
</script>

<div class="toaster {position}" aria-live="polite">
  {#each toasts.items as t (t.id)}
    <Toast tone={t.tone} title={t.title} message={t.message} ondismiss={() => toasts.dismiss(t.id)} />
  {/each}
</div>

<style>
  .toaster {
    position: fixed; left: 50%; transform: translateX(-50%); z-index: var(--z-toast);
    display: flex; flex-direction: column; align-items: center; gap: var(--space-2); pointer-events: none;
  }
  .toaster > :global(*) { pointer-events: auto; }
  .bottom { bottom: var(--space-5); }
  .top { top: var(--space-5); flex-direction: column-reverse; }
</style>
