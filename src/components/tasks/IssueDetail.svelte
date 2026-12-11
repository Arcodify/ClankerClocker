<script lang="ts">
  import type { PlaneIssue, PlanePriority } from "../../lib/types";
  import {
    projects,
    members,
    planeMe,
    statesByProject,
    labelsByProject,
    taskTotals,
    updateIssue,
    issueKey,
    formatTracked,
    links,
    openInPlane,
    PRIORITIES,
    STATE_GROUP_ORDER,
  } from "../../lib/plane";
  import {
    Banner,
    Badge,
    Button,
    Chip,
    EmptyState,
    IconButton,
    LinkButton,
    PropertyList,
    Select,
    ShortcutHints,
    TextField,
  } from "../globals/index.ts";
  type Props = {
    issue: PlaneIssue | null;
    clockedIn: boolean;
    busy?: boolean;
    isActive?: boolean;
    hasActive?: boolean;
    onstart: (issue: PlaneIssue) => void;
    onend: () => void;
    onerror: (error: string) => void;
  };
  let {
    issue,
    clockedIn,
    busy = false,
    isActive = false,
    hasActive = false,
    onstart,
    onend,
    onerror,
  }: Props = $props();
  let copied = $state(false);
  const states = $derived(
    issue
      ? [...($statesByProject[issue.project] ?? [])].sort(
          (a, b) =>
            STATE_GROUP_ORDER.indexOf(a.group as never) -
            STATE_GROUP_ORDER.indexOf(b.group as never),
        )
      : [],
  );
  const currentState = $derived(states.find((s) => s.id === issue?.state));
  const isDone = $derived(
    currentState?.group === "completed" || currentState?.group === "cancelled",
  );
  const project = $derived(
    issue ? $projects.find((p) => p.id === issue?.project) : undefined,
  );
  const labels = $derived(
    issue
      ? ($labelsByProject[issue.project] ?? []).filter((l) =>
          issue.labels.includes(l.id),
        )
      : [],
  );
  const memberById = $derived(new Map($members.map((m) => [m.id, m])));
  const unassigned = $derived(
    $members.filter((m) => !issue?.assignees.includes(m.id)),
  );
  const stateOptions = $derived(
    states.map((s) => ({ value: s.id, label: s.name })),
  );
  const priorityOptions = PRIORITIES.map((p) => ({
    value: p,
    label: p[0].toUpperCase() + p.slice(1),
  }));
  async function save(patch: Partial<PlaneIssue>) {
    if (!issue) return;
    try {
      await updateIssue(issue, patch);
    } catch (e) {
      onerror(String(e));
    }
  }
  function markDone() {
    const done = states.find((s) => s.group === "completed");
    if (done) save({ state: done.id });
  }
  function addAssignee(e: Event) {
    const value = (e.currentTarget as HTMLSelectElement).value;
    if (issue && value) save({ assignees: [...issue.assignees, value] });
  }
  function removeAssignee(id: string) {
    if (issue) save({ assignees: issue.assignees.filter((a) => a !== id) });
  }
  async function copyLink() {
    if (!issue) return;
    try {
      await navigator.clipboard.writeText(links.issue(issue));
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      onerror("Couldn't copy link");
    }
  }
  function memberName(id: string) {
    const m = memberById.get(id);
    return m?.display_name || m?.email || id.slice(0, 8);
  }
</script>

