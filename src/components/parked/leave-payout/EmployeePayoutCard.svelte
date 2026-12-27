<script lang="ts">
  import { Card, PropertyList } from "../../globals/index.ts";
  import { formatBalance, formatDate, type EmployeeDetail } from "../../../lib/leave";

  type Props = { detail: EmployeeDetail };
  let { detail }: Props = $props();
</script>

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
