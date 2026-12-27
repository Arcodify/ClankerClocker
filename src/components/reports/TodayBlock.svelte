<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { Card, EmptyState, Stat, StatGroup } from "../globals/index.ts";
  import { formatDuration as duration } from "../../lib/stores";
  import { nptTime as time } from "../../lib/leave";
  import type { TeamMember, TodayBreakdown } from "../../lib/types";

  /** The user's live day: current session and today's sessions. */
  let { userId }: { userId: string } = $props();

  let member = $state<TeamMember | null>(null);
  let breakdown = $state<TodayBreakdown | null>(null);
  let now = $state(Date.now());

  async function load() {
    const [members, day] = await Promise.all([
      invoke<TeamMember[]>("get_team_status").catch(() => null),
      invoke<TodayBreakdown>("get_user_today_breakdown", { userId }).catch(() => null),
    ]);
    if (members) member = members.find((m) => m.user_id === userId) ?? null;
    breakdown = day;
  }
  onMount(() => {
    load();
    const refresh = setInterval(load, 30_000);
    const tick = setInterval(() => (now = Date.now()), 1000);
    return () => {
      clearInterval(refresh);
      clearInterval(tick);
    };
  });

  const since = $derived(
    member ? duration(Math.max(0, Math.floor((now - new Date(member.clock_in).getTime()) / 1000))) : "—",
  );
</script>

<Card title="Today" icon="calendar" padding="sm">
  {#if member}
    <StatGroup layout="grid" columns={2}>
      <Stat value={since} label="Since In" size="sm" />
      <Stat value={duration(member.today_total_work_seconds)} label="Today Work" size="sm" />
      <Stat value={duration(member.today_total_break_seconds)} label="Today Break" size="sm" />
      <Stat
        value={member.is_external_staff ? "—" : duration(member.today_time_loss_seconds)}
        label="Time Loss"
        size="sm"
        tone={member.today_time_loss_seconds ? "danger" : "default"}
      />
    </StatGroup>
  {/if}
  {#if breakdown?.sessions.length}
    {#each breakdown.sessions as item (item.session_id)}
      <div class="session">
        <strong>{time(item.clock_in)}{item.clock_out ? ` – ${time(item.clock_out)}` : ""}</strong>
        <span>Gross {duration(item.gross_seconds)} · Break {duration(item.break_seconds)} · Net {duration(item.net_seconds)}</span>
      </div>
    {/each}
  {:else}
    <EmptyState size="sm" density="compact" title="No sessions today." />
  {/if}
</Card>

<style>
  .session {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-3) 0 0;
    font-size: var(--text-2xs);
  }
  .session span {
    color: var(--color-text-muted);
  }
</style>
