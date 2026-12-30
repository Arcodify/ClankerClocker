<script lang="ts">
  import type { Role } from "../lib/types";
  import { invoke } from "@tauri-apps/api/core";
  import {
    settings,
    authToken,
    userId,
    isAdmin,
    role,
    userName,
    errorMessage,
  } from "../lib/stores";
  import { go, reset } from "../lib/router";
  import {
    Button,
    Card,
    Icon,
    IconButton,
    PageHeader,
    PageShell,
    Switch,
    TextField,
  } from "./globals/index.ts";

  let { onback } = $props<{ onback?: () => void }>();
  let pbUrl = $state($settings.pb_url);
  let pbEmail = $state($settings.pb_email);
  let pbPassword = $state("");
  let clockInTime = $state($settings.clock_in_time);
  let clockOutTime = $state($settings.clock_out_time);
  let autoClockOutEnabled = $state($settings.auto_clock_out_enabled);
  let pmEnabled = $state($settings.pm_enabled);
  let pmWorkspaceSlug = $state($settings.pm_workspace_slug);
  let pmBaseUrl = $state($settings.pm_base_url);
  let diagnosticsEnabled = $state($settings.diagnostics_enabled);
  let diagnosticsBusy = $state(false);
  let diagnosticsMessage = $state("");
  let showDiagnosticsDetails = $state(false);
  let saving = $state(false);
  let savingSchedule = $state(false);
  let savingPm = $state(false);
  let saveOk = $state(false);

  const adminPages = [
    { title: "Holidays", icon: "calendar", text: "Public holidays and office closures.", action: "Manage Holidays", route: "holidays" },
    { title: "Payroll Rules", icon: "layers", text: "Hours, overtime, tax and tardiness grace.", action: "Manage Payroll Rules", route: "payrollRules" },
    { title: "Leave Rules", icon: "sliders", text: "Accrual, caps and notice for each leave type.", action: "Manage Leave Rules", route: "leaveRules" },
  ] as const;

  async function save() {
    if (!pbUrl || !pbEmail || !pbPassword) {
      errorMessage.set("All fields required");
      setTimeout(() => errorMessage.set(""), 2000);
      return;
    }
    saving = true;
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
      role.set(result.role);
      userName.set(result.user_name || result.user_email);
      saveOk = true;
      setTimeout(() => {
        saveOk = false;
        onback?.();
      }, 1000);
    } catch (e) {
      errorMessage.set("Auth failed: " + String(e));
      setTimeout(() => errorMessage.set(""), 3000);
    } finally {
      saving = false;
    }
  }

  async function saveSchedule() {
    savingSchedule = true;
    try {
      const result = await invoke<{
        clock_in_time: string;
        clock_out_time: string;
        auto_clock_out_enabled: boolean;
      }>("save_work_schedule", {
        clockInTime,
        clockOutTime,
        autoClockOutEnabled,
      });
      settings.update((s) => ({
        ...s,
        clock_in_time: result.clock_in_time,
        clock_out_time: result.clock_out_time,
        auto_clock_out_enabled: result.auto_clock_out_enabled,
      }));
      saveOk = true;
      setTimeout(() => {
        saveOk = false;
      }, 1000);
    } catch (e) {
      errorMessage.set("Schedule save failed: " + String(e));
      setTimeout(() => errorMessage.set(""), 3000);
    } finally {
      savingSchedule = false;
    }
  }

  async function savePmSettings() {
    savingPm = true;
    try {
      const result = await invoke<{
        pm_enabled: boolean;
        pm_config: { workspace_slug?: string; base_url?: string };
      }>("save_pm_settings", {
        enabled: pmEnabled,
        workspaceSlug: pmWorkspaceSlug,
        baseUrl: pmBaseUrl,
      });
      settings.update((s) => ({
        ...s,
        pm_enabled: result.pm_enabled,
        pm_workspace_slug: result.pm_config?.workspace_slug ?? pmWorkspaceSlug,
        pm_base_url: result.pm_config?.base_url ?? pmBaseUrl,
      }));
      saveOk = true;
      setTimeout(() => {
        saveOk = false;
      }, 1000);
    } catch (e) {
      errorMessage.set("PM settings save failed: " + String(e));
      setTimeout(() => errorMessage.set(""), 3000);
    } finally {
      savingPm = false;
    }
  }

  async function toggleDiagnostics() {
    diagnosticsBusy = true;
    diagnosticsMessage = "";
    try {
      diagnosticsEnabled = await invoke<boolean>("set_diagnostics_enabled", {
        enabled: diagnosticsEnabled,
      });
      settings.update((s) => ({
        ...s,
        diagnostics_enabled: diagnosticsEnabled,
      }));
      diagnosticsMessage = diagnosticsEnabled
        ? "Diagnostics started. Reproduce the problem, then save the log."
        : "Diagnostics stopped.";
    } catch (e) {
      diagnosticsEnabled = !diagnosticsEnabled;
      diagnosticsMessage = "Could not update diagnostics: " + String(e);
    } finally {
      diagnosticsBusy = false;
    }
  }

  async function exportDiagnostics() {
    diagnosticsBusy = true;
    diagnosticsMessage = "";
    try {
      const path = await invoke<string>("export_diagnostic_log");
      diagnosticsMessage = `Saved to ${path}`;
    } catch (e) {
      diagnosticsMessage = String(e);
    } finally {
      diagnosticsBusy = false;
    }
  }

  async function signOut() {
    await invoke("clear_auth").catch(() => {});
    authToken.set("");
    userId.set("");
    role.set("user");
    userName.set("");
    reset({ name: "login" });
  }
</script>

