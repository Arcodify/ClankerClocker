<script lang="ts">
  import { Button, Card, Page, Select, TextField, toast } from "../globals/index.ts";
  import { errorText, leaveSend, nptDate } from "../../lib/leave";
  import { back } from "../../lib/router";
  import type { Role } from "../../lib/types";

  let name = $state("");
  let email = $state("");
  let password = $state("");
  let role = $state<Role>("user");
  let joinDate = $state(nptDate());
  let saving = $state(false);

  const roleOptions = [
    { value: "user" as const, label: "User" },
    { value: "manager" as const, label: "Manager" },
    { value: "admin" as const, label: "Admin" },
  ];
  const ready = $derived(!!name.trim() && !!email.trim() && password.length >= 8 && !!joinDate);

  async function create() {
    saving = true;
    try {
      await leaveSend("POST", "/api/leave/admin/users", { name, email, password, role, join_date: joinDate });
      toast.success("User added");
      back();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      saving = false;
    }
  }
</script>

<Page title="Add user" onback={back}>
  <Card>
    <div class="stack">
      <TextField label="Full name" bind:value={name} autocomplete="off" required />
      <TextField type="email" label="Email" bind:value={email} autocomplete="off" required />
      <TextField type="password" label="Password" hint="At least 8 characters. Share it with them yourself." bind:value={password} autocomplete="new-password" required />
      <Select label="Role" options={roleOptions} bind:value={role} />
      <TextField type="date" label="Joining date" bind:value={joinDate} required />
    </div>
  </Card>
  <Button variant="primary" block loading={saving} disabled={!ready} onclick={create}>Create user</Button>
</Page>

<style>
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
