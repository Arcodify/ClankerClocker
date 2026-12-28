<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { BarList, Card, EmptyState, Stat, StatGroup } from "../globals/index.ts";
  import ActivityGraph from "../ActivityGraph.svelte";
  import ExportBar from "./ExportBar.svelte";
  import TodayBlock from "./TodayBlock.svelte";
  import { csvRows, download } from "./export";
  import { formatDuration as duration } from "../../lib/stores";
  import type { ActivityReport } from "../../lib/types";

  type Props = { from: string; to: string; userId: string; showToday?: boolean };
  let { from, to, userId, showToday = false }: Props = $props();

  let activity = $state<ActivityReport | null>(null);
  let loading = $state(false);

  onMount(async () => {
    if (!userId) return;
    loading = true;
    activity = await invoke<ActivityReport>("get_activity_report", { fromDate: from, toDate: to, userId }).catch(() => null);
    loading = false;
  });

  function exportCsv() {
    if (!activity) return;
    const lines = [
      `"Total Keystrokes","${activity.total_keystrokes}"`,
      `"Total Clicks","${activity.total_clicks}"`,
      `"Idle %","${activity.idle_pct.toFixed(1)}%"`,
      `"In Call %","${activity.call_pct.toFixed(1)}%"`,
      `"Snapshots","${activity.total_snapshot_count}"`,
      "",
      "App,Seconds,Percentage",
      ...csvRows(activity.top_apps.map((item) => [item.app, item.seconds, `${item.pct.toFixed(1)}%`])),
      "",
      "Window Title,Seconds,Percentage",
      ...csvRows(activity.top_windows.map((item) => [item.app, item.seconds, `${item.pct.toFixed(1)}%`])),
    ];
    download(`activity_${from}_to_${to}.csv`, lines.join("\n"), "text/csv");
  }

  function exportJson() {
    if (activity) download(`activity_${from}_to_${to}.json`, JSON.stringify(activity, null, 2), "application/json");
  }

  const bars = (items: ActivityReport["top_apps"]) =>
    items.map((a) => ({ label: a.app, value: a.seconds, display: `${duration(a.seconds)} (${a.pct.toFixed(1)}%)` }));
</script>

{#if showToday && userId}<TodayBlock {userId} />{/if}

<ExportBar disabled={!activity} oncsv={exportCsv} onjson={exportJson}>
  <span>Activity Analytics</span>
</ExportBar>

{#if !userId}
  <EmptyState title="Select a user above to see their activity analytics." />
{:else if loading}
  <EmptyState loading title="Loading activity data…" />
{:else if !activity}
  <EmptyState title="No activity data found for the selected range." />
{:else}
  <StatGroup layout="tiles" columns={3}>
    <Stat value={activity.session_count} label="Sessions" size="sm" />
    <Stat value={activity.total_keystrokes.toLocaleString()} label="Keystrokes" size="sm" />
    <Stat value={activity.total_clicks.toLocaleString()} label="Clicks" size="sm" />
    <Stat value={`${activity.idle_pct.toFixed(1)}%`} label="Idle" size="sm" tone={activity.idle_pct > 40 ? "danger" : "default"} />
    <Stat value={`${activity.call_pct.toFixed(1)}%`} label="In Call" size="sm" />
    <Stat value={activity.total_snapshot_count.toLocaleString()} label="Snapshots" size="sm" />
  </StatGroup>
  <ActivityGraph {userId} {from} {to} />
  <Card title={`App Usage (active time only) · ${activity.top_apps.length} total`}>
    <BarList items={bars(activity.top_apps)} />
  </Card>
  <Card title={`Window Titles (active time only) · ${activity.top_windows.length} total`}>
    <BarList items={bars(activity.top_windows)} />
  </Card>
{/if}
