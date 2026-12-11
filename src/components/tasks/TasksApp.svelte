<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { listen, type UnlistenFn } from "@tauri-apps/api/event";
  import type { PlaneIssue, SessionState, TaskRecord } from "../../lib/types";
  import { loadBasics, loadView, issuesByView, viewKey, refreshTotals, links, openInPlane, type TaskView } from "../../lib/plane";
  import Sidebar from "./Sidebar.svelte";
  import IssueList from "./IssueList.svelte";
  import IssueDetail from "./IssueDetail.svelte";
  import { Banner, Button, Dialog, TaskBar, Toast, Toaster } from "../globals/index.ts";

  let view = $state<TaskView>({ kind: "mine" });
  let selectedId = $state<string | null>(null);
  let loading = $state(false);
  let bootError = $state("");
  let error = $state("");
  let errorTimer: ReturnType<typeof setTimeout>;
  let activeTask = $state<TaskRecord | null>(null);
  let sessionStatus = $state<SessionState["status"]>("idle");
  let taskSeconds = $state(0);
  let ticker: ReturnType<typeof setInterval>;
  let showEndDialog = $state(false);
  let busy = $state(false);
  let list = $state<IssueList>();
  const issues = $derived($issuesByView[viewKey(view)] ?? []);
  const selected = $derived(issues.find((i) => i.id === selectedId) ?? null);
  const clockedIn = $derived(sessionStatus !== "idle");
  const activeIssue = $derived(activeTask?.plane_issue_id ? Object.values($issuesByView).flat().find((i) => i.id === activeTask?.plane_issue_id) ?? null : null);

  function showError(e: unknown) { error = String(e); clearTimeout(errorTimer); errorTimer = setTimeout(() => (error = ""), 5000); }
  async function openView(v: TaskView, force = false) { view = v; selectedId = null; if (!force && $issuesByView[viewKey(v)]) return; loading = true; try { await loadView(v, force); } catch (e) { showError(e); } finally { loading = false; } }
  function setActiveTask(t: TaskRecord | null) { activeTask = t; taskSeconds = t ? Math.max(0, Math.floor((Date.now() - new Date(t.started_at).getTime()) / 1000)) : 0; }
  async function startTracking(issue: PlaneIssue) { if (!clockedIn) return showError("Clock in before starting a task"); busy = true; try { setActiveTask(await invoke<TaskRecord>("start_task", { name: issue.name, planeProjectId: issue.project, planeIssueId: issue.id })); refreshTotals(); } catch (e) { showError(e); } finally { busy = false; } }
  async function endTask(complete: boolean) { showEndDialog = false; const t = activeTask; if (!t) return; try { await invoke("end_task", { taskId: t.id, planeProjectId: t.plane_project_id, planeIssueId: t.plane_issue_id, complete }); setActiveTask(null); refreshTotals(); if (complete) loadView(view, true).catch(() => {}); } catch (e) { showError(e); } }
  function fmtClock(s: number) { return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((v) => v.toString().padStart(2, "0")).join(":"); }
  function onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); list?.focusSearch(); return; }
    if (["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const ids = list?.visibleIds() ?? []; if (!ids.length) return; const idx = selectedId ? ids.indexOf(selectedId) : -1; selectedId = ids[e.key === "ArrowDown" ? Math.min(ids.length - 1, idx + 1) : Math.max(0, idx - 1)]; }
    else if (e.key === "Enter" && selected) startTracking(selected);
    else if (e.key.toLowerCase() === "o" && selected) openInPlane(links.issue(selected));
    else if (e.key.toLowerCase() === "n") { e.preventDefault(); list?.focusQuickAdd(); }
  }
  const unlistens: Promise<UnlistenFn>[] = [];
  onMount(async () => {
    unlistens.push(listen<TaskRecord | null>("task-changed", (e) => setActiveTask(e.payload)));
    unlistens.push(listen<SessionState>("session-update", (e) => { sessionStatus = e.payload.status; if (e.payload.status === "idle") setActiveTask(null); }));
    ticker = setInterval(() => { if (activeTask) taskSeconds += 1; }, 1000);
    invoke<SessionState>("get_session_state").then((s) => (sessionStatus = s.status)).catch(() => {});
    invoke<TaskRecord | null>("get_active_task").then(setActiveTask).catch(() => {});
    loading = true; try { await loadBasics(); await loadView(view); } catch (e) { bootError = String(e); } finally { loading = false; }
  });
  onDestroy(() => { clearInterval(ticker); unlistens.forEach((p) => p.then((f) => f())); });
</script>

<svelte:window onkeydown={onKey} />
<div class="shell">
  {#if activeTask}
    <div class="taskbar-dock">
      <TaskBar square name={activeTask.name} label="" timer={fmtClock(taskSeconds)} timerPosition="start" size="sm">
        {#snippet actions()}
          {#if activeIssue}<Button variant="ghost" size="sm" icon="external" onclick={() => openInPlane(links.project(activeIssue!.project))}>View in Projects</Button>{/if}
          <Button variant="danger-outline" size="sm" icon="stop" onclick={() => (showEndDialog = true)}>End</Button>
        {/snippet}
      </TaskBar>
    </div>
  {/if}
  {#if bootError}
    <div class="boot-error"><Banner tone="danger" title="Can't reach Plane">{bootError}</Banner><p>Check your Plane API key in the main window's Settings → API Keys, and that an admin has configured the workspace.</p></div>
  {:else}
    <div class="panes">
      <Sidebar {view} onselect={openView} onerror={showError} />
      <IssueList bind:this={list} {view} {issues} {loading} {selectedId} activeIssueId={activeTask?.plane_issue_id ?? null} onselect={(id) => (selectedId = id)} onstart={startTracking} onend={() => (showEndDialog = true)} onrefresh={() => openView(view, true)} onerror={showError} />
      <IssueDetail issue={selected} {clockedIn} {busy} isActive={!!selected && activeTask?.plane_issue_id === selected.id} hasActive={!!activeTask} onstart={startTracking} onend={() => (showEndDialog = true)} onerror={showError} />
    </div>
  {/if}
  {#if error}<div class="toast"><Toast tone="danger" message={error} ondismiss={() => (error = "")} /></div>{/if}
</div>
<Dialog bind:open={showEndDialog} title="End this task?" description={`Complete or stop “${activeTask?.name ?? ""}”?`} confirmLabel="Complete" secondaryLabel="Stop" secondaryDanger cancelLabel="Close" onconfirm={() => endTask(true)} onsecondary={() => endTask(false)} oncancel={() => (showEndDialog = false)} />
<Toaster />

<style>
  :global(body) { background: var(--color-bg); color: var(--color-text); font-family: var(--font-body); height: 100vh; overflow: hidden; }
  .shell { height: 100vh; display: flex; flex-direction: column; box-sizing: border-box; }
  .panes { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(180px, 220px) minmax(300px, 1fr) minmax(260px, 280px); }
  .taskbar-dock { flex-shrink: 0; }
  .boot-error { margin: auto; max-width: 30rem; display: flex; flex-direction: column; gap: var(--space-2); }
  .boot-error p { margin: 0; color: var(--color-text-muted); font-size: var(--text-2xs); text-align: center; }
  .toast { position: fixed; left: 50%; bottom: var(--space-4); transform: translateX(-50%); z-index: var(--z-toast); }
  @media (max-width: 800px) { .panes { grid-template-columns: minmax(150px, 0.8fr) minmax(280px, 1.4fr) minmax(240px, 1fr); } }
</style>
