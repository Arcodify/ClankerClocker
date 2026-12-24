# Leave & Payslip module

Status: leave and payroll are implemented in the app (PocketBase collections and hooks, Svelte screens). Education/Exam Leave has been removed from scope; Maternity and Paternity Leave are deferred. Emailing payslips is not built: payslips are printed to PDF.

## Purpose

Define the employee leave flow and the payslip inputs before implementing the module in ClankerClocker. The prototypes in `index.html` and `prototype.html` are intentionally standalone so product and legal rules can be reviewed first. `prototype.html` uses the ClankerClocker main-window constraint of 380 × 660 and provides the clickable employee and admin flow.

The rules, allocation model and owner decisions are recorded in [`architecture.md`](architecture.md). Where this file and `architecture.md` disagree, `architecture.md` wins.

The interactive prototype keeps leave configuration, employees and requests in runtime arrays, persisted in `localStorage`. Request arrays store raw values such as `from`, `to`, `status` and `employee`; display ranges, end dates and day counts are calculated at runtime. A *Viewing as* selector on the Main page switches between demo employees, so gender-specific leave (maternity, paternity) and mourning eligibility can be tried.

The employee Main page is ordered as Leave activity, Calendar, and Request leave. All leaves and leave details are separate employee pages. Leave days in the monthly Calendar are marked by status: orange for pending, green for approved, and red for rejected. Days without leave show the work record with hours and tardiness, or *Weekly off* on Saturdays. Public holidays and office closures show their name on both calendars. The Admin dashboard is ordered as Pending, Calendar, then All leave requests. Its calendar shows every employee leave and request as a separate item on each matching day, with requester names and pay treatment, and without work or tardiness details.

### Admin leave rules and employee profiles

The prototype includes a global Leave rules screen and an Employees screen under Admin. The global configuration is the single source for accrual rates, caps, evidence thresholds, maternity periods, the substitute-leave window and consecutive-day cap, and the public-holiday baseline. Each rule card shows whether the leave is a right, a facility or granted by the employer. The public-holiday rule warns when the baseline is set below the Sec. 41 minimum.

### Holidays

The Admin *Holidays* screen lists a year's public holidays and office closures. Saturdays are always the weekly day off and are not listed. May Day (1 May) and International Women's Day (8 March, women only) are built in as statutory recurring holidays and cannot be removed; Sec. 41(1) names only these two, and admins add the rest from the government's yearly list. Admins add a public holiday or an office closure with a start date, a number of days and a name. A day can repeat every year on the same date (for example Christmas or International Women's Day), and a public holiday can be marked women only. Admins can remove a day; removing a recurring day removes it from every year. The screen warns when the year's public holidays fall below the Sec. 41(1) baseline of 13, or 14 for women. Substitute worked dates must fall on a Saturday, public holiday or office closure day. These days off are never leave days and never count as Present Days for the 20-day General Leave rule.

Employee profiles are backed by an `employees` array holding the join date, gender, marital status and accrual hours. The demo employee Dev (joined 2018) is over both caps, to show year-end payouts. A profile shows the remaining General, Sick and Substitute balances, the Sec. 49 leave payouts (days paid out at each past year end, and what would be paid if employment ended today), the employee's substitute worked dates (with a Revoke action for unused ones), and all leave requests with status and pay treatment. Production replaces this array with the employee directory and the attendance ledger.

Substitute Leave is included in both dashboard views. Employees see worked-date validation and substitute-date activity alongside ordinary leave. Admins see each employee's worked-date validation and substitute-date decisions in Pending, the calendar and the all-requests list.

### Date-level pay allocation

Pay is allocated per leave date, not once per request (see `architecture.md`). Sick Leave credits one day on the 1st of each month into an accumulating balance; each sick date uses one day, and dates with no balance are unpaid. General Leave (statutory Home Leave) accrues one day per 160 accrual hours and is consumed in date order. Both balances follow Sec. 49: nothing expires, the excess over the cap (Sick 45, General 90) at each year end is paid out and leaves the balance, and the whole balance is paid out on separation. Maternity Leave pays the first 60 of up to 98 days; its extension is unpaid. The admin review shows every date with its paid/unpaid result and reason. The profile balance subtracts allocated dates. Employees never see paid/unpaid calculations.