<div class="settings">
  <PageHeader title="Settings" {onback} constrained />

  <div class="settings-body">
    <PageShell size="md" padding="md" gap="md">
      <Card title="Account" icon="user">
        {#snippet actions()}
          {#if $authToken}
            <div class="account-actions">
              <span class="auth-status" title={$userName || $settings.pb_email}>
                <Icon name="check" />
                {$userName || $settings.pb_email}
              </span>
              <Button
                variant="ghost"
                size="sm"
                icon="log-out"
                onclick={signOut}
              >
                Sign out
              </Button>
            </div>
          {/if}
        {/snippet}
        <div class="stack">
          <TextField
            bind:value={pbUrl}
            label="PocketBase URL"
            placeholder="https://your-pb.example.com"
            type="url"
          />
          <TextField
            bind:value={pbEmail}
            label="Email"
            placeholder="you@example.com"
            type="email"
            autocomplete="off"
          />
          <TextField
            bind:value={pbPassword}
            label="Password"
            placeholder="••••••••"
            type="password"
            autocomplete="off"
          />
          <Button
            variant="primary"
            icon={saveOk ? "check" : "log-in"}
            block
            loading={saving}
            onclick={save}
          >
            {saveOk ? "Saved" : "Save & Login"}
          </Button>
        </div>
      </Card>

      {#if $isAdmin}
        <Card title="Company Work Schedule" icon="clock">
          <div class="stack">
            <div class="time-grid">
              <TextField
                bind:value={clockInTime}
                label="Clock In Time"
                placeholder="09:00"
                type="time"
              />
              <TextField
                bind:value={clockOutTime}
                label="Clock Out Time"
                placeholder="18:00"
                type="time"
              />
            </div>
            <Switch
              bind:checked={autoClockOutEnabled}
              label="Auto clock out after clock-out time"
            />
            <Button
              variant="secondary"
              loading={savingSchedule}
              onclick={saveSchedule}
            >
              Update Company Policy
            </Button>
          </div>
        </Card>

        <Card title="Project Management Integration" icon="layers">
          <div class="stack">
            <Switch bind:checked={pmEnabled} label="Enable Plane integration" />
            <TextField
              bind:value={pmWorkspaceSlug}
              label="Workspace slug"
              placeholder="core"
              autocomplete="off"
            />
            <TextField
              bind:value={pmBaseUrl}
              label="Base URL"
              placeholder="https://projects.example.com"
              type="url"
            />
            <Button
              variant="secondary"
              loading={savingPm}
              onclick={savePmSettings}
            >
              Update PM Settings
            </Button>
          </div>
        </Card>
      {/if}

      <Card title="Project Integrations" icon="key">
        <div class="integration-content">
          <p>
            Save API keys for Plane, Jira, Trello, ClickUp, or another provider.
          </p>
          <Button
            variant="secondary"
            size="sm"
            iconEnd="chevron-right"
            onclick={() => go({ name: "apiKeys" })}
          >
            Manage integrations
          </Button>
        </div>
      </Card>

      {#if $isAdmin}
        {#each adminPages as page (page.title)}
          <Card title={page.title} icon={page.icon}>
            <div class="integration-content">
              <p>{page.text}</p>
              <Button variant="secondary" size="sm" iconEnd="chevron-right" onclick={() => go({ name: page.route })}>
                {page.action}
              </Button>
            </div>
          </Card>
        {/each}
      {/if}

      <Card title="Diagnostics" icon="activity" padding="md">
        {#snippet titleExtra()}
          <IconButton
            icon="info"
            label="Diagnostics details"
            size="sm"
            active={showDiagnosticsDetails}
            onclick={() => (showDiagnosticsDetails = !showDiagnosticsDetails)}
          />
        {/snippet}
        {#snippet actions()}
          <Switch
            bind:checked={diagnosticsEnabled}
            label="Diagnostics"
            labelHidden
            showState
            size="sm"
            disabled={diagnosticsBusy}
            onchange={toggleDiagnostics}
          />
        {/snippet}
        {#if showDiagnosticsDetails}
          <div class="diagnostics-copy">
            <p>
              Start a fresh, detailed app log for this run, including input
              counts, app warnings, idle decisions, call detection, active
              app/window, sync, and clock-out events. It automatically turns off
              when the app restarts. Typed text, passwords, tokens, and network
              contents are never recorded.
            </p>
          </div>
        {/if}
        <div class="diagnostics-footer">
          <Button
            size="sm"
            variant="secondary"
            loading={diagnosticsBusy}
            onclick={exportDiagnostics}
          >
            Save diagnostic log
          </Button>
          {#if diagnosticsMessage}<p
              class:error={diagnosticsMessage.startsWith("Could not") ||
                diagnosticsMessage.startsWith("No diagnostic")}
            >
              {diagnosticsMessage}
            </p>{/if}
        </div>
      </Card>
    </PageShell>
  </div>
</div>

<style>
  .settings {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .settings-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .time-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
  .diagnostics-copy {
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
    line-height: var(--leading-normal);
  }
  .integration-content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
  }
  .integration-content p {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
    line-height: var(--leading-normal);
  }
  .diagnostics-copy p {
    margin: 0;
  }
  .diagnostics-footer {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
  }
  .diagnostics-footer p {
    margin: 0;
    color: var(--color-success-text);
    font-size: var(--text-2xs);
    line-height: var(--leading-normal);
    overflow-wrap: anywhere;
  }
  .diagnostics-footer p.error {
    color: var(--color-danger-text);
  }
  .account-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }
  .auth-status {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    max-width: 12ch;
    color: var(--color-success-text);
    font-size: var(--text-2xs);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .auth-status :global(.icon) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  @media (max-width: 22rem) {
    .time-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
