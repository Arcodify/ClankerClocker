<script lang="ts">
  import { onMount } from "svelte";
  import { Badge, Button, Page, Tabs } from "../globals/index.ts";
  import LoadState from "../leave/LoadState.svelte";
  import LeaveFilterList from "../leave/LeaveFilterList.svelte";
  import ProfileCards from "../profile/ProfileCards.svelte";
  import ReportView from "../reports/ReportView.svelte";
  import ReportMenu from "../reports/ReportMenu.svelte";
  import UserLeaves from "./UserLeaves.svelte";
  import { teamStatus } from "../../lib/stores";
  import { errorText, leaveGet, type EmployeeDetail } from "../../lib/leave";
  import { back, keep, type Report, type Route, type UserTab } from "../../lib/router";

  let { route }: { route: Extract<Route, { name: "user" }> } = $props();

  const initial = () => ({ tab: route.tab, report: route.report ?? "attendance", from: route.from, to: route.to });
  let tab = $state<UserTab>(initial().tab);
  let report = $state<Report>(initial().report);
  let detail = $state<EmployeeDetail | null>(null);
  let error = $state("");

  $effect(() => keep(route, { tab, report }));

  async function load() {
    try {
      detail = await leaveGet<EmployeeDetail>(`/api/leave/admin/employees/${route.user}`);
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  const live = $derived($teamStatus.find((m) => m.user_id === route.user));
  const tabs = [
    { id: "leaves" as const, label: "Leaves" },
    { id: "profile" as const, label: "Profile" },
    { id: "activity" as const, label: "Activity" },
  ];
  const reports = [
    { id: "leaves" as const, label: "Leaves" },
    { id: "attendance" as const, label: "Attendance" },
    { id: "summary" as const, label: "Summary" },
    { id: "activity" as const, label: "Activity" },
    { id: "network" as const, label: "Network" },
  ];
</script>

<Page
  title={detail?.name ?? "Employee"}
  subtitle={detail?.email}
  onback={back}
  footer={tab === "leaves" && detail ? footerButtons : undefined}
>
  {#snippet actions()}
    {#if tab === "activity"}
      <ReportMenu options={reports} value={report} onchange={(id) => (report = id)} />
    {:else if live}
      <Badge size="sm" tone={live.status === "on_break" ? "warning" : "success"} dot>
        {live.status === "on_break" ? "On break" : "Active"}
      </Badge>
    {/if}
  {/snippet}
  {#snippet subheader()}
    <Tabs {tabs} bind:value={tab} label="User views" />
  {/snippet}

  {#if !detail}
    <LoadState {error} failed="Couldn't load the employee" onretry={load} />
  {:else if tab === "leaves"}
    <UserLeaves {detail} {route} />
  {:else if tab === "profile"}
    <ProfileCards {detail} />
  {:else if report === "leaves"}
    <LeaveFilterList requests={detail.requests} filters={{ from: route.from, to: route.to }} onfilter={({ from, to }) => keep(route, { from, to })} />
  {:else}
    <ReportView {report} userId={route.user} from={route.from} to={route.to} onrange={(from, to) => keep(route, { from, to })} />
  {/if}
</Page>

{#snippet footerButtons()}
  <Button onclick={() => (tab = "profile")}>View Profile</Button>
  <Button variant="primary" onclick={() => (tab = "activity")}>View in Detail</Button>
{/snippet}
