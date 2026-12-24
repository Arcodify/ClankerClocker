# Leave & Payslip prototype log

## Versioning

This log uses prototype versions, not calendar dates. Increment the minor version for each major flow or UI change. Increment the patch version for wording, spacing, or small interaction fixes.

Current version: **Prototype v0.18.0**

## Prototype v0.18.0 — Scope for the first release

- Education (Exam) Leave removed completely (owner decision): no leave type, exam-day screen, rule card or payslip line.
- Maternity and Paternity Leave deferred (owner decision): not offered in the first release. Their rules stay in `architecture.md` for later.
- Rules engine decision: balances, date-level allocation and later payroll run server-side in PocketBase hooks.
- General Leave is credited daily, 1/20 of a day per Present Day (owner decision), instead of at month end.
- The leave year end is a setting (Leave rules → Leave year), default 31 December (owner decision: contracts use the calendar year).
- Payroll, payslips and leave payouts built in the app (server-side in `pb_hooks/payroll.js`), following the prototype's rules.

## Prototype v0.17.1 — Pay leave payouts from the list

- The Leave payouts list has a *Pay* button on each payout that is due, and *Pay all due* when there are several. Payment is dated today after a confirmation; the detail screen still allows another payment date. Paid rows show a *PDF* button.
- The Payroll month shows a *Leave payouts due this month* card: who, how many are paid, their total, and the total of payslips and payouts together, with a link to the Leave payouts screen.

## Prototype v0.17.0 — Separate leave payouts

- Leave payouts (Sec. 49) are off the monthly payslip (owner decision). A new Admin *Leave payouts* screen lists each year's year-end and final-settlement payouts with days, amount, TDS and Gross Payment. Each is paid once from its due date, frozen, and sent as its own slip (`<ID>-LEAVE-<year>` or `-LEAVE-FINAL`). Employee profiles list these slips with the payslips.
- The final monthly payslip notes that the leave balance is paid on the Leave payouts screen.
- The Daily and Hourly Rate rows are removed from the payroll calculation (owner decision). They are still used in the formulas.

## Prototype v0.16.0 — Payroll and payslips

- New Admin *Payroll* screen: pick a month, see each employee's Gross Payment due, balance and status, and edit the payroll rules (7 worked hours, overtime × 1.5, TDS 1%, 2 h tardiness grace).
- New employee month screen: attendance from tracked time and the leave allocation with overrides and the Check; typed Allowance, Bonus, Incentives, Advance and Remarks; the full sheet calculation; generated System Notes; and payments.
- Formulas match the payroll sheet (Daily Rate = salary ÷ days in the month, Hourly = Daily ÷ 8). Salary is pro-rated for joining or leaving mid-month. TDS and Gross Payment are rounded to whole rupees; Gross Pay Words use crore and lakh.
- Each bank payment is its own payslip. The first payment freezes the month in a snapshot; the unpaid balance carries as next month's Prev Month and is left out of next month's TDS base.
- Leave pending at freeze time is settled on the next payslip as a Leave adjustment. The Sec. 49 leave payout is paid in money on the December payslip and on the final payslip.
- Payslip PDF from the existing template's fields, printed from the browser. The first download marks it sent.
- Employees: new payroll fields (alias, legal name, designation, department, emails, phone, notice and terminated dates, employment type, status, salary or freelancer rate, PAN and bank details), an add/edit form, a status filter, and a Payslips list on the profile. Demo employees Mina (terminated 14 Nov) and Kiran (freelancer) added; Dev now leaves on 31 Dec.
- The employee calendar shows tracked hours and shortfall or overtime from the same simulated attendance the payroll uses.
- The script moved from `prototype.html` to `prototype.js`.

## Prototype v0.15.0 — Leave on working days only

