<script lang="ts">
  import { Page } from "../globals/index.ts";
  import ReportView from "../reports/ReportView.svelte";
  import ReportMenu from "../reports/ReportMenu.svelte";
  import { TEAM_VIEWS } from "./views";
  import { back, keep, replace, type Route } from "../../lib/router";

  let { route }: { route: Extract<Route, { name: "teamReport" }> } = $props();

  const report = $derived(route.report === "leaves" ? "attendance" : route.report);
</script>

<Page title="Team" onback={back}>
  {#snippet actions()}
    <ReportMenu
      options={TEAM_VIEWS}
      value={report}
      onchange={(id) => (id === "live" ? back() : replace({ name: "teamReport", report: id, from: route.from, to: route.to }))}
    />
  {/snippet}
  <ReportView {report} from={route.from} to={route.to} onrange={(from, to) => keep(route, { from, to })} />
</Page>
