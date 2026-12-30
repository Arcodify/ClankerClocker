<script lang="ts">
  import type { Role } from "../lib/types";
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import {
    settings,
    authToken,
    userId,
    role,
    userName,
    errorMessage,
  } from "../lib/stores";
  import {
    Button,
    Icon,
    IconButton,
    LinkButton,
    PageShell,
    TextField,
  } from "./globals/index.ts";

  let { ondone, onskip } = $props<{
    ondone?: () => void;
    onskip?: () => void;
  }>();
  let pbUrl = $state($settings.pb_url || "");
  let pbEmail = $state($settings.pb_email || "");
  let pbPassword = $state("");
  let loading = $state(false);
  let showAdvanced = $state(!$settings.pb_url);
  let showPassword = $state(false);

  onMount(async () => {
    if (!pbUrl) {
      try {
        const s = await invoke<{ default_pb_url: string }>("get_settings");
        if (s.default_pb_url) pbUrl = s.default_pb_url;
      } catch (_) {}
    }
    showAdvanced = !pbUrl;
  });

  async function connect() {
    if (!pbUrl || !pbEmail || !pbPassword) {
      if (!pbUrl) showAdvanced = true;
      errorMessage.set("All fields are required");
      return;
    }
    loading = true;
    try {
      const result = await invoke<{
        token: string;
        user_id: string;
        user_name: string;
        user_email: string;
        role: Role;
      }>("authenticate_pb", { pbUrl, pbEmail, pbPassword });
      settings.update((s) => ({
        ...s,
        pb_url: pbUrl,
        pb_email: pbEmail,
        role: result.role,
      }));
      authToken.set(result.token);
      userId.set(result.user_id);
      userName.set(result.user_name || result.user_email);
      role.set(result.role);
      ondone?.();
    } catch (e) {
      errorMessage.set("Connection failed: " + String(e));
    } finally {
      loading = false;
    }
  }
</script>

<PageShell size="sm" padding="lg" gap="md" align="center" justify="center">
  <div class="logo">
    <div class="logo-icon"><Icon name="clock" size="var(--icon-lg)" /></div>
    <div class="logo-name">ClankerClocker</div>
    <div class="logo-sub">by @arcodify</div>
  </div>

  <div class="form">
    <TextField
      bind:value={pbEmail}
      label="Email"
      placeholder="you@company.com"
      type="email"
      autocomplete="off"
    />
    <TextField
      bind:value={pbPassword}
      label="Password"
      placeholder="••••••••"
      type={showPassword ? "text" : "password"}
      autocomplete="new-password"
      onkeydown={(e) => e.key === "Enter" && connect()}
    >
      {#snippet trailing()}
        <IconButton
          size="sm"
          icon={showPassword ? "eye-off" : "eye"}
          label={showPassword ? "Hide password" : "Show password"}
          onclick={() => (showPassword = !showPassword)}
        />
      {/snippet}
    </TextField>

    <LinkButton
      tone="muted"
      iconEnd={showAdvanced ? "chevron-up" : "chevron-down"}
      onclick={() => (showAdvanced = !showAdvanced)}
    >
      {showAdvanced ? "Hide advanced" : "Advanced"}
    </LinkButton>

    {#if showAdvanced}
      <TextField
        bind:value={pbUrl}
        label="Server"
        placeholder="https://pb.yourcompany.com"
        type="url"
        autocomplete="off"
      />
    {/if}

    <Button variant="primary" block {loading} onclick={connect}>Sign In</Button>
    <div class="divider">or</div>
    <Button variant="ghost" block onclick={() => onskip?.()}>
      Work offline — sync later
    </Button>
    <div class="offline-note">
      Activity is saved locally and synced when you sign in.
    </div>
  </div>
</PageShell>

<style>
  .logo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
  }
  .logo-icon {
    display: grid;
    place-items: center;
    padding: var(--space-3);
    border-radius: var(--radius-lg);
    color: var(--color-primary-text);
    background: var(--color-primary-subtle);
  }
  .logo-name {
    color: var(--color-text);
    font-family: var(--font-heading);
    font-size: var(--text-lg);
    font-weight: var(--font-weight-semibold);
  }
  .logo-sub {
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
  }
  .form {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .divider {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    color: var(--color-text-subtle);
  }
  .divider::before,
  .divider::after {
    content: "";
    flex: 1;
    border-top: 1px solid var(--color-border);
  }
  .offline-note {
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
    text-align: center;
    line-height: 1.5;
  }
</style>
