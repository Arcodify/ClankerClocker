<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import {
    Button,
    DateRangeFields,
    FilterPopover,
    Select,
    presetFor,
    presetLabel,
  } from "../globals/index.ts";
  import Attendance from "./Attendance.svelte";
  import Summary from "./Summary.svelte";
  import Activity from "./Activity.svelte";
  import Network from "./Network.svelte";
  import { nptDate } from "../../lib/leave";
  import type { UserInfo } from "../../lib/types";
  import type { Report } from "../../lib/router";

  /** Date range plus one report. With `userId` it is that user's; without, a
   *  user picker covers the whole team. */
  type Props = {
    report: Exclude<Report, "leaves">;
    userId?: string;
    from?: string;
    to?: string;
    onrange: (from: string, to: string) => void;
  };
  let { report, userId, from, to, onrange }: Props = $props();

  const initial = () => ({ from: from ?? nptDate(), to: to ?? nptDate() });
  let start = $state(initial().from);
  let end = $state(initial().to);
  let picked = $state("");
  let users = $state<UserInfo[]>([]);
  let preset = $state(presetFor(initial(), nptDate(), nptDate()));
  let open = $state(false);
  // The range and user in force; editing custom dates alone changes nothing.
  let applied = $state({ from: initial().from, to: initial().to, user: "" });

  onMount(async () => {
    if (!userId) users = await invoke<UserInfo[]>("get_all_users").catch(() => []);
  });

  function apply() {
    // A cleared custom field means today; a reversed range is swapped.
    const [a, b] = [start || nptDate(), end || nptDate()];
    [start, end] = a > b ? [b, a] : [a, b];
    applied = { from: start, to: end, user: picked };
    onrange(start, end);
  }
  const who = $derived(userId ?? applied.user);
  const summary = $derived(
    [
      presetLabel(preset, applied),
      ...(userId ? [] : [users.find((u) => u.id === applied.user)?.name ?? (report === "activity" ? "No user chosen" : "All Users")]),
    ].join(" · "),
  );
</script>

<FilterPopover bind:open {summary} active={preset !== "today" || !!applied.user}>
  <DateRangeFields bind:preset bind:from={start} bind:to={end} today={nptDate()} max={nptDate()} onpick={apply} />
  {#if !userId}
    <Select
      size="sm"
      label="User"
      bind:value={picked}
      onchange={apply}
      options={[
        { value: "", label: report === "activity" ? "Choose a user" : "All Users" },
        ...users.map((u) => ({ value: u.id, label: report === "activity" ? `${u.name} (${u.email})` : u.name })),
      ]}
    />
  {/if}
  {#if preset === "custom"}
    <Button size="sm" variant="primary" icon="check" block onclick={() => { apply(); open = false; }}>Apply</Button>
  {/if}
</FilterPopover>

{#key `${report}|${applied.from}|${applied.to}|${who}`}
  {#if report === "attendance"}
    <Attendance from={applied.from} to={applied.to} userId={who} table={!userId} />
  {:else if report === "summary"}
    <Summary from={applied.from} to={applied.to} userId={who} table={!userId} />
  {:else if report === "activity"}
    <Activity from={applied.from} to={applied.to} userId={who} showToday={!!userId} />
  {:else}
    <Network from={applied.from} to={applied.to} userId={who} />
  {/if}
{/key}
