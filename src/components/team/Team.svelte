<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { Badge, Button, IconButton, MemberCard, Page, SearchInput } from "../globals/index.ts";
  import LoadState from "../leave/LoadState.svelte";
  import ReportMenu from "../reports/ReportMenu.svelte";
  import { TEAM_VIEWS } from "./views";
  import { formatDuration as duration, isAdmin, teamStatus } from "../../lib/stores";
  import { errorText, leaveGet, nptDate, type EmployeeRow } from "../../lib/leave";
  import type { TeamMember, UserSummary } from "../../lib/types";
  import { back, go, keep, type Route } from "../../lib/router";

  let { route }: { route: Extract<Route, { name: "team" }> } = $props();

  const initialQuery = () => route.query ?? "";
  let query = $state(initialQuery());
  let roster = $state<EmployeeRow[] | null>(null);
  let members = $state<TeamMember[]>([]);
  let today = $state(new Map<string, UserSummary>());
  let error = $state("");
  let showInactive = $state(false);
  let loadingInactive = $state(false);

  $effect(() => keep(route, { query }));

  async function loadRoster() {
    try {
      roster = await leaveGet<EmployeeRow[]>("/api/leave/admin/employees");
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  async function refresh() {
    const day = nptDate();
    const [live, summary] = await Promise.all([
      invoke<TeamMember[]>("get_team_status").catch(() => null),
      invoke<UserSummary[]>("get_time_summary", { fromDate: day, toDate: day, userId: null }).catch(() => null),
    ]);
    // Keep the last result when a refresh fails.
    if (live) {
      members = live;
      teamStatus.set(live);
    }
    if (summary) today = new Map(summary.map((s) => [s.user_id, s]));
  }
  onMount(() => {
    loadRoster();
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => clearInterval(timer);
  });

  async function revealInactive() {
    loadingInactive = true;
    await loadRoster();
    loadingInactive = false;
    showInactive = true;
  }

  const isInactive = (r: EmployeeRow) =>
    r.status === "Inactive" || r.status === "Terminated" || (!!r.terminated_date && r.terminated_date < nptDate());
  const matches = (r: EmployeeRow) => `${r.name} ${r.email}`.toLowerCase().includes(query.trim().toLowerCase());
  const liveOf = $derived(new Map(members.map((m) => [m.user_id, m])));
  const rank = (r: EmployeeRow) => {
    const live = liveOf.get(r.user_id);
    return !live ? 2 : live.status === "on_break" ? 1 : 0;
  };
  const active = $derived(
    (roster ?? []).filter((r) => !isInactive(r) && matches(r)).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)),
  );
  const inactive = $derived((roster ?? []).filter((r) => isInactive(r) && matches(r)));

  function stats(userId: string) {
    const live = liveOf.get(userId);
    const day = today.get(userId);
    const worked = live?.today_total_work_seconds ?? day?.total_work_seconds;
    const rest = live?.today_total_break_seconds ?? day?.total_break_seconds;
    const loss = live ? (live.is_external_staff ? 0 : live.today_time_loss_seconds) : (day?.total_time_loss_seconds ?? 0);
    return [
      { label: "Worked", value: worked ? duration(worked) : "—" },
      { label: "Break", value: rest ? duration(rest) : "—" },
      { label: "Time Left", value: loss > 0 ? duration(loss) : "—", tone: loss > 0 ? ("danger" as const) : undefined },
    ];
  }
</script>

<Page title="Team" onback={back}>
  {#snippet actions()}
    {#if $isAdmin}<IconButton icon="plus" label="Add user" onclick={() => go({ name: "newUser" })} />{/if}
    <ReportMenu options={TEAM_VIEWS} value="live" onchange={(id) => id !== "live" && go({ name: "teamReport", report: id })} />
  {/snippet}

  {#if !roster}
    <LoadState {error} failed="Couldn't load the team" onretry={loadRoster} />
  {:else}
    <SearchInput bind:value={query} placeholder="Search team" />
    {#each active as r (r.user_id)}
      {@render card(r)}
    {:else}
      <p class="none">No one found.</p>
    {/each}
    {#if showInactive}
      <span class="none">Inactive users</span>
      {#each inactive as r (r.user_id)}
        {@render card(r)}
      {:else}
        <p class="none">No inactive users.</p>
      {/each}
    {:else}
      <Button variant="ghost" block loading={loadingInactive} onclick={revealInactive}>Show inactive users</Button>
    {/if}
  {/if}
</Page>

{#snippet card(r: EmployeeRow)}
  {@const live = liveOf.get(r.user_id)}
  <MemberCard
    name={r.name}
    email={r.email}
    status={!live ? "idle" : live.status === "on_break" ? "break" : "active"}
    statusLabel={live ? undefined : isInactive(r) ? "Inactive" : "Not clocked in"}
    showAvatar={false}
    activity={live ? live.active_window_title || live.active_app || "No active window" : r.email}
    stats={stats(r.user_id)}
  >
    {#snippet actions()}
      <Button size="sm" variant="ghost" iconEnd="chevron-right" onclick={() => go({ name: "user", user: r.user_id, tab: "leaves" })}>
        View
      </Button>
    {/snippet}
    {#snippet badges()}
      {#if live?.is_external_staff}<Badge variant="outline" size="sm">External</Badge>{/if}
      {#if live?.in_call}<Badge tone="info" icon="headphones" size="sm">In Call</Badge>{/if}
      {#if !r.has_profile}<Badge size="sm" tone="warning">No profile</Badge>{/if}
      {#if r.pending}<Badge size="sm" tone="warning" >{r.pending} pending</Badge>{/if}
    {/snippet}
  </MemberCard>
{/snippet}

<style>
  .none {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
