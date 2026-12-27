<script lang="ts">
  import { onMount } from "svelte";
  import { Page } from "../globals/index.ts";
  import ProfileCards from "./ProfileCards.svelte";
  import LoadState from "../leave/LoadState.svelte";
  import { errorText, leaveGet, type EmployeeDetail } from "../../lib/leave";
  import { back } from "../../lib/router";

  let detail = $state<EmployeeDetail | null>(null);
  let error = $state("");

  async function load() {
    try {
      detail = await leaveGet<EmployeeDetail>("/api/leave/me/profile");
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);
</script>

<Page title={detail?.name ?? "My profile"} subtitle={detail?.email} onback={back}>
  {#if detail}
    <ProfileCards {detail} self />
  {:else}
    <LoadState {error} failed="Couldn't load your profile" onretry={load} />
  {/if}
</Page>
