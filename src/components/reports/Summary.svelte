<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { Card, DataTable, EmptyState, PropertyList } from "../globals/index.ts";
  import ExportBar from "./ExportBar.svelte";
  import { csv, download, hours } from "./export";
  import { formatDuration as duration } from "../../lib/stores";
  import type { UserInfo, UserSummary } from "../../lib/types";

  type Props = { from: string; to: string; userId: string; table?: boolean };
  let { from, to, userId, table = false }: Props = $props();

  let summary = $state<UserSummary[]>([]);
  let externalIds = $state(new Set<string>());
  let loading = $state(true);

  onMount(async () => {
    const [users, rows] = await Promise.all([
      invoke<UserInfo[]>("get_all_users").catch(() => [] as UserInfo[]),
      invoke<UserSummary[]>("get_time_summary", { fromDate: from, toDate: to, userId: userId || null }).catch(
        () => [] as UserSummary[],
      ),
    ]);
    externalIds = new Set(users.filter((u) => u.is_external_staff).map((u) => u.id));
    summary = rows;
    loading = false;
  });

  const rows = $derived(
    summary.map((r) => ({
      ...r,
      avg_daily_work: r.days_present ? Math.round(r.total_work_seconds / r.days_present) : 0,
    })),
  );

  const columns = [
    { key: "user_name", label: "User", sticky: true },
    { key: "user_email", label: "Email" },
    { key: "days_present", label: "Days Present", mono: true },
    { key: "session_count", label: "Sessions", mono: true },
    { key: "total_work_seconds", label: "Total Work", mono: true },
    { key: "total_break_seconds", label: "Total Break", mono: true },
    { key: "total_gross_seconds", label: "Total Gross", mono: true },
    { key: "total_time_loss_seconds", label: "Total Time Loss", mono: true },
    { key: "avg_daily_work", label: "Avg Daily Work", mono: true },
  ];

  function text(row: any, key: string): string {
    if (key === "total_time_loss_seconds" && externalIds.has(row.user_id)) return "—";
    if (key.endsWith("_seconds") || key === "avg_daily_work") return duration(row[key]);
    return String(row[key] ?? "—");
  }

  function exportCsv() {
    const headers = ["User", "Email", "Days Present", "Sessions", "Total Work (h)", "Total Break (h)", "Total Gross (h)", "Total Time Loss (h)", "Avg Daily Work (h)"];
    const body = summary.map((r) => [r.user_name, r.user_email, r.days_present, r.session_count, hours(r.total_work_seconds), hours(r.total_break_seconds), hours(r.total_gross_seconds), hours(r.total_time_loss_seconds), r.days_present ? hours(r.total_work_seconds / r.days_present) : "0.00"]);
    download(`summary_${from}_to_${to}.csv`, csv(headers, body), "text/csv");
  }

  function exportJson() {
    download(`summary_${from}_to_${to}.json`, JSON.stringify(summary, null, 2), "application/json");
  }
</script>

<ExportBar disabled={!summary.length} oncsv={exportCsv} onjson={exportJson}>
  <span>{summary.length} user{summary.length === 1 ? "" : "s"}</span>
</ExportBar>

{#if loading}
  <EmptyState loading title="Loading…" />
{:else if table}
  <DataTable dense {rows} {columns} {cell} />
{:else}
  {#each rows as row (row.user_id)}
    <Card padding="sm">
      <PropertyList
        density="compact"
        items={columns.slice(2).map((c) => ({ label: c.label, value: text(row, c.key) }))}
      />
    </Card>
  {:else}
    <EmptyState title="No attendance in this range." />
  {/each}
{/if}

{#snippet cell(row: any, column: any)}
  {#if column.key === "user_name" || column.key === "total_work_seconds"}<strong>{text(row, column.key)}</strong>
  {:else}<span>{text(row, column.key)}</span>{/if}
{/snippet}
