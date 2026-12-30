<script lang="ts">
  import { Badge, Banner, Button, Card, EmptyState, ListRow, PropertyList, Stat, StatGroup } from "../globals/index.ts";
  import LeaveList from "../leave/LeaveList.svelte";
  import { isAdmin, isStaff } from "../../lib/stores";
  import { formatBalance, formatDate, type EmployeeDetail } from "../../lib/leave";
  import { rupees } from "../../lib/payroll";
  import { go } from "../../lib/router";

  /** `self`: the signed-in user looking at their own profile. */
  type Props = { detail: EmployeeDetail; self?: boolean };
  let { detail, self = false }: Props = $props();

  const p = $derived(detail.profile);
  // Pay, bank and personal details: admins, or the person themselves.
  const showPrivate = $derived($isAdmin || self);
  const dateOr = (value: string | undefined, other: string) => (value ? formatDate(value, true) : other);

  const profileItems = $derived([
    { label: "Joined", value: dateOr(p.join_date, "Not set") },
    { label: "Last day", value: dateOr(p.terminated_date, "—") },
    ...(showPrivate
      ? [
          { label: "Gender", value: p.gender ? p.gender.charAt(0).toUpperCase() + p.gender.slice(1) : "Not set" },
          { label: "Married", value: p.married ? "Yes" : "No" },
        ]
      : []),
    {
      label: "Opening balance",
      value: p.opening_date
        ? `${formatDate(p.opening_date, true)} · General ${formatBalance(p.general_opening)} · Sick ${formatBalance(p.sick_opening)}`
        : "None",
    },
    { label: "Legal name", value: p.legal_name },
    { label: "Designation", value: p.designation },
    { label: "Department", value: p.department },
    { label: "Employment", value: [p.employment_type, p.status, detail.is_external_staff ? "External" : ""].filter(Boolean).join(" · ") },
    { label: "Notice date", value: dateOr(p.notice_date, "—") },
  ]);

  const sensitiveItems = $derived([
    p.employment_type === "Freelancer"
      ? { label: "Rate", value: p.rate ? `${rupees(p.rate)} per ${p.rate_basis}` : "", secret: true }
      : { label: "Salary", value: p.basic_salary ? rupees(p.basic_salary) : "", secret: true },
    { label: "PAN", value: p.pan, secret: true },
    { label: "Salary account", value: p.bank_account, secret: true },
    { label: "Salary bank", value: p.bank_name, secret: true },
    { label: "Salary branch", value: p.bank_branch, secret: true },
    ...(p.other_accounts ?? []).flatMap((a) => {
      const name = a.type === "Office" ? "Company" : a.type;
      return [
        { label: `${name} account`, value: a.bank_account, secret: true },
        { label: `${name} bank`, value: a.bank_name, secret: true },
        { label: `${name} branch`, value: a.bank_branch, secret: true },
      ];
    }),
  ]);

  const pending = $derived(detail.requests.filter((r) => r.status === "pending"));
  const usableDays = $derived(detail.worked.filter((w) => w.usable).length);
  const workedSummary = $derived(
    detail.worked.length
      ? `${detail.worked.length} claimed · ${detail.worked.filter((w) => w.status === "pending").length} pending · ${usableDays} usable`
      : "No worked dates",
  );
</script>

{#if !detail.has_profile}
  <Banner tone="warning" title="Profile not set up">
    Balances use the account creation date as the joining date until {self || !$isAdmin ? "an admin adds" : "you add"} the profile.
  </Banner>
{/if}

<Card padding="sm" title="Days available">
  <StatGroup layout="row">
    {#if $isAdmin || ($isStaff && !self)}
      <Stat size="sm" label="General" value={formatBalance(detail.balance.general)} />
      <Stat size="sm" label="Sick" value={formatBalance(detail.balance.sick)} />
    {/if}
    <Stat size="sm" label="Substitute" value={formatBalance(detail.balance.substitute)} />
  </StatGroup>
</Card>

<Card title="Profile" padding="sm">
  {#snippet actions()}
    {#if $isAdmin}<Button size="sm" variant="ghost" onclick={() => go({ name: "editProfile", user: detail.user_id })}>Edit</Button>{/if}
  {/snippet}
  <PropertyList items={profileItems} density="compact" />
</Card>

{#if showPrivate}
<Card title="Sensitive" icon="key" padding="sm">
  <PropertyList items={sensitiveItems} density="compact" />
</Card>
{/if}

<Card title="Contact" padding="sm">
  <PropertyList
    density="compact"
    items={[
      { label: "Personal email", value: p.personal_email },
      { label: "Company email", value: p.company_email },
      { label: "Phone", value: p.phone },
    ]}
  />
</Card>

{#if showPrivate}
<Card title="Emergency contacts" padding="none">
  {#each p.emergency_contacts ?? [] as c, i (i)}
    <ListRow secondary={[c.relation, c.phone].filter(Boolean).join(" · ")}>
      {c.name}
      {#snippet trailing()}
        {#if c.primary}<Badge size="sm" tone="info">Primary</Badge>{/if}
      {/snippet}
    </ListRow>
  {:else}
    <EmptyState size="sm" density="compact" title="No emergency contacts" />
  {/each}
</Card>
{/if}

<Card title="Substitute worked dates" padding="none">
  <ListRow
    onclick={() => go(self ? { name: "substituteClaim" } : { name: "substituteReview", user: detail.user_id })}
  >
    {workedSummary}
  </ListRow>
</Card>

{#if showPrivate}
<Card title="Payslips" padding="none">
  {#each detail.slips?.payslips ?? [] as s (s.id)}
    <ListRow secondary={`${formatDate(s.paid_on, true)} · ${rupees(s.amount)}${s.sent_at ? "" : " · not sent"}`}>
      {s.month_label} #{s.number.split("-").pop()}
    </ListRow>
  {:else}
    <EmptyState size="sm" density="compact" title="No payslips yet" />
  {/each}
</Card>
{/if}

<Card title="Leave requests" padding="none">
  {#snippet actions()}
    <Button size="sm" variant="ghost" onclick={() => go({ name: "allLeaves", scope: self ? "mine" : { user: detail.user_id } })}>
      View all
    </Button>
  {/snippet}
  <LeaveList requests={pending} empty="No pending requests" />
</Card>
