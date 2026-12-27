<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { BarList, Card, DataTable, EmptyState, SearchInput, SegmentedControl } from "../globals/index.ts";
  import ExportBar from "./ExportBar.svelte";
  import { csv, download } from "./export";
  import { nptDate, nptTime } from "../../lib/leave";
  import type { NetworkReport } from "../../lib/types";

  type Props = { from: string; to: string; userId: string };
  let { from, to, userId }: Props = $props();

  let network = $state<NetworkReport | null>(null);
  let loading = $state(true);
  let filter = $state("");
  let shown = $state<"stats" | "table">("stats");

  onMount(async () => {
    network = await invoke<NetworkReport>("get_network_report", { fromDate: from, toDate: to, userId: userId || null }).catch(
      () => null,
    );
    loading = false;
  });

  const dateTime = (iso: string) => `${nptDate(iso)} ${nptTime(iso)}`;
  const records = $derived(
    (network?.records ?? []).filter((r) =>
      `${r.user_name} ${r.process_name} ${r.remote_host} ${r.remote_ip}`.toLowerCase().includes(filter.toLowerCase()),
    ),
  );
  const tableRows = $derived(records.map((r) => ({ ...r, timestamp: dateTime(r.timestamp) })));

  function exportCsv() {
    const headers = ["Time (NPT)", "User", "Email", "Process", "Host", "IP", "Port"];
    const body = records.map((r) => [dateTime(r.timestamp), r.user_name, r.user_email, r.process_name, r.remote_host, r.remote_ip, r.remote_port]);
    download(`network_${from}_to_${to}.csv`, csv(headers, body), "text/csv");
  }

  function exportJson() {
    download(`network_${from}_to_${to}.json`, JSON.stringify(network, null, 2), "application/json");
  }

  const bars = (items: NetworkReport["top_hosts"]) => items.map((r) => ({ label: r.name, value: r.count, display: String(r.count) }));
</script>

<ExportBar disabled={!network} oncsv={exportCsv} onjson={exportJson}>
  <SegmentedControl
    options={[
      { value: "stats" as const, label: "Stats" },
      { value: "table" as const, label: "Table" },
    ]}
    bind:value={shown}
    label="Network view"
    size="sm"
  />
</ExportBar>

{#if loading}
  <EmptyState loading title="Loading…" />
{:else if !network}
  <EmptyState title="No network data for the selected range." />
{:else if shown === "stats"}
  <Card title="Top domains / hosts">
    <BarList items={bars(network.top_hosts)} />
  </Card>
  <Card title="Top processes">
    <BarList items={bars(network.top_processes)} tone="info" />
  </Card>
{:else}
  <SearchInput size="sm" bind:value={filter} placeholder="Filter by host, IP, or process" />
  <DataTable
    dense
    rows={tableRows}
    columns={[
      { key: "user_name", label: "User", sticky: true },
      { key: "user_email", label: "Email" },
      { key: "timestamp", label: "Time (NPT)", mono: true },
      { key: "process_name", label: "Process" },
      { key: "remote_host", label: "Host" },
      { key: "remote_ip", label: "IP", mono: true },
      { key: "remote_port", label: "Port", mono: true },
    ]}
  />
{/if}
