<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  type Props = {
    value: string | number;
    label: string;
    tone?: "default" | "success" | "warning" | "danger" | "info" | "muted";
    icon?: IconName;
    /** Small change indicator, e.g. "+18m". `trendDirection` colours it. */
    trend?: string;
    trendDirection?: "up" | "down" | "flat";
    /** Is "up" good? Flip for metrics where lower is better (time loss). */
    upIsGood?: boolean;
    size?: "sm" | "md" | "lg";
    align?: "start" | "center";
    class?: string;
  };
  let {
    value,
    label,
    tone = "default",
    icon,
    trend,
    trendDirection = "flat",
    upIsGood = true,
    size = "md",
    align = "start",
    class: className = "",
  }: Props = $props();

  const trendTone = $derived(
    trendDirection === "flat"
      ? "flat"
      : (trendDirection === "up") === upIsGood
        ? "good"
        : "bad",
  );
</script>

<div class="stat {size} {align} {className}">
  <span class="label">
    {#if icon}<Icon name={icon} />{/if}{label}
  </span>
  <span class="value {tone}">{value}</span>
  {#if trend}<span class="trend {trendTone}">
      {trendDirection === "up" ? "↑" : trendDirection === "down" ? "↓" : ""}
      {trend}
    </span>{/if}
</div>

<style>
  .stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .center {
    align-items: center;
    text-align: center;
  }
  .label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-muted);
    letter-spacing: var(--tracking-wide);
    white-space: nowrap;
  }
  .value {
    font-family: var(--font-heading);
    font-weight: var(--font-weight-heading);
    font-variant-numeric: tabular-nums;
    line-height: var(--leading-tight);
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sm .value {
    font-size: var(--text-sm-up);
  }
  .md .value {
    font-size: var(--text-xl);
  }
  .lg .value {
    font-size: var(--text-3xl);
    font-weight: var(--font-weight-heading-strong);
    letter-spacing: var(--tracking-tight);
  }
  .value.success {
    color: var(--color-success-text);
  }
  .value.warning {
    color: var(--color-warning-text);
  }
  .value.danger {
    color: var(--color-danger-text);
  }
  .value.info {
    color: var(--color-info-text);
  }
  .value.muted {
    color: var(--color-text-subtle);
  }
  .trend {
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-medium);
    font-variant-numeric: tabular-nums;
  }
  .trend.good {
    color: var(--color-success-text);
  }
  .trend.bad {
    color: var(--color-danger-text);
  }
  .trend.flat {
    color: var(--color-text-subtle);
  }
</style>
