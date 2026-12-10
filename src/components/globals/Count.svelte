<script lang="ts">
  type Props = { value: number; tone?: "neutral" | "primary" | "danger"; max?: number; class?: string };
  let { value, tone = "neutral", max = 99, class: className = "" }: Props = $props();
</script>

<span class="count {tone} {className}">{value > max ? `${max}+` : value}</span>

<style>
  .count {
    display: inline-grid; place-items: center; min-width: 20px; height: 18px; padding: 0 6px;
    border-radius: var(--radius-full); font-size: 0.72rem; font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums; line-height: 1;
    background: var(--color-surface-sunken); color: var(--color-text-muted);
  }
  .primary { background: var(--color-primary-subtle); color: var(--color-primary-text); }
  .danger { background: var(--color-danger-subtle); color: var(--color-danger-text); }
</style>
