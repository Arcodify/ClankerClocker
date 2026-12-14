# Leave & Payslip: rules and allocation architecture

## Purpose and precedence

These notes define the leave rules the product enforces and how each leave date is allocated as paid or unpaid. They are product and policy notes, not application code.

Sources, in order of precedence:

1. Nepal Labour Act, 2074 (`docs/labour-law-part.pdf`, Secs. 40–51).
2. Employer decisions recorded in this file, where the Act leaves room (facilities, evidence, the substitute-leave consecutive-day cap).
3. The Arcodify handbook extract (`docs/Arcodify Policy-part.md`). It is a work in progress and gives way to the Act.

All dates use the Gregorian calendar. "Month" means a calendar month and "year" means a calendar year (1 January – 31 December).

## Rights and facilities (Sec. 51)

| Kind | Leave types | What the employer can do |
| --- | --- | --- |
| Right | Sick Leave, Maternity Leave (and its extension), Paternity Leave, Mourning Leave on a statutory basis | Approval is a formality. The employer cannot refuse the leave. It can request new evidence, or mark individual dates as **not accepted** when the evidence is invalid. Not-accepted sick dates are unpaid **and still use the sick balance**. Not-accepted mourning dates are charged to General Leave (see Mourning Leave). |
| Facility | General Leave, Mourning Leave for an "other" relation, Substitute Leave | Approve, reject, reduce or reschedule, always with a recorded note. |

**Paternity Leave.** Sec. 51 exempts "sick leave, mourning leave and maternity leave" from being a facility. Paternity leave is granted in Sec. 45(7), inside the Maternity leave section, but is named separately as "maternity care leave", so the Act is not explicit. The product treats it as a **right**, because refusing a statutory 15-day leave carries more legal risk than granting it. Confirm with legal counsel.
| Granted | Public Leave, Weekly Leave | Set by the employer in configuration; employees do not request them. |

## Configuration and employee data

The global leave configuration is the source of truth for employer-adjustable values (see the *Leave rules* screen in the prototype). The employee directory provides the employee id, join date, gender and marital status (for maternity, paternity and mourning eligibility), and the attendance record of days actually worked.

Balances are derived from configuration, attendance and approved allocation records. They are never typed onto request cards. Every rule change must be versioned so a later configuration edit does not rewrite payslips that were already sent.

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

### Sick Leave (Sec. 44, Sec. 49)

- One paid sick day is **credited on the 1st of every month** (12 a year).
- An employee who joins **on or before the 15th** earns that month's credit. An employee who joins after the 15th earns the first credit on the 1st of the next month.
- Unused credits **accumulate** across months and years up to **45 days**. Example: with no sick leave taken by month 5, the employee has 5 days; taking 3 sick days pays all 3 and leaves 2.
- Each sick date consumes one day of balance in date order. A date with no balance left is **unpaid**.
- A date whose evidence is not accepted is unpaid and still consumes one day of balance when balance is available.
- Year-end excess above the cap and the balance on separation or death are paid at basic remuneration (Sec. 49). This is a payroll output, not a leave request.

### General Leave (Home Leave, Sec. 43, Sec. 49)

- General Leave is the statutory **Home Leave**, renamed so employees are not confused. There is one balance.
- It accrues **pro-rata on hours**: 1 paid day for every **160 accrual hours** (20 days × the 8-hour standard day).
- **Standard day = 8 paid hours:** 7 hours worked plus a 1-hour break that the employer pays. The same 8 hours is used for the payslip's Hourly Rate (Daily Rate ÷ 8), tardiness and overtime, so pay and leave come from one time record.
- Accrual hours are calculated each month from ClankerClocker's tracked time, using the same figures as the payslip:

  ```
  Accrual hours = Present Days × 8 − Applied tardiness (hrs)
  General Leave accrued = Accrual hours ÷ 160
  ```

- **Tardiness** is time short of the 7 worked hours on a working day, totalled for the month.
- **Monthly grace:** the first **2 hours** of tardiness each month are forgiven, and only the excess applies to pay and accrual: `Applied tardiness = max(0, monthly tardiness − grace)`. For example, 1 h 50 m → 0 and 2 h 30 m → 30 m. The grace is configurable; set it to 0 to deduct all tardiness.
- Applied tardiness reduces accrual exactly as it reduces pay.
- **Overtime** (time logged beyond the 7 worked hours on a working day) is paid as money and **does not** add to accrual.
- **Holiday work** (on a weekly day off or public holiday) goes to Substitute Leave only. It is neither overtime nor accrual.
- Leave days, weekly days off and public holidays are not Present Days, so they accrue nothing.
- Example: 24 present days, no tardiness → 192 h ÷ 160 = 1.2 days. With 3 h of tardiness → 1 h applied → 191 h ÷ 160 ≈ 1.19 days. With 1.5 h of tardiness → 0 applied → 192 h ÷ 160 = 1.2 days.
- The balance is kept in hours and shown in days to one decimal. Leave is taken in whole days.
- Configurable: standard paid hours (8), worked hours (7), days per accrued day (20), and the monthly tardiness grace (2 hours).
- It accumulates up to **90 days**. The earlier 18-day figure is not used.
- Approved General Leave dates consume the accrued balance in date order. Dates after the balance runs out are unpaid.
- Prototype limitation: the prototype uses a single "accrual hours to date" figure per employee. Production accrues monthly from tracked time, as of each leave date.

