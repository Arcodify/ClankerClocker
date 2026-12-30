<script lang="ts">
  import { onMount } from "svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { Button, Card, Checkbox, Dialog, IconButton, Page, Select, Switch, TextField, toast } from "../globals/index.ts";
  import LoadState from "../leave/LoadState.svelte";
  import {
    errorText,
    formatDate,
    nptDate,
    leaveGet,
    leaveSend,
    type EmergencyContact,
    type EmployeeDetail,
    type OtherAccount,
  } from "../../lib/leave";
  import { back } from "../../lib/router";

  let { user }: { user: string } = $props();

  // Payroll fields on the profile (admin only); numbers are edited as text.
  const BLANK = {
    role: "user",
    join_date: "",
    terminated_date: "",
    gender: "",
    married: false,
    opening_date: "",
    general_opening: "0",
    sick_opening: "0",
    legal_name: "",
    designation: "",
    department: "",
    company_email: "",
    personal_email: "",
    phone: "",
    notice_date: "",
    employment_type: "Full Time",
    status: "Active",
    basic_salary: "",
    rate: "",
    rate_basis: "hour",
    pan: "",
    bank_name: "",
    bank_account: "",
    bank_branch: "",
  };

  let detail = $state<EmployeeDetail | null>(null);
  let error = $state("");
  let saving = $state(false);
  let form = $state({ ...BLANK });
  let contacts = $state<EmergencyContact[]>([]);
  let accounts = $state<OtherAccount[]>([]);
  let external = $state(false);

  async function load() {
    try {
      const found = await leaveGet<EmployeeDetail>(`/api/leave/admin/employees/${user}`);
      const p = found.profile;
      form = {
        role: found.role ?? "user",
        join_date: p.join_date || found.join_date,
        terminated_date: p.terminated_date,
        gender: p.gender ?? "",
        married: !!p.married,
        opening_date: p.opening_date,
        general_opening: String(p.general_opening),
        sick_opening: String(p.sick_opening),
        legal_name: p.legal_name ?? "",
        designation: p.designation ?? "",
        department: p.department ?? "",
        company_email: p.company_email ?? "",
        personal_email: p.personal_email ?? "",
        phone: p.phone ?? "",
        notice_date: p.notice_date ?? "",
        employment_type: p.employment_type || "Full Time",
        status: p.status || "Active",
        basic_salary: p.basic_salary ? String(p.basic_salary) : "",
        rate: p.rate ? String(p.rate) : "",
        rate_basis: p.rate_basis || "hour",
        pan: p.pan ?? "",
        bank_name: p.bank_name ?? "",
        bank_account: p.bank_account ?? "",
        bank_branch: p.bank_branch ?? "",
      };
      contacts = (p.emergency_contacts ?? []).map((c) => ({ ...c }));
      accounts = (p.other_accounts ?? []).map((a) => ({ ...a }));
      external = !!found.is_external_staff;
      detail = found;
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(load);

  let confirming = $state<"terminate" | "restore" | null>(null);
  let lastDay = $state(nptDate());
  let changing = $state(false);

  // Saved at once; only these two fields change, so other edits stay.
  async function setTermination(date: string) {
    changing = true;
    try {
      const saved = await leaveSend<{ terminated_date: string; status: string }>(
        "POST",
        `/api/leave/admin/employees/${user}/termination`,
        { date },
      );
      form.terminated_date = saved.terminated_date;
      form.status = saved.status;
      if (!date) form.notice_date = "";
      confirming = null;
      toast.success(date ? "Termination saved" : "Termination removed");
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      changing = false;
    }
  }

  async function save() {
    saving = true;
    try {
      await leaveSend("PUT", `/api/leave/admin/employees/${user}`, {
        ...form,
        general_opening: Number(form.general_opening),
        sick_opening: Number(form.sick_opening),
        basic_salary: Number(form.basic_salary) || 0,
        rate: Number(form.rate) || 0,
        emergency_contacts: contacts,
        other_accounts: accounts,
      });
      if (external !== !!detail?.is_external_staff) {
        await invoke("set_user_external_staff", { userId: user, isExternal: external });
      }
      toast.success("Profile saved");
      back();
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      saving = false;
    }
  }

  const addContact = () => (contacts = [...contacts, { name: "", phone: "", relation: "", primary: !contacts.length }]);
  const setPrimary = (index: number, on: boolean) =>
    (contacts = contacts.map((c, i) => ({ ...c, primary: on && i === index })));
  const unusedType = $derived((["Personal", "Office"] as const).find((t) => !accounts.some((a) => a.type === t)));
  const addAccount = () => {
    if (unusedType) accounts = [...accounts, { type: unusedType, bank_name: "", bank_account: "", bank_branch: "" }];
  };

  const roleOptions = [
    { value: "user", label: "User" },
    { value: "manager", label: "Manager" },
    { value: "admin", label: "Admin" },
  ];
  const typeOptions = ["Full Time", "Part-Time", "Contract", "Temporary", "Internship", "Freelancer"].map((v) => ({ value: v, label: v }));
  // "Terminated" is set by the Terminate action; it stays listed for records that already have it.
  const statusOptions = $derived(
    ["Active", "On notice", "Inactive", ...(form.status === "Terminated" ? ["Terminated"] : [])].map((v) => ({ value: v, label: v })),
  );
  const basisOptions = [
    { value: "hour", label: "Hour" },
    { value: "day", label: "Day" },
  ];
  const genderOptions = [
    { value: "", label: "Not set" },
    { value: "woman", label: "Woman" },
    { value: "man", label: "Man" },
  ];
  const accountOptions = [
    { value: "Personal" as const, label: "Personal" },
    { value: "Office" as const, label: "Office" },
  ];
</script>

<Page title="Edit profile" subtitle={detail?.name} onback={back}>
  {#if !detail}
    <LoadState {error} failed="Couldn't load the employee" onretry={load} />
  {:else}
    <Card>
      <div class="stack">
        <TextField type="date" label="Joining date" bind:value={form.join_date} required />
        <Select label="Gender" hint="Used for women-only holidays and mourning eligibility." options={genderOptions} bind:value={form.gender} />
        <Checkbox label="Married" description="Used for mourning eligibility." bind:checked={form.married} />
      </div>
    </Card>
    <Card title="Access">
      <Select
        label="Role"
        hint="Managers see the team and review leave, but not pay or bank details."
        options={roleOptions}
        bind:value={form.role}
      />
    </Card>
    <Card title="Opening balance">
      <div class="stack">
        <p class="note">
          Days left on this date, from your leave records. Leave the date empty if they joined after
          ClankerClocker started tracking.
        </p>
        <TextField type="date" label="Balance as of" bind:value={form.opening_date} />
        <div class="two">
          <TextField type="number" min="0" step="0.5" label="General days" bind:value={form.general_opening} disabled={!form.opening_date} />
          <TextField type="number" min="0" step="0.5" label="Sick days" bind:value={form.sick_opening} disabled={!form.opening_date} />
        </div>
      </div>
    </Card>
    <Card title="Employment and pay">
      <div class="stack">
        <TextField label="Legal name (as on citizenship)" bind:value={form.legal_name} hint="Printed on payslips. Needed before paying." />
        <div class="two">
          <TextField label="Designation" bind:value={form.designation} />
          <TextField label="Department" bind:value={form.department} />
        </div>
        <div class="two">
          <Select label="Employment type" options={typeOptions} bind:value={form.employment_type} />
          <Select label="Status" options={statusOptions} bind:value={form.status} />
        </div>
        {#if form.employment_type === "Freelancer"}
          <div class="two">
            <TextField type="number" min="0" label="Rate (Rs.)" bind:value={form.rate} />
            <Select label="Paid per" options={basisOptions} bind:value={form.rate_basis} />
          </div>
        {:else}
          <TextField type="number" min="0" label="Basic salary per month (Rs.)" bind:value={form.basic_salary} />
        {/if}
        <TextField type="date" label="Notice period date" bind:value={form.notice_date} />
        <Switch label="External staff" description="Works outside the company schedule." bind:checked={external} />
      </div>
    </Card>
    <Card title="Employment status">
      <div class="stack">
        {#if form.terminated_date}
          <p class="note">{form.status} · last day {formatDate(form.terminated_date, true)}</p>
          <Button onclick={() => (confirming = "restore")}>Remove termination</Button>
        {:else}
          <Button variant="danger-outline" onclick={() => (confirming = "terminate")}>Terminate</Button>
        {/if}
      </div>
    </Card>
    <Card title="Contact">
      <div class="stack">
        <TextField type="email" label="Personal email (payslips go here)" bind:value={form.personal_email} />
        <TextField type="email" label="Company email" bind:value={form.company_email} />
        <TextField type="tel" label="Phone" bind:value={form.phone} />
        <TextField label="PAN" bind:value={form.pan} />
      </div>
    </Card>
    <Card title="Emergency contacts">
      <div class="stack">
        {#each contacts as c, i (i)}
          <div class="group">
            <div class="group-head">
              <Checkbox label="Primary" checked={c.primary} onchange={(e) => setPrimary(i, (e.currentTarget as HTMLInputElement).checked)} />
              <IconButton icon="x" size="sm" label={`Remove contact ${i + 1}`} onclick={() => (contacts = contacts.filter((_, j) => j !== i))} />
            </div>
            <TextField label="Full name" bind:value={c.name} />
            <div class="two">
              <TextField type="tel" label="Contact number" bind:value={c.phone} />
              <TextField label="Relation" bind:value={c.relation} />
            </div>
          </div>
        {/each}
        <Button size="sm" variant="ghost" icon="plus" onclick={addContact}>Add emergency contact</Button>
      </div>
    </Card>
    <Card title="Salary account">
      <div class="stack">
        <TextField label="Bank name" bind:value={form.bank_name} />
        <div class="two">
          <TextField label="Account number" bind:value={form.bank_account} />
          <TextField label="Branch" bind:value={form.bank_branch} />
        </div>
      </div>
    </Card>
    <Card title="Other accounts">
      <div class="stack">
        {#each accounts as a, i (i)}
          <div class="group">
            <div class="group-head">
              <Select size="sm" inline aria-label="Account type" options={accountOptions} bind:value={a.type} />
              <IconButton icon="x" size="sm" label={`Remove account ${i + 1}`} onclick={() => (accounts = accounts.filter((_, j) => j !== i))} />
            </div>
            <TextField label="Bank name" bind:value={a.bank_name} />
            <div class="two">
              <TextField label="Account number" bind:value={a.bank_account} />
              <TextField label="Branch" bind:value={a.bank_branch} />
            </div>
          </div>
        {/each}
        {#if unusedType}<Button size="sm" variant="ghost" icon="plus" onclick={addAccount}>Add account</Button>{/if}
      </div>
    </Card>
    <Button variant="primary" block loading={saving} onclick={save}>Save profile</Button>
  {/if}
</Page>

<Dialog
  open={confirming !== null}
  title={confirming === "restore" ? "Remove termination?" : "Terminate employment?"}
  description={confirming === "restore" ? "The last day is cleared and the status returns to Active." : "Leave and pay stop accruing after the last day."}
  confirmLabel={confirming === "restore" ? "Remove" : "Terminate"}
  danger={confirming === "terminate"}
  loading={changing}
  oncancel={() => (confirming = null)}
  onconfirm={() => setTermination(confirming === "terminate" ? lastDay : "")}
>
  {#if confirming === "terminate"}
    <TextField type="date" label="Last day" bind:value={lastDay} required />
  {/if}
</Dialog>

<style>
  .stack,
  .group {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .group {
    padding-bottom: var(--space-3);
    border-bottom: 1px solid var(--color-border);
  }
  .group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .note {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
</style>