- Leave is never taken on a day off (owner decision). General, Sick, Education and Substitute Leave cannot start on a Saturday, public holiday or office closure day. *Days* counts working days and the end date skips days off. Skipped days are listed under the dates, are not charged to a balance and are not shown as leave on the calendar.
- Exam days and substitute leave dates must be working days. Extensions start on the next working day. The General Leave default start date moves to the next working day.
- The consecutive sick run counts working days, and a day off between sick days does not break it.
- Admin reschedules use working days and refuse a start on a day off.
- Maternity, Paternity and Mourning Leave stay calendar periods that ignore days off (owner decision): 98 days means 98 consecutive calendar days.
- Only working days count toward the 20-day General Leave rule; days off and leave days are not Present Days. This is now stated explicitly.
- Owner decision confirmed: work on any non-working day (Saturday, public holiday or office closure) earns Substitute Leave.
- Demo data: Sam's approved General Leave moved to Thu 17 – Fri 18 Dec, so it no longer includes a Saturday.

## Prototype v0.14.1 — Statutory holidays

- Seeded the two days Sec. 41(1) names as recurring statutory holidays: May Day (Labour Day, 1 May) for everyone and International Women's Day (8 March) for women only. They are tagged *Statutory* and cannot be removed. The other 11 days come from the government's yearly list and are added by admins.

## Prototype v0.14.0 — Holidays and office closures

