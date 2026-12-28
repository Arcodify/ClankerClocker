<script lang="ts">
  import { Button, Field } from "../globals/index.ts";
  import { MAX_DOCUMENT_BYTES } from "../../lib/leave";

  type Props = { label: string; hint?: string; file?: File | null; required?: boolean };
  let { label, hint, file = $bindable(null), required = false }: Props = $props();

  let input = $state<HTMLInputElement>();
  let error = $state("");

  function pick(event: Event) {
    const chosen = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
    error = "";
    if (chosen && chosen.size > MAX_DOCUMENT_BYTES) {
      error = "The file must be 10 MB or smaller.";
      file = null;
      return;
    }
    file = chosen;
  }
</script>

<Field {label} {hint} {error} {required}>
  {#snippet children({ id })}
    <div class="picker">
      <input
        bind:this={input}
        {id}
        class="native"
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onchange={pick}
      />
      <Button size="sm" icon="folder" onclick={() => input?.click()}>
        {file ? "Change file" : "Choose file"}
      </Button>
      <span class="name" title={file?.name}>{file?.name ?? "PDF, JPG or PNG"}</span>
    </div>
  {/snippet}
</Field>

<style>
  .picker {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }
  .native {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