<aside class="detail">
  {#if !issue}
    <EmptyState icon="inbox" title="Select an issue">
      {#snippet action()}<ShortcutHints
          layout="column"
          items={[
            { keys: ["↑", "↓"], label: "Move" },
            { keys: ["Enter"], label: "Track" },
            { keys: ["O"], label: "Open in Plane" },
            { keys: ["N"], label: "New issue" },
            { keys: ["Ctrl", "K"], label: "Search" },
          ]}
        />{/snippet}
    </EmptyState>
  {:else}
    <div class="detail-body">
      <div class="top">
        <span class="key">
          {issueKey(issue, $projects) || project?.identifier || ""}
        </span><span class="spacer"></span>
        <div class="top-actions">
          <IconButton
            icon={copied ? "check" : "copy"}
            label={copied ? "Copied" : "Copy link"}
            variant="ghost"
            size="sm"
            onclick={copyLink}
          /><IconButton
            icon="external"
            label="Open in Plane"
            variant="ghost"
            size="sm"
            onclick={() => openInPlane(links.issue(issue!))}
          />
        </div>
      </div>
      <h2>{issue.name}</h2>
      {#if issue.description_stripped?.trim()}<p class="desc">
          {issue.description_stripped.trim()}
        </p>{/if}
      {#if !clockedIn}<Banner tone="neutral" title="Clock in first">
          Clock in from the main window to track time.
        </Banner>{/if}
      <PropertyList
        labelWidth="var(--space-24)"
        density="compact"
        items={[
          { label: "State", content: stateContent },
          { label: "Priority", content: priorityContent },
          { label: "Assignees", content: assigneeContent },
          ...(issue.assignees.length
            ? [{ label: "", content: assigneePillsContent }]
            : []),
          { label: "Start", content: startContent },
          { label: "Due", content: dueContent },
          ...(labels.length
            ? [{ label: "Labels", content: labelsContent }]
            : []),
          { label: "Project", content: projectContent },
          { label: "Tracked", value: formatTracked($taskTotals[issue.id]) },
        ]}
      />
    </div>
    <footer class="detail-footer">
      <div class="actions">
        {#if !isDone}<span class="done-action">
            <Button size="sm" icon="check" onclick={markDone}>Done</Button>
          </span>{/if}
        {#if isActive}<span class="start-action"><Button
            variant="danger-outline"
            size="sm"
            icon="stop"
            block
            onclick={onend}
          >
            End tracking
          </Button></span>{:else}<span class="start-action"><Button
            variant="primary"
            size="sm"
            icon="play"
            block
            disabled={!clockedIn || busy}
            title={clockedIn
              ? undefined
              : "Clock in from the main window first"}
            onclick={() => onstart(issue!)}
          >
            {hasActive ? "Switch to this" : "Start tracking"}
          </Button></span>{/if}
      </div>
    </footer>
  {/if}
</aside>

{#snippet stateContent()}<Select
    size="sm"
    inline
    value={issue?.state ?? ""}
    options={stateOptions}
    onchange={(e) =>
      save({ state: (e.currentTarget as HTMLSelectElement).value })}
  />{/snippet}
{#snippet priorityContent()}<Select
    size="sm"
    inline
    value={issue?.priority ?? "none"}
    options={priorityOptions}
    onchange={(e) =>
      save({
        priority: (e.currentTarget as HTMLSelectElement).value as PlanePriority,
      })}
  />{/snippet}
{#snippet assigneeContent()}{#if unassigned.length}<div class="assignee-add">
      <Select
        size="sm"
        options={[
          { value: "", label: "+ Add" },
          ...unassigned.map((m) => ({
            value: m.id,
            label: m.display_name || m.email,
          })),
        ]}
        onchange={addAssignee}
      />
    </div>{/if}{/snippet}
{#snippet assigneePillsContent()}<div class="assignee-pills">
    {#each issue.assignees as a (a)}<Chip onremove={() => removeAssignee(a)}>
        {memberName(a)}{a === $planeMe?.id ? " (you)" : ""}
      </Chip>{/each}
  </div>{/snippet}
{#snippet startContent()}<TextField
    type="date"
    size="sm"
    value={issue?.start_date ?? ""}
    onchange={(e) =>
      save({ start_date: (e.currentTarget as HTMLInputElement).value || null })}
  />{/snippet}
{#snippet dueContent()}<TextField
    type="date"
    size="sm"
    value={issue?.target_date ?? ""}
    onchange={(e) =>
      save({
        target_date: (e.currentTarget as HTMLInputElement).value || null,
      })}
  />{/snippet}
{#snippet labelsContent()}<div class="chips">
    {#each labels as l (l.id)}<Badge tone="neutral" variant="outline" size="sm">
        {l.name}
      </Badge>{/each}
  </div>{/snippet}
{#snippet projectContent()}{#if project}<LinkButton
      tone="muted"
      iconEnd="external"
      onclick={() => openInPlane(links.project(project!.id))}
    >
      {project.name}
    </LinkButton>{/if}{/snippet}

<style>
  .detail {
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--color-bg);
    border-left: 1px solid var(--color-border);
  }
  .detail-body {
    min-height: 0;
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-4);
  }
  .top {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }
  .top-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-1);
    min-width: 0;
  }
  .spacer {
    flex: 1;
  }
  .key {
    flex: 0 0 auto;
    color: var(--color-text-subtle);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    white-space: nowrap;
  }
  h2 {
    margin: 0;
    font-family: var(--font-heading);
    font-size: var(--text-md);
    font-weight: var(--font-weight-medium);
    line-height: var(--leading-tight);
    user-select: text;
  }
  .desc {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
    line-height: var(--leading-normal);
    white-space: pre-line;
    user-select: text;
  }
  .actions,
  .chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }
  .assignee-add {
    width: 100%;
  }
  .assignee-pills {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .detail-footer {
    flex-shrink: 0;
    padding: var(--space-2) var(--space-4);
    border-top: 1px solid var(--color-border);
    background: var(--color-bg);
  }
  .detail-footer .actions { justify-content: flex-start; }
  .done-action {
    flex: 0 0 auto;
  }
  .start-action {
    flex: 1 1 0;
    min-width: 0;
  }
  .detail :global(.empty) {
    flex: 1;
    margin: auto;
    padding-inline: var(--space-5);
  }
  .detail :global(.hints) {
    align-items: center;
  }
  @media (max-width: 820px) {
    .detail-body {
      padding: var(--space-3);
      gap: var(--space-3);
    }
    .detail-footer {
      padding-inline: var(--space-3);
    }
    .top {
      gap: var(--space-2);
    }
  }
</style>