## Confirmed statutory baseline

Source: [Nepal Law Commission — Labour Act, 2074](https://repository.lawcommission.gov.np/np/documents/prevailing-law/statutes-acts/%E0%A4%B6%E0%A5%8D%E0%A4%B0%E0%A4%AE-%E0%A4%90%E0%A4%A8-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AA/%E0%A4%B6%E0%A5%8D%E0%A4%B0%E0%A4%AE-%E0%A4%90%E0%A4%A8-%E0%A5%A8%E0%A5%A6%E0%A7%A7%E0%A5%AA/). A local extract is in `docs/labour-law-part.pdf`, which takes precedence over the handbook extract in `docs/Arcodify Policy-part.md`.

- **Sec. 40 — Weekly leave:** one day off each week. The English PDF reads "each month"; this is treated as a translation error. The weekly day off is always Saturday (owner decision).
- **Sec. 41 — Public leave:** at least 13 paid days yearly including May Day; 14 for women including International Women's Labour Day. Under Sec. 41(2) the regulator's schedule applies: admins add the regulator's holidays on the Holidays screen, and the 13/14-day baseline is a warning check. Admins also add office closure days there. Granted, not requested.
- **Sec. 42 — Substitute leave:** for continuous or non-stoppable work performed on a weekly or public holiday. Grant within 21 days of the work date. The handbook's six-hour threshold and travel condition are not enforced. The three-consecutive-day cap is kept as an employer policy.
- **Sec. 43 — Home leave:** shown to employees as General Leave. Paid at one day for every 20 days worked, calculated pro-rata as one day per 160 accrual hours (present days × the 8-hour paid standard day; overtime excluded). Tardiness never reduces it: tardiness is deducted from pay by the payslip module. It does not apply to education-institution workers or workers receiving summer/winter leave. If that alternative leave is shorter, provide home leave for the shortfall. Accumulation is covered by Sec. 49.
- **Sec. 44 — Sick leave:** 12 paid days yearly, credited monthly and proportionate for service of one year or less. A medical certificate is required for more than three consecutive days; the product requires it from three (see `architecture.md`). Sudden illness must be reported by the fastest available means. Accumulates under Sec. 49.
- **Secs. 45–47 — Maternity and paternity care:** maternity leave is 14 weeks before/after delivery; at least two weeks before and six weeks after are compulsory; full pay applies for 60 days, with the balance unpaid. A recognized doctor's recommendation supports up to one additional unpaid month, or adjustment against other leave, directly after maternity leave. Stillbirth/miscarriage at seven months or later follows normal-delivery leave. Paternity care leave is 15 paid days; where the mother dies within 60 days, the father may take the paid remaining period to care for the child. Apply the birth-registration exception where the newborn dies. The employer need not duplicate maternity remuneration paid by the Social Security Fund.
- **Sec. 48 — Mourning leave:** 13 fully paid days where religion requires mourning or on a spouse's death; a married woman also qualifies for the death of her parent or parent-in-law. Other relations are an employer facility: the first 5 days are paid, and up to 13 are paid with approval. Dates the employer does not accept (false relation or no evidence) are charged to General Leave.
- **Sec. 49 — Accumulation and payout:** home leave up to 90 days and sick leave up to 45 days. Excess at year-end is paid at basic remuneration. On separation or death, accumulated home and sick leave is paid as a lump sum at the last basic remuneration to the worker or prescribed family member.
- **Sec. 51 — Leave as a privilege:** sick, mourning and maternity leave are rights and cannot be refused. The product also treats paternity leave as a right (see `architecture.md`). Other leave is a facility, and the employer may refuse, withhold, reduce, or reschedule it for stated work needs.

## User flow

### User-facing flow

Keep the employee experience intentionally simple. Show **General Leave** and **Sick Leave** first, followed by Mourning Leave and Substitute Leave. Home Leave is not a separate option: it is General Leave. Public Leave and Weekly Leave are granted by the employer, so they do not appear as employee-requested options. Do not expose paid/unpaid calculations, accrual formulas, working-day pools, or approval technicalities.

1. The employee opens Leave and chooses General Leave or Sick Leave, or selects a less frequent leave from Other leave.
2. The employee can open My leaves, select a leave to view its details and any employer note, and extend it. Sick Leave can be extended while pending or approved; General Leave and Maternity Leave once approved.
3. Standard leave requests use From and Days; the To date is calculated automatically. Leave is never taken on a Saturday, public holiday or office closure day. For General, Sick and Substitute Leave, the start date must be a working day, Days counts working days, and days off inside the range are skipped and not charged. Maternity, Paternity and Mourning Leave are calendar periods that ignore days off: 98 days means 98 consecutive calendar days.
4. General Leave must start at least two days after the request date.
5. Sick Leave starts as one day (or a half day), from up to three calendar days back to up to 14 days ahead. Starting more than two days ahead (for example, a booked doctor's appointment) requires appointment details, which the admin sees on review, and can then be booked as up to two days at once. Longer absences are extensions with a doctor's note. After submitting, the employee can extend it for multiple days. A doctor's note is required once the consecutive sick run reaches three days, with a half day counting as a full day; a single sick day never needs one, even when backdated.
6. General and Sick Leave can be taken as a single-date half day: first half (before the break) or second half (after the break). A half day uses 0.5 of the balance, and the two halves of one date can be separate requests.
7. Maternity Leave asks for the expected date of delivery. Leave starts two weeks before it and runs up to 98 days. It must last at least until six weeks after delivery. One unpaid extension of up to 30 days requires a doctor's recommendation.
8. Paternity Leave asks for the expected date of delivery and a start date, then books 15 days.
9. Mourning Leave asks for the start date, the relation, and whether the employee's religion requires mourning. A statutory basis gives 13 days automatically. Any other case lets the employee propose up to 13 days: the first 5 are paid, and the rest need employer approval. No reason or advance notice is needed, and the start date may be up to five calendar days back.
10. Substitute Leave first accepts multiple worked dates with a note in one employer-validation request; each date is approved or rejected individually. The employee then chooses approved worked dates, assigns a substitute date (full or half day) to each, and submits them for individual approval.
11. Every request and extension except Mourning Leave requires a reason.
12. An employee cannot request leave on dates already covered by their own pending or approved leave.
13. The system calculates paid or unpaid treatment automatically. Do not show that calculation in the employee flow.

### Admin flow

1. Admin opens the leave dashboard and sees pending requests.
2. Admin opens a request to review the employee, leave type, dates, employee note, evidence and the date-level allocation.
3. **Rights** (sick, maternity, paternity, statutory mourning): admin approves. If evidence is invalid, admin either requests new evidence (the request stays pending until the employee uploads a replacement) or ticks dates as *not accepted* with a note. Not-accepted sick dates are unpaid and still use the sick balance. Not-accepted mourning dates (statutory or other) and paternity dates are charged to General Leave.
4. **Facilities** (general, other mourning, substitute): admin approves, disapproves with a note, or reduces or reschedules the dates with a note.
5. Admin adds public holidays and office closure days on the Holidays screen, as one-off or recurring days.
6. Substitute worked dates are validated one by one; a rejection needs a note. An unreviewed worked date expires after 21 days. An approved worked date can be revoked from the employee profile while it is unused.

### Internal calculation flow

1. **Employee opens Leave & payslip.** Show current balances, pending requests, upcoming leave, and the current payroll period.
2. **Employee selects leave type.** Only types the employee is eligible for are shown.
3. **Employee enters dates and reason.** Count requested days in working days, skipping Saturdays, public holidays and office closures; Maternity, Paternity and Mourning Leave count calendar days. Do not silently apply handbook-only thresholds.
4. **Evidence and notices.** Ask for a doctor's note when the consecutive sick run reaches three days. For sudden illness, provide the fastest-contact instruction. Ask for a doctor's recommendation for a maternity extension.
5. **Eligibility review.** Check advance-notice and backdating limits, overlaps, maternity minimums, the substitute-leave 21-day window and consecutive-day cap, and the Sec. 51 rights/facilities distinction.
6. **Submit request.** Show a clear summary. A facility request may be refused, withheld, reduced, or rescheduled for stated work needs; statutory rights must not use that wording.
7. **Manager/admin review.** As in the admin flow above. Record substitute leave due dates and payroll impact.
8. **Payslip preview.** Show basic remuneration, paid leave days, unpaid leave days, leave payout, deductions, and net pay. Keep statutory leave payout tied to basic remuneration, not an invented allowance rate.
9. **Final payslip.** An admin sends payslips manually. Leave still pending or awaiting evidence is settled as an adjustment on the next payslip. Allow employee download/export and retain an audit event containing the calculation inputs and rule version.

### Payroll flow (admin only)

The payslip rules are in the *Payslip* section of `architecture.md`. The prototype's script is in `prototype.js`, loaded by `prototype.html`.

1. **Employees.** Admin lists employees (filter by status), opens a profile with employment and pay details, PAN and bank details, and every payslip sent, and adds or edits employees. Renaming an alias carries over to the employee's leave records.
2. **Payroll month.** Admin picks a month (last month by default). Each employee employed that month shows the Gross Payment due, the balance and a status: Ready, Check failed, Needs hours/days (freelancer), Partly paid or Paid. Payroll rules (worked hours, overtime multiplier, TDS rate, tardiness grace) are edited here.
3. **Employee month.** Attendance comes from tracked time and the leave allocation, with optional overrides and the Check. Admin types Allowance, Bonus, Incentives, Advance and Remarks (freelancers: hours or days worked). The full calculation and the System Notes update as they type.
4. **Payment.** Admin records each bank payment (amount, date). The first payment freezes the month. Each payment is its own payslip; the unpaid balance becomes next month's Prev Month.
5. **Send.** The PDF button prints the payslip (Save as PDF) and marks it sent. The app will email it to the personal email instead.
6. **Leave payouts.** A separate Admin screen lists each year's Sec. 49 payouts: year-end excess over the caps, and the whole balance on an employee's last day. Each is paid once from its due date, from the list (*Pay*, or *Pay all due*) or its detail screen, then frozen and sent as its own slip. They never appear on the monthly payslip; the Payroll month shows the payouts due that month and the combined total.

Demo data: Arun has no tracked time on 24 November, so his November Check fails until an unpaid day is set. Mina's last day is 14 November (pro-rated final payslip; her leave balance is a final settlement on Leave payouts). Dev has a 2025 year-end payout. Dev's last day is 31 December. Kiran is an hourly freelancer. Tracked time is simulated from a hash of the employee and date; production reads the attendance ledger.

## Product decisions still required before implementation

- Leave year (Sec. 50): calendar year per the employment contract, default year end 31 December, configurable in Leave rules.
- Payslip module open points: see Open questions in `architecture.md`.
- Deferred: Maternity and Paternity Leave (owner decision). Their rules stay in `architecture.md`, but the first release does not offer them.
- Later scope: adoption leave, miscarriage before seven months, sick leave for family members, festival allowance on the payslip.

## Implementation

| Layer | Files |
| --- | --- |
| PocketBase schema | `pb_migrations/1798070400_leave_module.js`: `employees`, `leave_config`, `holidays` (seeds May Day and International Women's Day), `leave_requests`, `substitute_worked` |
| Rules engine | `pb_hooks/leave_engine.js`: holidays and days off, working-day planning, request validation, Sec. 49 ledger, date-level allocation, substitute entitlements |
| API | `pb_hooks/leave_api.js`, routes in `pb_hooks/leave_routes.pb.js` under `/api/leave/*` |
| Desktop proxy | `leave_get`, `leave_send`, `leave_upload` in `src-tauri/src/commands.rs` |
| Screens | `src/components/leave/` (employee) and `src/components/leave/admin/` (team leave, review, employees, holidays, leave rules, payroll, payroll month entry, leave payouts); client types in `src/lib/leave.ts` and `src/lib/payroll.ts` |
| Payroll schema | `pb_migrations/1798156800_payroll_module.js`: payroll fields on `employees` (now admin-only to read), `payroll_config`, `payroll_entries`, `payroll_payments`, `leave_payouts` |
| Payroll engine and API | `pb_hooks/payroll.js`, routes under `/api/leave/payroll/*` |

- All rules run server-side. Collections have superuser-only write rules, so every write goes through the routes and is validated there. Employees can read only their own records; admins (`is_admin`) can read everything.
- Dates are stored as `YYYY-MM-DD` text in Nepal time. A request stores the dates it booked; a holiday added later takes its date out of a working-day leave when balances are next computed.
- Present Days come from `work_sessions`: a working day with tracked time, minus approved leave on that date. General Leave is credited daily: each Present Day adds 1/20 of a day once the day is over.
- Balances before ClankerClocker tracked time are entered per employee as an opening balance (date, General days, Sick days) on the Employees screen. Without one, the ledger starts at the joining date.
- The employee profile (joining date, last day, gender, married) is set by an admin. Until it exists, the account creation date is used as the joining date.
- Approval stores the date-level allocation and the rule version on the request (`allocation`, `rule_version`).
- Documents (doctor's notes) are stored on the request's `document` file field, up to 10 MB, PDF/JPG/PNG.

### Notifications

`GET /api/leave/notifications?since=<ISO>` returns leave events since that time and badge counts. Employees get decisions on their leave (approved, rejected, evidence requested) and on worked dates. Admins also get new requests and worked dates to validate. The app polls it once a minute while signed in (`App.svelte`), shows the in-app banner and an OS notification, and keeps the last-seen time per user in local storage, so a restart does not replay old events and a first run starts quiet. Dots on the Leave and Team leave buttons show items needing attention.

### Deploying

Copy `pb_migrations/1798070400_leave_module.js` to the server's `pb_migrations/` and `pb_hooks/leave_engine.js`, `leave_api.js` and `leave_routes.pb.js` to its `pb_hooks/`, then restart PocketBase. The migration runs on start.

### Payroll

Admins reach it from Team leave → ⋯ → Payroll and Leave payouts. The formulas are the ones in `architecture.md` → Payslip, and match the payroll sheet's worked example (Gross Payment 70,080).

- A month is computed live from tracked time and the leave allocation until its first payment, which stores a snapshot (employee, inputs, rules, calculation) and freezes it. Frozen months are never recomputed.
- Payment is blocked until the Check passes, NET PAY is not negative and the employee has a legal name. Each payment is its own payslip, `<ID>-PAY-<YYYY-MM>-<n>`.
- The unpaid balance of a frozen month becomes next month's Prev Month, which is left out of next month's TDS base. Once carried, it can only be paid on the next month.
- Leave pending at freeze time is paid as normal and settled on the next month as a Leave adjustment.
- Leave payouts (Sec. 49) are paid on their own screen: year end (days above the caps on the leave year end) and final settlement (whole balance on the last day). Each is frozen when paid, `<ID>-LEAVE-<year>` or `-LEAVE-FINAL`.
- The PDF button prints the payslip or payout slip from a hidden frame (Save as PDF) and marks it sent.

## Out of scope for this phase

Emailing payslips (it needs a server; the Microsoft Graph secret can't ship in the desktop app), and Maternity and Paternity Leave.
