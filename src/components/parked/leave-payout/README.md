# Parked: leave payout (Sec. 49)

Removed from the app by the new user flow and kept here to add back later.
Nothing imports these files. The server routes (`/api/leave/payroll/payouts*`),
the `leave_payouts` records and `payoutDocument` in `src/lib/payroll.ts` are
all still in place.

- `LeavePayouts.svelte`: the screen. Add a route for it in `src/lib/router.ts`.
- `PayrollPayoutsCard.svelte`: the "due this month" card from Payroll.
- `EmployeePayoutCard.svelte`: the settlements card from the employee profile.

Until it returns, days above the leave caps still leave the balance at year
end, so those payouts have to be made outside the app.
