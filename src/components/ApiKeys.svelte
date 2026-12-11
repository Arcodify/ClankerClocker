<script lang="ts">
  import { invoke } from "@tauri-apps/api/core";
  import { authToken, errorMessage } from "../lib/stores";
  import {
    Banner,
    Button,
    Card,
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

  async function saveApiKey() {
    if (!canSave) return;
    saving = true;
    saved = false;
    try {
      await invoke("add_api_key", { key: keyName, value: apiKey.trim() });
      apiKey = "";
      saved = true;
      setTimeout(() => (saved = false), 1800);
    } catch (e) {
      errorMessage.set("API key save failed: " + String(e));
    } finally {
      saving = false;
    }
  }
</script>

<div class="api-keys">
  <PageHeader
    title="API Keys"
    subtitle="Connect project management tools"
    {onback}
    constrained
  />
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
    </PageShell>
  </div>
</div>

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
