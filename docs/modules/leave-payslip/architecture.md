# Leave & Payslip: rules and allocation architecture

## Purpose and precedence

These notes define the leave rules the product enforces and how each leave date is allocated as paid or unpaid. They are product and policy notes, not application code.

Sources, in order of precedence:

1. Nepal Labour Act, 2074 (`docs/labour-law-part.pdf`, Secs. 40–51).
2. Employer decisions recorded in this file, where the Act leaves room (facilities, evidence, the substitute-leave consecutive-day cap).
3. The Arcodify handbook extract (`docs/Arcodify Policy-part.md`). It is a work in progress and gives way to the Act.

All dates use the Gregorian calendar. "Month" means a calendar month and "year" means a calendar year (1 January – 31 December). Sec. 50 makes the Nepali fiscal year the default leave year unless law, a regulator or the employment contract sets another, so the calendar year must be written into the employment contract (see Open questions).

## Rights and facilities (Sec. 51)

| Kind | Leave types | What the employer can do |
| --- | --- | --- |
| Right | Sick Leave, Maternity Leave (and its extension), Paternity Leave, Mourning Leave on a statutory basis | Approval is a formality. The employer cannot refuse the leave. It can request new evidence, or mark individual dates as **not accepted** when the evidence is invalid. Not-accepted sick dates are unpaid **and still use the sick balance**. Not-accepted mourning and paternity dates are charged to General Leave (see Mourning Leave and Paternity Leave). |
| Facility | General Leave, Education Leave, Mourning Leave for an "other" relation, Substitute Leave | Approve, reject, reduce or reschedule, always with a recorded note. |
| Granted | Public Leave, Weekly Leave, office closures | Public Leave is the regulator's holiday calendar, which admins add on the Holidays screen; Weekly Leave is always Saturday; office closures are days the employer closes the office. Employees do not request them. |

**Paternity Leave.** Sec. 51 exempts "sick leave, mourning leave and maternity leave" from being a facility. Paternity leave is granted in Sec. 45(7), inside the Maternity leave section, but is named separately as "maternity care leave", so the Act is not explicit. Owner decision: it is a **right**. Admins cannot refuse it, but can mark dates as not accepted when the claim is not valid.

## Configuration and employee data

The global leave configuration is the source of truth for employer-adjustable values (see the *Leave rules* screen in the prototype). The employee directory provides the employee id, join date, gender and marital status (for maternity, paternity and mourning eligibility), and the attendance record of days actually worked.

Balances are derived from configuration, attendance and approved allocation records. They are never typed onto request cards. Every rule change must be versioned so a later configuration edit does not rewrite payslips that were already sent.

## Education Leave

Education Leave is a separate, non-accruing leave type for employees studying on their own initiative. It is an employer facility and is never deducted from, charged to, or substituted with General Leave.

- Only examination days qualify. Preparation days, study days and travel days do not qualify.
- An employee submits one request containing one or more exam-day entries. Each entry has a calendar date and a required note naming the exam on that date (for example, "Labour Law final exam"). Dates may be non-consecutive.
- The request must include an exam card or proof of enrolment. The proof applies to the request; the per-date exam notes remain part of the request audit record.
- Dates must be unique, must not overlap the employee's pending or approved leave, and are approved or rejected as one facility request in the prototype. A rejection, reduction or reschedule requires an admin note.
- Every approved education date is paid according to the employer's education-leave policy and creates no General Leave balance use. The payslip input identifies the dates as Education Leave separately from General Leave.

## Date-level pay allocation

Paid or unpaid treatment is calculated per leave date, because one request may contain both. Every requested date produces an allocation record:

| Field | Meaning |
| --- | --- |
| `date` | The calendar date taken as leave. |
| `status` | `Paid` or `Unpaid`. |
| `reason` | The rule that produced the result, such as `Paid from accumulated sick balance` or `Sick balance exhausted`. |
| `leaveRequestId` | The request that owns the date. |
| `employeeId` | The employee whose balance is consumed. |

