<script lang="ts">
  import type { Snippet } from "svelte";
  import Avatar from "./Avatar.svelte";
  import Badge from "./Badge.svelte";
  import Icon from "./Icon.svelte";
  import type { Status, Tone } from "./types";

  const STATUS_BADGE: Record<Status, { label: string; tone: Tone }> = {
    active: { label: "Active", tone: "success" },
    break: { label: "On break", tone: "warning" },
    danger: { label: "Overtime", tone: "danger" },
    call: { label: "In call", tone: "info" },
    idle: { label: "Idle", tone: "neutral" },
    offline: { label: "Offline", tone: "neutral" },
  };

  type MiniStat = {
    label: string;
    value: string | number;
    tone?: "default" | "danger";
  };
  type Props = {
    name: string;
    email?: string;
    status: Status;
    /** Overrides the badge text for the status. */
    statusLabel?: string;
    /** Shows the profile avatar; set false for compact live rows. */
    showAvatar?: boolean;
    /** Badges next to the name. */
    badges?: Snippet;
    /** Optional action control shown on the right side of the name row. */
    actions?: Snippet;
    /** One line of context under the name (e.g. active app). */
    activity?: string;
    stats?: MiniStat[];
    onclick?: () => void;
    class?: string;
  };
  let {
    name,
    email,
    status,
    statusLabel,
    showAvatar = true,
    badges,
    actions,
    activity,
    stats = [],
    onclick,
    class: className = "",
  }: Props = $props();
</script>

<svelte:element
  this={onclick && !actions ? "button" : "div"}
  type={onclick && !actions ? "button" : undefined}
  class="mc {className}"
  class:compact={!showAvatar}
  class:clickable={!!onclick && !actions}
  role={onclick && !actions ? undefined : "group"}
  {onclick}
>
  <div class="top">
    {#if showAvatar}<Avatar {name} size="md" />{/if}
    <div class="who">
      <div class="name-row">
        <span class="name">{name}</span><Badge
          tone={STATUS_BADGE[status].tone}
          size="sm">{statusLabel ?? STATUS_BADGE[status].label}</Badge
        >{#if badges}{@render badges()}{/if}
      </div>
      {#if showAvatar}{#if activity}<span class="sub">
            {activity}
          </span>{:else if email}<span class="sub">
            {email}
          </span>{/if}{/if}
    </div>
    {#if actions}<div class="actions">
        {@render actions()}
      </div>{:else if onclick}<span class="chev">
        <Icon name="chevron-right" />
      </span>{/if}
  </div>
  {#if !showAvatar && (activity || email)}<div class="live-activity">
      {activity || email}
    </div>{/if}
  {#if stats.length}
    <dl class="stats" style:--n={stats.length}>
      {#each stats as s (s.label)}
        <div>
          <dt>{s.label}</dt>
          <dd class:danger={s.tone === "danger"}>{s.value}</dd>
        </div>
      {/each}
    </dl>
  {/if}
</svelte:element>

<style>
  .mc {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: 100%;
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xs);
    font: inherit;
    color: inherit;
    text-align: left;
  }
  .clickable {
    cursor: pointer;
    transition:
      border-color var(--duration-fast) var(--ease-standard),
      box-shadow var(--duration-fast) var(--ease-standard);
  }
  .clickable:hover {
    border-color: var(--color-border-strong);
    box-shadow: var(--shadow-md);
  }
  .clickable:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
  }
  .top {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }
  .who {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .name-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .name {
    font-size: var(--text-sm-up);
    font-weight: var(--font-weight-semibold);
    line-height: var(--leading-snug);
  }
  .sub {
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .live-activity {
    min-width: 0;
    overflow: hidden;
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .chev {
    display: flex;
    color: var(--color-text-subtle);
    transition: transform var(--duration-fast) var(--ease-standard);
  }
  .actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  .clickable:hover .chev {
    transform: translateX(2px);
    color: var(--color-text);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: var(--space-2);
    margin: 0;
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }
  .compact {
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
  }
  .compact .top {
    gap: var(--space-2);
  }
  .compact .stats {
    gap: var(--space-2);
    padding-top: 0;
    border-top: 0;
  }
  dt {
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    line-height: var(--leading-snug);
    color: var(--color-text-muted);
    letter-spacing: var(--tracking-normal);
  }
  dd {
    margin: 2px 0 0;
    font-family: var(--font-heading);
    font-weight: var(--font-weight-heading);
    font-size: var(--text-sm-up);
    line-height: var(--leading-tight);
    font-variant-numeric: tabular-nums;
  }
  dd.danger {
    color: var(--color-danger-text);
  }
</style>
