<script lang="ts">
  import { tick } from "svelte";
  import type { PlaneIssue, PlaneLabel } from "../../lib/types";
  import { projects, members, planeMe, statesByProject, labelsByProject, modulesByProject, cyclesByProject, taskTotals, createIssue, loadView, issueKey, formatTracked, links, openInPlane, loadFilters, saveFilters, filtersActive, viewProjectId, DEFAULT_FILTERS, STATE_GROUP_ORDER, STATE_GROUP_LABEL, PRIORITIES, type IssueFilters, type TaskView } from "../../lib/plane";
  import { Badge, Button, Count, EmptyState, GroupHeader, IconButton, ListRow, Menu, QuickAdd, SearchInput, Select } from "../globals/index.ts";
  type Props = { view: TaskView; issues: PlaneIssue[]; loading?: boolean; selectedId: string | null; activeIssueId: string | null; onselect: (id: string) => void; onstart: (issue: PlaneIssue) => void; onend: () => void; onrefresh: () => void; onerror: (error: string) => void };
  let { view, issues, loading = false, selectedId, activeIssueId, onselect, onstart, onend, onrefresh, onerror }: Props = $props();
  let search = $state("");
  let searchEl = $state<HTMLInputElement>();
  let quickEl = $state<HTMLInputElement>();
  let quickName = $state("");
  let quickProjectId = $state("");
  let creating = $state(false);
  let filters = $state<IssueFilters>({ ...DEFAULT_FILTERS });
  let collapsedGroups = $state(new Set<string>());
  let expandedParents = $state(new Set<string>());
  let lastViewKey = $state("");
  const projectId = $derived(viewProjectId(view));
  const query = $derived(search.trim().toLowerCase());
  const stateGroupOf = (i: PlaneIssue) => ($statesByProject[i.project] ?? []).find((s) => s.id === i.state)?.group ?? "backlog";
  const viewLabels = $derived.by(() => { const seen = new Map<string, PlaneLabel>(); for (const pid of new Set(issues.map((i) => i.project))) for (const l of $labelsByProject[pid] ?? []) if (!seen.has(l.name)) seen.set(l.name, l); return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name)); });
  const labelNamesById = $derived(new Map(Object.values($labelsByProject).flat().map((l) => [l.id, l.name] as [string, string])));
  const memberById = $derived(new Map($members.map((m) => [m.id, m])));
  const filtered = $derived(issues.filter((i) => matches(i, filters, query)));
  const filteredIds = $derived(new Set(filtered.map((i) => i.id)));
  const nest = $derived(!query);
  const childrenByParent = $derived.by(() => { const map = new Map<string, PlaneIssue[]>(); if (!nest) return map; for (const i of filtered) if (i.parent && filteredIds.has(i.parent)) map.set(i.parent, [...(map.get(i.parent) ?? []), i]); return map; });
  const topLevel = $derived(filtered.filter((i) => !(nest && i.parent && filteredIds.has(i.parent))));
  const groups = $derived(STATE_GROUP_ORDER.map((group) => ({ group, items: topLevel.filter((i) => stateGroupOf(i) === group).sort((a, b) => priorityRank(a) - priorityRank(b) || b.updated_at.localeCompare(a.updated_at)) })).filter((x) => x.items.length));
  const title = $derived(view.kind === "mine" ? "My issues" : view.kind === "project" ? $projects.find((x) => x.id === view.projectId)?.name ?? "Project" : view.kind === "module" ? ($modulesByProject[view.projectId] ?? []).find((m) => m.id === view.moduleId)?.name ?? "Module" : ($cyclesByProject[view.projectId] ?? []).find((c) => c.id === view.cycleId)?.name ?? "Cycle");
  const subtitle = $derived(view.kind === "mine" ? "" : $projects.find((x) => x.id === viewProjectId(view))?.identifier ?? "");

  $effect(() => { const key = JSON.stringify(view); if (key !== lastViewKey) { lastViewKey = key; filters = loadFilters(view); search = ""; expandedParents = new Set(); } });
  $effect(() => { saveFilters(view, filters); });
  $effect(() => { if (!quickProjectId && $projects.length) quickProjectId = $projects[0].id; });
  $effect(() => { if (selectedId) tick().then(() => document.querySelector(`[data-issue="${selectedId}"]`)?.scrollIntoView({ block: "nearest" })); });

  function priorityRank(i: PlaneIssue) { return ({ urgent: 0, high: 1, medium: 2, low: 3, none: 4 } as Record<string, number>)[i.priority ?? "none"]; }
  function matches(i: PlaneIssue, f: IssueFilters, q: string) { const g = stateGroupOf(i); const done = g === "completed" || g === "cancelled"; if (f.state === "open" && done || f.state === "done" && !done) return false; if (f.assignee === "me" && !i.assignees.includes($planeMe?.id ?? "")) return false; if (f.assignee === "unassigned" && i.assignees.length) return false; if (!["any", "me", "unassigned"].includes(f.assignee) && !i.assignees.includes(f.assignee)) return false; if (f.priority !== "any" && (i.priority ?? "none") !== f.priority) return false; if (f.label !== "any" && !i.labels.some((id) => labelNamesById.get(id) === f.label)) return false; return !q || `${issueKey(i, $projects)} ${i.name}`.toLowerCase().includes(q); }
  function toggleGroup(g: string) { if (collapsedGroups.has(g)) collapsedGroups.delete(g); else collapsedGroups.add(g); collapsedGroups = new Set(collapsedGroups); }
  function toggleParent(id: string) { if (expandedParents.has(id)) expandedParents.delete(id); else expandedParents.add(id); expandedParents = new Set(expandedParents); }
  function memberName(id: string) { const m = memberById.get(id); return m?.display_name || m?.email || id.slice(0, 8); }
  async function quickAdd() { const name = quickName.trim(); const pid = projectId ?? quickProjectId; if (!name || !pid) return; creating = true; try { const issue = await createIssue(pid, { name, assignees: view.kind === "mine" && $planeMe ? [$planeMe.id] : undefined, module_id: view.kind === "module" ? view.moduleId : undefined, cycle_id: view.kind === "cycle" ? view.cycleId : undefined }); quickName = ""; await loadView(view, true); onselect(issue.id); } catch (e) { onerror(String(e)); } finally { creating = false; } }
  export function visibleIds() { const ids: string[] = []; for (const g of groups) { if (collapsedGroups.has(g.group)) continue; for (const i of g.items) { ids.push(i.id); if (expandedParents.has(i.id)) for (const c of childrenByParent.get(i.id) ?? []) ids.push(c.id); } } return ids; }
  export function focusSearch() { searchEl?.focus(); searchEl?.select(); }
  export async function focusQuickAdd() { await tick(); quickEl?.focus(); }