### Maternity Leave (Secs. 45–47)

- The employee enters the expected date of delivery. Leave starts **14 days (2 weeks) before** that date.
- Up to **98 days (14 weeks)** in total. Leave is compulsory until at least **6 weeks after** the expected delivery, so the request must be at least 56 days.
- The **first 60 days are paid**; the remaining days are unpaid.
- One **extension of up to 30 days, unpaid**, may follow directly after maternity leave. It requires a doctor's recommendation for further rest.
- Not yet modelled: stillbirth or miscarriage at 7 months or later, birth-registration evidence, and Social Security Fund remuneration offsets.

### Paternity Leave (Sec. 45(7))

- **15 paid days**, available to male employees. The employee enters the expected date of delivery and chooses the start date.
- It is a facility under Sec. 51. It has no extension.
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

- It applies to work on a **weekly day off or public holiday**. Holiday work is never paid as overtime and never counts toward General Leave accrual. The handbook's 6-hour and travel conditions are **not** used.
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

### Public Leave (Sec. 41) and Weekly Leave (Sec. 40)

- **Public Leave** is a holiday calendar set by the employer. It has at least 13 days a year (14 for women, including International Women's Day) and may add more, such as Dashain and Tihar. The configuration warns when it is set below the minimum.
- **Weekly Leave** is one day off each week, configured as a weekday (default Saturday). The English PDF translation reads "one day in each month". That is treated as a translation error, because the Act's Nepali text gives one day per week.
- Neither is requested by employees.

## Request rules

| Leave | Start date | Days | Reason | Evidence |
| --- | --- | --- | --- | --- |
| General | At least 2 days after the request date | Employee chooses | Required | None |
| Sick, initial | Today, or up to 3 calendar days back | 1 | Required | Doctor's note when the consecutive sick run reaches 3 days (see below) |
| Sick, extension | Day after the previous sick period | Employee chooses | Required | Same rule |
| Maternity | Expected delivery − 14 days | 56–98 | Required | — |
| Maternity extension | Day after maternity ends | Up to 30 | Required | Doctor's recommendation |
| Paternity | Employee chooses | 15 | Required | — |
| Mourning | Today, or up to 5 calendar days back | 13, or employee-proposed up to 13 for "Other" | Not asked | Employer may ask if the relation is doubtful |
| Substitute | After the worked date, within 21 days | Full or half day per entitlement | Note required for worked dates | Note |

**Doctor's note threshold.** Owner decision: a note is required once the consecutive sick-leave run (the initial request plus any adjacent sick requests and extensions) reaches **3 days**. One day plus a two-day extension therefore needs a note, and a single sick day never does, even when backdated. This is one day stricter than Sec. 44(2), which requires a certificate for *more than* three consecutive days.

Extensions are available for Sick Leave (while pending or approved), General Leave (once approved), and Maternity Leave (once approved, once). An employee cannot request leave on dates already covered by their own pending or approved leave.

## Admin review

- The review shows a summary count and a date table for every request, even when all dates have the same treatment:

  | Date | Status | Reason |
  | --- | --- | --- |
  | 14 Dec | Paid | Paid from accumulated sick balance |
  | 17 Dec | Unpaid | Sick balance exhausted |

- **Rights:** there is no Disapprove button. Admin can approve, request new evidence (the request stays pending until the employee uploads a replacement), or tick dates as *not accepted* with a note.
- **Mourning:** any date can be ticked *not accepted*. Those dates are charged to General Leave.
- **Facilities:** admin can approve, disapprove with a note, or reduce or reschedule General and "Other" Mourning leave by changing the dates. Changing the dates requires a note.
- Every rejection, date change or not-accepted date requires a note, and the employee sees that note on the leave details.
- The same date-level allocation feeds the admin pending list, the admin calendar, employee profiles and payslip inputs. Employees see status only, never paid/unpaid calculations.

## Payslip

The payslip module will be designed separately. The leave module supplies these inputs to the current payslip sheet:

| Sheet column | Source |
| --- | --- |
| Present Days | Working days with tracked time (not leave, weekly days off or public holidays) |
| Paid Leaves Days | Paid allocated leave dates in the month, of any type |
| Unpaid Leaves Days | Unpaid allocated dates: exhausted balances, sick dates whose evidence was not accepted, maternity days after the first 60, maternity extensions |
| Unpaid Leaves (amount) | Unpaid Leaves Days × Daily Rate |
| Overtime (hrs) | Time beyond the 7 worked hours on working days, valued at Hourly Rate (Daily Rate ÷ 8) |
| Tardiness (hrs) | Monthly time short of the 7 worked hours, minus the 2-hour monthly grace (never below 0). Valued at Hourly Rate |
| Check | Present + Paid + Unpaid leave days + weekly days off + public holidays = days in the month |

Payslips are sent manually by an admin. Leave that is still pending, or still waiting for evidence, when a payslip is sent is not counted on it. Once the employee supplies the evidence and the admin decides, the result is applied as an adjustment on the next payslip. Backdating is short (3 days for sick, 5 for mourning), so this affects at most the first days of a month.

## Open questions

- Payslip module (to be designed): Sec. 49 leave payout (year-end excess above the caps, and on separation), whether "Salary" is basic remuneration, and the NET PAY / Gross Payment column naming.
- Paternity Leave as a right: confirm with legal counsel (see Rights and facilities).
