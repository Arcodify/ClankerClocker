<script lang="ts">
  import { isAdmin } from "../../../lib/stores";
  import { onMount } from "svelte";
  import { Badge, Button, Card, EmptyState, IconButton, ListRow, Menu, Page, type MenuItem } from "../../globals/index.ts";
  import MonthCalendar from "../MonthCalendar.svelte";
  import LeaveList from "../LeaveList.svelte";
  import LoadState from "../LoadState.svelte";
  import { leaveBadge } from "../../../lib/stores";
  import {
    errorText,
    formatWeekday,
    leaveGet,
    shiftMonth,
    statusLabel,
    statusTone,
    type AdminOverview,
    type CellTone,
  } from "../../../lib/leave";
  import { back, go, keep, type Route } from "../../../lib/router";

  let { route }: { route: Extract<Route, { name: "teamLeave" }> } = $props();

  const initialMonth = () => route.month ?? "";
  let month = $state(initialMonth());
  let data = $state<AdminOverview | null>(null);
  let loading = $state(false);
  let error = $state("");
  let selected = $state("");

  async function load() {
    loading = true;
    try {
      data = await leaveGet<AdminOverview>(`/api/leave/admin/overview${month ? `?month=${month}` : ""}`);
      month = data.month;
      keep(route, { month });
      const review = data.pending.length + data.worked.length;
      leaveBadge.update((b) => ({ ...b, review }));
      error = "";
    } catch (err) {
      error = errorText(err);
    } finally {
      loading = false;
    }
  }
  onMount(load);

  function changeMonth(delta: number) {
    month = shiftMonth(month, delta);
    selected = "";
    load();
  }

  const menuItems = $derived<MenuItem[]>([
    { label: "Manage Leaves", icon: "calendar", onselect: () => go({ name: "allLeaves", scope: "team" }) },
    {
      label: "Manage Substitute leaves",
      icon: "swap",
      hint: data?.worked.length ? String(data.worked.length) : undefined,
      onselect: () => go({ name: "substituteReview" }),
    },
    ...($isAdmin ? [{ label: "Manage Payrolls", icon: "layers" as const, onselect: () => go({ name: "payroll" }) }] : []),
  ]);

  const dayMap = $derived(new Map((data?.calendar ?? []).map((d) => [d.date, d])));
  const selectedDay = $derived(selected ? (dayMap.get(selected) ?? null) : null);

  function toneOf(date: string): CellTone {
    const day = dayMap.get(date);
    if (!day) return "";
    if (day.items.some((i) => i.status === "pending")) return "warning";
    if (day.items.length) return "success";
    if (day.holiday) return "info";
    if (day.saturday) return "muted";
    return "";
  }
</script>

<Page title="Team leave" onback={back} footer={data ? footerButtons : undefined}>
  {#snippet actions()}
    <IconButton icon="refresh" label="Refresh" onclick={load} disabled={loading} />
    <Menu items={menuItems} align="end">
      {#snippet trigger(props)}<IconButton {...props} icon="more" label="More" />{/snippet}
    </Menu>
  {/snippet}

  {#if !data}
    <LoadState {error} failed="Couldn't load leave" onretry={load} />
  {:else}
    <Card padding="sm">
      <MonthCalendar
        {month}
        today={data.today}
        {selected}
        {loading}
        {toneOf}
        markOf={(d) => (dayMap.get(d)?.items.length ?? 0) > 1}
        onmonth={changeMonth}
        onselect={(d) => (selected = selected === d ? "" : d)}
      />
    </Card>
    {#if selectedDay}
      <Card
        title={formatWeekday(selectedDay.date)}
        subtitle={selectedDay.holiday?.name ?? (selectedDay.saturday ? "Weekly off" : undefined)}
        padding="none"
      >
        {#each selectedDay.items as item (item.id)}
          <ListRow
            secondary={`${item.label}${item.half ? ` · ${item.half} half` : ""}`}
            onclick={() => go({ name: "leaveDetail", id: item.id })}
          >
            {item.user_name}
            {#snippet trailing()}
              {#if $isAdmin}<Badge size="sm" tone={item.paid ? "success" : "danger"}>{item.paid ? "Paid" : "Unpaid"}</Badge>{/if}
              <Badge size="sm" tone={statusTone(item.status)}>{statusLabel(item.status)}</Badge>
            {/snippet}
          </ListRow>
        {:else}
          <EmptyState size="sm" density="compact" title="Nobody on leave" />
        {/each}
      </Card>
    {/if}
    <Card title="Pending requests" padding="none">
      <LeaveList requests={data.pending} withUser empty="No pending leave" />
    </Card>
  {/if}
</Page>

{#snippet footerButtons()}
  <Button onclick={() => go({ name: "allLeaves", scope: "team" })}>All leaves</Button>
{/snippet}
