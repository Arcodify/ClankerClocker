<script lang="ts">
  import { Button, Page } from "../globals/index.ts";
  import { back, go } from "../../lib/router";

  let otherLeaveOpen = false;
</script>

<Page title="Request leave" onback={back}>
  <div class="request-actions">
    <Button
      variant="primary"
      onclick={() => go({ name: "leaveForm", type: "general" })}
    >
      General Leave
    </Button>

    <Button
      variant="primary"
      onclick={() => go({ name: "leaveForm", type: "sick" })}
    >
      Sick Leave
    </Button>

    <button class="label" onclick={() => (otherLeaveOpen = !otherLeaveOpen)}>
      Other leave
      <span class:rotated={otherLeaveOpen}>⌄</span>
    </button>

    {#if otherLeaveOpen}
      <Button onclick={() => go({ name: "leaveForm", type: "mourning" })}>
        Mourning
      </Button>

      <Button onclick={() => go({ name: "substituteClaim" })}>
        Substitute
      </Button>
    {/if}
  </div>
</Page>

<style>
  .request-actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: var(--space-2) 0;
    border: none;
    background: transparent;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
    text-align: left;
    cursor: pointer;
  }

  .label span {
    transition: transform 0.2s ease;
  }

  .label span.rotated {
    transform: rotate(180deg);
  }
</style>
