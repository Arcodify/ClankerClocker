<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { authToken, errorMessage } from "../lib/stores";
  import {
    Banner,
    Button,
    Card,
    Dialog,
    EmptyState,
    ListRow,
    PageHeader,
    PageShell,
    Select,
    TextField,
  } from "./globals/index.ts";

  let { onback } = $props<{ onback?: () => void }>();
  let provider = $state("plane");
  let customProvider = $state("");
  let apiKey = $state("");
  let saving = $state(false);
  let saved = $state(false);
  const keyName = $derived(
    provider === "custom" ? customProvider.trim() : provider,
  );
  const canSave = $derived(
    !!$authToken && keyName.length > 0 && apiKey.trim().length > 0 && !saving,
  );
  const providerOptions = [
    { value: "plane", label: "Plane" },
    { value: "jira", label: "Jira" },
    { value: "trello", label: "Trello" },
    { value: "clickup", label: "ClickUp" },
    { value: "custom", label: "Custom" },
  ];

  let keys = $state<string[]>([]);
  let removing = $state("");
  let removeBusy = $state(false);
  const providerLabel = (name: string) => providerOptions.find((o) => o.value === name)?.label ?? name;

  async function loadKeys() {
    if (!$authToken) return;
    try {
      keys = await invoke<string[]>("list_api_keys");
    } catch (e) {
      errorMessage.set("Couldn't load API keys: " + String(e));
    }
  }
  onMount(loadKeys);

  async function removeKey() {
    removeBusy = true;
    try {
      await invoke("remove_api_key", { key: removing });
      removing = "";
      await loadKeys();
    } catch (e) {
      errorMessage.set("API key removal failed: " + String(e));
    } finally {
      removeBusy = false;
    }
  }

  async function saveApiKey() {
    if (!canSave) return;
    saving = true;
    saved = false;
    try {
      await invoke("add_api_key", { key: keyName, value: apiKey.trim() });
      apiKey = "";
      saved = true;
      loadKeys();
      setTimeout(() => (saved = false), 1800);
    } catch (e) {
      errorMessage.set("API key save failed: " + String(e));
    } finally {
      saving = false;
    }
  }
</script>

<div class="api-keys">
  <PageHeader title="API Keys" {onback} constrained />
  <div class="page-body">
    <PageShell size="sm" padding="lg" gap="md">
      {#if !$authToken}
        <Banner tone="neutral">
          Sign in to PocketBase before saving integration keys.
        </Banner>
      {/if}

      <Card title="Project Integrations" icon="key">
        <div class="stack">
          <Select
            bind:value={provider}
            label="Provider"
            options={providerOptions}
          />
          {#if provider === "custom"}
            <TextField
              bind:value={customProvider}
              label="Key Name"
              placeholder="linear"
              autocomplete="off"
            />
          {/if}
          <TextField
            bind:value={apiKey}
            label="API Key"
            placeholder="Paste API key"
            type="password"
            autocomplete="off"
          />
          <Button
            variant="primary"
            icon={saved ? "check" : "key"}
            loading={saving}
            disabled={!canSave}
            onclick={saveApiKey}
          >
            {saved ? "Saved" : saving ? "Saving..." : "Save API Key"}
          </Button>
        </div>
      </Card>

      <Card title="Saved keys" padding="none">
        {#each keys as name (name)}
          <ListRow>
            {providerLabel(name)}
            {#snippet trailing()}
              <Button size="sm" variant="ghost" onclick={() => (removing = name)}>Remove</Button>
            {/snippet}
          </ListRow>
        {:else}
          <EmptyState size="sm" density="compact" title="No saved keys" />
        {/each}
      </Card>
    </PageShell>
  </div>
</div>

<Dialog
  open={!!removing}
  title={`Remove the ${providerLabel(removing)} key?`}
  confirmLabel="Remove"
  danger
  loading={removeBusy}
  onconfirm={removeKey}
  oncancel={() => (removing = "")}
/>

<style>
  .api-keys {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .page-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