The allocation is recomputed in chronological order from approved leave plus the request under review. Pending requests show a provisional allocation; approval stores the allocation inputs and the rule version for audit. Rejected requests consume nothing.

### Accumulation and payout (Sec. 49)

Sick Leave and General Leave are the only accumulating balances. Each employee has one balance of each, kept as a ledger of dated events:

| Event | Effect on the balance |
| --- | --- |
| Credit | Adds the days earned (Sick: monthly credit; General: monthly accrual). Never clamped when earned. |
| Use | Each allocated leave date takes one day, in date order, while at least one day remains. |
| Year-end settlement | At the end of each leave year, any balance above the cap (Sick 45, General 90) is **paid out** at basic remuneration, and the balance drops to the cap. |
| Separation or death | The whole remaining balance is paid out as a lump sum at the last basic remuneration (Sec. 49(2)). |

- On one date, credits are applied before uses. All uses dated in a year are applied before that year's settlement.
- **Below the cap, nothing expires.** Unused days carry over indefinitely, can be taken as paid leave at any time (subject to the Sec. 51 facility rules for General Leave), and are paid out on separation.
- **Above the cap during the year**, the extra days can still be taken as leave. Only what is still above the cap on the last day of the year is paid out, and those days leave the balance. Example: 92 General days at year end → 2 days paid out, 90 carried. Using 5 days before year end instead → 87 carried, nothing paid out.
- **Settlements are frozen.** A settlement is stored with the rule version when the year-end payslip is sent and is never recomputed. A decision made after that (e.g. a December sick date approved once evidence arrives) is applied to the current balance, not by reversing the payout.
- Each settlement and separation payout produces a payout record: `employeeId`, `leaveType`, `year` (or separation date), `days`, and the rule version. The payslip turns days into money; see Payslip.
- Lowering a cap in configuration takes effect from the next settlement. It never claws back days already carried.

### Sick Leave (Sec. 44, Sec. 49)

- One paid sick day is **credited on the 1st of every month** (12 a year).
- An employee who joins **on or before the 15th** earns that month's credit. An employee who joins after the 15th earns the first credit on the 1st of the next month.
- Unused credits **accumulate** across months and years; the cap is **45 days**, settled at year end (see Accumulation and payout). Example: with no sick leave taken by month 5, the employee has 5 days; taking 3 sick days pays all 3 and leaves 2.
- Each sick date consumes one day of balance (half a day for a half-day request) in date order. A date the balance cannot cover is **unpaid**.
- A date whose evidence is not accepted is unpaid and still consumes one day of balance when balance is available.
- Year-end excess above 45 and the balance on separation or death are paid out (see Accumulation and payout). This is a payroll output, not a leave request.

### General Leave (Home Leave, Sec. 43, Sec. 49)

- General Leave is the statutory **Home Leave**, renamed so employees are not confused. There is one balance.
- It accrues **pro-rata on hours**: 1 paid day for every **160 accrual hours** (20 days × the 8-hour standard day).
- **Standard day = 8 paid hours:** 7 hours worked plus a 1-hour break that the employer pays. The payslip uses the same 8 hours for the Hourly Rate (Daily Rate ÷ 8).
- Accrual hours are calculated each month from ClankerClocker's tracked time, using the same Present Days as the payslip:

  ```
  Accrual hours = Present Days × 8
  General Leave accrued = Accrual hours ÷ 160   (= Present Days ÷ 20, as in Sec. 43)
  ```

