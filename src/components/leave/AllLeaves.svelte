<script lang="ts">
  import { onMount } from "svelte";
  import { IconButton, Page } from "../globals/index.ts";
  import LeaveFilterList from "./LeaveFilterList.svelte";
  import LoadState from "./LoadState.svelte";
  import { errorText, leaveGet, type AdminOverview, type EmployeeDetail, type LeaveRequest } from "../../lib/leave";
  import { fetchMe } from "../../lib/leave-me";
  import { back, keep, type Route } from "../../lib/router";

  let { route }: { route: Extract<Route, { name: "allLeaves" }> } = $props();

  let requests = $state<LeaveRequest[] | null>(null);
  let subtitle = $state<string | undefined>(undefined);
  let error = $state("");

  async function load() {
    const scope = route.scope;
    try {
      if (scope === "mine") requests = (await fetchMe()).requests;
      else if (scope === "team") requests = (await leaveGet<AdminOverview>("/api/leave/admin/overview")).requests;
      else {
        const detail = await leaveGet<EmployeeDetail>(`/api/leave/admin/employees/${scope.user}`);
        subtitle = detail.name;
        requests = detail.requests;
      }
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);
</script>

<Page title="All leaves" {subtitle} onback={back}>
  {#snippet actions()}
    <IconButton icon="refresh" label="Refresh" onclick={load} />
  {/snippet}
  {#if !requests}
    <LoadState {error} failed="Couldn't load leave" onretry={load} />
  {:else}
    <LeaveFilterList {requests} team={route.scope === "team"} filters={route} onfilter={(patch) => keep(route, patch)} />
  {/if}
</Page>