- Added an Admin *Holidays* screen. Admins add public holidays (the regulator's calendar) and office closure days, each with a start date, a number of days and a name, and can remove them. The list is shown per year.
- A day can repeat every year on the same date (e.g. Christmas, International Women's Day). Lunar festivals are added per year. Removing a recurring day removes it from every year; a recurring 29 February occurs only in leap years.
- A public holiday can be marked women only; it counts toward the women's baseline only. The Sec. 41(1) baseline warning (13, or 14 for women) now checks the year's added public holidays. The Public Leave rule card holds the baseline values.
- Saturdays are always the weekly day off (owner decision). The weekly day-off selector is removed from Leave rules.
- One holiday or closure per date, including the future dates of recurring days. A public holiday on a Saturday is kept; a one-off closure on a Saturday is skipped.
- Both calendars show public holidays and office closures by name. The employee calendar shows them instead of the work record.
- Substitute worked dates must fall on a Saturday, public holiday or office closure day. The form defaults to the latest such day, and both the form and the admin validation show what kind of day each date is.
- Reset demo restores the demo holidays (Christmas Day, recurring; 31 Dec 2026 office closure).

## Prototype v0.13.2 — Education leave exam-day entries

- Added Education Leave as a separate employee request screen.
- Added repeatable exam-day rows with add/remove controls; every row captures a date and the exam note for that date.
- Required an exam card or proof of enrolment, allowed multiple non-consecutive exam days, and kept the request separate from General Leave.
- Added the education request to the architecture, rules overview, admin review and calendar model.

## Prototype v0.13.1 — Planned sick leave

- An initial sick request can now start up to 14 days in the future, as well as today or up to 3 days back. Starting more than 2 days ahead requires appointment details (doctor or clinic, date and time), shown to the admin; the admin can mark those dates not accepted (unpaid, sick balance still used). Extensions still start the day after the previous sick period.
- Planned sick leave (more than 2 days ahead, with appointment details) can be booked as up to 2 days in one request: one less than the doctor's-note threshold, since the employee has not seen the doctor yet. Longer absences are extensions with a doctor's note. Unplanned sick leave still starts as one day and is extended.
- The three windows (days back, days ahead, appointment threshold) are editable on the Leave rules screen. Saved rules are now merged over the defaults, so rules added in later versions get their default value instead of breaking older saved data.

## Prototype v0.13.0 — Half days

- General and Sick Leave can be requested as a single-date half day: first half (before the break) or second half (after the break). A half day uses 0.5 of the balance and is unpaid if less than 0.5 remains. The two halves of one date can be separate requests, of the same or different types. Half days show as "½" on the calendars and as "Half day, before/after break" in lists and reviews.
- A half sick day counts as a full day toward the 3-day doctor's-note run.
- Pay treatment sums days ("0.5 paid · 0 unpaid"). The ledger compares balances with a small tolerance so fractional General credits cannot turn a covered day unpaid.
- `architecture.md`: new *Half days* section, request-rule and payslip updates (a half-day leave date is 0.5 leave + 0.5 present).

## Prototype v0.12.1 — Admin decision feedback

- After approving, disapproving, requesting new evidence or finishing worked-date validation, the admin returns to the dashboard. A confirmation banner names the action, employee, leave type and dates, and hides after 5 seconds. Previously the review screen only changed its title and disabled the buttons.

## Prototype v0.12.0 — Owner decisions: paternity, tardiness, public holidays

- Paternity Leave is confirmed as a right. Admins cannot refuse it, but can mark dates as not accepted when the claim is not valid, with a note. Those dates are charged to General Leave (paid while it lasts), as for mourning. Valid paternity days stay 15 paid.
- Tardiness no longer reduces General Leave: accrual hours = present days × 8, so accrual is exactly present days ÷ 20 (Sec. 43). Tardiness is deducted from pay by the payslip module; the worked-hours and grace settings left the General Leave rule.
- Public Leave is the regulator's holiday calendar (Sec. 41(2)), uploaded by admins. The 13/14-day figure is now a baseline warning, not a minimum.
- Open questions: the leave year stays to be decided; everything else is deferred to the payslip module.

## Prototype v0.11.0 — Sec. 49 accumulation and payout

- Sick and General balances are now one shared ledger of credits, uses and year-end settlements. Credits are no longer clamped when earned: at each year end, the excess over the cap (Sick 45, General 90) is paid out and the balance drops to the cap. Previously the sick excess was silently discarded.
- Fixed the General Leave cap being applied to lifetime accrual before uses were subtracted (100 accrued, 20 used showed 70 instead of 80).
- General accrual is now dated: the "accrual hours to date" figure is spread evenly over the months since joining, so a past date only uses what had accrued by then.
- Employee profile: new *Leave payouts (Sec. 49)* card with the days paid out at each past year end and the balance payable if employment ended today. Added demo employee Dev (joined 2018), who is over both caps.
- `architecture.md`: new *Accumulation and payout* section, a *Leave payout (days)* payslip input, and an open question on the leave year (Sec. 50 defaults to the fiscal year unless the contract says otherwise).

## Prototype v0.10.3 — Monthly tardiness grace

- The first 2 hours of tardiness each month are forgiven for both pay and General Leave accrual; only the excess applies (2 h 30 m → 30 m). The grace is configurable, and 0 deducts all tardiness. Added it to the General Leave rule and the payslip mapping.
- Rewrote `index.html` as the complete ruleset overview: rights and facilities, every leave type, request rules, admin review, accrual and time rules with a monthly accrual calculator, payslip inputs, and open questions. Removed the obsolete working-days-pool widget.

## Prototype v0.10.2 — Pro-rata General Leave accrual

- General Leave now accrues pro-rata: 1 day per 160 accrual hours (20 × the 8-hour paid standard day). Accrual hours = present days × 8 − tardiness; overtime and holiday work do not count. This replaces the full/half-day bands.
- Employees carry accrual hours instead of worked days; Leave rules expose standard paid hours, worked hours and days per accrued day.
- Documented how leave feeds the current payslip sheet (paid and unpaid leave days, unpaid amount, overtime/tardiness, check). Leave payout and basic remuneration are deferred to the payslip module.

## Prototype v0.10.1 — Mourning charges, paternity right, worked-day definition

- Other-relation Mourning Leave: the first 5 days are paid, and up to 13 are paid with employer approval (configurable).
- Admin can mark any mourning date as not accepted (false relation or no evidence) with a note. Those dates are charged to General Leave and are unpaid once it runs out.
- Paternity Leave is treated as a right: no Disapprove and no reschedule.
- General Leave rules now record the worked-day definition from tracked time: a full day is at least 7 h, excluding the break, ±20 min; a half day is under 5 h. All three are configurable; the prototype does not calculate from them yet.

## Prototype v0.10.0 — Rules aligned with the Labour Act and owner decisions

- Reworked `architecture.md` into the module's rules and allocation reference, covering every leave type, the rights/facilities split, and the payslip settlement.
- Sick Leave: replaced "first sick day each month is paid" with a balance that credits 1 day on the 1st of each month, accumulates to 45, and pays dates while balance remains. Joining on or before the 15th earns that month's credit.
- Sick Leave evidence: a doctor's note is required once the consecutive sick run reaches 3 days. A single day never needs one, even when backdated. Fixed sick extensions being rejected as "future" dates.
- General Leave is the statutory Home Leave: 1 day per 20 days worked, 90-day cap. The 18-day cap is removed.
- Maternity Leave: starts 2 weeks before the expected delivery, 56–98 days, first 60 paid, one unpaid extension of up to 30 days with a doctor's recommendation. Paternity Leave: 15 days from a chosen start date, with no extension. Maternity is shown only to women and paternity only to men.
- Mourning Leave follows Sec. 48: 13 days for a spouse, religion-required mourning, or a married woman's parents/parents-in-law; any other case is employer-decided. Removed the fixed 5-day and grandparent options.
- Rights (sick, maternity, statutory mourning) can no longer be disapproved. Admin can request new evidence or mark dates "not accepted" (unpaid, balance still used), with a required note.
- Facilities: admin can reduce or reschedule General, Paternity and other-relation Mourning leave, with a required note.
- Substitute Leave: worked-date note required; unreviewed worked dates expire after 21 days; full or half days; the leave date must be after the worked date; consecutive-day and same-date checks now ignore other employees; rejected dates return the entitlement; admins can revoke unused worked dates from the profile.
- Extensions now start the day after the previous leave (previously they overlapped its last day). Overlapping requests are blocked.
- Leave rules screen edits every configured value, marks each type as a right, facility or granted, and warns when public holidays fall below 13. Weekly Leave is a configured weekday (default Saturday) shown as *Weekly off* on the calendar.
- Employees no longer see paid/unpaid treatment. Added a *Viewing as* demo selector.
- Changed the storage key, so demo data from earlier versions is not loaded.

## Prototype v0.9.23 — Date-level pay allocation (retroactive entry)

- Added the Leave rules and Employees admin screens and employee profiles.
- Added date-level paid/unpaid allocation with an admin Date / Status / Reason table.

## Prototype v0.9.22 — Substitute Leave entry-point correction

- Removed the Substitute leaves shortcut from the dashboard.
- Made Substitute Leave inside Request leave open the Substitute leaves page.
- Added separate actions for submitting worked dates and requesting approved substitute dates.

## Prototype v0.9.21 — Substitute Leave employee pages

- Added a Substitute leaves page listing the employee's worked-date submissions and substitute-date requests.
- Added a separate New leave request action for approved substitute entitlements.
- Removed generic From/To fields from the substitute-date form while retaining Notes.
- Added substitute request detail pages.

## Prototype v0.9.20 — Grouped Substitute Leave validation

- Grouped multiple worked dates into one employer validation request.
- Added per-date approve/reject decisions inside the grouped review.
- Removed the old individual worked-date review rows from the admin request list.

## Prototype v0.9.19 — Substitute Leave two-stage flow

- Added multiple worked-date submissions for Substitute Leave.
- Added individual employer validation for each worked date.
- Added approved-entitlement selection with linked substitute dates.
- Added individual admin approval for substitute dates, per-entitlement 21-day windows, and the three-consecutive-day policy.

## Prototype v0.9.18 — Backdated emergency leave

- Allowed Mourning Leave to start up to five calendar days before the request date.
- Allowed Sick Leave to start up to three calendar days before the request date.
- Required a doctor's note for Sick Leave exactly three days back.
- Kept Sick Leave extensions subject to the existing mandatory doctor's-note rule.

## Prototype v0.9.17 — Mourning leave rule adjustments

- Made the reason field optional and hidden for Mourning Leave.
- Mapped Grandfather and Grandmother to 13 eligible days.

## Prototype v0.9.16 — Runtime leave-date defaults

- Defaulted General Leave to two days from today.
- Defaulted other ordinary leave types to today.
- Kept delivery-date leave and extension date calculations unchanged.

## Prototype v0.9.15 — Grandparent mourning relations

- Added Grandfather and Grandmother to the Mourning Leave relation selector.
- Mapped grandparent mourning to the 5-day eligibility path.

## Prototype v0.9.14 — Relation-based mourning leave

- Added a relation selector to Mourning Leave.
- Calculated 13 eligible days for covered family/religious mourning relations and 5 days for other relations.
- Kept Mourning Leave pending for approval without requiring advance notice.

## Prototype v0.9.13 — Replacement doctor documents

- Kept a request pending when an admin rejects its doctor document.
- Added an employee action to upload a replacement doctor’s note and resubmit the pending request.
- Kept whole-request rejection separate from document rejection.

## Prototype v0.9.12 — Sick-leave extension evidence

- Kept initial Sick Leave requests to one day.
- Allowed Sick Leave extensions to contain multiple days.
- Made a doctor's note mandatory for every Sick Leave extension.

## Prototype v0.9.11 — Single-source interactive leave state

- Replaced separate admin-request and employee-leave arrays with one canonical `leaves` array.
- Derived employee and admin views from that shared state so submit, approve, and reject actions stay synchronized.
- Persisted leave changes in browser `localStorage` and added a Reset demo action.
- Added event delegation so dynamically rendered leaves and requests remain clickable after updates.

## Prototype v0.9.10 — Runtime date calculations

- Removed duplicated `dates`, `until`, and `days` fields from seeded request arrays.
- Added runtime calculation for date ranges, end dates, and inclusive day counts.
- Kept seeded arrays extensible with raw `from` and `to` values.

## Prototype v0.9.9 — From and Days input

- Replaced the standard From/To input with From/Days.
- Calculated and displayed the To date automatically.
- Kept Substitute Leave as Worked date plus Substitute leave date.
- Used calculated days for sick-extension document rules.

## Prototype v0.9.8 — Leave rules and admin rejection notes

- Added the two-day advance check for General Leave.
- Kept Sick Leave available without advance notice and limited the initial request to one day.
- Added optional sick-extension document upload after three days, with a dashboard follow-up when omitted.
- Added Substitute Leave worked-date and substitute-date fields.
- Hid Home Leave from the employee leave options.
- Added required reasons to request and extension review.
- Added required admin rejection notes.
- Added doctor-document rejection with a request-for-another-document action.

## Prototype v0.9.7 — Multi-entry admin calendar

- Changed the admin calendar from one leave per day to all matching leave entries per day.
- Added employee and leave labels to each calendar item.
- Added overlapping sample requests so multiple employees are visible on the same day.

## Prototype v0.9.6 — Admin dashboard calendar

- Ordered the Admin dashboard as Pending leaves followed by Calendar.
- Embedded the admin monthly calendar directly in the Admin dashboard.
- Added requester and leave end-date details for all employee requests.
- Removed hours and tardiness from the admin calendar.
- Removed the separate admin calendar page.

## Prototype v0.9.5 — Employee page structure

- Ordered the employee Main page as Pending leaves, Calendar, and Request leave.
- Embedded the monthly calendar directly on the Main page.
- Kept All leaves and Leave details as separate employee pages.
- Removed the separate employee Calendar page.

## Prototype v0.9.4 — Monthly leave calendar

- Added a monthly calendar to the employee view.
- Added a monthly calendar to the admin view.
- Marked pending, approved, and rejected leave with orange, green, and red states.
- Added hours and tardiness to normal workdays.
- Added incoming request status listing to the admin calendar.

## Prototype v0.9.3 — Reasons and extension documents

- Added a required reason field to leave requests and extensions.
- Required a doctor's note/document for sick-leave extensions.
- Required a doctor's letter confirming extra time is needed for maternity/paternity extensions.

## Prototype v0.9.2 — My leaves and approved extensions

- Added a My leaves employee page.
- Added leave detail views with status, dates, and calculated days.
- Added Extend leave for approved requests.
- Reused the existing date, documentation, review, and submission flow for extensions.

## Prototype v0.9.1 — Runtime list data

- Moved leave options into a runtime `leaveTypes` array.
- Moved pending admin requests into a runtime `adminRequests` array.
- Rendered employee leave choices and admin pending requests from those arrays.

## Prototype v0.9.0 — Leave-only employee and admin flow

- Made the prototype leave-only.
- Simplified the employee dashboard to leave balance, Request leave, and pending requests.
- Removed clocking, worked-time, payslip, and unrelated dashboard content.
- Added the Admin entry point.
- Added the admin pending-request list.
- Added request review with Approve and Disapprove actions.

## Prototype v0.8.0 — Automatic date-count display

- Removed the manual days input.
- Calculated the leave count automatically from From and To.
- Displayed the calculated count as a simple paragraph.
- Used the calculated count for sick-leave validation and extensions.

## Prototype v0.7.0 — Delivery-date leave flow

- Added expected date of delivery for Maternity Leave and Paternity Leave.
- Added the calculated eligible date range.
- Automatically filled From and To for maternity/paternity requests.
- Made the automatically calculated dates read-only for those leave types.

## Prototype v0.6.0 — Employee leave catalogue

- Kept General Leave and Sick Leave as the primary choices.
- Added Maternity Leave, Paternity Leave, Mourning Leave, Home Leave, and Substitute Leave under Other leave.
- Removed Public Leave and Weekly Leave from the employee screen because they are calculated internally or granted by an administrator.

## Prototype v0.5.0 — Simplified employee experience

- Reduced user-facing choices to General Leave and Sick Leave first, with other required leave types below.
- Removed statutory explanations, paid/unpaid details, accrual formulas, and working-days-pool controls from the employee UI.
- Added one-day Sick Leave requests and later sick-leave extension flow.
- Required a doctor's note/document when a sick-leave extension reaches two or more days.
- Removed uppercase labels and unnecessary descriptions.

## Prototype v0.4.0 — Interactive ClankerClocker window

- Added `prototype.html` using the 380 × 660 ClankerClocker main-window constraint.
- Added clickable employee screens for overview, leave type, dates, review, submission, and leave history.
- Added dynamic working-days-pool calculation during the early flow design.

## Prototype v0.3.0 — Flow documentation

- Added the initial employee leave-to-payslip flow.
- Documented the statutory baseline and unresolved product decisions in `docs.md`.
- Verified the weekly-leave wording against the official Nepal Law Commission Labour Act text.

## Prototype v0.2.0 — Module workspace

- Created `docs/modules/leave-payslip/`.
- Added `docs.md` and the first standalone `index.html` review prototype.
- Kept all changes outside the production application code.

## Prototype v0.1.0 — Initial setup

- Established the leave and payslip prototype scope.
- Recorded the requirement to validate the leave flow before changing the actual codebase.

## Release rule

When a major prototype change is made:

1. Increment the version.
2. Add a new section at the top of this log.
3. Describe the user-visible flow or structural change.
4. Update `Current version`.

Do not use dates as the primary release identifier.