- **Tardiness never reduces General Leave.** Owner decision: tardiness is deducted from pay on the payslip, from the time worked that month (see Payslip). It is a payslip-module rule, not a leave rule.
- **Overtime** (time logged beyond the 7 worked hours on a working day) is paid as money and **does not** add to accrual.
- **Holiday work** (on a Saturday, public holiday or office closure day) goes to Substitute Leave only. It is neither overtime nor accrual.
- **Only working days count toward the 20-day rule** (owner decision). Saturdays, public holidays, office closure days and leave days are not Present Days, so they accrue nothing.
- Example: 24 present days → 192 h ÷ 160 = 1.2 days, whatever the month's tardiness.
- The balance is kept in hours and shown in days to one decimal. Leave is taken in whole or half days (see Half days).
- Configurable: standard paid hours (8) and present days per accrued day (20). Worked hours (7) and the tardiness grace belong to the payslip module.
- It accumulates with a cap of **90 days**, settled at year end (see Accumulation and payout). The earlier 18-day figure is not used.
- Approved General Leave dates consume the accrued balance in date order. Dates after the balance runs out are unpaid.
- Prototype limitation: the prototype uses a single "accrual hours to date" figure per employee and spreads it evenly over the months since joining, crediting each month on its last day. Production credits each month's real accrual hours from tracked time.

### Maternity Leave (Secs. 45–47)

- The employee enters the expected date of delivery. Leave starts **14 days (2 weeks) before** that date.
- Up to **98 days (14 weeks)** in total. Leave is compulsory until at least **6 weeks after** the expected delivery, so the request must be at least 56 days.
- The **first 60 days are paid**; the remaining days are unpaid.
- One **extension of up to 30 days, unpaid**, may follow directly after maternity leave. It requires a doctor's recommendation for further rest.
- Not yet modelled: stillbirth or miscarriage at 7 months or later, birth-registration evidence, and Social Security Fund remuneration offsets.

### Paternity Leave (Sec. 45(7))

- **15 paid days**, available to male employees. The employee enters the expected date of delivery and chooses the start date.
- It is a **right** (owner decision; see Rights and facilities). Admins cannot refuse it. When the claim is not valid, they mark dates as **not accepted** with a note, and those dates are **charged to General Leave**: paid while that balance lasts, unpaid after it runs out. Valid dates are always paid.
- It has no extension.
- Not yet modelled: where the mother dies within 60 days of the birth, the father may take the remaining paid period (Sec. 45(6)).

### Mourning Leave (Sec. 48)

| Basis | Days | Kind |
| --- | --- | --- |
| Death of the employee's spouse | 13, paid | Right |
| The employee's religion requires them to observe mourning (any relation) | 13, paid | Right |
| A married female employee's father, mother, father-in-law or mother-in-law | 13, paid | Right |
| Any other case ("Other") | The first **5 days are paid**; up to **13 paid** with employer approval | Facility |

- The employee selects the relation and confirms whether their religion requires mourning. The system works out the basis.
- The start date may be up to 5 calendar days before the request date. No reason or advance notice is needed.
- For any mourning request, statutory or "Other", the employer can mark dates as **not accepted** when the relation is false or the evidence is insufficient, with a note. Not-accepted dates are **charged to the employee's General Leave balance**: paid while that balance lasts, unpaid after it runs out.

### Substitute Leave (Sec. 42)

- It applies to work on a **Saturday, public holiday or office closure day**. A worked date on any other day is refused. Owner decision: every non-working day earns it, so office closure days are included as employer policy, beyond Sec. 42's weekly and public holidays. Holiday work is never paid as overtime and never counts toward General Leave accrual. The handbook's 6-hour and travel conditions are **not** used.
- It is two-stage:
  1. The employee submits worked dates with a **note** explaining the work. The note is the evidence.
  2. The employer validates each worked date separately, and each approved date becomes one day of entitlement.
- Each entitlement must be used **within 21 days of its worked date**. The leave date must be **after** the worked date. A later worked date never extends an earlier deadline.
- If the employer has not validated a worked date within its 21 days, it **expires**. The employee can claim other worked dates.
- An entitlement can be taken as a **full day or two half days**. Two half days from different entitlements may share one date.
- Employer policy: no more than **3 consecutive calendar days** of Substitute Leave, counted across all of the employee's pending and approved requests.
- If the employer rejects a proposed leave date, the entitlement returns to the employee and can still be used within its original 21-day window.
- The employer may **revoke** an approved worked date only while none of it has been used or requested.
- Substitute days are paid. Worked-date validation is not a leave day and has no pay allocation.

