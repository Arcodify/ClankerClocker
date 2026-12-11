<script lang="ts">
  import {
    projects,
    modulesByProject,
    cyclesByProject,
    ensureProjectGroups,
    viewKey,
    links,
    openInPlane,
    cyclePhase,
    type TaskView,
  } from "../../lib/plane";
  import {
    IconButton,
    LinkButton,
    SearchInput,
    Spinner,
    TreeItem,
    EmptyState,
    TreeSection,
  } from "../globals/index.ts";
  type Props = {
    view: TaskView;
    onselect: (view: TaskView) => void;
    onerror: (error: string) => void;
  };
  let { view, onselect, onerror }: Props = $props();
  let expanded = $state(new Set<string>());
  let loadingGroups = $state(new Set<string>());
  let showDoneCycles = $state(new Set<string>());
  let filter = $state("");
  const activeKey = $derived(viewKey(view));
  const visibleProjects = $derived(
    $projects.filter(
      (p) =>
        !filter.trim() ||
        `${p.identifier} ${p.name}`
          .toLowerCase()
          .includes(filter.trim().toLowerCase()),
    ),
  );

  async function toggle(projectId: string) {
    if (expanded.has(projectId)) {
      expanded.delete(projectId);
      expanded = new Set(expanded);
      return;
    }
    expanded = new Set(expanded).add(projectId);
    loadingGroups = new Set(loadingGroups).add(projectId);
    try {
      await ensureProjectGroups(projectId);
    } catch (e) {
      onerror(String(e));
    } finally {
      loadingGroups.delete(projectId);
      loadingGroups = new Set(loadingGroups);
    }
  }
  function selectProject(projectId: string) {
    onselect({ kind: "project", projectId });
    if (!expanded.has(projectId)) toggle(projectId);
  }
  function sortedCycles(projectId: string, showDone: boolean) {
    const order = { current: 0, upcoming: 1, draft: 2, completed: 3 };
    return ($cyclesByProject[projectId] ?? [])
      .map((c) => ({ c, phase: cyclePhase(c) }))
      .filter((x) => showDone || x.phase !== "completed")
      .sort((a, b) => order[a.phase] - order[b.phase]);
  }
  function doneCount(projectId: string) {
    return ($cyclesByProject[projectId] ?? []).filter(
      (c) => cyclePhase(c) === "completed",
    ).length;
  }
  function toggleDone(projectId: string) {
    if (showDoneCycles.has(projectId)) showDoneCycles.delete(projectId);
    else showDoneCycles.add(projectId);
    showDoneCycles = new Set(showDoneCycles);
  }
</script>

<aside class="sidebar">
  <TreeItem
    label="My issues"
    icon="star"
    density="compact"
    active={activeKey === "mine"}
    onclick={() => onselect({ kind: "mine" })}
  />
  <TreeSection class="projects">
    {#snippet action()}{#if $projects.length > 6}<SearchInput
          bind:value={filter}
          size="sm"
          placeholder="Filter Projects…"
          label="Filter projects"
        />{/if}{/snippet}
    {#each visibleProjects as p (p.id)}
      {@const open = expanded.has(p.id)}
      <TreeItem
        label={p.name}
        prefix={p.identifier}
        density="compact"
        active={activeKey === `p:${p.id}`}
        expandable
        expanded={open}
        onclick={() => selectProject(p.id)}
        onexpand={(next) => {
          if (next !== expanded.has(p.id)) toggle(p.id);
        }}
      >
        {#snippet trailing()}<IconButton
            icon="external"
            label="Open project in Plane"
            size="sm"
            onclick={(e) => {
              e.stopPropagation();
              openInPlane(links.project(p.id));
            }}
          />{/snippet}
        {#snippet children()}
          {#if loadingGroups.has(p.id)}<div class="hint">
              <Spinner size="sm" label="Loading project" />
            </div>
          {:else}
            {@const mods = $modulesByProject[p.id] ?? []}
            {@const showDone = showDoneCycles.has(p.id)}
            {@const cycles = sortedCycles(p.id, showDone)}
            {@const complete = doneCount(p.id)}
            {#if mods.length}
              {#each mods as m (m.id)}<TreeItem
                  label={m.name}
                  icon="layers"
                  density="compact"
                  depth={1}
                  active={activeKey === `m:${m.id}`}
                  onclick={() =>
                    onselect({
                      kind: "module",
                      projectId: p.id,
                      moduleId: m.id,
                    })}
                >
                  {#snippet trailing()}<IconButton
                      icon="external"
                      label="Open module in Plane"
                      size="sm"
                      onclick={(e) => {
                        e.stopPropagation();
                        openInPlane(links.module(p.id, m.id));
                      }}
                    />{/snippet}
                </TreeItem>{/each}{/if}
            {#if cycles.length || complete}
              {#each cycles as { c, phase } (c.id)}<TreeItem
                  label={c.name}
                  icon="cycle"
                  density="compact"
                  depth={1}
                  muted={phase === "completed"}
                  active={activeKey === `c:${c.id}`}
                  onclick={() =>
                    onselect({ kind: "cycle", projectId: p.id, cycleId: c.id })}
                >
                  {#snippet trailing()}<IconButton
                      icon="external"
                      label="Open cycle in Plane"
                      size="sm"
                      onclick={(e) => {
                        e.stopPropagation();
                        openInPlane(links.cycle(p.id, c.id));
                      }}
                    />{/snippet}{#snippet meta()}{#if phase === "current"}<span
                        class="now"
                      >
                        now
                      </span>{/if}{/snippet}
                </TreeItem>{/each}{#if complete}<div class="completed-toggle"><LinkButton
                  tone="muted"
                  size="xs"
                  iconEnd={showDone ? "chevron-up" : "chevron-down"}
                  onclick={() => toggleDone(p.id)}
                >
                  {showDone ? "Hide completed" : `Show ${complete} completed`}
                </LinkButton></div>{/if}{/if}
            {#if !mods.length && !cycles.length && !complete}<EmptyState
                size="sm"
                density="compact"
                icon="folder"
                title="No modules or cycles"
              />{/if}
          {/if}
        {/snippet}
      </TreeItem>
    {:else}<div class="hint">No projects</div>{/each}
  </TreeSection>
</aside>

<style>
  .sidebar {
    min-height: 0;
    overflow-y: auto;
    padding: var(--space-3) var(--space-2);
    background: var(--color-surface);
    border-right: 1px solid var(--color-border);
  }
  .hint {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    color: var(--color-text-subtle);
    font-size: var(--text-2xs);
  }
  .completed-toggle { display: flex; justify-content: flex-end; padding: var(--space-1) var(--space-2) var(--space-1) calc(var(--space-2) + var(--space-4)); }
  .now {
    color: var(--color-success-text);
    font-size: var(--text-3xs);
  }
</style>
