<script lang="ts">
  import { back, backTo, go, type Route } from "../lib/router";
  import { nptDate } from "../lib/leave";
  import Dashboard from "./Dashboard.svelte";
  import Settings from "./Settings.svelte";
  import About from "./About.svelte";
  import ApiKeys from "./ApiKeys.svelte";
  import LeaveHome from "./leave/LeaveHome.svelte";
  import RequestMenu from "./leave/RequestMenu.svelte";
  import RequestForm from "./leave/RequestForm.svelte";
  import SubstitutePage from "./leave/SubstitutePage.svelte";
  import WithMe from "./leave/WithMe.svelte";
  import LeaveDetail from "./leave/LeaveDetail.svelte";
  import AllLeaves from "./leave/AllLeaves.svelte";
  import TeamLeave from "./leave/admin/TeamLeave.svelte";
  import SubstituteReview from "./leave/admin/SubstituteReview.svelte";
  import Holidays from "./leave/admin/Holidays.svelte";
  import LeaveRules from "./leave/admin/LeaveRules.svelte";
  import Payroll from "./leave/admin/Payroll.svelte";
  import PayrollEntry from "./leave/admin/PayrollEntry.svelte";
  import PayrollRules from "./leave/admin/PayrollRules.svelte";
  import Team from "./team/Team.svelte";
  import TeamReport from "./team/TeamReport.svelte";
  import UserHub from "./team/UserHub.svelte";
  import EditProfile from "./profile/EditProfile.svelte";
  import NewUser from "./profile/NewUser.svelte";
  import MyProfile from "./profile/MyProfile.svelte";

  let { route }: { route: Route } = $props();
  const toLeave = () => backTo({ name: "leave" });
</script>

{#if route.name === "settings"}
  <Settings onback={back} />
{:else if route.name === "about"}
  <About onback={back} />
{:else if route.name === "apiKeys"}
  <ApiKeys onback={back} />
{:else if route.name === "leave"}
  <LeaveHome {route} />
{:else if route.name === "leaveRequest"}
  <RequestMenu />
{:else if route.name === "leaveForm"}
  {@const form = route}
  <WithMe title="Request leave">
    {#snippet children(me)}
      <RequestForm type={form.type} {me} extendsReq={form.extendsReq} entitlement={form.entitlement} onback={back} ondone={toLeave} />
    {/snippet}
  </WithMe>
{:else if route.name === "substituteClaim"}
  <WithMe title="Substitute Leave">
    {#snippet children(me, reload)}
      <SubstitutePage {me} onback={back} onuse={(w) => go({ name: "leaveForm", type: "substitute", entitlement: w })} onchanged={reload} />
    {/snippet}
  </WithMe>
{:else if route.name === "leaveDetail"}
  <LeaveDetail id={route.id} />
{:else if route.name === "allLeaves"}
  <AllLeaves {route} />
{:else if route.name === "teamLeave"}
  <TeamLeave {route} />
{:else if route.name === "substituteReview"}
  <SubstituteReview user={route.user} />
{:else if route.name === "holidays"}
  <Holidays today={nptDate()} onback={back} />
{:else if route.name === "leaveRules"}
  <LeaveRules onback={back} />
{:else if route.name === "payrollRules"}
  <PayrollRules />
{:else if route.name === "payroll"}
  <Payroll {route} />
{:else if route.name === "payslip"}
  <PayrollEntry user={route.user} month={route.month} today={route.today} onback={back} />
{:else if route.name === "team"}
  <Team {route} />
{:else if route.name === "teamReport"}
  <TeamReport {route} />
{:else if route.name === "user"}
  <UserHub {route} />
{:else if route.name === "editProfile"}
  <EditProfile user={route.user} />
{:else if route.name === "newUser"}
  <NewUser />
{:else if route.name === "myProfile"}
  <MyProfile />
{:else}
  <Dashboard />
{/if}