### Public Leave (Sec. 41), Weekly Leave (Sec. 40) and office closures

- **Weekly Leave** is one day off each week and is **always Saturday** (owner decision). It is not configurable. The English PDF translation reads "one day in each month". That is treated as a translation error, because the Act's Nepali text gives one day per week.
- **Public Leave** follows Sec. 41(2): the regulator sets the holiday calendar (owner decision). Admins add its dates on the **Holidays** screen, one day or a run of days at a time, each with a name. Sec. 41(1)'s 13 days (14 for women, including International Women's Day) is a baseline: the Holidays screen warns when a year's public holidays fall below it, so admins can check it against the regulator's schedule. The baseline values are on the Leave rules screen.
- **Office closures** are days the employer closes the office (for example, a year-end closure or a festival extension). Admins add them on the same screen. They are paid days off granted by the employer, like a public holiday, but they do not count toward the Sec. 41 baseline.
- Sec. 41(1) names two days, which are built in as **statutory** recurring holidays that admins cannot remove: **May Day (Labour Day), 1 May**, for every worker, and **International Women's Day, 8 March**, for women only (their 14th day). The Act does not name the other 11 days. They come from the government's yearly public-holiday list, which admins add each year.
- A public holiday can be marked **women only** (International Women's Day): it is a day off for women and counts toward the women's baseline only.
- A day can be marked **recurring**: it falls on the same Gregorian date every year from its first date on (for example Christmas, 25 December, or International Women's Day, 8 March). Festivals set by the lunar calendar move each year and are added per year. A recurring 29 February occurs only in leap years. Removing a recurring day removes it from every year.
- A date holds at most one holiday or closure, including the future dates of recurring days. A public holiday on a Saturday is still recorded, because it is part of the regulator's calendar and counts toward the baseline; there is no extra day in lieu. A one-off closure on a Saturday is skipped, because Saturday is already off.
- Saturdays, public holidays and office closures drive the calendar, Present Days and Substitute Leave eligibility. None of them is requested by employees.
- Holiday changes are versioned like rule changes, so editing the calendar does not rewrite payslips already sent.

## Leave is taken on working days only

Owner decision: leave is never taken on a Saturday, public holiday or office closure day.

- **General, Sick, Education and Substitute Leave** count **working days**. A request cannot start on a day off. The *Days* field is a number of working days, and the end date is worked out by skipping days off: 2 days from Thursday 24 December 2026 run to Sunday 27 December, skipping Christmas Day and Saturday. Days off inside the range are not leave dates: they are not counted, not charged to a balance, not paid as leave and not shown as leave on the calendar.
- Exam days and substitute leave dates must each be a working day.
- Extensions start on the next working day after the previous period ends.
- The consecutive sick run (for the doctor's note) counts working days. A day off between two sick days does not break the run: Friday plus Sunday is a run of 2.
- Admin reschedules follow the same rules.
- A holiday or closure added after a leave is approved takes that date out of the leave automatically, and its balance use is recomputed.
- **Maternity, Paternity and Mourning Leave** are continuous calendar periods set by the Act (14 weeks, 15 days, 13 days). Owner decision: they are counted in calendar days and ignore days off. 98 days of Maternity Leave is 98 consecutive calendar days, whatever Saturdays, public holidays or closures fall inside it.

## Request rules

| Leave | Start date | Days | Reason | Evidence |
| --- | --- | --- | --- | --- |
| General | A working day at least 2 days after the request date | Working days the employee chooses, or a half day | Required | None |
| Sick, initial | Up to 3 calendar days back or up to 14 ahead | 1, or a half day; up to 2 when planned (more than 2 days ahead) | Required | Appointment details when it starts more than 2 days ahead; doctor's note when the consecutive sick run reaches 3 days (see below) |
| Sick, extension | Day after the previous sick period | Employee chooses, or a half day | Required | Same rule |
| Maternity | Expected delivery − 14 days | 56–98 | Required | — |
| Maternity extension | Day after maternity ends | Up to 30 | Required | Doctor's recommendation |
| Paternity | Employee chooses | 15 | Required | — |
| Mourning | Today, or up to 5 calendar days back | 13, or employee-proposed up to 13 for "Other" | Not asked | Employer may ask if the relation is doubtful |
| Substitute | After the worked date, within 21 days | Full or half day per entitlement | Note required for worked dates | Note |
| Education | Employee chooses exam dates | One or more whole exam days; dates can be non-consecutive | Optional request note; required exam note per date | Exam card or proof of enrolment |

**Doctor's note threshold.** Owner decision: a note is required once the consecutive sick-leave run (the initial request plus any adjacent sick requests and extensions) reaches **3 days**. One day plus a two-day extension therefore needs a note, and a single sick day never does, even when backdated. A half sick day counts as a full day in the run (owner decision). This is one day stricter than Sec. 44(2), which requires a certificate for *more than* three consecutive days.

### Half days

- **General Leave and Sick Leave** can be taken as a half day. Other leave types are whole days only; Substitute Leave keeps its own half-day rule.
- A half day is a **single-date request** for either the **first half (before the break)** or the **second half (after the break)**. Multi-day requests are always whole days; 2.5 days takes a 2-day request and a half-day request.
- A half day uses **0.5 days** of balance. If the balance has less than 0.5 left, the half day is unpaid.
- The two halves of one date may be different requests, even of different types (e.g. Sick before the break, General after it). The same half cannot be requested twice, and a half day cannot overlap a full-day request.
- Admins approve, reject or reschedule a half day like any other request. Rescheduling a half day to several dates turns it into whole days.
- On the payslip a half-day leave date counts **0.5 Paid or Unpaid Leave Days and 0.5 Present Days**, so the Check still balances. General Leave accrual for that date is 4 hours (0.5 × 8). How the worked half's tardiness and overtime are measured belongs to the payslip module.

**Planned sick leave.** Owner decision: a new sick request can start up to **14 days ahead**, for booked appointments and procedures. The Act sets no booking window (Sec. 44 only covers the certificate and notice of sudden illness), so this is employer policy; it matches the handbook's coverage of preventive care and pregnancy checks. Starting more than **2 days ahead** requires **appointment details** (doctor or clinic, date and time), shown on the admin review. Planned sick leave can be booked as a block of up to **2 days** in one request; unplanned sick leave (today or backdated, up to 2 days ahead) starts as one day and is extended. The block stays below the doctor's-note threshold (it is that threshold minus one) because the employee has not seen the doctor yet. Anything longer is an extension, with a doctor's note (for example, from the appointment itself). Because sick leave is a right, the admin cannot refuse it, but can mark dates *not accepted* when the appointment does not check out: those dates are unpaid and still use the sick balance, as for rejected evidence. All three windows (3 back, 14 ahead, 2-day appointment threshold) are configurable.

Extensions are available for Sick Leave (while pending or approved), General Leave (once approved), and Maternity Leave (once approved, once). An employee cannot request leave on dates already covered by their own pending or approved leave.

## Admin review

- The review shows a summary count and a date table for every request, even when all dates have the same treatment:

  | Date | Status | Reason |
  | --- | --- | --- |
  | 14 Dec | Paid | Paid from accumulated sick balance |
  | 17 Dec | Unpaid | Sick balance exhausted |

- **Rights:** there is no Disapprove button. Admin can approve, request new evidence (the request stays pending until the employee uploads a replacement), or tick dates as *not accepted* with a note.
- **Mourning and Paternity:** any date can be ticked *not accepted*. Those dates are charged to General Leave.
- **Facilities:** admin can approve, disapprove with a note, or reduce or reschedule General, Education and "Other" Mourning leave by changing the dates. Education Leave is represented by its submitted exam-date entries; changing or removing an entry requires a note. General Leave is never used for Education Leave.
- Every rejection, date change or not-accepted date requires a note, and the employee sees that note on the leave details.
- The same date-level allocation feeds the admin pending list, the admin calendar, employee profiles and payslip inputs. Employees see status only, never paid/unpaid calculations.

## Payslip

Admins only. Employees get no payslip pages: each payslip is emailed as a PDF to the employee's personal email (the prototype downloads it instead). The formulas follow the existing payroll sheet and the owner's answers.

### Employee record

| Field | Notes |
| --- | --- |
| ID | The PocketBase record id. Payslip numbers use it: `<ID>-PAY-<YYYY-MM>-<n>` |
| Alias | The name used across ClankerClocker. Replaces the sheet's name and code columns |
| Legal name | As on the citizenship. Printed on the payslip |
| Designation, Department | Free text |
| Company email, Personal email, Phone | Payslips go to the personal email |
| Joining date, Notice period date, Terminated date | The terminated date is the last day of employment |
| Employment type | Full Time, Part-Time, Contract, Temporary, Internship, Freelancer |
| Status | Active, On notice, Inactive, Terminated. Inactive staff are left out of payroll months unless that month already has a payment |
| Basic salary | Monthly. "Salary" on the sheet and "basic remuneration" in Sec. 49 are the same figure |
| Freelancer rate | Per hour or per day, instead of a salary |
| PAN, Bank name, Bank account, Bank branch | Admin only. Branch is the bank's branch |
| Gender, Married | Leave eligibility only |

### Monthly entry

One payroll entry per employee per calendar month. Attendance comes from tracked time and the date-level leave allocation; the admin types the extras.

| Sheet column | Rule |
| --- | --- |
| Salary | Basic salary × days employed ÷ days in the month (pro-rated only when joining or leaving mid-month). Freelancers: units worked × rate |
| Prev Month | The balance still unpaid on last month's payslip (see Payments) |
| Present Days | Working days with tracked time and no leave. A half-day leave date counts 0.5 |
| Paid / Unpaid Leaves Days | From the date-level allocation, of any type (Education Leave included as paid). Pending leave is in neither |
| Check | Present + Paid + Unpaid + pending leave + days off + days not employed = days in the month. A working day with no tracked time and no leave, or a day still to come, makes it fail. Payment is blocked until it passes |
| Overtime (hrs) | Tracked time beyond the 7 worked hours on working days (half that on a half-day leave date). Holiday work is Substitute Leave, never overtime |
| Tardiness (hrs) | Tracked time short of the 7 worked hours, summed for the month, minus the monthly grace (2 h; set it to 0 if attendance already applies it) |
| Daily Rate | Basic salary ÷ days in the month |
| Hourly Rate | Daily Rate ÷ 8 paid hours (the General Leave standard day) |
| Overtime | Overtime hrs × Hourly Rate × 1.5 |
| Allowance, Bonus, Incentives | Typed per payslip |
| Total Earnings | Salary + Prev Month + Allowance + Bonus + Incentives + Overtime |
| Unpaid Leaves | Unpaid Leaves Days × Daily Rate |
| Leave adjustment | New column. See Pending leave |
| Tardiness | Tardiness hrs × Hourly Rate |
| Advance | Salary paid before payslip time. Deducted |
| Total Deductions | Unpaid Leaves + Leave adjustment + Tardiness + Advance |
| NET PAY | Total Earnings − Total Deductions. Payment is blocked if it is negative |
| TDS | 1% of (NET PAY − Prev Month), to the nearest rupee. Paid instead of SSF. Prev Month is excluded because it was taxed on its own payslip |
| Gross Payment | NET PAY − TDS, to the nearest rupee. The amount transferred |
| Gross Pay Words | Nepali style (crore, lakh, thousand): "Seventy Thousand Eighty Rupees Only" |
| Remarks | Typed. Printed on the payslip, e.g. a deduction the system does not track |
| System Notes | Generated, admin only: pro-rating, carry-over, overrides, pending leave, why the Check fails |

The Daily and Hourly Rates are used in the formulas but not shown on screen or on the payslip. Line items keep 2 decimals; only TDS and Gross Payment are rounded to whole rupees. Freelancers have no overtime, tardiness, leave or Check; TDS still applies. The admin can override any attendance figure; each override is recorded in the System Notes with the system value. Worked hours, the overtime multiplier, the TDS rate and the tardiness grace are payroll rules.

Worked example (the sheet's row, November, 30 days): Salary 45,000 → Daily 1,500, Hourly 187.50. Overtime 10 h → 2,812.50. Earnings 45,000 + 100 + 200 + 30,000 + 2,812.50 = 78,112.50. Deductions 2 × 1,500 + 22 × 187.50 + 200 = 7,325. NET PAY 70,787.50, TDS 708, Gross Payment 70,080.

### Payments, freezing and carry-over

- Each bank payment is recorded with an amount and a payment date and produces its own payslip (`-1`, `-2`, …). The PDF shows the whole month and, when the month is paid in parts, what earlier payslips paid and the balance left.
- The first payment **freezes** the month: the employee record, salary, payroll rules, inputs and calculation are stored as a snapshot. Later changes to attendance, leave, salary or rules never change it, and it is never recomputed. Corrections go on the next month.
- A month's unpaid balance becomes next month's **Prev Month** when next month is frozen. After that it can only be paid there.
- Sending emails the PDF and marks the payslip as sent with the date. In the prototype, downloading stands in for sending.

### Pending leave

Leave still pending (or waiting for evidence) when a month is frozen is paid as a normal day on that payslip and listed in the snapshot. On the next month each listed date is settled: approved as unpaid, or rejected (the day was neither worked nor on approved leave), is deducted as a **Leave adjustment** at the earlier month's Daily Rate; approved as paid needs nothing. A date still pending moves to the next snapshot. Backdating is short (3 days for sick, 5 for mourning), so this affects at most the first days of a month.

### Leave payouts (Sec. 49)

Leave payouts are **not** on the monthly payslip. Admins pay and send them from a separate *Leave payouts* screen, listed by year, each with its own slip.

| Payout | Days | Due |
| --- | --- | --- |
| Year end | General and Sick days above the caps (90 and 45) on 31 December | 31 December. Not in the year the employee leaves |
| Final settlement | The whole General and Sick balance (Sec. 49(2)) | The last day of employment (terminated date) |

- Amount = days × basic daily rate (basic salary ÷ days in the month the payout falls due). TDS at the payroll rate, then Gross Payment, both to the nearest rupee, with the amount in words.
- A payout can be paid from its due date, straight from the Leave payouts list (one at a time or *Pay all due*, dated today) or from its detail screen with a chosen payment date. Before the due date it shows the projected days from today's balance.
- The Payroll month shows the leave payouts falling due that month, their total, and the combined total with the payslips. They are still paid on the Leave payouts screen.
- Recording the payment freezes the payout (days, amounts, employee details), so later leave or salary changes never alter it. One payment per payout.
- The slip is numbered `<ID>-LEAVE-<year>` or `<ID>-LEAVE-FINAL` and is emailed like a payslip. The first download marks it sent in the prototype.

## Open questions

- Leave year (Sec. 50), to be decided: the product settles on 31 December. That is lawful only if the employment contract says so; otherwise the default is the Nepali fiscal year (Shrawan–Ashadh, mid-July). Confirm the contract wording, or make the settlement date configurable.

Payslip module, still open:

- Employment category and Social Security Fund maternity remuneration (Sec. 47).
- Whether lowering a cap claws back carried days (see Accumulation and payout for the current rules).
- TDS at a flat 1%: confirm with the accountant whether income-tax slabs apply above the first slab. The rate is a payroll rule, so it can change without code.
- Rejected pending leave is deducted as an unpaid day on the next payslip. Confirm.
- Leave payouts: TDS at the payroll rate is applied, and the daily rate uses the days in the month the payout falls due. Confirm both.
- Payslip numbers use the PocketBase id, which is long. Confirm, or add a short employee number.
- Festival allowance (handbook 8.7) is typed as Bonus for now.
- Email sending needs a server (the Microsoft Graph client secret cannot ship in the desktop app).
