<script lang="ts">
  import { Button, Page } from "../globals/index.ts";
  import { back, go } from "../../lib/router";
</script>

<Page title="Request leave" onback={back}>
  <div class="request-actions">
    <Button variant="primary" onclick={() => go({ name: "leaveForm", type: "general" })}>General Leave</Button>
    <Button variant="primary" onclick={() => go({ name: "leaveForm", type: "sick" })}>Sick Leave</Button>
    <span class="label">Other leave</span>
    <Button onclick={() => go({ name: "leaveForm", type: "mourning" })}>Mourning</Button>
    <Button onclick={() => go({ name: "substituteClaim" })}>Substitute</Button>
  </div>
</Page>

<style>
  .request-actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .label {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
