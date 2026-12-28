<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { Page } from "../globals/index.ts";
  import LoadState from "./LoadState.svelte";
  import { errorText, type LeaveMe } from "../../lib/leave";
  import { fetchMe } from "../../lib/leave-me";
  import { back } from "../../lib/router";

  type Props = { title: string; children: Snippet<[LeaveMe, () => void]> };
  let { title, children }: Props = $props();

  let me = $state<LeaveMe | null>(null);
  let error = $state("");

  async function load() {
    try {
      me = await fetchMe();
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);
</script>

{#if me}
  {@render children(me, load)}
{:else}
  <Page {title} onback={back}>
    <LoadState {error} failed="Couldn't load leave" onretry={load} />
  </Page>
{/if}