</script>

<section class="list-pane">
  <header>
    <div class="title-row"><div class="title">{#if subtitle && view.kind !== "project"}<span class="crumb">{subtitle} /</span>{/if}{title} <Count value={filtered.length} /></div><IconButton icon="external" label="Open view in Plane" variant="secondary" size="sm" onclick={() => openInPlane(links.view(view))} /><IconButton icon="refresh" label="Refresh" variant="secondary" size="sm" disabled={loading} onclick={onrefresh} /></div>
    <div class="filters">
      <SearchInput bind:element={searchEl} bind:value={search} size="sm" placeholder="Search" shortcut={["Ctrl", "K"]} />
      <Menu items={[]} align="end" size="lg" heading="Filters">
        {#snippet trigger(props)}<Button {...props} variant={filtersActive(filters) ? "soft" : "ghost"} size="sm" icon="filter">Filters</Button>{/snippet}
        {#snippet children()}
          <div class="filter-fields">
            <Select label="State" bind:value={filters.state} size="sm" active={filters.state !== DEFAULT_FILTERS.state} options={[{ value: "open", label: "Open" }, { value: "done", label: "Done" }, { value: "all", label: "All states" }]} />
            {#if view.kind !== "mine"}<Select label="Assignee" bind:value={filters.assignee} size="sm" active={filters.assignee !== DEFAULT_FILTERS.assignee} options={[{ value: "any", label: "Anyone" }, { value: "me", label: "Me" }, { value: "unassigned", label: "Unassigned" }, ...$members.map((m) => ({ value: m.id, label: m.display_name || m.email }))]} />{/if}
            <Select label="Priority" bind:value={filters.priority} size="sm" active={filters.priority !== DEFAULT_FILTERS.priority} options={[{ value: "any", label: "Any priority" }, ...PRIORITIES.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) }))]} />
            {#if viewLabels.length}<Select label="Label" bind:value={filters.label} size="sm" active={filters.label !== DEFAULT_FILTERS.label} options={[{ value: "any", label: "Any label" }, ...viewLabels.map((l) => ({ value: l.name, label: l.name }))]} />{/if}
          </div>
          {#if filtersActive(filters)}<Button variant="ghost" size="sm" onclick={() => (filters = { ...DEFAULT_FILTERS })}>Clear filters</Button>{/if}
        {/snippet}
      </Menu>
    </div>
  </header>
  <div class="rows" role="listbox" aria-label="Issues">
    {#if loading && !issues.length}<EmptyState title="Loading issues…" loading />{:else if !groups.length}<EmptyState title={issues.length ? "Nothing matches these filters." : "No issues here yet."} icon="inbox" size="sm" />{/if}
    {#each groups as g (g.group)}
      <GroupHeader label={STATE_GROUP_LABEL[g.group]} count={g.items.length} state={g.group} density="compact" collapsed={collapsedGroups.has(g.group)} onclick={() => toggleGroup(g.group)} />
      {#if !collapsedGroups.has(g.group)}{#each g.items as issue (issue.id)}{@const kids = childrenByParent.get(issue.id) ?? []}{@render row(issue, kids, false)}{#if kids.length && expandedParents.has(issue.id)}{#each kids as kid (kid.id)}{@render row(kid, [], true)}{/each}{/if}{/each}{/if}
    {/each}
  </div>
  <footer><QuickAdd bind:element={quickEl} bind:value={quickName} placeholder={view.kind === "module" ? "+ New issue in this module…" : view.kind === "cycle" ? "+ New issue in this cycle…" : "+ New issue…  (N)"} busy={creating} onsubmit={quickAdd}>
    {#snippet prefix()}{#if view.kind === "mine"}<Select bind:value={quickProjectId} size="sm" inline options={$projects.map((p) => ({ value: p.id, label: p.identifier }))} />{/if}{/snippet}
  </QuickAdd></footer>
</section>

{#snippet row(issue: PlaneIssue, kids: PlaneIssue[], child: boolean)}
  <ListRow keyLabel={issueKey(issue, $projects)} density="compact" selected={issue.id === selectedId} tracking={issue.id === activeIssueId} indent={child ? 1 : 0} data-issue={issue.id} onclick={() => onselect(issue.id)} ondblclick={() => onstart(issue)}>
    {#snippet leading()}{#if kids.length}<IconButton icon={expandedParents.has(issue.id) ? "chevron-down" : "chevron-right"} label="Toggle sub-issues" size="sm" onclick={(e) => { e.stopPropagation(); toggleParent(issue.id); }} />{:else if child}<span class="sub-caret-space" aria-hidden="true"></span>{/if}<IconButton variant={issue.id === activeIssueId ? "danger" : "success-outline"} icon={issue.id === activeIssueId ? "stop" : "play"} label={issue.id === activeIssueId ? "End tracking" : "Start tracking"} size="sm" onclick={(e) => { e.stopPropagation(); issue.id === activeIssueId ? onend() : onstart(issue); }} />{/snippet}
    {issue.name}
    {#snippet trailing()}<span class="row-meta">{#if issue.target_date}<span class="due-date" class:overdue={new Date(issue.target_date) < new Date() && !["completed", "cancelled"].includes(stateGroupOf(issue))}>{new Date(issue.target_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>{/if}{#if $taskTotals[issue.id]}<span class="tracked">{formatTracked($taskTotals[issue.id])}</span>{/if}{#if issue.labels.length}<span class="labels">{#each issue.labels.slice(0, 2) as id (id)}<Badge tone="neutral" variant="outline" size="sm">{labelNamesById.get(id) ?? "Label"}</Badge>{/each}</span>{/if}{#if issue.assignees.length}<span class="assignee-pill" title={issue.assignees.map(memberName).join(", ")}><Badge tone="neutral" variant="outline" size="sm">{memberName(issue.assignees[0])}{#if issue.assignees.length > 1} +{issue.assignees.length - 1}{/if}</Badge></span>{/if}{#if kids.length}<Badge tone="info" size="sm">{kids.length}</Badge>{/if}</span>{/snippet}
  </ListRow>
{/snippet}

<style>
  .list-pane { min-width: 0; min-height: 0; display: flex; flex-direction: column; background: var(--color-surface); border-right: 1px solid var(--color-border); border-radius: var(--radius-md); }
  header { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-border); }
  .title-row { display: flex; align-items: center; gap: var(--space-2); }
  .title { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--space-2); overflow: hidden; font-size: var(--text-xs); font-weight: var(--font-weight-semibold); white-space: nowrap; text-overflow: ellipsis; }
  .crumb { color: var(--color-text-subtle); font-weight: var(--font-weight-regular); }
  .filters { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); width: 100%; }
  .filters :global(.search) { flex: 1 1 9rem; width: 100%; max-width: 24rem; }
  .filter-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); }
  .rows { flex: 1; min-height: 0; overflow-y: auto; padding: var(--space-1) 0; }
  footer { padding: var(--space-2) var(--space-3); border-top: 1px solid var(--color-border); }
  .tracked, .overdue { color: var(--color-info-text); font-size: var(--text-3xs); font-variant-numeric: tabular-nums; }
  .overdue { color: var(--color-danger-text); }
  .labels { display: flex; gap: var(--space-1); }
  .row-meta { display: inline-flex; align-items: center; gap: var(--space-2); min-width: 0; font-size: var(--text-3xs); line-height: 1; }
  .due-date { white-space: nowrap; }
  .assignee-pill { display: inline-flex; min-width: 0; max-width: 8rem; overflow: hidden; }
  .sub-caret-space { width: var(--control-h-sm); flex: 0 0 var(--control-h-sm); }
  @media (max-width: 900px) { .row-meta .labels, .row-meta .tracked, .row-meta .due-date { display: none; } }
  @media (max-width: 720px) { .filter-fields { grid-template-columns: 1fr; } }
</style>
