<script lang="ts">
  import { invoke } from "@tauri-apps/api/core";
  import { open } from "@tauri-apps/plugin-shell";
  import {
    activeTask,
    taskElapsedSeconds,
    settings,
    errorMessage,
  } from "../lib/stores";
  import { planeWebBase } from "../lib/plane";
  import {
    Button,
    Dialog,
    IconButton,
    QuickAdd,
    TaskBar,
  } from "./globals/index.ts";

  let showEndDialog = $state(false);
  let starting = $state(false);
  let quickName = $state("");
  const taskTimerLabel = $derived.by(() => {
    const h = Math.floor($taskElapsedSeconds / 3600)
      .toString()
      .padStart(2, "0");
    const m = Math.floor(($taskElapsedSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const s = ($taskElapsedSeconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  });
  const webBase = $derived(
    planeWebBase($settings.pm_base_url, $settings.pm_workspace_slug),
  );
  const activeIssueUrl = $derived(
    $activeTask?.plane_project_id && $activeTask?.plane_issue_id && webBase
      ? `${webBase}/projects/${$activeTask.plane_project_id}/issues/${$activeTask.plane_issue_id}`
      : "",
  );

  function openTasks() {
    invoke("open_tasks_window").catch((e) => errorMessage.set(String(e)));
  }
  async function startTask(
    name: string,
    planeProjectId: string | null,
    planeIssueId: string | null,
  ) {
    if (!name.trim()) return;
    starting = true;
    try {
      activeTask.set(
        await invoke("start_task", {
          name: name.trim(),
          planeProjectId,
          planeIssueId,
        }),
      );
      quickName = "";
    } catch (e) {
      errorMessage.set(String(e));
    } finally {
      starting = false;
    }
  }
  async function endTask(complete: boolean) {
    const task = $activeTask;
    if (!task) return;
    showEndDialog = false;
    try {
      await invoke("end_task", {
        taskId: task.id,
        planeProjectId: task.plane_project_id,
        planeIssueId: task.plane_issue_id,
        complete,
      });
      activeTask.set(null);
    } catch (e) {
      errorMessage.set(String(e));
    }
  }
</script>

{#if $activeTask}
  <TaskBar name={$activeTask.name} label="" timer={taskTimerLabel} size="sm">
    {#snippet actions()}
      {#if activeIssueUrl}<IconButton
          size="sm"
          icon="external"
          label="Open in Plane"
          onclick={() => open(activeIssueUrl)}
        />{/if}
      {#if $settings.pm_enabled}<IconButton
          size="sm"
          icon="swap"
          label="Switch task"
          variant="secondary"
          onclick={openTasks}
        />{/if}
      <IconButton
        size="sm"
        icon="stop"
        label="End task"
        variant="danger"
        onclick={() => (showEndDialog = true)}
      />
    {/snippet}
  </TaskBar>
{:else}
  <div class="task-panel">
    <QuickAdd
      bind:value={quickName}
      icon="plus"
      submitLabel="Start"
      placeholder="What are you working on?"
      accent
      busy={starting}
      onsubmit={(value) => startTask(value, null, null)}
    >
      {#snippet suffix()}
        {#if $settings.pm_enabled}<Button
            variant="ghost"
            size="sm"
            icon="eye"
            onclick={openTasks}
          >
            All Tasks
          </Button>{/if}
      {/snippet}
    </QuickAdd>
  </div>
{/if}

<Dialog
  open={showEndDialog}
  title="End this task?"
  description={`Complete or stop “${$activeTask?.name ?? ""}”?`}
  confirmLabel="Complete"
  secondaryLabel="Stop"
  secondaryDanger
  cancelLabel="Close"
  onconfirm={() => endTask(true)}
  onsecondary={() => endTask(false)}
  oncancel={() => (showEndDialog = false)}
/>

<style>
  .task-panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
