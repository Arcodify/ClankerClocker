<script lang="ts">
  import type { Snippet } from "svelte";
  import Avatar from "./Avatar.svelte";
  import Icon from "./Icon.svelte";
  import type { Status } from "./types";

  type MiniStat = {
    label: string;
    value: string | number;
    tone?: "default" | "danger";
  };
  type Props = {
    name: string;
    email?: string;
    status: Status;
    /** Badges next to the name. */
    badges?: Snippet;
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
    badges,
    activity,
    stats = [],
    onclick,
    class: className = "",
  }: Props = $props();
</script>

<svelte:element
  this={onclick ? "button" : "div"}
  type={onclick ? "button" : undefined}
  class="mc {className}"
  class:clickable={!!onclick}
  role={onclick ? undefined : "group"}
  {onclick}
>
  <div class="top">
    <Avatar {name} size="md" {status} />
    <div class="who">
      <div class="name-row">
        <span class="name">{name}</span>{#if badges}{@render badges()}{/if}
      </div>
      {#if activity}<span class="sub">{activity}</span>{:else if email}<span
          class="sub"
        >
          {email}
        </span>{/if}
    </div>
    {#if onclick}<span class="chev"><Icon name="chevron-right" /></span>{/if}
  </div>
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
    font-size: var(--text-xs);
    font-weight: var(--font-weight-semibold);
  }
  .sub {
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .chev {
    display: flex;
    color: var(--color-text-subtle);
    transition: transform var(--duration-fast) var(--ease-standard);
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
  dt {
    font-size: 0.68rem;
    color: var(--color-text-subtle);
    letter-spacing: var(--tracking-wide);
  }
  dd {
    margin: 2px 0 0;
    font-family: var(--font-heading);
    font-weight: var(--font-weight-heading);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  dd.danger {
    color: var(--color-danger-text);
  }
</style>
