<script lang="ts">
  import {
    Button,
    Card,
    DateRangeFields,
    FilterPopover,
    Select,
    presetFor,
    presetLabel,
  } from "../globals/index.ts";
  import LeaveList from "./LeaveList.svelte";
  import { nptDate, type LeaveRequest } from "../../lib/leave";

  type Filters = { from?: string; to?: string; user?: string; status?: string };
  type Props = {
    requests: LeaveRequest[];
    /** Adds the user and status filters and names each row. */
    team?: boolean;
    /** Everyone to offer in the user filter, with or without requests. */
    people?: { id: string; name: string }[];
    filters: Filters;
    onfilter: (patch: Filters) => void;
  };
  let { requests, team = false, people = [], filters, onfilter }: Props = $props();

  const initial = () => ({ from: filters.from ?? "", to: filters.to ?? "", user: filters.user ?? "all", status: filters.status ?? "pending" });
  let from = $state(initial().from);
  let to = $state(initial().to);
  let user = $state(initial().user);
  let status = $state(initial().status);
  let preset = $state(presetFor(initial(), nptDate()));

  $effect(() => onfilter({ from, to, user, status }));

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];
  const userOptions = $derived([
    { value: "all", label: "All users" },
    ...Array.from(
      new Map([
        ...requests.map((r) => [r.user, { value: r.user, label: r.user_name ?? r.user }] as const),
        ...people.map((p) => [p.id, { value: p.id, label: p.name }] as const),
      ]).values(),
    ).sort((a, b) => a.label.localeCompare(b.label)),
  ]);
  const shown = $derived(
    requests.filter((r) => {
      if (team && status !== "all" && r.status !== status) return false;
      if (team && user !== "all" && r.user !== user) return false;
      // An empty bound is open; a reversed range is read the right way round.
      const [start, end] = from && to && from > to ? [to, from] : [from, to];
      if (!start && !end) return true;
      return r.dates.some((d) => (!start || d >= start) && (!end || d <= end));
    }),
  );

  const changed = $derived(preset !== "all" || (team && (user !== "all" || status !== "pending")));
  const summary = $derived(
    [
      presetLabel(preset, { from, to }),
      ...(team ? [userOptions.find((o) => o.value === user)?.label, statusOptions.find((o) => o.value === status)?.label] : []),
    ].join(" · "),
  );

  function clear() {
    preset = "all";
    from = to = "";
    user = "all";
    status = "pending";
  }
</script>

<FilterPopover {summary} active={changed}>
  <DateRangeFields bind:preset bind:from bind:to today={nptDate()} allowAll />
  {#if team}
    <Select label="User" options={userOptions} bind:value={user} size="sm" />
    <Select label="Status" options={statusOptions} bind:value={status} size="sm" />
  {/if}
  {#if changed}<Button variant="ghost" size="sm" onclick={clear}>Clear filters</Button>{/if}
</FilterPopover>
<Card padding="none">
  <LeaveList requests={shown} withUser={team} empty="No requests" />
</Card>
