<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { IconButton, Page } from "../globals/index.ts";
  import LeaveFilterList from "./LeaveFilterList.svelte";
  import LoadState from "./LoadState.svelte";
  import { errorText, leaveGet, type AdminOverview, type EmployeeDetail, type LeaveRequest } from "../../lib/leave";
  import { fetchMe } from "../../lib/leave-me";
  import { back, keep, type Route } from "../../lib/router";
  import type { UserInfo } from "../../lib/types";

  let { route }: { route: Extract<Route, { name: "allLeaves" }> } = $props();

  let requests = $state<LeaveRequest[] | null>(null);
  let people = $state<UserInfo[]>([]);
  let subtitle = $state<string | undefined>(undefined);
  let error = $state("");

  async function load() {
    const scope = route.scope;
    try {
      if (scope === "mine") requests = (await fetchMe()).requests;
      else if (scope === "team") {
        const [overview, users] = await Promise.all([
          leaveGet<AdminOverview>("/api/leave/admin/overview"),
          // Without the list, the filter still offers everyone with a request.
          invoke<UserInfo[]>("get_all_users").catch(() => []),
        ]);
        people = users;
        requests = overview.requests;
      }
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
    <LeaveFilterList {requests} team={route.scope === "team"} {people} filters={route} onfilter={(patch) => keep(route, patch)} />
  {/if}
</Page>
