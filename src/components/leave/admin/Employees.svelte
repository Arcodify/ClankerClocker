<script lang="ts">
  import { onMount } from "svelte";
  import {
    Badge,
    Banner,
    Button,
    Card,
    Checkbox,
    Dialog,
    EmptyState,
    ListRow,
    PageHeader,
    PageShell,
    PropertyList,
    SearchInput,
    Select,
    Stat,
    StatGroup,
    Textarea,
    TextField,
    toast,
  } from "../../globals/index.ts";
  import {
    errorText,
    formatBalance,
    formatDate,
    formatDays,
    formatHours,
    formatRange,
    leaveGet,
    leaveSend,
    statusLabel,
    statusTone,
    type EmployeeDetail,
    type EmployeeRow,
    type WorkedDate,
  } from "../../../lib/leave";
  import { rupees } from "../../../lib/payroll";

  type Props = { onback: () => void; onreview: (id: string) => void };
  let { onback, onreview }: Props = $props();

  // Payroll fields on the profile (admin only); numbers are edited as text.
  const PAYROLL_BLANK = {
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

  let rows = $state<EmployeeRow[] | null>(null);
  let error = $state("");
  let query = $state("");
  let openId = $state("");
  let detail = $state<EmployeeDetail | null>(null);
  let detailError = $state("");
  let editing = $state(false);
  let saving = $state(false);
  let form = $state({
    join_date: "",
    terminated_date: "",
    gender: "",
    married: false,
    opening_date: "",
    general_opening: "0",
    sick_opening: "0",
    ...PAYROLL_BLANK,
  });
  let revoking = $state<WorkedDate | null>(null);
  let revokeNote = $state("");
  let revokeBusy = $state(false);

  async function loadList() {
    try {
      rows = await leaveGet<EmployeeRow[]>("/api/leave/admin/employees");
      error = "";
    } catch (err) {
      error = errorText(err);
    }
  }
  onMount(loadList);

  async function openEmployee(id: string) {
    openId = id;
    detail = null;
    editing = false;
    try {
      detail = await leaveGet<EmployeeDetail>(`/api/leave/admin/employees/${id}`);
      detailError = "";
    } catch (err) {
      detailError = errorText(err);
    }
  }

  function startEdit() {
    if (!detail) return;
    const p = detail.profile;
    form = {
      join_date: p.join_date || detail.join_date,
      terminated_date: p.terminated_date,
      gender: p.gender,
      married: p.married,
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
    editing = true;
  }

  async function save() {
    saving = true;
    try {
      await leaveSend("PUT", `/api/leave/admin/employees/${openId}`, {
        ...form,
        general_opening: Number(form.general_opening),
        sick_opening: Number(form.sick_opening),
        basic_salary: Number(form.basic_salary) || 0,
        rate: Number(form.rate) || 0,
      });
      toast.success("Profile saved");
      await Promise.all([openEmployee(openId), loadList()]);
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      saving = false;
    }
  }

  async function revoke() {
    if (!revoking) return;
    revokeBusy = true;
    try {
      await leaveSend("POST", `/api/leave/admin/worked/${revoking.id}/decide`, { action: "revoke", note: revokeNote });
      toast.success("Worked date revoked");
      revoking = null;
      revokeNote = "";
      await openEmployee(openId);
    } catch (err) {
      toast.danger(errorText(err));
    } finally {
      revokeBusy = false;
    }
  }

  function back() {
    if (editing) editing = false;
    else if (openId) {
      openId = "";
      detail = null;
    } else onback();
  }

  const filtered = $derived(
    (rows ?? []).filter((r) => `${r.name} ${r.email}`.toLowerCase().includes(query.trim().toLowerCase())),
  );

  const typeOptions = ["Full Time", "Part-Time", "Contract", "Temporary", "Internship", "Freelancer"].map((v) => ({ value: v, label: v }));
  const statusOptions = ["Active", "On notice", "Inactive", "Terminated"].map((v) => ({ value: v, label: v }));
  const basisOptions = [
    { value: "hour", label: "Hour" },
    { value: "day", label: "Day" },
  ];

  const genderOptions = [
    { value: "", label: "Not set" },
    { value: "woman", label: "Woman" },
    { value: "man", label: "Man" },
  ];

  const profileItems = $derived.by(() => {
    if (!detail) return [];
    const p = detail.profile;
    return [
      { label: "Joined", value: p.join_date ? formatDate(p.join_date, true) : "Not set" },
      { label: "Last day", value: p.terminated_date ? formatDate(p.terminated_date, true) : "—" },
      { label: "Gender", value: p.gender ? p.gender.charAt(0).toUpperCase() + p.gender.slice(1) : "Not set" },
      { label: "Married", value: p.married ? "Yes" : "No" },
      {
        label: "Opening balance",
        value: p.opening_date
          ? `${formatDate(p.opening_date, true)} · General ${formatBalance(p.general_opening)} · Sick ${formatBalance(p.sick_opening)}`
          : "None",
      },
    ];
  });
</script>

<div class="page">
  <PageHeader
    title={editing ? "Edit profile" : openId ? detail?.name ?? "Employee" : "Employees"}
    subtitle={openId && !editing ? detail?.email : undefined}
    onback={back}
    constrained
  />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      {#if editing}
        <Card>
          <div class="stack">
            <div class="two">
              <TextField type="date" label="Joining date" bind:value={form.join_date} required />
              <TextField type="date" label="Last day" bind:value={form.terminated_date} />
            </div>
            <Select label="Gender" hint="Used for women-only holidays and mourning eligibility." options={genderOptions} bind:value={form.gender} />
            <Checkbox label="Married" description="Used for mourning eligibility." bind:checked={form.married} />
          </div>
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
          </div>
        </Card>
        <Card title="Contact and bank">
          <div class="stack">
            <TextField type="email" label="Personal email (payslips go here)" bind:value={form.personal_email} />
            <TextField type="email" label="Company email" bind:value={form.company_email} />
            <TextField type="tel" label="Phone" bind:value={form.phone} />
            <TextField label="PAN" bind:value={form.pan} />
            <TextField label="Bank name" bind:value={form.bank_name} />
            <div class="two">
              <TextField label="Account number" bind:value={form.bank_account} />
              <TextField label="Branch" bind:value={form.bank_branch} />
            </div>
          </div>
        </Card>
        <Button variant="primary" block loading={saving} onclick={save}>Save profile</Button>
      {:else if openId}
        {#if !detail}
          <EmptyState
            title={detailError ? "Couldn't load the employee" : "Loading…"}
            description={detailError || undefined}
            loading={!detailError}
          />
        {:else}
          {#if !detail.has_profile}
            <Banner tone="warning" title="Profile not set up">
              Balances use the account creation date as the joining date until you add the profile.
            </Banner>
          {/if}
          <Card padding="sm" title="Days available">
            <StatGroup layout="row">
              <Stat size="sm" label="General" value={formatBalance(detail.balance.general)} />
              <Stat size="sm" label="Sick" value={formatBalance(detail.balance.sick)} />
              <Stat size="sm" label="Substitute" value={formatBalance(detail.balance.substitute)} />
            </StatGroup>
          </Card>

          <Card title="Profile" padding="sm">
            {#snippet actions()}<Button size="sm" variant="ghost" onclick={startEdit}>Edit</Button>{/snippet}
            <PropertyList items={profileItems} density="compact" />
          </Card>

          <Card title="Leave payouts (Sec. 49)" padding="sm">
            <PropertyList
              density="compact"
              items={[
                ...detail.settlements.map((s) => ({
                  label: `Year end ${formatDate(s.date, true)}`,
                  value: `General ${formatBalance(s.general)} · Sick ${formatBalance(s.sick)} days`,
                })),
                {
                  label: "If they left today",
                  value: `General ${formatBalance(detail.final_payout.general)} · Sick ${formatBalance(detail.final_payout.sick)} days`,
                },
              ]}
            />
          </Card>

          <Card title="Substitute worked dates" padding="none">
            {#each detail.worked as w (w.id)}
              <ListRow
                secondary={`${w.tracked_seconds ? `${formatHours(w.tracked_seconds)} tracked` : "No tracked time"} · ${
                  w.status === "approved" ? `use by ${formatDate(w.deadline)}, ${formatDays(w.remaining)} left` : w.note
                }`}
              >
                {formatDate(w.worked_date, true)}
                {#snippet trailing()}
                  <Badge size="sm" tone={statusTone(w.status)}>{statusLabel(w.status)}</Badge>
                  {#if w.revocable}
                    <Button size="sm" variant="ghost" onclick={() => (revoking = w)}>Revoke</Button>
                  {/if}
                {/snippet}
              </ListRow>
            {:else}
              <EmptyState size="sm" density="compact" title="No worked dates" />
            {/each}
          </Card>

          <Card title="Payslips and payouts" padding="none">
            {#each detail.slips?.payslips ?? [] as p (p.id)}
              <ListRow secondary={`${formatDate(p.paid_on, true)} · ${rupees(p.amount)}${p.sent_at ? "" : " · not sent"}`}>
                {p.month_label} #{p.number.split("-").pop()}
              </ListRow>
            {/each}
            {#each detail.slips?.payouts ?? [] as p (p.id)}
              <ListRow secondary={`${formatDate(p.paid_on ?? "", true)} · ${rupees(p.gross)}${p.sent_at ? "" : " · not sent"}`}>
                Leave payout · {p.kind === "final" ? "final" : p.year}
              </ListRow>
            {/each}
            {#if !(detail.slips?.payslips.length || detail.slips?.payouts.length)}
              <EmptyState size="sm" density="compact" title="No payslips yet" />
            {/if}
          </Card>

          <Card title="Leave requests" padding="none">
            {#each detail.requests as r (r.id)}
              {@const paid = (r.allocation ?? []).filter((a) => a.paid).reduce((n, a) => n + a.amount, 0)}
              {@const unpaid = (r.allocation ?? []).filter((a) => !a.paid).reduce((n, a) => n + a.amount, 0)}
              <ListRow
                secondary={`${formatRange(r)} · ${r.status === "rejected" ? "nothing charged" : `${formatBalance(paid)} paid, ${formatBalance(unpaid)} unpaid`}`}
                onclick={() => onreview(r.id)}
              >
                {r.label}
                {#snippet trailing()}
                  <Badge size="sm" tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>
                {/snippet}
              </ListRow>
            {:else}
              <EmptyState size="sm" density="compact" title="No leave requests" />
            {/each}
          </Card>
        {/if}
      {:else}
        <SearchInput bind:value={query} placeholder="Search employees" />
        <Card padding="none">
          {#if !rows}
            <EmptyState
              size="sm"
              title={error ? "Couldn't load employees" : "Loading…"}
              description={error || undefined}
              loading={!error}
            />
          {:else}
            {#each filtered as r (r.user_id)}
              <ListRow
                secondary={`General ${formatBalance(r.balance.general)} · Sick ${formatBalance(r.balance.sick)}`}
                onclick={() => openEmployee(r.user_id)}
              >
                {r.name}
                {#snippet trailing()}
                  {#if r.terminated_date}<Badge size="sm">Left</Badge>{/if}
                  {#if !r.has_profile}<Badge size="sm" tone="warning">No profile</Badge>{/if}
                  {#if r.pending}<Badge size="sm" tone="warning" title={`${r.pending} pending`}>{r.pending}</Badge>{/if}
                {/snippet}
              </ListRow>
            {:else}
              <EmptyState size="sm" density="compact" title="No employees found" />
            {/each}
          {/if}
        </Card>
      {/if}
    </PageShell>
  </div>
</div>

<Dialog
  open={!!revoking}
  title="Revoke this worked date?"
  description="The employee loses this day of Substitute Leave."
  confirmLabel="Revoke"
  danger
  loading={revokeBusy}
  onconfirm={revoke}
  oncancel={() => (revoking = null)}
>
  <Textarea label="Note to the employee" rows={2} bind:value={revokeNote} required />
</Dialog>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .page-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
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
