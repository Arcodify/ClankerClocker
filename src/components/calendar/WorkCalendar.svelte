<script lang="ts">
  import { Card } from "../globals/index.ts";

  // Placeholder. Spec: docs/ux-migration-plan.md §8.1 (day/week/month views,
  // Sunday to Saturday, holidays, leave, breaks and Plane due tasks).
</script>

<Card padding="sm">
  <div class="placeholder">WorkCalendar</div>
</Card>

<style>
  .placeholder {
    display: grid;
    place-items: center;
    min-height: 18rem;
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-md);
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
</style>
