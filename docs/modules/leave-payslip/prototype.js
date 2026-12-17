// ---------- Configuration (the Leave rules screen edits these values) ----------
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKLY_OFF = 6; // Saturday is always the weekly day off (owner decision); it is not configurable.
const defaultRules = {
  'General Leave': { kind: 'Facility', perWorkedDays: 20, standardHours: 8, cap: 90, note: 'Home leave (Sec. 43), shown as General Leave. 1 paid day per 20 present days, kept in hours: accrual hours = present days × 8 (7 worked + 1 paid break), and 160 accrual hours = 1 day. Tardiness never reduces it (the payslip deducts tardiness from pay); overtime and holiday work do not count. Accumulates up to 90 days; any excess at the end of the year is paid out, and the whole balance is paid out on separation (Sec. 49).', edit: { perWorkedDays: 'Present days per paid day', standardHours: 'Standard paid hours per day', cap: 'Cap; excess paid at year end (days)' } },
  'Sick Leave': { kind: 'Right', perMonth: 1, cap: 45, documentFromDays: 3, backdateDays: 3, aheadDays: 14, appointmentAfterDays: 2, note: 'Sec. 44: 1 paid day credited on the 1st of each month (12 a year). Joining on or before the 15th earns that month. Accumulates up to 45 days; any excess at the end of the year is paid out, and the whole balance is paid out on separation (Sec. 49). A new request can start up to 3 days back or 14 days ahead; more than 2 days ahead needs appointment details (employer policy: the Act sets no booking window).', edit: { perMonth: 'Days credited per month', cap: 'Cap; excess paid at year end (days)', documentFromDays: "Doctor's note from (consecutive days)", backdateDays: 'Can start up to (days back)', aheadDays: 'Can start up to (days ahead)', appointmentAfterDays: 'Appointment details needed beyond (days ahead)' } },
  'Maternity Leave': { kind: 'Right', totalDays: 98, paidDays: 60, beforeDays: 14, afterDays: 42, extensionDays: 30, note: 'Sec. 45: 14 weeks starting 2 weeks before the expected delivery; at least 6 weeks after delivery are compulsory; first 60 days paid; up to 30 unpaid extension days on a doctor\'s recommendation.', edit: { totalDays: 'Total days', paidDays: 'Paid days', beforeDays: 'Days before delivery', afterDays: 'Compulsory days after delivery', extensionDays: 'Unpaid extension (days)' } },
  'Paternity Leave': { kind: 'Right', totalDays: 15, note: 'Sec. 45(7): 15 paid days when the employee\'s wife delivers. A right: it cannot be refused, but dates whose claim is not valid can be marked not accepted and are charged to General Leave.', edit: { totalDays: 'Paid days' } },
  'Mourning Leave': { kind: 'Right', totalDays: 13, note: 'Sec. 48: 13 paid days for a spouse, religion-required mourning, or a married woman\'s parents or parents-in-law. Other relations: first 5 days paid, up to 13 with employer approval. Days not accepted (false relation or no evidence) are charged to General Leave.', otherPaidDays: 5, edit: { totalDays: 'Statutory days', otherPaidDays: 'Other relation: days paid without approval' } },
  'Substitute Leave': { kind: 'Facility', windowDays: 21, maxConsecutive: 3, note: 'Sec. 42: for work on a weekly day off or public holiday; use within 21 days of the worked date. Employer policy: at most 3 consecutive calendar days.', edit: { windowDays: 'Use within (days)', maxConsecutive: 'Max consecutive days' } },
  'Education Leave': { kind: 'Facility', note: 'Exam days only. Requires an exam card or proof of enrolment. Exam preparation and travel days are excluded. This leave is separate from and never deducted from General Leave.', edit: {} },
  'Public Leave': { kind: 'Granted', days: 13, womenDays: 14, note: 'Sec. 41(2): the regulator sets the holiday calendar; admins add its dates on the Holidays screen. Sec. 41(1) gives 13 days, 14 for women, as the baseline to check each year against.', edit: { days: 'Baseline holidays per year', womenDays: 'Baseline holidays per year (women)' } },
  'Weekly Leave': { kind: 'Granted', note: 'Sec. 40: one weekly day off, always Saturday. Granted, not requested.', edit: {} }
};
// Employee directory. `id` is the PocketBase record id; `name` is the alias shown everywhere except the payslip, which uses the legal name.
// `email` is the personal email payslips are sent to. Gender and marital status drive maternity, paternity and mourning eligibility.
const EMPLOYMENT_TYPES = ['Full Time', 'Part-Time', 'Contract', 'Temporary', 'Internship', 'Freelancer'];
const EMPLOYEE_STATUSES = ['Active', 'On notice', 'Inactive', 'Terminated'];
const seedEmployees = [
  { id: 'k3v8q1x7m2p9z4a', name: 'Sam', legalName: 'Samir Shrestha', designation: 'Software Engineer', department: 'Engineering', companyEmail: 'sam@company.example', email: 'sam@example.com', phone: '9800000001', joinDate: '2025-06-10', noticeDate: '', terminatedDate: '', employmentType: 'Full Time', status: 'Active', salary: 45000, rateBasis: 'hour', rate: 0, pan: '600000001', bankAccount: '01200000000001', bankName: 'Example Bank', bankBranch: 'Lalitpur', gender: 'Man', married: false, accrualHours: 1200 },
  { id: 'r5t2w9e6y1u4i8o', name: 'Priya', legalName: 'Priya Maharjan', designation: 'Product Designer', department: 'Design', companyEmail: 'priya@company.example', email: 'priya@example.com', phone: '9800000002', joinDate: '2024-01-08', noticeDate: '', terminatedDate: '', employmentType: 'Full Time', status: 'Active', salary: 60000, rateBasis: 'hour', rate: 0, pan: '600000002', bankAccount: '01200000000002', bankName: 'Example Bank', bankBranch: 'Kathmandu', gender: 'Woman', married: true, accrualHours: 3360 },
  { id: 'm7n3b6v1c9x4z2l', name: 'Arun', legalName: 'Arun Tamang', designation: 'QA Engineer', department: 'Engineering', companyEmail: 'arun@company.example', email: 'arun@example.com', phone: '9800000003', joinDate: '2026-06-20', noticeDate: '', terminatedDate: '', employmentType: 'Contract', status: 'Active', salary: 35000, rateBasis: 'hour', rate: 0, pan: '600000003', bankAccount: '01200000000003', bankName: 'Sample Bank', bankBranch: 'Bhaktapur', gender: 'Man', married: true, accrualHours: 880 },
  { id: 'h2j8k4l6p0q3w5e', name: 'Dev', legalName: 'Devendra Karki', designation: 'Engineering Manager', department: 'Engineering', companyEmail: 'dev@company.example', email: 'dev@example.com', phone: '9800000004', joinDate: '2018-01-15', noticeDate: '2026-11-30', terminatedDate: '2026-12-31', employmentType: 'Full Time', status: 'On notice', salary: 90000, rateBasis: 'hour', rate: 0, pan: '600000004', bankAccount: '01200000000004', bankName: 'Example Bank', bankBranch: 'Kathmandu', gender: 'Man', married: false, accrualHours: 17280 },
  { id: 'q4w6e8r2t0y7u1i', name: 'Mina', legalName: 'Mina Gurung', designation: 'Support Specialist', department: 'Operations', companyEmail: 'mina@company.example', email: 'mina@example.com', phone: '9800000005', joinDate: '2023-04-02', noticeDate: '2026-10-15', terminatedDate: '2026-11-14', employmentType: 'Full Time', status: 'Terminated', salary: 40000, rateBasis: 'hour', rate: 0, pan: '600000005', bankAccount: '01200000000005', bankName: 'Sample Bank', bankBranch: 'Pokhara', gender: 'Woman', married: false, accrualHours: 4800 },
  { id: 'f9d1s7a3g5h2j6k', name: 'Kiran', legalName: 'Kiran Rai', designation: 'Illustrator', department: 'Design', companyEmail: '', email: 'kiran@example.com', phone: '9800000006', joinDate: '2026-09-01', noticeDate: '', terminatedDate: '', employmentType: 'Freelancer', status: 'Active', salary: 0, rateBasis: 'hour', rate: 900, pan: '600000006', bankAccount: '01200000000006', bankName: 'Example Bank', bankBranch: 'Lalitpur', gender: 'Man', married: false, accrualHours: 0 }
];
// Payroll rules. The hourly rate divides the daily rate by the General Leave standard paid hours (8 = 7 worked + 1 paid break).
const defaultPayrollRules = { workedHours: 7, overtimeMultiplier: 1.5, tdsPercent: 1, tardinessGraceHours: 2 };
const PAYROLL_RULE_LABELS = { workedHours: 'Worked hours per day (overtime and tardiness are measured against this)', overtimeMultiplier: 'Overtime pay (× hourly rate)', tdsPercent: 'TDS (% of NET PAY, paid instead of SSF)', tardinessGraceHours: 'Tardiness forgiven each month (hours)' };
const leaveTypes = [
  { name: 'General Leave', primary: true },
  { name: 'Sick Leave', primary: true },
  { name: 'Maternity Leave', gender: 'Woman' },
  { name: 'Paternity Leave', gender: 'Man' },
  { name: 'Mourning Leave' },
  { name: 'Substitute Leave' },
  { name: 'Education Leave' }
];
const seedLeaves = [
  { id: 'sam-general', employee: 'Sam', type: 'General Leave', status: 'Approved', from: '2026-12-17', to: '2026-12-18', reason: 'Family visit' },
  { id: 'sam-sick', employee: 'Sam', type: 'Sick Leave', status: 'Pending', from: '2026-12-14', to: '2026-12-14', reason: 'Fever' },
  { id: 'priya-maternity', employee: 'Priya', type: 'Maternity Leave', status: 'Approved', expected: '2026-12-18', from: '2026-12-04', to: '2027-03-11', reason: 'Maternity' },
  { id: 'arun-sick-nov', employee: 'Arun', type: 'Sick Leave', status: 'Approved', from: '2026-11-03', to: '2026-11-05', reason: 'Flu', document: true, documentRequired: true },
  { id: 'arun-sick', employee: 'Arun', type: 'Sick Leave', status: 'Pending', from: '2026-12-14', to: '2026-12-18', reason: 'Back injury', document: true, documentRequired: true }
];

// Public holidays come from the regulator's calendar; office closures are days the employer closes the office. Admins add both on the Holidays screen.
// A recurring holiday falls on the same Gregorian date every year from its first date on (e.g. Christmas, International Women's Day). Lunar festivals are added per year.
// Sec. 41(1) names two days: May Day for every worker, and International Women's Day for women (the 14th day). They are statutory and cannot be removed.
// The other days toward the 13 (14 for women) come from the government's yearly list, which admins add.
const seedHolidays = [
  { id: 'hol-2026-03-08', date: '2026-03-08', name: "International Women's Day", kind: 'public', recurring: true, womenOnly: true, statutory: true },
  { id: 'hol-2026-05-01', date: '2026-05-01', name: 'May Day (Labour Day)', kind: 'public', recurring: true, statutory: true },
  { id: 'hol-2026-12-25', date: '2026-12-25', name: 'Christmas Day', kind: 'public', recurring: true },
  { id: 'hol-2026-12-31', date: '2026-12-31', name: 'Year-end office closure', kind: 'closure' }
];

// ---------- State ----------
const storageKey = 'clankerclocker-leave-payslip-prototype-v2';
const copy = (items) => items.map((item) => ({ ...item }));
const ruleValues = (rules) => Object.fromEntries(Object.entries(rules).map(([type, rule]) => [type, Object.fromEntries(Object.entries(rule).filter(([, value]) => typeof value === 'number'))]));
const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
// Saved rules are merged over the defaults, so a rule added in a later version still has its default value.
const leaveRules = Object.fromEntries(Object.entries(ruleValues(defaultRules)).map(([type, values]) => [type, { ...values, ...(saved?.leaveRules?.[type] || {}) }]));
const leaves = saved?.leaves || copy(seedLeaves);
const substituteEntitlements = saved?.substituteEntitlements || [];
const substituteRequests = saved?.substituteRequests || [];
const substituteWorkedSubmissions = saved?.substituteWorkedSubmissions || [];
const holidays = saved?.holidays || copy(seedHolidays);
const employees = saved?.employees || copy(seedEmployees);
const payrollRules = { ...defaultPayrollRules, ...(saved?.payrollRules || {}) };
// Payroll entries keyed "employeeId|YYYY-MM": typed inputs, the frozen snapshot taken at the first payment, and one record per bank payment.
const payroll = saved?.payroll || {};
// Leave payouts keyed "employeeId|kind|year", stored only once paid (a frozen snapshot with its payment).
const leavePayouts = saved?.leavePayouts || {};
const state = { me: saved?.me || 'Sam', type: 'General Leave', extension: false, extendsId: null, substituteStage: null, workedDates: [], educationDays: [], selectedSubstituteDates: [], adminReviewKind: null, activeSubstituteEntryId: null };
let activeAdminRequestId = null;
let calendarMonth = new Date(2026, 11, 1);
const persist = () => localStorage.setItem(storageKey, JSON.stringify({ me: state.me, leaves, leaveRules, substituteEntitlements, substituteRequests, substituteWorkedSubmissions, holidays, employees, payrollRules, payroll, leavePayouts }));
const rule = (type) => leaveRules[type] || {};
const num = (type, key) => Number(rule(type)[key]);

// ---------- Date helpers ----------
const field = (id) => document.querySelector(`#${id}`);
const setHidden = (id, hidden) => { field(id).hidden = hidden; };
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const round = (value) => Math.round(value * 10) / 10;
const storedDate = (date) => new Date(`${date}T00:00:00`);
const inputDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = () => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; };
const todayKey = () => inputDate(today());
const daysFromToday = (days) => { const date = today(); date.setDate(date.getDate() + days); return date; };
const addDays = (date, days) => { const next = storedDate(date); next.setDate(next.getDate() + days); return inputDate(next); };
const daysBetween = (from, to) => Math.round((storedDate(to) - storedDate(from)) / 86400000) + 1;
const formatStoredDate = (date) => storedDate(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const storedDays = (entry) => dateList(entry).length;
// Half days: a single-date General or Sick request can cover the first half (before the break) or the second half (after it).
const HALF_TYPES = ['General Leave', 'Sick Leave'];
const HALF_LABELS = { first: 'before break', second: 'after break' };
const leaveDays = (entry) => entry.half ? 0.5 : storedDays(entry);
const dayLabel = (entry) => entry.half ? `Half day, ${HALF_LABELS[entry.half]}` : plural(storedDays(entry), 'day');
const storedRange = (entry) => entry.dates ? entry.dates.map(formatStoredDate).join(', ') : entry.from === entry.to ? formatStoredDate(entry.from) : `${formatStoredDate(entry.from)}–${formatStoredDate(entry.to)}`;
// Leave is never taken on a day off. For working-day leave types, Saturdays, public holidays and office closures inside a range are not leave dates:
// they are not counted, not charged to a balance and not paid as leave. Maternity, Paternity and Mourning Leave are continuous calendar periods under the Act.
const WORKING_DAY_TYPES = ['General Leave', 'Sick Leave', 'Education Leave', 'Substitute Leave'];
const countsWorkingDays = (type) => WORKING_DAY_TYPES.includes(type);
const dateList = (entry) => {
  const dates = entry.dates || (() => { const all = []; for (let date = entry.from; date <= entry.to; date = addDays(date, 1)) all.push(date); return all; })();
  return countsWorkingDays(entry.type) ? dates.filter((date) => !isDayOff(date, employeeFor(entry.employee))) : dates;
};
const show = (name) => { screens.forEach((screen) => { screen.hidden = screen.dataset.screen !== name; if (!screen.hidden) screen.scrollTop = 0; }); field('open-admin').textContent = ['admin', 'employees', 'employee-profile', 'employee-form', 'payroll', 'payroll-entry', 'leave-payouts', 'leave-payout-entry', 'leave-rules', 'holidays', 'admin-review'].includes(name) ? 'User' : 'Admin'; };
const visibleScreen = () => screens.find((screen) => !screen.hidden)?.dataset.screen;
const screens = [...document.querySelectorAll('[data-screen]')];

// ---------- People and rights ----------
const employeeFor = (name) => employees.find((employee) => employee.name === name);
const meEmployee = () => employeeFor(state.me);
const mine = () => leaves.filter((leave) => leave.employee === state.me);
const isRight = (leave) => ['Sick Leave', 'Maternity Leave', 'Paternity Leave'].includes(leave.type) || (leave.type === 'Mourning Leave' && leave.mourningBasis !== 'other');
const approvedOf = (employeeName, type, exceptId) => leaves.filter((leave) => leave.employee === employeeName && leave.type === type && leave.status === 'Approved' && leave.id !== exceptId);
const usesFor = (list) => list.flatMap((leave) => dateList(leave).map((date) => ({ date, days: leave.half ? 0.5 : 1, ownerId: leave.id, forcedUnpaid: (leave.unpaidDates || []).includes(date) })));
const byDate = (a, b) => a.date.localeCompare(b.date);

// ---------- Days off: Saturdays, public holidays and office closures ----------
// A women-only public holiday (e.g. International Women's Day) is a day off only for women; pass no employee to see every holiday (admin view).
// The date a holiday falls on in a given year, or null. Feb 29 recurs only in leap years.
const occursIn = (holiday, year) => { if (!holiday.recurring) return holiday.date.startsWith(String(year)) ? holiday.date : null; const date = `${year}${holiday.date.slice(4)}`; return date >= holiday.date && inputDate(storedDate(date)) === date ? date : null; };
const holidaysOn = (date, employee) => holidays.filter((holiday) => occursIn(holiday, Number(date.slice(0, 4))) === date && (!holiday.womenOnly || !employee || employee.gender === 'Woman'));
const isWeeklyOff = (date) => storedDate(date).getDay() === WEEKLY_OFF;
const isDayOff = (date, employee) => isWeeklyOff(date) || holidaysOn(date, employee).length > 0;
const holidayLabel = (holiday) => `${holiday.kind === 'closure' ? 'Office closed: ' : ''}${holiday.name}${holiday.womenOnly ? ' (women)' : ''}`;
const dayOffLabel = (date, employee) => { const found = holidaysOn(date, employee); return found.length ? found.map(holidayLabel).join(' · ') : isWeeklyOff(date) ? 'Weekly off' : ''; };
const nextWorkingDay = (date, employee) => { let next = date; while (isDayOff(next, employee)) next = addDays(next, 1); return next; };
// The last date of a run of `days` working days starting on `from` (from itself is moved forward to a working day).
const addWorkingDays = (from, days, employee) => { let date = nextWorkingDay(from, employee); for (let count = 1; count < days; count += 1) date = nextWorkingDay(addDays(date, 1), employee); return date; };
const skippedDaysOff = (from, to, employee) => { const skipped = []; for (let date = from; date <= to; date = addDays(date, 1)) if (isDayOff(date, employee)) skipped.push(date); return skipped; };
const latestDayOff = (employee) => { for (let date = todayKey(); date >= inputDate(daysFromToday(-num('Substitute Leave', 'windowDays'))); date = addDays(date, -1)) if (isDayOff(date, employee)) return date; return todayKey(); };

// ---------- Balances and date-level pay allocation ----------
const sickCreditDates = (employee, until) => {
  const join = storedDate(employee.joinDate);
  const dates = [];
  for (let month = new Date(join.getFullYear(), join.getMonth() + (join.getDate() <= 15 ? 0 : 1), 1); inputDate(month) <= until; month = new Date(month.getFullYear(), month.getMonth() + 1, 1)) dates.push(inputDate(month));
  return dates;
};
// Sec. 49 accumulation: credits are never clamped when earned. A use takes its days (1, or 0.5 for a half day) while the balance covers them. At the end of each leave year, any balance above
// the cap is paid out at basic remuneration (a payout record) and the balance drops to the cap. On separation the
// whole balance is paid out. Credits and uses are processed in date order; a date's credits come before its uses.
const leaveLedger = (credits, uses, cap, until, allocate) => {
  const sorted = [...uses].sort(byDate);
  const results = new Map();
  const payouts = [];
  let balance = 0; let index = 0;
  const EPSILON = 1e-9; // fractional General credits can sum to 4.999… instead of 5
  let year = Number((credits[0]?.date || until).slice(0, 4));
  const settleBefore = (date) => {
    for (; year < Number(date.slice(0, 4)); year += 1) {
      if (balance > cap + EPSILON) { payouts.push({ year, days: balance - cap }); balance = cap; }
    }
  };
  const advance = (date) => {
    while (index < credits.length && credits[index].date <= date) { settleBefore(credits[index].date); balance += credits[index].days; index += 1; }
    settleBefore(date);
  };
  sorted.forEach((use) => {
    advance(use.date);
    const days = use.days || 1;
    const available = balance >= days - EPSILON;
    if (available) balance = Math.max(0, balance - days);
    results.set(`${use.ownerId}|${use.date}`, allocate(use, available));
  });
  advance(until);
  return { results, balance, payouts };
};
const sickLedger = (employee, uses, until) => {
  const perMonth = num('Sick Leave', 'perMonth') || 1;
  const credits = sickCreditDates(employee, [until, ...uses.map((use) => use.date)].sort().pop()).map((date) => ({ date, days: perMonth }));
  return leaveLedger(credits, uses, num('Sick Leave', 'cap') || 45, until, (use, available) => ({
    paid: available && !use.forcedUnpaid,
    reason: use.forcedUnpaid ? (available ? 'Evidence not accepted; sick balance still used' : 'Evidence not accepted; no sick balance left') : available ? 'Paid from accumulated sick balance' : 'Sick balance exhausted'
  }));
};
// Prototype limitation: one "accrual hours to date" figure per employee, spread evenly over the months since joining.
// Each month's share is credited on its last day; the current month's share is credited today. Production credits
// each month's real accrual hours from tracked time.
const generalCredits = (employee) => {
  const hoursPerDay = (num('General Leave', 'perWorkedDays') || 20) * (num('General Leave', 'standardHours') || 8);
  const join = storedDate(employee.joinDate);
  const months = [];
  for (let month = new Date(join.getFullYear(), join.getMonth(), 1); inputDate(month) <= todayKey(); month = new Date(month.getFullYear(), month.getMonth() + 1, 1)) months.push(month);
  const share = employee.accrualHours / hoursPerDay / Math.max(1, months.length);
  return months.map((month, index) => ({ date: index === months.length - 1 ? todayKey() : inputDate(new Date(month.getFullYear(), month.getMonth() + 1, 0)), days: share }));
};
const generalLedger = (employee, uses, until = todayKey()) => leaveLedger(generalCredits(employee), uses, num('General Leave', 'cap') || 90, until, (use, available) => ({
  paid: available,
  reason: use.charge ? (available ? `Not accepted as ${use.charge.replace(' Leave', '').toLowerCase()}; charged to General Leave` : `Not accepted as ${use.charge.replace(' Leave', '').toLowerCase()}; no General Leave left`) : available ? 'Paid from accrued general leave' : 'Accrued general leave exhausted'
}));
// Not-accepted Mourning and Paternity dates are charged to General Leave.
const chargedTypes = ['Mourning Leave', 'Paternity Leave'];
const generalCharges = (employeeName, exceptId) => [...usesFor(approvedOf(employeeName, 'General Leave', exceptId)), ...chargedTypes.flatMap((type) => approvedOf(employeeName, type, exceptId)).flatMap((leave) => (leave.unpaidDates || []).map((date) => ({ date, ownerId: leave.id, charge: leave.type })))];
const payBreakdown = (entry) => {
  const employee = employeeFor(entry.employee);
  const own = dateList(entry).map((date) => ({ date, days: entry.half ? 0.5 : 1, ownerId: entry.id || 'draft', forcedUnpaid: (entry.unpaidDates || []).includes(date) }));
  if (entry.type === 'Sick Leave' || entry.type === 'General Leave') {
    const { results } = entry.type === 'Sick Leave' ? sickLedger(employee, [...usesFor(approvedOf(entry.employee, entry.type, entry.id)), ...own], todayKey()) : generalLedger(employee, [...generalCharges(entry.employee, entry.id), ...own]);
    return own.map((use) => ({ date: use.date, days: use.days, ...results.get(`${use.ownerId}|${use.date}`) }));
  }
  const charges = chargedTypes.includes(entry.type) ? generalLedger(employee, [...generalCharges(entry.employee, entry.id), ...own.filter((use) => use.forcedUnpaid).map((use) => ({ ...use, charge: entry.type }))]).results : null;
  const charged = (use) => ({ date: use.date, ...charges.get(`${use.ownerId}|${use.date}`) });
  return own.map((use, index) => {
    if (entry.type === 'Maternity Leave') {
      if (entry.extension) return { date: use.date, paid: false, reason: 'Maternity extension is unpaid (Sec. 45(4))' };
      const paid = index < num('Maternity Leave', 'paidDays');
      return { date: use.date, paid, reason: paid ? `Maternity day ${index + 1} of ${num('Maternity Leave', 'paidDays')} paid` : 'After the paid maternity period' };
    }
    if (entry.type === 'Paternity Leave') { if (use.forcedUnpaid) return charged(use); const paid = index < num('Paternity Leave', 'totalDays'); return { date: use.date, paid, reason: paid ? 'Paid paternity leave' : 'Beyond paid paternity days' }; }
    if (entry.type === 'Education Leave') return { date: use.date, paid: true, reason: 'Education leave; not deducted from General Leave' };
    if (entry.type === 'Mourning Leave') {
      if (use.forcedUnpaid) return charged(use);
      if (entry.mourningBasis !== 'other') return { date: use.date, paid: true, reason: 'Statutory mourning leave (Sec. 48)' };
      return { date: use.date, paid: true, reason: index < num('Mourning Leave', 'otherPaidDays') ? `Other relation: first ${num('Mourning Leave', 'otherPaidDays')} days paid` : 'Other relation: extra day approved by employer' };
    }
    return { date: use.date, paid: true, reason: 'Paid leave' };
  });
};
const payTreatment = (entry) => { if (entry.pay) return entry.pay; const breakdown = payBreakdown(entry); const total = (items) => items.reduce((sum, item) => sum + (item.days || 1), 0); const paid = total(breakdown.filter((item) => item.paid)); return `${paid} paid · ${total(breakdown) - paid} unpaid`; };
const paySummary = (entry) => entry.pay ? '' : payBreakdown(entry).map((item) => `${formatStoredDate(item.date)}${entry.half ? ` (half, ${HALF_LABELS[entry.half]})` : ''}: ${item.paid ? 'Paid' : 'Unpaid'} (${item.reason})`).join(' · ');
const payClass = (entry) => { if (entry.pay) return ''; const [paid, unpaid] = payTreatment(entry).match(/[\d.]+/g).map(Number); return unpaid === 0 ? 'paid' : paid === 0 ? 'unpaid' : 'mixed'; };
const sickAccount = (employee) => sickLedger(employee, usesFor(approvedOf(employee.name, 'Sick Leave')), todayKey());
const generalAccount = (employee) => generalLedger(employee, generalCharges(employee.name));
// Only years that have ended are settled; a payout for the current year would be a projection from future-dated leave.
const settledPayouts = (account) => account.payouts.filter((payout) => payout.year < today().getFullYear());

// ---------- Substitute Leave ----------
const remainingOf = (entitlement) => round(1 - (entitlement.used || 0) - (entitlement.reserved || 0));
const expired = (entitlement) => todayKey() > entitlement.eligibleUntil;
const usable = (entitlement) => entitlement.employee === state.me && entitlement.validationStatus === 'Approved' && remainingOf(entitlement) > 0 && !expired(entitlement);
const entitlementState = (entitlement) => {
  if (entitlement.validationStatus !== 'Approved') return entitlement.validationStatus;
  if ((entitlement.used || 0) >= 1) return 'Used';
  if (expired(entitlement)) return entitlement.used ? 'Partly used, expired' : 'Expired';
  if (entitlement.reserved) return 'In a pending request';
  return entitlement.used ? 'Half day available' : 'Available';
};
const substituteAvailable = (employeeName) => round(substituteEntitlements.filter((item) => item.employee === employeeName && item.validationStatus === 'Approved' && !expired(item)).reduce((total, item) => total + Math.max(0, remainingOf(item)), 0));
const submissionStatus = (submission) => {
  const statuses = submission.entries.map((entry) => entry.status);
  if (statuses.includes('Pending')) return 'Pending';
  if (statuses.every((status) => status === 'Approved')) return 'Approved';
  if (statuses.some((status) => status === 'Approved')) return 'Partially approved';
  return statuses.every((status) => status === 'Expired') ? 'Expired' : 'Rejected';
};
const expireUnreviewedWorkedDates = () => {
  substituteWorkedSubmissions.forEach((submission) => {
    submission.entries.forEach((entry) => {
      const entitlement = substituteEntitlements.find((item) => item.submissionEntryId === entry.id);
      if (entry.status === 'Pending' && entitlement && expired(entitlement)) { entry.status = 'Expired'; entry.note = 'Not reviewed within the 21-day window'; entitlement.validationStatus = 'Expired'; }
    });
    submission.status = submissionStatus(submission);
  });
};
const requestStatus = (request) => {
  const statuses = request.entries.map((entry) => entry.status);
  if (statuses.includes('Pending')) return 'Pending';
  if (statuses.every((status) => status === 'Approved')) return 'Approved';
  return statuses.some((status) => status === 'Approved') ? 'Partially approved' : 'Rejected';
};
const substituteDashboardEntries = (employeeName) => {
  const worked = substituteWorkedSubmissions.filter((submission) => submission.employee === employeeName).flatMap((submission) => submission.entries.map((entry) => ({ id: entry.id, employee: employeeName, type: 'Substitute worked date', status: entry.status, from: entry.workedDate, to: entry.workedDate, pay: 'Validation only' })));
  const requests = substituteRequests.filter((request) => request.employee === employeeName).flatMap((request) => request.entries.map((entry) => ({ id: entry.id, employee: employeeName, type: 'Substitute Leave', status: entry.status, from: entry.substituteDate, to: entry.substituteDate, pay: `${entry.portion === 0.5 ? 'Half day' : '1 day'} paid`, portion: entry.portion })));
  return [...worked, ...requests];
};
const dashboardEntries = (role) => {
  const regular = leaves.filter((leave) => role === 'admin' || leave.employee === state.me);
  const substitute = role === 'admin' ? employees.flatMap((employee) => substituteDashboardEntries(employee.name)) : substituteDashboardEntries(state.me);
  return [...regular, ...substitute];
};
const longestRun = (dates) => {
  let longest = 0; let run = 0; let previous = null;
  [...new Set(dates)].sort().forEach((date) => { run = previous && addDays(previous, 1) === date ? run + 1 : 1; longest = Math.max(longest, run); previous = date; });
  return longest;
};
const substituteDateErrors = (entries) => {
  const errors = [];
  const existing = substituteRequests.filter((request) => request.employee === state.me).flatMap((request) => request.entries.filter((entry) => ['Pending', 'Approved'].includes(entry.status)));
  const perDate = {};
  [...existing, ...entries].forEach((entry) => { perDate[entry.substituteDate] = (perDate[entry.substituteDate] || 0) + entry.portion; });
  entries.forEach((entry) => {
    const entitlement = substituteEntitlements.find((item) => item.id === entry.entitlementId);
    if (!entitlement || !usable(entitlement) || remainingOf(entitlement) < entry.portion) { errors.push('One selected worked date is no longer available.'); return; }
    if (!entry.substituteDate || entry.substituteDate <= entitlement.workedDate || entry.substituteDate > entitlement.eligibleUntil) errors.push(`The leave date for worked ${formatStoredDate(entitlement.workedDate)} must be after it and by ${formatStoredDate(entitlement.eligibleUntil)}.`);
    if (entry.substituteDate && isDayOff(entry.substituteDate, meEmployee())) errors.push(`${formatStoredDate(entry.substituteDate)} is a day off (${dayOffLabel(entry.substituteDate, meEmployee())}). Choose a working day.`);
    if (perDate[entry.substituteDate] > 1) errors.push(`${formatStoredDate(entry.substituteDate)} has more than one full day of substitute leave.`);
    if (overlapsOwnLeave(entry.substituteDate, entry.substituteDate)) errors.push(`You already have other leave on ${formatStoredDate(entry.substituteDate)}.`);
  });
  if (longestRun(Object.keys(perDate)) > num('Substitute Leave', 'maxConsecutive')) errors.push(`Substitute Leave cannot exceed ${num('Substitute Leave', 'maxConsecutive')} consecutive calendar days.`);
  return [...new Set(errors)];
};

// ---------- Employee form rules ----------
const otherHalf = (leave, from, to, half) => Boolean(half && leave.half && leave.half !== half && from === to && leave.from === from);
const overlapsOwnLeave = (from, to, exceptId, half) => mine().some((leave) => leave.id !== exceptId && leave.status !== 'Rejected' && leave.from <= to && leave.to >= from && !otherHalf(leave, from, to, half));
const sickRunLength = (from, to) => {
  const taken = new Set(mine().filter((leave) => leave.type === 'Sick Leave' && leave.status !== 'Rejected').flatMap(dateList));
  // Consecutive sick working days: a weekend or holiday between two sick days does not break the run.
  const me = meEmployee();
  const step = (date, direction) => { let next = addDays(date, direction); while (isDayOff(next, me)) next = addDays(next, direction); return next; };
  let count = dateList({ type: 'Sick Leave', employee: state.me, from, to }).length;
  for (let date = step(from, -1); taken.has(date); date = step(date, -1)) count += 1;
  for (let date = step(to, 1); taken.has(date); date = step(date, 1)) count += 1;
  return count;
};
const calculatedDays = () => field('to').value && field('from').value ? storedDays({ type: state.type, employee: state.me, from: field('from').value, to: field('to').value }) : 0;
const needsDocument = () => {
  if (state.type === 'Sick Leave' && calculatedDays()) return sickRunLength(field('from').value, field('to').value) >= num('Sick Leave', 'documentFromDays');
  return state.type === 'Maternity Leave' && state.extension;
};
// Planned sick leave: a new sick request starting more than appointmentAfterDays ahead needs appointment details.
// A planned block stays below the doctor's-note threshold: the employee has not seen the doctor yet. Longer absences are extensions with a note.
const maxPlannedSickDays = () => Math.max(1, num('Sick Leave', 'documentFromDays') - 1);
const needsAppointment = () => state.type === 'Sick Leave' && !state.extension && Boolean(field('from').value) && field('from').value > inputDate(daysFromToday(num('Sick Leave', 'appointmentAfterDays')));
const updateDocumentRequirement = () => {
  setHidden('appointment-field', !needsAppointment());
  setHidden('document-field', !needsDocument());
  field('document-label').textContent = state.type === 'Sick Leave' ? `Doctor's note (required: ${calculatedDays() ? sickRunLength(field('from').value, field('to').value) : 0} consecutive sick days)` : "Doctor's recommendation for further rest";
};
const selectedHalf = () => HALF_TYPES.includes(state.type) && !field('half-field').hidden ? field('half').value : '';
const updateDateTotal = () => {
  const days = calculatedDays(); const from = field('from').value;
  if (from && countsWorkingDays(state.type) && isDayOff(from, meEmployee())) { field('date-total').textContent = `${formatStoredDate(from)} is a day off (${dayOffLabel(from, meEmployee())}). Choose a working day.`; return; }
  const skipped = countsWorkingDays(state.type) && days ? skippedDaysOff(from, field('to').value, meEmployee()) : [];
  field('date-total').textContent = !days ? 'Choose a start date and number of days.' : selectedHalf() ? `Half day on ${formatStoredDate(from)}, ${HALF_LABELS[selectedHalf()]}` : `To ${formatStoredDate(field('to').value)} · ${plural(days, countsWorkingDays(state.type) ? 'working day' : 'day')}${skipped.length ? ` · skips ${skipped.map((date) => `${formatStoredDate(date)} (${dayOffLabel(date, meEmployee())})`).join(', ')}` : ''}`;
};
const updateCalculatedTo = () => {
  if (selectedHalf()) { field('days').value = '1'; field('days').readOnly = true; }
  // Unplanned sick leave starts as one day and is extended; planned sick leave (appointment details) can be booked as a block.
  else if (state.type === 'Sick Leave' && !state.extension && !needsAppointment()) { field('days').value = '1'; field('days').readOnly = true; }
  else if (state.type === 'General Leave' || state.type === 'Sick Leave') field('days').readOnly = false;
  if (state.type === 'Sick Leave' && !state.extension && needsAppointment() && Number(field('days').value) > maxPlannedSickDays()) field('days').value = String(maxPlannedSickDays());
  const days = Math.max(0, Math.floor(Number(field('days').value) || 0));
  const from = field('from').value;
  field('to').value = days && from ? (countsWorkingDays(state.type) && !isDayOff(from, meEmployee()) ? addWorkingDays(from, days, meEmployee()) : addDays(from, days - 1)) : '';
  updateDateTotal(); updateDocumentRequirement();
};
const updateEligibility = () => {
  const expected = field('expected').value;
  if (!expected) { field('eligibility').textContent = 'Enter the expected date of delivery.'; return; }
  if (state.type === 'Maternity Leave') {
    const start = addDays(expected, -num('Maternity Leave', 'beforeDays'));
    const minimum = num('Maternity Leave', 'beforeDays') + num('Maternity Leave', 'afterDays');
    field('from').value = start; field('from').readOnly = true;
    field('days').min = String(minimum); field('days').max = String(num('Maternity Leave', 'totalDays')); field('days').value = String(num('Maternity Leave', 'totalDays'));
    field('eligibility').textContent = `Leave starts ${formatStoredDate(start)}, 2 weeks before delivery. You can take up to ${num('Maternity Leave', 'totalDays')} days and must stay on leave until at least ${formatStoredDate(addDays(expected, num('Maternity Leave', 'afterDays')))}.`;
  } else {
    field('from').readOnly = false; field('days').value = String(num('Paternity Leave', 'totalDays')); field('days').readOnly = true;
    if (!field('from').value) field('from').value = expected;
    field('eligibility').textContent = `${num('Paternity Leave', 'totalDays')} days. Choose when to start.`;
  }
  updateCalculatedTo();
};
const mourningBasis = () => {
  const relation = field('mourning-relation').value;
  if (!relation) return null;
  const employee = meEmployee();
  if (relation === 'spouse' || field('mourning-religious').checked) return 'law';
  if (['father', 'mother', 'father-in-law', 'mother-in-law'].includes(relation) && employee.gender === 'Woman' && employee.married) return 'law';
  return 'other';
};
const updateMourningEligibility = () => {
  const basis = mourningBasis();
  const statutory = num('Mourning Leave', 'totalDays');
  if (!basis) { field('days').value = ''; field('days').readOnly = true; field('mourning-eligibility').textContent = 'Select a relation to see eligible days.'; }
  else if (basis === 'law') { field('days').value = String(statutory); field('days').readOnly = true; field('mourning-eligibility').textContent = `Eligible for ${statutory} days of mourning leave.`; }
  else { field('days').readOnly = false; field('days').max = String(statutory); if (Number(field('days').value) === statutory) field('days').value = ''; field('mourning-eligibility').textContent = `Enter the days you need, up to ${statutory}. Your employer approves the days for this relation.`; }
  updateCalculatedTo();
};
const formErrors = () => {
  const type = state.type; const from = field('from').value; const days = calculatedDays();
  const fromDate = from ? storedDate(from) : null;
  if ((type === 'Maternity Leave' || type === 'Paternity Leave') && !state.extension && !field('expected').value) return 'Enter the expected date of delivery.';
  if (type === 'Mourning Leave' && !state.extension && !field('mourning-relation').value) return 'Select the relation to the deceased person.';
  if (from && countsWorkingDays(type) && isDayOff(from, meEmployee())) return `${formatStoredDate(from)} is a day off (${dayOffLabel(from, meEmployee())}). Leave can only be taken on working days.`;
  if (!from || !days) return 'Choose a start date and number of days.';
  if (type !== 'Mourning Leave' && !field('reason').value.trim()) return 'Add a reason for this leave.';
  if (type === 'General Leave' && !state.extension && fromDate < daysFromToday(2)) return 'General leave must be requested at least 2 days in advance.';
  if (type === 'Sick Leave' && !state.extension) { if (days > 1 && !needsAppointment()) return `Sick leave starts with one day. Extend it after submitting, or book up to ${plural(maxPlannedSickDays(), 'day')} for a planned appointment more than ${plural(num('Sick Leave', 'appointmentAfterDays'), 'day')} ahead.`; if (days > maxPlannedSickDays()) return `Planned sick leave can be up to ${plural(maxPlannedSickDays(), 'day')}. Extend it with a doctor's note if you need longer.`; if (fromDate < daysFromToday(-num('Sick Leave', 'backdateDays')) || fromDate > daysFromToday(num('Sick Leave', 'aheadDays'))) return `Sick leave can start up to ${plural(num('Sick Leave', 'backdateDays'), 'day')} ago or up to ${plural(num('Sick Leave', 'aheadDays'), 'day')} ahead.`; if (needsAppointment() && !field('appointment').value.trim()) return `Add the appointment details. They are needed for sick leave more than ${plural(num('Sick Leave', 'appointmentAfterDays'), 'day')} ahead.`; }
  if (type === 'Mourning Leave') { if (fromDate < daysFromToday(-5) || fromDate > today()) return 'Mourning leave can start today or up to 5 days ago.'; if (days > num('Mourning Leave', 'totalDays')) return `Mourning leave can be up to ${num('Mourning Leave', 'totalDays')} days.`; }
  if (type === 'Maternity Leave') {
    if (state.extension && days > num('Maternity Leave', 'extensionDays')) return `A maternity extension can be up to ${num('Maternity Leave', 'extensionDays')} days.`;
    const minimum = num('Maternity Leave', 'beforeDays') + num('Maternity Leave', 'afterDays');
    if (!state.extension && (days < minimum || days > num('Maternity Leave', 'totalDays'))) return `Maternity leave must be between ${minimum} and ${num('Maternity Leave', 'totalDays')} days.`;
  }
  if (overlapsOwnLeave(from, field('to').value, null, selectedHalf())) return 'You already have leave on one of these dates.';
  if (needsDocument() && !field('document').files.length) return type === 'Sick Leave' ? `Upload a doctor's note. It is required for ${num('Sick Leave', 'documentFromDays')} or more consecutive sick days.` : "Upload the doctor's recommendation.";
  return '';
};
const educationErrors = () => {
  const dates = state.educationDays;
  if (!dates.length) return 'Add at least one exam day.';
  if (dates.some((entry) => !entry.date || !entry.note.trim())) return 'Add a date and an exam note for every exam day.';
  if (new Set(dates.map((entry) => entry.date)).size !== dates.length) return 'Each exam day must be unique.';
  if (dates.some((entry) => entry.date < todayKey())) return 'Exam days must be today or in the future.';
  const offDay = dates.find((entry) => isDayOff(entry.date, meEmployee()));
  if (offDay) return `${formatStoredDate(offDay.date)} is a day off (${dayOffLabel(offDay.date, meEmployee())}). You don't need leave for it.`;
  if (!field('education-proof').files.length) return 'Upload an exam card or proof of enrolment.';
  if (dates.some((entry) => overlapsOwnLeave(entry.date, entry.date))) return 'One of these exam days overlaps another leave.';
  return '';
};
const canExtend = (leave) => {
  if (leave.type === 'Sick Leave') return ['Pending', 'Approved'].includes(leave.status);
  if (leave.status !== 'Approved') return false;
  if (leave.type === 'General Leave') return true;
  return leave.type === 'Maternity Leave' && !leave.extension && !leaves.some((item) => item.extendsId === leave.id && item.status !== 'Rejected');
};

// ---------- Payroll: months, attendance and helpers ----------
const pad2 = (value) => String(value).padStart(2, '0');
const monthKeyOf = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
const shiftMonth = (key, by) => { const [year, month] = key.split('-').map(Number); return monthKeyOf(new Date(year, month - 1 + by, 1)); };
const monthDays = (key) => { const [year, month] = key.split('-').map(Number); return Array.from({ length: new Date(year, month, 0).getDate() }, (_, index) => `${key}-${pad2(index + 1)}`); };
const monthLabel = (key) => storedDate(`${key}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const monthName = (key) => storedDate(`${key}-01`).toLocaleDateString('en-US', { month: 'long' });
const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const rupees = (value) => `Rs. ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0)}`;
const hoursText = (value) => `${round2(value)} h`;
const hm = (minutes) => { const hours = Math.floor(minutes / 60); const rest = Math.round(minutes % 60); return hours && rest ? `${hours}h ${rest}m` : hours ? `${hours}h` : `${rest}m`; };
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
const isFreelancer = (employee) => employee.employmentType === 'Freelancer';
const isEmployedOn = (employee, date) => date >= employee.joinDate && (!employee.terminatedDate || date <= employee.terminatedDate);
const paidHoursPerDay = () => num('General Leave', 'standardHours') || 8;

// Nepali-style amount in words (crore, lakh, thousand): 70080 → "Seventy Thousand Eighty Rupees Only".
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const twoDigitWords = (value) => value < 20 ? ONES[value] : `${TENS[Math.floor(value / 10)]}${value % 10 ? `-${ONES[value % 10]}` : ''}`;
const threeDigitWords = (value) => [value >= 100 ? `${ONES[Math.floor(value / 100)]} Hundred` : '', twoDigitWords(value % 100)].filter(Boolean).join(' ');
const nepaliWords = (value) => {
  if (value >= 10000000) return `${nepaliWords(Math.floor(value / 10000000))} Crore ${nepaliWords(value % 10000000)}`.trim();
  if (value >= 100000) return `${twoDigitWords(Math.floor(value / 100000))} Lakh ${nepaliWords(value % 100000)}`.trim();
  if (value >= 1000) return `${twoDigitWords(Math.floor(value / 1000))} Thousand ${nepaliWords(value % 1000)}`.trim();
  return threeDigitWords(value);
};
const rupeesInWords = (amount) => { const whole = Math.round(Math.abs(amount)); return `${whole ? nepaliWords(whole) : 'Zero'} Rupees Only`; };

// Prototype stand-in for ClankerClocker's tracked time: minutes worked on a working day, from a hash of the employee and date so every screen agrees.
// Today and later have no record yet. MISSING_RECORDS are working days with no tracked time, to show a failing Check. Production reads the attendance ledger.
const MISSING_RECORDS = { m7n3b6v1c9x4z2l: ['2026-11-24'] };
const MINUTE_OFFSETS = [-30, -75, -15, 60, 120, -20];
const hashOf = (text) => [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7);
const trackedMinutes = (employee, date, share = 1) => {
  if (isFreelancer(employee) || date >= todayKey() || !isEmployedOn(employee, date) || isDayOff(date, employee) || (MISSING_RECORDS[employee.id] || []).includes(date)) return null;
  const offset = MINUTE_OFFSETS[hashOf(`${employee.id}|${date}`) % 16] || 0;
  return Math.max(0, Math.round((payrollRules.workedHours * 60 + offset) * share));
};

// Leave shares per date in a month: approved dates split into paid and unpaid by the date-level allocation; pending dates are not counted for pay.
const leaveDayMap = (employee, key) => {
  const map = new Map();
  const add = (date, kind, share, leave) => {
    if (!date.startsWith(key)) return;
    const item = map.get(date) || { paid: 0, unpaid: 0, pending: 0, pendingIds: [] };
    item[kind] += share; if (kind === 'pending') item.pendingIds.push(leave.id);
    map.set(date, item);
  };
  leaves.filter((leave) => leave.employee === employee.name && leave.status !== 'Rejected' && dateList(leave).some((date) => date.startsWith(key))).forEach((leave) => {
    const share = leave.half ? 0.5 : 1;
    if (leave.status === 'Approved') payBreakdown(leave).forEach((item) => add(item.date, item.paid ? 'paid' : 'unpaid', share, leave));
    else dateList(leave).forEach((date) => add(date, 'pending', share, leave));
  });
  return map;
};
// Every calendar day of the month falls in exactly one bucket. Check = present + paid + unpaid + pending + days off + days not employed = days in the month.
// A half-day leave date is 0.5 leave and 0.5 present; overtime and tardiness on it are measured against half the worked hours.
const monthAttendance = (employee, key) => {
  const leaveDays = leaveDayMap(employee, key);
  const result = { present: 0, paid: 0, unpaid: 0, pending: 0, off: 0, notEmployed: 0, missing: 0, missingDates: [], upcoming: 0, workingDays: 0, overtimeMinutes: 0, shortMinutes: 0, pendingDates: [] };
  monthDays(key).forEach((date) => {
    if (!isDayOff(date, employee)) result.workingDays += 1;
    if (!isEmployedOn(employee, date)) { result.notEmployed += 1; return; }
    const leave = leaveDays.get(date);
    const leaveShare = leave ? Math.min(1, leave.paid + leave.unpaid + leave.pending) : 0;
    if (leave) {
      result.paid += leave.paid; result.unpaid += leave.unpaid; result.pending += leave.pending;
      if (leave.pending) result.pendingDates.push({ date, leaveIds: leave.pendingIds });
    }
    if (leaveShare >= 1) return;
    if (isDayOff(date, employee)) { result.off += 1; return; }
    const share = 1 - leaveShare;
    if (date >= todayKey()) { result.upcoming += share; return; }
    const minutes = trackedMinutes(employee, date, share);
    if (minutes === null) { result.missing += share; result.missingDates.push(date); return; }
    result.present += share;
    const standard = payrollRules.workedHours * 60 * share;
    result.overtimeMinutes += Math.max(0, minutes - standard);
    result.shortMinutes += Math.max(0, standard - minutes);
  });
  return result;
};

// ---------- Payroll: entries, payments and the monthly calculation ----------
const entryKey = (employeeId, key) => `${employeeId}|${key}`;
const blankEntry = () => ({ inputs: { allowance: 0, bonus: 0, incentives: 0, advance: 0, units: 0, remarks: '', overrides: {} }, snapshot: null, payments: [] });
const entryFor = (employeeId, key) => payroll[entryKey(employeeId, key)] || blankEntry();
const ensureEntry = (employeeId, key) => payroll[entryKey(employeeId, key)] || (payroll[entryKey(employeeId, key)] = blankEntry());
const paidTotal = (entry, beforeNumber = Infinity) => round2(entry.payments.filter((payment) => payment.n < beforeNumber).reduce((sum, payment) => sum + payment.amount, 0));
const payslipNumber = (employeeId, key, n) => `${employeeId}-PAY-${key}-${n}`;
const inPayrollMonth = (employee, key) => {
  const days = monthDays(key);
  const employed = employee.joinDate <= days[days.length - 1] && (!employee.terminatedDate || employee.terminatedDate >= days[0]);
  return employed && (employee.status !== 'Inactive' || entryFor(employee.id, key).payments.length > 0);
};
// The month's balance becomes Prev Month on the next payslip once the month has a payment (and is therefore frozen).
const carryFrom = (employee, key) => {
  const prevKey = shiftMonth(key, -1);
  const previous = payroll[entryKey(employee.id, prevKey)];
  if (!previous?.snapshot) return { amount: 0, prevKey, previous: null };
  return { amount: round2(Math.max(0, previous.snapshot.calc.grossPayment - paidTotal(previous))), prevKey, previous };
};
// Leave that was pending when last month was paid: dates now allocated unpaid, or rejected (the day was neither worked nor on approved leave),
// are deducted here at last month's daily rate. Dates still pending move on to this month's snapshot.
const leaveAdjustment = (employee, carry) => {
  const result = { days: 0, amount: 0, notes: [], stillPending: [] };
  const snapshot = carry.previous?.snapshot;
  if (!snapshot) return result;
  (snapshot.calc.pendingDates || []).forEach((item) => item.leaveIds.forEach((leaveId) => {
    const leave = leaves.find((entry) => entry.id === leaveId);
    if (!leave) return;
    const share = leave.half ? 0.5 : 1;
    const label = `${leave.type} on ${formatStoredDate(item.date)}`;
    if (leave.status === 'Pending') { result.stillPending.push({ date: item.date, leaveIds: [leaveId] }); result.notes.push(`${label} is still pending. It is checked again on the next payslip.`); return; }
    if (leave.status === 'Rejected') { result.days += share; result.notes.push(`${label} was rejected after the ${monthName(carry.prevKey)} payslip. The day was not worked, so it is deducted as unpaid.`); return; }
    const allocation = payBreakdown(leave).find((entry) => entry.date === item.date);
    if (allocation && !allocation.paid) { result.days += share; result.notes.push(`${label} was approved as unpaid after the ${monthName(carry.prevKey)} payslip (${allocation.reason}).`); }
  }));
  result.amount = round2(result.days * snapshot.calc.dailyRate);
  return result;
};
// ---------- Leave payouts (Sec. 49), paid and sent separately from the monthly payslip ----------
// Year end: General and Sick days above the caps on 31 December. Final: the whole General and Sick balance on the last day of employment
// (no year-end payout in the year an employee leaves). Days × basic daily rate (basic salary ÷ days in the month the payout falls due), less TDS.
const payoutId = (employeeId, kind, year) => `${employeeId}|${kind}|${year}`;
const payoutNumber = (item) => `${item.employeeId}-LEAVE-${item.kind === 'final' ? 'FINAL' : item.year}`;
const payoutAmounts = (salary, days, dueDate) => {
  const dailyRate = salary / monthDays(dueDate.slice(0, 7)).length;
  const amount = round2(days * dailyRate);
  const tds = Math.round(amount * payrollRules.tdsPercent / 100);
  const gross = Math.round(amount - tds);
  return { dailyRate, amount, tds, gross, words: rupeesInWords(gross) };
};
const livePayout = (employee, year) => {
  if (isFreelancer(employee) || employee.joinDate > `${year}-12-31`) return null;
  const final = Boolean(employee.terminatedDate && employee.terminatedDate.startsWith(String(year)));
  if (!final && employee.terminatedDate && employee.terminatedDate < `${year}-01-01`) return null;
  const until = final ? employee.terminatedDate : `${year + 1}-01-01`;
  const general = generalLedger(employee, generalCharges(employee.name), until);
  const sick = sickLedger(employee, usesFor(approvedOf(employee.name, 'Sick Leave')), until);
  const yearEnd = (account) => account.payouts.find((payout) => payout.year === year)?.days || 0;
  const days = final ? { general: Math.max(0, general.balance), sick: Math.max(0, sick.balance) } : { general: yearEnd(general), sick: yearEnd(sick) };
  const total = round2(days.general + days.sick);
  if (!final && !total) return null;
  const kind = final ? 'final' : 'year-end';
  const dueDate = final ? employee.terminatedDate : `${year}-12-31`;
  return { id: payoutId(employee.id, kind, year), employeeId: employee.id, kind, year, dueDate, general: round2(days.general), sick: round2(days.sick), days: total, ...payoutAmounts(employee.salary, total, dueDate) };
};
// A paid payout is frozen: its days, amounts and employee details come from the snapshot, never recomputed.
const payoutItems = (year) => {
  const live = employees.map((employee) => livePayout(employee, year)).filter(Boolean).filter((item) => !leavePayouts[item.id]);
  const paid = Object.values(leavePayouts).filter((record) => record.snapshot.year === year).map((record) => record.snapshot);
  return [...paid, ...live].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
};
const ATTENDANCE_FIELDS = [['present', 'Present days'], ['paid', 'Paid leave days'], ['unpaid', 'Unpaid leave days'], ['overtimeHours', 'Overtime (hrs)'], ['tardinessHours', 'Tardiness (hrs)']];
const overrideOf = (inputs, fieldName) => { const value = inputs.overrides?.[fieldName]; return value === undefined || value === null || value === '' ? null : Number(value); };
const calculatePayslip = (employee, key, inputs) => {
  const days = monthDays(key);
  const freelancer = isFreelancer(employee);
  const notes = [];
  const employedDays = days.filter((date) => isEmployedOn(employee, date)).length;
  const carry = carryFrom(employee, key);
  // A gap is flagged only after the employee's first paid month, so the first month in the system is not noisy.
  const paidBefore = Object.entries(payroll).some(([entryId, entry]) => entryId.startsWith(`${employee.id}|`) && entryId.split('|')[1] < carry.prevKey && entry.payments.length);
  if (carry.amount > 0) notes.push(`Prev Month: ${rupees(carry.amount)} still owed from the ${monthName(carry.prevKey)} payslip.`);
  else if (!carry.previous && paidBefore && inPayrollMonth(employee, carry.prevKey)) notes.push(`${monthName(carry.prevKey)} has no payment recorded, so nothing is carried from it. Pay it on its own month.`);
  const adjustment = freelancer ? { days: 0, amount: 0, notes: [], stillPending: [] } : leaveAdjustment(employee, carry);
  notes.push(...adjustment.notes);
  const calc = { month: key, freelancer, daysInMonth: days.length, employedDays, prevMonth: carry.amount, carriedFrom: carry.amount > 0 ? carry.prevKey : null, adjustmentDays: adjustment.days, adjustmentAmount: adjustment.amount };
  ['allowance', 'bonus', 'incentives', 'advance'].forEach((name) => { calc[name] = round2(Math.max(0, Number(inputs[name]) || 0)); });
  calc.remarks = String(inputs.remarks || '').trim();
  if (freelancer) {
    calc.units = Math.max(0, Number(inputs.units) || 0); calc.rate = employee.rate; calc.rateBasis = employee.rateBasis;
    calc.salary = round2(calc.units * calc.rate);
    calc.dailyRate = 0; calc.hourlyRate = 0; calc.check = true; calc.workingDays = days.filter((date) => !isDayOff(date, employee)).length;
    calc.used = { present: 0, paid: 0, unpaid: 0, overtimeHours: 0, tardinessHours: 0 }; calc.system = { ...calc.used };
    calc.pendingDates = [];
    if (!calc.units) notes.push(`Enter the ${calc.rateBasis === 'day' ? 'days' : 'hours'} worked this month.`);
  } else {
    const attendance = monthAttendance(employee, key);
    const shortHours = attendance.shortMinutes / 60;
    calc.system = { present: round2(attendance.present), paid: round2(attendance.paid), unpaid: round2(attendance.unpaid), overtimeHours: round2(attendance.overtimeMinutes / 60), tardinessHours: round2(Math.max(0, shortHours - payrollRules.tardinessGraceHours)) };
    calc.used = Object.fromEntries(ATTENDANCE_FIELDS.map(([name]) => [name, overrideOf(inputs, name) ?? calc.system[name]]));
    ATTENDANCE_FIELDS.forEach(([name, label]) => { if (overrideOf(inputs, name) !== null && overrideOf(inputs, name) !== calc.system[name]) notes.push(`${label} set by admin to ${calc.used[name]} (system: ${calc.system[name]}).`); });
    Object.assign(calc, { pending: attendance.pending, off: attendance.off, notEmployed: attendance.notEmployed, missing: attendance.missing, missingDates: attendance.missingDates, upcoming: attendance.upcoming, workingDays: attendance.workingDays });
    calc.checkTotal = round2(calc.used.present + calc.used.paid + calc.used.unpaid + attendance.pending + attendance.off + attendance.notEmployed);
    calc.check = Math.abs(calc.checkTotal - days.length) < 0.001;
    calc.pendingDates = [...attendance.pendingDates, ...adjustment.stillPending];
    if (shortHours > 0) notes.push(`Tardiness: ${round2(shortHours)} h short this month, minus the ${payrollRules.tardinessGraceHours} h monthly grace.`);
    if (attendance.pending) notes.push(`${attendance.pending} day${attendance.pending === 1 ? '' : 's'} of pending leave (${attendance.pendingDates.map((item) => formatStoredDate(item.date)).join(', ')}) are paid as normal for now. Once decided, any unpaid day is deducted on the next payslip.`);
    if (!calc.check) {
      if (attendance.missingDates.length) notes.push(`No tracked time and no leave on ${attendance.missingDates.map(formatStoredDate).join(', ')}. Record leave for it, or set the days by hand.`);
      if (attendance.upcoming) notes.push(`${attendance.upcoming} working day${attendance.upcoming === 1 ? ' is' : 's are'} still to come. The Check passes once the month is over.`);
      notes.push(`Check: ${calc.checkTotal} of ${days.length} days are accounted for.`);
    }
    calc.dailyRate = employee.salary / days.length;
    calc.hourlyRate = calc.dailyRate / paidHoursPerDay();
    calc.salary = round2(employee.salary * employedDays / days.length);
    if (employedDays < days.length) notes.push(employee.joinDate > days[0] ? `Joined ${formatStoredDate(employee.joinDate)}: salary for ${employedDays} of ${days.length} days.` : `Last day ${formatStoredDate(employee.terminatedDate)}: salary for ${employedDays} of ${days.length} days.`);
  }
  calc.overtimeAmount = round2(calc.used.overtimeHours * calc.hourlyRate * payrollRules.overtimeMultiplier);
  calc.unpaidAmount = round2(calc.used.unpaid * calc.dailyRate);
  calc.tardinessAmount = round2(calc.used.tardinessHours * calc.hourlyRate);
  if (!freelancer && employee.terminatedDate?.startsWith(key)) notes.push('Final payslip. The leave balance is paid separately on the Leave payouts screen.');
  calc.totalEarnings = round2(calc.salary + calc.prevMonth + calc.allowance + calc.bonus + calc.incentives + calc.overtimeAmount);
  calc.totalDeductions = round2(calc.unpaidAmount + calc.adjustmentAmount + calc.tardinessAmount + calc.advance);
  calc.netPay = round2(calc.totalEarnings - calc.totalDeductions);
  // Prev Month was already taxed on its own payslip, so it is left out of the TDS base.
  calc.tds = Math.round(Math.max(0, calc.netPay - calc.prevMonth) * payrollRules.tdsPercent / 100);
  calc.grossPayment = Math.round(calc.netPay - calc.tds);
  calc.grossPayWords = rupeesInWords(calc.grossPayment);
  if (calc.prevMonth > 0 && calc.tds) notes.push('TDS leaves out Prev Month, which was taxed on its own payslip.');
  if (calc.netPay < 0) notes.push('NET PAY is negative. Check the deductions before paying.');
  calc.notes = notes;
  return calc;
};
const entryState = (employee, key) => {
  const entry = entryFor(employee.id, key);
  const calc = entry.snapshot?.calc || calculatePayslip(employee, key, entry.inputs);
  const paid = paidTotal(entry);
  const balance = round2(calc.grossPayment - paid);
  const status = !entry.payments.length ? (calc.freelancer && !calc.units ? `Needs ${calc.rateBasis}s` : calc.check ? 'Ready' : 'Check failed') : balance > 0 ? 'Partly paid' : 'Paid';
  return { entry, calc, paid, balance, status, unsent: entry.payments.filter((payment) => !payment.sentAt).length };
};
// A month's balance can be paid only until the next month has carried it as Prev Month.
const carriedInto = (employeeId, key) => payroll[entryKey(employeeId, shiftMonth(key, 1))]?.snapshot?.calc.carriedFrom === key;

// ---------- Rendering ----------
const renderViewer = () => {
  // Freelancers take no leave; inactive and terminated staff no longer request it.
  field('viewer').innerHTML = employees.filter((employee) => employee.name === state.me || (!isFreelancer(employee) && ['Active', 'On notice'].includes(employee.status))).map((employee) => `<option value="${employee.name}" ${employee.name === state.me ? 'selected' : ''}>${employee.name}</option>`).join('');
  field('today-label').textContent = today().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ' ·');
};
const renderLeaveTypes = () => {
  const employee = meEmployee();
  const render = (leave) => `<button class="type" data-type="${leave.name}" type="button"><span><strong>${leave.name}</strong></span><span class="arrow">›</span></button>`;
  const available = leaveTypes.filter((leave) => !leave.gender || leave.gender === employee.gender);
  field('primary-leave-list').innerHTML = available.filter((leave) => leave.primary).map(render).join('');
  field('other-leave-list').innerHTML = available.filter((leave) => !leave.primary).map(render).join('');
};
const renderHomeActivity = () => {
  const items = dashboardEntries('user').sort((a, b) => String(b.from).localeCompare(String(a.from)));
  field('home-pending-list').innerHTML = items.length ? items.slice(0, 5).map((entry) => `<div class="row"><div><strong>${entry.type}</strong><br /><small>${storedRange(entry)} · ${entry.portion === 0.5 ? 'half day' : dayLabel(entry)}</small></div><span class="tag">${entry.status}</span></div>`).join('') : '<p class="muted">No leave activity yet.</p>';
};
const renderMyLeaves = () => {
  field('my-leaves-list').innerHTML = mine().length ? mine().map((leave) => `<button class="type" data-my-leave="${leave.id}" type="button"><span><strong>${leave.extension ? `${leave.type} extension` : leave.type}</strong><span>${storedRange(leave)} · ${dayLabel(leave)}</span></span><span class="tag">${leave.documentRejected ? 'New evidence needed' : leave.status}</span></button>`).join('') : '<p class="muted">No leaves yet.</p>';
  renderSubstituteLeaves();
};
const statusTagClass = (status) => ({ Active: 'paid', 'On notice': 'warn', Terminated: 'unpaid' })[status] || '';
const renderEmployees = () => {
  const filter = field('employee-status-filter');
  if (filter.options.length === 1) filter.insertAdjacentHTML('beforeend', EMPLOYEE_STATUSES.map((status) => `<option value="${status}">${status}</option>`).join(''));
  const list = employees.filter((employee) => !filter.value || employee.status === filter.value);
  field('employee-list').innerHTML = list.length ? list.map((employee) => `<button class="profile-link" data-employee="${employee.id}" type="button"><span class="row"><strong>${escapeHtml(employee.name)}</strong><span class="tag ${statusTagClass(employee.status)}">${employee.status}</span></span><small>${escapeHtml(employee.designation || 'No designation')} · ${employee.employmentType}${isFreelancer(employee) ? '' : ` · ${plural(leaves.filter((leave) => leave.employee === employee.name).length, 'leave request')}`}</small></button>`).join('') : '<p class="muted">No employees with this status.</p>';
};
const detailRow = (label, value) => `<div class="row"><span>${label}</span><strong>${escapeHtml(value || '—')}</strong></div>`;
const payRateText = (employee) => isFreelancer(employee) ? `${rupees(employee.rate)} per ${employee.rateBasis}` : `${rupees(employee.salary)} per month`;
const renderEmployeeDetails = (employee) => {
  field('profile-details').innerHTML = [
    ['Legal name', employee.legalName], ['ID', employee.id], ['Designation', employee.designation], ['Department', employee.department],
    ['Employment type', employee.employmentType], ['Status', employee.status], [isFreelancer(employee) ? 'Rate' : 'Basic salary', payRateText(employee)],
    ['Joining date', employee.joinDate && formatStoredDate(employee.joinDate) + ' ' + employee.joinDate.slice(0, 4)], ['Notice period date', employee.noticeDate && formatStoredDate(employee.noticeDate) + ' ' + employee.noticeDate.slice(0, 4)], ['Terminated date', employee.terminatedDate && formatStoredDate(employee.terminatedDate) + ' ' + employee.terminatedDate.slice(0, 4)],
    ['Company email', employee.companyEmail], ['Personal email (payslips)', employee.email], ['Phone', employee.phone],
    ['PAN', employee.pan], ['Bank', employee.bankName], ['Account number', employee.bankAccount], ['Bank branch', employee.bankBranch]
  ].map(([label, value]) => detailRow(label, value)).join('');
  const slips = Object.entries(payroll).filter(([id]) => id.startsWith(`${employee.id}|`)).flatMap(([id, entry]) => entry.payments.map((payment) => ({ key: id.split('|')[1], entry, payment }))).sort((a, b) => `${b.key}${pad2(b.payment.n)}`.localeCompare(`${a.key}${pad2(a.payment.n)}`));
  const payoutSlips = Object.values(leavePayouts).map((record) => record.snapshot).filter((item) => item.employeeId === employee.id).map((item) => `<div class="row"><span><strong>${payoutNumber(item)}</strong><small>Leave payout · ${item.kind === 'final' ? 'final settlement' : `year end ${item.year}`} · ${rupees(item.gross)} · paid ${formatStoredDate(item.payment.date)} · ${item.payment.sentAt ? `sent ${formatStoredDate(item.payment.sentAt)}` : 'not sent'}</small></span><button class="secondary download-leave-payout" data-payout="${item.id}" type="button">PDF</button></div>`);
  field('profile-payslips').innerHTML = slips.length || payoutSlips.length ? [...slips.map(({ key, payment }) => paymentRow(employee.id, key, payment)), ...payoutSlips].join('') : '<p class="muted">No payments recorded yet.</p>';
};
const paymentRow = (employeeId, key, payment) => `<div class="row"><span><strong>${payslipNumber(employeeId, key, payment.n)}</strong><small>${monthLabel(key)} · ${rupees(payment.amount)} · paid ${formatStoredDate(payment.date)} · ${payment.sentAt ? `sent ${formatStoredDate(payment.sentAt)}` : 'not sent'}</small></span><button class="secondary download-payslip" data-employee="${employeeId}" data-month="${key}" data-payment="${payment.n}" type="button">PDF</button></div>`;
const renderEmployeeProfile = (employeeId) => {
  const employee = employees.find((item) => item.id === employeeId);
  if (!employee) return;
  field('profile-name').textContent = employee.name;
  field('profile-name').dataset.employee = employee.id;
  field('profile-email').textContent = `${employee.email} · ${employee.gender}${employee.married ? ', married' : ''} · joined ${formatStoredDate(employee.joinDate)} ${employee.joinDate.slice(0, 4)} · ${employee.accrualHours} accrual hours`;
  renderEmployeeDetails(employee);
  const general = generalAccount(employee);
  const sick = sickAccount(employee);
  field('profile-balances').innerHTML = [['General', round(general.balance)], ['Sick', round(sick.balance)], ['Substitute', substituteAvailable(employee.name)]].map(([label, value]) => `<div class="balance"><b>${value}</b><span>${label} remaining</span></div>`).join('');
  const payoutYears = [...new Set([...settledPayouts(general), ...settledPayouts(sick)].map((payout) => payout.year))].sort();
  const payoutDays = (account, year) => round(account.payouts.find((payout) => payout.year === year)?.days || 0);
  field('profile-payouts').innerHTML = `${payoutYears.length ? payoutYears.map((year) => `<div class="row"><span>Year end ${year}</span><strong>${payoutDays(general, year)} General · ${payoutDays(sick, year)} Sick</strong></div>`).join('') : '<p class="muted">No balance has gone over its cap at a year end.</p>'}<div class="row"><span>If employment ended today</span><strong>${round(Math.max(0, general.balance))} General · ${round(Math.max(0, sick.balance))} Sick</strong></div>`;
  const entitlements = substituteEntitlements.filter((item) => item.employee === employee.name);
  field('profile-substitute').innerHTML = entitlements.length ? entitlements.map((item) => `<div class="row"><div><strong>Worked ${formatStoredDate(item.workedDate)}</strong><br /><small>${entitlementState(item)} · use by ${formatStoredDate(item.eligibleUntil)}${item.validationNote ? ` · ${item.validationNote}` : ''}</small></div>${item.validationStatus === 'Approved' && !item.used && !item.reserved && !expired(item) ? `<button class="secondary revoke-entitlement" data-entitlement="${item.id}" type="button">Revoke</button>` : ''}</div>`).join('') : '<p class="muted">No worked dates submitted.</p>';
  const employeeLeaves = leaves.filter((leave) => leave.employee === employee.name);
  field('profile-leaves').innerHTML = employeeLeaves.length ? employeeLeaves.map((leave) => `<div class="row"><div><strong>${leave.type}</strong><br /><small>${storedRange(leave)} · ${dayLabel(leave)} · ${leave.status}</small></div><span class="tag ${payClass(leave)}">${payTreatment(leave)}</span></div>`).join('') : '<p class="muted">No leave requests.</p>';
};
const renderRules = () => {
  field('rule-list').innerHTML = Object.entries(defaultRules).map(([type, base]) => {
    const values = rule(type);
    const slug = type.replaceAll(' ', '-');
    const inputs = Object.entries(base.edit).map(([key, label]) => `<label for="rule-${slug}-${key}">${label}</label><input id="rule-${slug}-${key}" class="rule-value" data-rule="${type}" data-key="${key}" type="number" min="0" step="1" value="${values[key]}">`).join('');
    const holidayLink = type === 'Public Leave' ? `<small>${plural(publicCount(calendarMonth.getFullYear()), 'public holiday')} added for ${calendarMonth.getFullYear()}.</small>` : '';
    const warning = type === 'Public Leave' && (Number(values.days) < 13 || Number(values.womenDays) < 14) ? '<small class="error">Below the Sec. 41(1) baseline of 13 days, or 14 for women. Check it matches the regulator\'s calendar.</small>' : '';
    return `<div class="rule-card"><strong>${type}<span class="tag kind">${base.kind}</span></strong><small>${base.note}</small>${inputs}${holidayLink}${warning}</div>`;
  }).join('');
};
const publicCount = (year, women = false) => holidays.filter((holiday) => holiday.kind === 'public' && occursIn(holiday, year) && (women || !holiday.womenOnly)).length;
const holidayYears = () => [...new Set([today().getFullYear(), calendarMonth.getFullYear(), today().getFullYear() + 1, ...holidays.map((holiday) => Number(holiday.date.slice(0, 4)))])].sort();
let holidayYear = today().getFullYear();
const renderHolidays = () => {
  field('holiday-year').innerHTML = holidayYears().map((year) => `<option value="${year}" ${year === holidayYear ? 'selected' : ''}>${year}</option>`).join('');
  const list = holidays.filter((holiday) => occursIn(holiday, holidayYear)).map((holiday) => ({ ...holiday, on: occursIn(holiday, holidayYear) })).sort((a, b) => a.on.localeCompare(b.on));
  const all = publicCount(holidayYear); const women = publicCount(holidayYear, true);
  const closures = list.filter((holiday) => holiday.kind === 'closure').length;
  const below = all < num('Public Leave', 'days') || women < num('Public Leave', 'womenDays');
  field('holiday-summary').innerHTML = `${plural(all, 'public holiday')}${women !== all ? ` (${women} for women)` : ''} · ${plural(closures, 'office closure day')}${below ? `<br /><span class="error">Below the Sec. 41(1) baseline of ${num('Public Leave', 'days')} days, or ${num('Public Leave', 'womenDays')} for women. Check it against the regulator's calendar.</span>` : ''}`;
  field('holiday-list').innerHTML = list.length ? list.map((holiday) => `<div class="row"><div><strong>${formatStoredDate(holiday.on)} · ${WEEKDAYS[storedDate(holiday.on).getDay()].slice(0, 3)}</strong><br /><small>${holiday.name}${holiday.recurring ? ' · every year' : ''}${holiday.womenOnly ? ' · women only' : ''}${isWeeklyOff(holiday.on) ? ' · falls on Saturday' : ''}</small></div><span class="tag">${holiday.statutory ? 'Statutory' : holiday.kind === 'closure' ? 'Office closure' : 'Public'}</span>${holiday.statutory ? '' : `<button class="secondary remove-holiday" data-holiday="${holiday.id}" type="button">Remove</button>`}</div>`).join('') : '<p class="muted">No holidays added for this year.</p>';
};
const openHolidayForm = () => {
  field('holiday-kind').value = 'public'; field('holiday-from').value = ''; field('holiday-days').value = '1'; field('holiday-name').value = ''; field('holiday-women').checked = false; field('holiday-recurring').checked = false;
  setHidden('holiday-women-field', false); setHidden('holiday-error', true);
  renderHolidays(); show('holidays');
};
const addHolidays = () => {
  const kind = field('holiday-kind').value; const from = field('holiday-from').value; const days = Math.floor(Number(field('holiday-days').value) || 0); const name = field('holiday-name').value.trim();
  const womenOnly = kind === 'public' && field('holiday-women').checked;
  const recurring = field('holiday-recurring').checked;
  const error = (message) => { field('holiday-error').textContent = message; setHidden('holiday-error', false); };
  if (!from || days < 1) { error('Choose a start date and number of days.'); return; }
  if (!name) { error('Add a name for this day off.'); return; }
  const dates = Array.from({ length: days }, (_, index) => addDays(from, index));
  // A recurring day also clashes with a one-off holiday on the same date in a later year.
  const taken = dates.find((date) => holidaysOn(date, null).length || (recurring && holidays.some((holiday) => holiday.date > date && holiday.date.slice(4) === date.slice(4))));
  if (taken) { error(holidaysOn(taken, null).some((holiday) => holiday.statutory) ? `${formatStoredDate(taken)} is already a statutory holiday.` : `${formatStoredDate(taken)} is already a holiday or office closure${recurring ? ' in this or a later year' : ''}. Remove it first to change it.`); return; }
  // A public holiday on a Saturday is still recorded: it is part of the regulator's calendar and counts toward the Sec. 41 baseline.
  // A one-off closure on a Saturday changes nothing; a recurring one is kept, because the date falls on other weekdays in later years.
  const added = kind === 'closure' && !recurring ? dates.filter((date) => !isWeeklyOff(date)) : dates;
  if (!added.length) { error('Saturdays are already the weekly day off.'); return; }
  added.forEach((date) => holidays.push({ id: `hol-${date}`, date, name, kind, ...(recurring ? { recurring: true } : {}), ...(womenOnly ? { womenOnly: true } : {}) }));
  holidayYear = Number(from.slice(0, 4));
  saveAndRender(); openHolidayForm();
  field('holiday-summary').insertAdjacentHTML('afterbegin', `<span class="success">Added ${plural(added.length, 'day')}${recurring ? ', every year' : ''}${added.length < dates.length ? ' (Saturdays skipped)' : ''}: ${name}.</span><br />`);
};
const adminReviewItems = () => {
  const leaveItems = leaves.filter((request) => request.status === 'Pending').map((request) => ({ id: request.id, kind: 'leave', title: `${request.employee} · ${request.extension ? `${request.type} extension` : request.type}`, detail: `${storedRange(request)} · ${dayLabel(request)} · ${payTreatment(request)}${request.documentRejected ? ' · awaiting new evidence' : ''}` }));
  const workedItems = substituteWorkedSubmissions.filter((submission) => submission.status === 'Pending').map((submission) => ({ id: submission.id, kind: 'worked-submission', title: `${submission.employee} · Substitute worked dates`, detail: `${plural(submission.entries.filter((entry) => entry.status === 'Pending').length, 'worked date')} to validate` }));
  const substituteItems = substituteRequests.flatMap((request) => request.entries.filter((entry) => entry.status === 'Pending').map((entry) => ({ id: entry.id, kind: 'substitute-entry', requestId: request.id, title: `${request.employee} · Substitute Leave`, detail: `${formatStoredDate(entry.substituteDate)} · ${entry.portion === 0.5 ? 'half day' : 'full day'} · worked ${formatStoredDate(entry.workedDate)}` })));
  return [...leaveItems, ...workedItems, ...substituteItems];
};
const renderAdminRequests = () => {
  const items = adminReviewItems();
  field('pending-list').innerHTML = items.length ? items.map((item) => `<div class="row"><div><strong>${item.title}</strong><br /><small>${item.detail}</small></div><button class="secondary review-request" data-request="${item.id}" data-kind="${item.kind}" data-substitute-request="${item.requestId || ''}" type="button">Review</button></div>`).join('') : '<p class="muted">No pending requests.</p>';
};
const renderSubstituteLeaves = () => {
  const submissions = substituteWorkedSubmissions.filter((submission) => submission.employee === state.me).map((submission) => `<button class="type" data-substitute-detail="worked-${submission.id}" type="button"><span><strong>Worked dates submitted</strong><span>${plural(submission.entries.length, 'date')} · ${submission.status}</span></span><span class="tag">${submission.status}</span></button>`);
  const requests = substituteRequests.filter((request) => request.employee === state.me).map((request) => `<button class="type" data-substitute-detail="request-${request.id}" type="button"><span><strong>Substitute leave request</strong><span>${request.entries.filter((entry) => entry.status === 'Approved').length}/${request.entries.length} dates approved</span></span><span class="tag">${request.status}</span></button>`);
  const available = substituteAvailable(state.me);
  field('substitute-leave-list').innerHTML = [...submissions, ...requests, available ? `<p class="muted">${available} approved substitute day${available === 1 ? '' : 's'} available.</p>` : ''].join('') || '<p class="muted">No substitute leave requests yet.</p>';
};
const renderSubstituteDetail = (key) => {
  const kind = key.slice(0, key.indexOf('-')); const id = key.slice(key.indexOf('-') + 1);
  if (kind === 'worked') {
    const submission = substituteWorkedSubmissions.find((item) => item.id === id);
    if (!submission) return;
    field('substitute-detail-title').textContent = 'Worked dates validation';
    field('substitute-detail-list').innerHTML = `<p class="muted">Your note: ${submission.notes}</p>${submission.entries.map((entry) => { const entitlement = substituteEntitlements.find((item) => item.submissionEntryId === entry.id); return `<div class="row"><div><strong>Worked ${formatStoredDate(entry.workedDate)}</strong><br /><small>${entitlement && entry.status === 'Approved' ? `${entitlementState(entitlement)} · use by ${formatStoredDate(entitlement.eligibleUntil)}` : entry.status}${entry.note ? ` · ${entry.note}` : ''}</small></div><span class="tag">${entry.status}</span></div>`; }).join('')}`;
    return;
  }
  const request = substituteRequests.find((item) => item.id === id);
  if (!request) return;
  field('substitute-detail-title').textContent = 'Substitute leave request';
  field('substitute-detail-list').innerHTML = `<p class="muted">Notes: ${request.notes || 'None'}</p>${request.entries.map((entry) => `<div class="row"><div><strong>Leave ${formatStoredDate(entry.substituteDate)}${entry.portion === 0.5 ? ' (half day)' : ''}</strong><br /><small>Worked ${formatStoredDate(entry.workedDate)} · ${entry.status}${entry.decisionNote ? ` · ${entry.decisionNote}` : ''}</small></div><span class="tag">${entry.status}</span></div>`).join('')}`;
};
const renderWorkedDates = () => {
  field('worked-date-list').innerHTML = state.workedDates.map((date, index) => `<div class="row"><div><label for="worked-date-${index}">Worked date ${index + 1}</label><input id="worked-date-${index}" class="worked-date" data-index="${index}" type="date" value="${date}" min="${inputDate(daysFromToday(-num('Substitute Leave', 'windowDays')))}" max="${todayKey()}" /><small class="worked-date-label">${date ? dayOffLabel(date, meEmployee()) || 'Working day' : ''}</small></div>${state.workedDates.length > 1 ? `<button class="secondary remove-worked-date" data-index="${index}" type="button">Remove</button>` : ''}</div>`).join('');
};
const renderEducationDays = () => {
  field('education-day-list').innerHTML = state.educationDays.map((entry, index) => `<div class="education-day"><label for="education-date-${index}">Exam day ${index + 1}</label><input id="education-date-${index}" class="education-date" data-index="${index}" type="date" value="${entry.date}" min="${todayKey()}" /><label for="education-exam-${index}">What exam is this?</label><input id="education-exam-${index}" class="education-exam" data-index="${index}" type="text" value="${entry.note}" placeholder="e.g. Labour Law final exam" />${state.educationDays.length > 1 ? `<button class="secondary remove-education-day" data-index="${index}" type="button">Remove</button>` : ''}</div>`).join('');
};
const renderAvailableSubstituteDates = () => {
  const available = substituteEntitlements.filter(usable);
  field('available-substitute-list').innerHTML = available.length ? available.map((item) => { const earliest = addDays(item.workedDate, 1); const suggested = nextWorkingDay(earliest > todayKey() ? earliest : todayKey(), meEmployee()); return `<div class="substitute-row"><label class="check"><input class="substitute-selection" data-entitlement="${item.id}" type="checkbox" />Worked ${formatStoredDate(item.workedDate)} · use by ${formatStoredDate(item.eligibleUntil)}</label><div class="date-grid"><input class="substitute-date" data-entitlement="${item.id}" type="date" value="${suggested <= item.eligibleUntil ? suggested : item.eligibleUntil}" min="${earliest}" max="${item.eligibleUntil}" aria-label="Substitute leave date" /><select class="portion" data-entitlement="${item.id}" aria-label="Full or half day">${remainingOf(item) >= 1 ? '<option value="1">Full day</option>' : ''}<option value="0.5">Half day</option></select></div></div>`; }).join('') : '<p class="muted">No approved substitute days are available yet.</p>';
};
const setSubstituteStage = (stage) => {
  state.type = 'Substitute Leave'; state.extension = false; state.substituteStage = stage;
  field('selected-type').textContent = stage === 'worked' ? 'Submit worked dates' : 'Substitute Leave';
  setHidden('substitute-fields', false); setHidden('standard-date-fields', true); setHidden('date-total', true);
  setHidden('delivery-field', true); setHidden('mourning-field', true); setHidden('document-field', true);
  setHidden('reason-label', false); setHidden('reason', false);
  field('reason-label').textContent = stage === 'worked' ? 'Note for your employer (what work, which project)' : 'Notes (optional)';
  field('reason').value = '';
  setHidden('add-worked-date', stage !== 'worked'); setHidden('worked-date-list', stage !== 'worked'); setHidden('available-substitute-list', stage !== 'request');
  field('substitute-instruction').textContent = stage === 'worked' ? 'Add the Saturdays, public holidays or office closure days you worked. Your employer checks each date separately.' : 'Choose approved worked dates and a leave date for each one.';
  if (stage === 'worked') { state.workedDates = [latestDayOff(meEmployee())]; renderWorkedDates(); }
  else renderAvailableSubstituteDates();
  show('dates');
};
// Worked time (paid break excluded) and its difference from the standard worked hours, from the same tracked time the payroll uses.
const attendanceFor = (date) => {
  const employee = meEmployee(); const key = inputDate(date);
  if (!employee) return '';
  const minutes = trackedMinutes(employee, key);
  if (minutes === null) return key < todayKey() && isEmployedOn(employee, key) && !isFreelancer(employee) ? 'No record' : '';
  const difference = minutes - payrollRules.workedHours * 60;
  return `${hm(minutes)}${difference < 0 ? ` · ${hm(-difference)} short` : difference > 0 ? ` · +${hm(difference)} OT` : ''}`;
};
const renderCalendar = (role) => {
  const grid = field(role === 'admin' ? 'admin-calendar-grid' : 'home-calendar-grid');
  const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const count = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const entries = dashboardEntries(role);
  let cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => `<div class="weekday">${day}</div>`).join('');
  for (let i = 0; i < first.getDay(); i += 1) cells += '<div class="day empty"></div>';
  for (let day = 1; day <= count; day += 1) {
    const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    const key = inputDate(date);
    const viewer = role === 'admin' ? null : meEmployee();
    const dayHolidays = holidaysOn(key, viewer);
    const offLabel = dayOffLabel(key, viewer);
    const offClass = !dayHolidays.length ? '' : dayHolidays.some((holiday) => holiday.kind === 'public') ? 'holiday' : 'closure';
    // Admins see holidays and closures as calendar items; Saturdays are not repeated on every admin week.
    const off = !offLabel ? '' : role === 'admin' ? (offClass ? `<span class="calendar-event ${offClass}" title="${offLabel}">${offLabel}</span>` : '') : `<small class="${offClass}" title="${offLabel}">${offLabel}</small>`;
    const events = entries.filter((entry) => (entry.dates || countsWorkingDays(entry.type) ? dateList(entry).includes(key) : key >= entry.from && key <= entry.to)).map((entry) => `<span class="calendar-event ${entry.status.toLowerCase()}" title="${entry.employee} · ${entry.type} · ${entry.status}">${entry.half ? '½ ' : ''}${role === 'admin' ? `${entry.employee} · ${entry.type} · ${payTreatment(entry)}` : entry.status}</span>`).join('');
    cells += `<div class="day${offLabel ? ' off' : ''}"><strong>${day}</strong>${off}${events || (role === 'admin' || offLabel ? '' : `<small>${attendanceFor(date)}</small>`)}</div>`;
  }
  grid.innerHTML = cells;
  document.querySelectorAll(`[data-screen="${role === 'admin' ? 'admin' : 'home'}"] .calendar-title`).forEach((title) => { title.textContent = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); });
  if (role === 'admin') field('admin-calendar-requests').innerHTML = entries.map((entry) => `<div class="row"><div><strong>${entry.employee} · ${entry.type}</strong><br /><small>${storedRange(entry)} · ${payTreatment(entry)}${paySummary(entry) ? ` · ${paySummary(entry)}` : ''}</small></div><span class="tag ${payClass(entry)}">${entry.status}</span></div>`).join('');
};
const renderAll = () => { expireUnreviewedWorkedDates(); renderViewer(); renderLeaveTypes(); renderAdminRequests(); renderMyLeaves(); renderHomeActivity(); renderEmployees(); renderCalendar('user'); renderCalendar('admin'); };
const saveAndRender = () => { persist(); renderAll(); };

// ---------- Payroll screens ----------
// The default month is last month: the one usually being paid.
const payrollView = { month: shiftMonth(monthKeyOf(today()), -1), employeeId: null };
const PAYROLL_STATUS_CLASS = { Ready: '', 'Check failed': 'unpaid', 'Needs hours': 'unpaid', 'Needs days': 'unpaid', 'Partly paid': 'warn', Paid: 'paid' };
const renderPayroll = () => {
  const key = payrollView.month;
  field('payroll-month-title').textContent = monthLabel(key);
  const people = employees.filter((employee) => inPayrollMonth(employee, key)).map((employee) => ({ employee, ...entryState(employee, key) }));
  const slips = people.reduce((sum, person) => sum + person.entry.payments.length, 0);
  const unsent = people.reduce((sum, person) => sum + person.unsent, 0);
  field('payroll-summary').innerHTML = [[people.length, 'Employees'], [rupees(people.reduce((sum, person) => sum + person.calc.grossPayment, 0)), 'Gross payment due'], [rupees(people.reduce((sum, person) => sum + person.paid, 0)), 'Paid'], [`${slips - unsent} of ${slips}`, 'Payslips sent']].map(([value, label]) => `<div class="balance"><b>${value}</b><span>${label}</span></div>`).join('');
  // Leave payouts falling due this month, shown next to the payslips but paid on the Leave payouts screen.
  const payouts = payoutItems(Number(key.slice(0, 4))).filter((item) => item.dueDate.startsWith(key));
  const payoutsPaid = payouts.filter((item) => item.payment);
  field('payroll-payout-summary').innerHTML = payouts.length ? `<div class="row"><span><strong>Leave payouts due this month</strong><small>${payouts.map((item) => `${escapeHtml(employeeOfPayout(item)?.name || '')} (${item.kind === 'final' ? 'final' : 'year end'})`).join(', ')} · ${payoutsPaid.length} of ${payouts.length} paid</small></span><strong>${rupees(payouts.reduce((sum, item) => sum + item.gross, 0))}</strong></div><div class="row"><span>Payslips and leave payouts together</span><strong>${rupees(people.reduce((sum, person) => sum + person.calc.grossPayment, 0) + payouts.reduce((sum, item) => sum + item.gross, 0))}</strong></div><button class="secondary" id="payroll-open-payouts" type="button">Open leave payouts</button>` : '';
  setHidden('payroll-payout-card', !payouts.length);
  field('payroll-list').innerHTML = people.length ? people.map(({ employee, calc, paid, balance, status, unsent: notSent }) => `<button class="type" data-payroll-employee="${employee.id}" type="button"><span><strong>${escapeHtml(employee.name)}</strong><span>${employee.employmentType} · ${rupees(calc.grossPayment)}${paid ? ` · balance ${rupees(Math.max(0, balance))}` : ''}${notSent ? ` · ${notSent} not sent` : ''}</span></span><span class="tag ${PAYROLL_STATUS_CLASS[status]}">${status}</span></button>`).join('') : '<p class="muted">Nobody was employed this month.</p>';
  field('payroll-rule-list').innerHTML = Object.entries(PAYROLL_RULE_LABELS).map(([name, label]) => `<label for="payroll-rule-${name}">${label}</label><input id="payroll-rule-${name}" class="payroll-rule" data-key="${name}" type="number" min="0" step="${name === 'workedHours' || name === 'tardinessGraceHours' ? '0.5' : '0.1'}" value="${payrollRules[name]}" />`).join('');
};
const currentPayrollEmployee = () => employees.find((employee) => employee.id === payrollView.employeeId);
const openPayrollEntry = (employeeId) => {
  payrollView.employeeId = employeeId;
  renderPayrollEntry();
  field('payment-amount').value = ''; field('payment-date').value = todayKey(); setHidden('payment-error', true); setHidden('payroll-flash', true);
  show('payroll-entry');
};
const renderPayrollEntry = () => {
  const employee = currentPayrollEmployee(); const key = payrollView.month;
  if (!employee) return;
  const entry = entryFor(employee.id, key);
  const locked = Boolean(entry.snapshot);
  const inputs = locked ? entry.snapshot.inputs : entry.inputs;
  const shown = locked ? entry.snapshot.employee : employee;
  const freelancer = isFreelancer(shown);
  field('payroll-entry-month').textContent = `Payroll · ${monthLabel(key)}`;
  field('payroll-entry-name').textContent = shown.name;
  field('payroll-entry-meta').textContent = `${shown.legalName} · ${shown.employmentType} · ${shown.designation || 'No designation'} · ${payRateText(shown)}`;
  field('payroll-lock').textContent = locked ? `Frozen on ${formatStoredDate(entry.snapshot.lockedAt)} ${entry.snapshot.lockedAt.slice(0, 4)}, when the first payment was recorded. Later changes to attendance, salary or rules do not change it. Corrections go on the next payslip.` : '';
  setHidden('payroll-lock', !locked);
  setHidden('payroll-attendance-card', freelancer); setHidden('payroll-freelance-card', !freelancer);
  field('payroll-units-label').textContent = `${shown.rateBasis === 'day' ? 'Days' : 'Hours'} worked`;
  document.querySelectorAll('.payroll-input').forEach((input) => { const value = inputs[input.dataset.input]; input.value = input.dataset.input === 'remarks' ? value || '' : value ? String(value) : ''; input.disabled = locked; });
  field('payroll-attendance').innerHTML = '';
  renderPayrollCalc();
};
const calcRow = (label, value, detail = '', total = false) => `<div class="row${total ? ' total' : ''}"><span>${label}${detail ? `<small>${detail}</small>` : ''}</span><strong>${value}</strong></div>`;
const renderPayrollCalc = () => {
  const employee = currentPayrollEmployee(); const key = payrollView.month;
  const entry = entryFor(employee.id, key);
  const locked = Boolean(entry.snapshot);
  const shown = locked ? entry.snapshot.employee : employee;
  const inputs = locked ? entry.snapshot.inputs : entry.inputs;
  const rules = locked ? entry.snapshot.rules : { ...payrollRules, paidHours: paidHoursPerDay() };
  const c = locked ? entry.snapshot.calc : calculatePayslip(employee, key, entry.inputs);
  // The attendance table is built once per entry (renderPayrollEntry), so typing in an override keeps its focus.
  if (!c.freelancer && !field('payroll-attendance').children.length) field('payroll-attendance').innerHTML = ATTENDANCE_FIELDS.map(([name, label]) => `<tr><td>${label}</td><td>${c.system[name]}</td><td><input class="payroll-override" data-field="${name}" type="number" min="0" step="${name.endsWith('Hours') ? '0.25' : '0.5'}" placeholder="${c.system[name]}" value="${overrideOf(inputs, name) ?? ''}" aria-label="${label} used" ${locked ? 'disabled' : ''} /></td></tr>`).join('');
  if (!c.freelancer) field('payroll-check').innerHTML = `<span class="tag ${c.check ? 'paid' : 'unpaid'}">Check ${c.check ? 'Y' : 'N'}</span> ${c.workingDays} working days · ${c.off} days off · ${c.pending} pending leave · ${c.notEmployed} not employed${c.missing ? ` · ${c.missing} no record` : ''}${c.upcoming ? ` · ${c.upcoming} still to come` : ''}`;
  else field('payroll-rate').textContent = `${rupees(c.rate)} per ${c.rateBasis}. Freelancers have no overtime, tardiness or leave.`;
  field('payroll-calc').innerHTML = [
    '<div class="section-label">Earnings</div>',
    calcRow('Salary', rupees(c.salary), c.freelancer ? `${c.units} ${c.rateBasis}s × ${rupees(c.rate)}` : c.employedDays < c.daysInMonth ? `${rupees(shown.salary)} × ${c.employedDays} ÷ ${c.daysInMonth} days employed` : ''),
    c.prevMonth ? calcRow('Prev Month', rupees(c.prevMonth), `Not paid on the ${monthName(c.carriedFrom)} payslip`) : '',
    calcRow('Allowance', rupees(c.allowance)), calcRow('Bonus', rupees(c.bonus)), calcRow('Incentives', rupees(c.incentives)),
    c.freelancer ? '' : calcRow('Overtime', rupees(c.overtimeAmount), `${c.used.overtimeHours} h × hourly rate × ${rules.overtimeMultiplier}`),
    calcRow('Total earnings', rupees(c.totalEarnings), '', true),
    '<div class="section-label">Deductions</div>',
    c.freelancer ? '' : calcRow('Unpaid leaves', rupees(c.unpaidAmount), `${c.used.unpaid} days × daily rate`),
    c.adjustmentAmount ? calcRow('Leave adjustment', rupees(c.adjustmentAmount), `${c.adjustmentDays} days from ${monthName(c.carriedFrom || shiftMonth(key, -1))} at its daily rate`) : '',
    c.freelancer ? '' : calcRow('Tardiness', rupees(c.tardinessAmount), `${c.used.tardinessHours} h × hourly rate`),
    calcRow('Advance', rupees(c.advance)),
    calcRow('Total deductions', rupees(c.totalDeductions), '', true),
    '<div class="section-label">Payment</div>',
    calcRow('NET PAY', rupees(c.netPay), 'Total earnings − total deductions', true),
    calcRow('TDS', rupees(c.tds), `${rules.tdsPercent}% of NET PAY${c.prevMonth ? ' excluding Prev Month' : ''}, to the nearest rupee`),
    calcRow('Gross Payment', rupees(c.grossPayment), c.grossPayWords, true)
  ].join('');
  field('payroll-notes').innerHTML = c.notes.length ? c.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('') : '<li>Nothing to flag.</li>';
  const paid = paidTotal(entry); const balance = round2(c.grossPayment - paid);
  const carried = carriedInto(employee.id, key);
  field('payroll-send-note').textContent = `In the app, each payslip is emailed as a PDF to ${shown.email}. In this prototype the PDF button downloads it and marks it sent.`;
  field('payroll-payments').innerHTML = `${entry.payments.map((payment) => paymentRow(employee.id, key, payment)).join('')}${calcRow('Paid so far', `${rupees(paid)} of ${rupees(c.grossPayment)}`, balance > 0 ? (carried ? `Balance ${rupees(balance)} carried to ${monthName(shiftMonth(key, 1))} as Prev Month` : `Balance ${rupees(balance)}. If it is not paid here, it becomes ${monthName(shiftMonth(key, 1))}'s Prev Month.`) : 'Fully paid')}`;
  setHidden('payroll-pay-form', balance <= 0 || carried);
  field('payment-amount').placeholder = String(Math.max(0, balance));
};
const recordPayment = () => {
  const employee = currentPayrollEmployee(); const key = payrollView.month;
  const entry = ensureEntry(employee.id, key);
  const calc = entry.snapshot?.calc || calculatePayslip(employee, key, entry.inputs);
  const balance = round2(calc.grossPayment - paidTotal(entry));
  const amount = field('payment-amount').value === '' ? balance : round2(Number(field('payment-amount').value));
  const date = field('payment-date').value;
  const error = (message) => { field('payment-error').textContent = message; setHidden('payment-error', false); };
  // The same checks the payroll sheet ran before sending a payslip.
  if (!calc.check) { error('The attendance Check failed. Fix the days in the Attendance card first.'); return; }
  if (calc.netPay < 0) { error('NET PAY cannot be negative.'); return; }
  if (!employee.legalName) { error('Add the legal name to the employee profile first.'); return; }
  if (!isValidEmail(employee.email)) { error('Add a valid personal email to the employee profile first.'); return; }
  if (!date) { error('Choose the payment date.'); return; }
  if (!(amount > 0) || amount > balance) { error(`Enter an amount between Rs. 0.01 and ${rupees(balance)}.`); return; }
  if (carriedInto(employee.id, key)) { error(`This balance is already carried to ${monthName(shiftMonth(key, 1))}.`); return; }
  if (!entry.snapshot) entry.snapshot = { lockedAt: todayKey(), month: key, employee: JSON.parse(JSON.stringify(employee)), rules: { ...payrollRules, paidHours: paidHoursPerDay() }, inputs: JSON.parse(JSON.stringify(entry.inputs)), calc };
  const n = entry.payments.length + 1;
  entry.payments.push({ n, amount, date, sentAt: null });
  persist();
  field('payment-amount').value = ''; setHidden('payment-error', true);
  renderPayrollEntry();
  field('payroll-flash').textContent = `Payment ${payslipNumber(employee.id, key, n)} recorded: ${rupees(amount)}. Download the PDF to send it.`; setHidden('payroll-flash', false);
  field('payroll-entry-name').closest('.screen').scrollTop = 0;
};

// Shared by the payslip and the leave payout slip.
const DOCUMENT_STYLE = `
    @page { size: A4; margin: 16mm; } body { margin: 0; color: #111; font: 10.5pt/1.45 Inter, Arial, sans-serif; }
    h1 { margin: 0; font-size: 20pt; } .muted { color: #555; } header { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 10px; border-bottom: 2px solid #111; }
    .grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px 20px; margin: 14px 0; } .grid span { display: block; color: #555; font-size: 8.5pt; }
    h2 { margin: 16px 0 6px; font-size: 11pt; } .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    table { width: 100%; border-collapse: collapse; } td { padding: 5px 0; border-bottom: 1px solid #ddd; } td.num { text-align: right; } tr.total td { border-top: 2px solid #111; border-bottom: 0; font-weight: 700; }
    .pay { margin-top: 16px; padding: 10px 12px; border: 1.5px solid #111; } .pay table td { border-bottom: 0; padding: 3px 0; } .words { margin-top: 6px; font-style: italic; }
`;
const docLine = (label, value) => `<tr><td>${label}</td><td class="num">${rupees(value)}</td></tr>`;
const docInfo = (label, value) => `<div><span>${label}</span><b>${escapeHtml(value)}</b></div>`;
const docDate = (value) => value ? storedDate(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
// The payslip PDF follows the fields of the existing payslip template. It is printed from a hidden frame: choose "Save as PDF".
const payslipDocument = (entry, payment) => {
  const { employee: e, calc: c, month: key } = entry.snapshot;
  const number = payslipNumber(e.id, key, payment.n);
  const before = paidTotal(entry, payment.n);
  const after = round2(c.grossPayment - before - payment.amount);
  const line = docLine; const info = docInfo; const date = docDate;
  const earnings = [line('Salary', c.salary), c.prevMonth ? line('Prev Month', c.prevMonth) : '', line('Allowance', c.allowance), c.freelancer ? '' : line('Overtime', c.overtimeAmount), line('Bonus', c.bonus), line('Incentives', c.incentives)].join('');
  const deductions = [c.freelancer ? '' : line('Unpaid leaves', c.unpaidAmount), c.adjustmentAmount ? line('Leave adjustment', c.adjustmentAmount) : '', c.freelancer ? '' : line('Tardiness', c.tardinessAmount), line('Advance', c.advance)].join('');
  const attendance = c.freelancer ? [info(c.rateBasis === 'day' ? 'Days worked' : 'Hours worked', String(c.units)), info('Rate', `${rupees(c.rate)} per ${c.rateBasis}`)] : [info('Working days', String(c.workingDays)), info('Present days', String(c.used.present)), info('Paid leaves', String(c.used.paid)), info('Unpaid leaves', String(c.used.unpaid)), info('Tardiness (hrs)', String(c.used.tardinessHours)), info('Overtime (hrs)', String(c.used.overtimeHours))];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${number}</title><style>${DOCUMENT_STYLE}</style></head><body>
    <header><div><h1>Payslip</h1><div class="muted">${number}</div></div><div style="text-align:right"><b>${monthLabel(key)}</b><div class="muted">Paid ${date(payment.date)}</div></div></header>
    <div class="grid">${[info('Employee name', e.legalName), info('Employee ID', e.id), info('PAN', e.pan), info('Designation', e.designation), info('Department', e.department), info('Employment type', e.employmentType), info('Joining date', date(e.joinDate))].join('')}</div>
    <h2>Attendance</h2><div class="grid">${attendance.join('')}</div>
    <div class="cols"><div><h2>Earnings</h2><table>${earnings}<tr class="total"><td>Total earnings</td><td class="num">${rupees(c.totalEarnings)}</td></tr></table></div>
    <div><h2>Deductions</h2><table>${deductions}<tr class="total"><td>Total deductions</td><td class="num">${rupees(c.totalDeductions)}</td></tr></table></div></div>
    <div class="pay"><table>${line('NET PAY', c.netPay)}${line('TDS', c.tds)}<tr class="total"><td>Gross pay</td><td class="num">${rupees(c.grossPayment)}</td></tr></table><div class="words">${c.grossPayWords}</div></div>
    ${entry.payments.length > 1 || after > 0 ? `<div class="pay"><table>${before ? line('Paid on earlier payslips', before) : ''}${line('Paid with this payslip', payment.amount)}${line(after > 0 ? `Balance, carried to ${monthName(shiftMonth(key, 1))}` : 'Balance', Math.max(0, after))}</table></div>` : ''}
    ${c.remarks ? `<h2>Remarks</h2><p>${escapeHtml(c.remarks)}</p>` : ''}
  </body></html>`;
};
const printDocument = (html) => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  frame.srcdoc = html;
  frame.addEventListener('load', () => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); });
  document.body.appendChild(frame);
};

// ---------- Leave payout screens ----------
const payoutView = { year: today().getFullYear(), id: null };
const payoutKindLabel = (item) => item.kind === 'final' ? `Final settlement · last day ${formatStoredDate(item.dueDate)}` : `Year end ${item.year}`;
const payoutStatus = (item) => {
  if (item.payment) return item.payment.sentAt ? ['Sent', 'paid'] : ['Paid · not sent', 'warn'];
  if (!item.gross) return ['Nothing to pay', ''];
  return item.dueDate > todayKey() ? [`Due ${formatStoredDate(item.dueDate)}`, ''] : ['Ready', 'unpaid'];
};
const employeeOfPayout = (item) => item.employee || employees.find((employee) => employee.id === item.employeeId);
const renderLeavePayouts = () => {
  const items = payoutItems(payoutView.year);
  field('payout-year-title').textContent = String(payoutView.year);
  const paid = items.filter((item) => item.payment);
  field('payout-summary').innerHTML = [[items.length, 'Payouts'], [rupees(items.reduce((sum, item) => sum + item.gross, 0)), 'Gross payment'], [rupees(paid.reduce((sum, item) => sum + item.gross, 0)), 'Paid'], [`${paid.filter((item) => item.payment.sentAt).length} of ${paid.length}`, 'Slips sent']].map(([value, label]) => `<div class="balance"><b>${value}</b><span>${label}</span></div>`).join('');
  const payable = items.filter(isPayable);
  field('pay-all-payouts').textContent = `Pay all due (${payable.length}) · ${rupees(payable.reduce((sum, item) => sum + item.gross, 0))}`;
  setHidden('pay-all-payouts', payable.length < 2);
  // Each row opens the details; due payouts are paid straight from the list, paid ones download their slip.
  field('payout-list').innerHTML = items.length ? items.map((item) => {
    const [status, tone] = payoutStatus(item);
    const action = isPayable(item) ? `<button class="small-primary pay-payout" data-pay-payout="${item.id}" type="button">Pay ${rupees(item.gross)}</button>` : item.payment ? `<button class="secondary download-leave-payout" data-payout="${item.id}" type="button">PDF</button>` : '';
    return `<div class="payout-row"><button class="type" data-payout="${item.id}" type="button"><span><strong>${escapeHtml(employeeOfPayout(item)?.name || '')}</strong><span>${payoutKindLabel(item)} · ${item.days} days · ${rupees(item.gross)}</span></span><span class="tag ${tone}">${status}</span></button>${action ? `<div class="payout-actions">${action}</div>` : ''}</div>`;
  }).join('') : '<p class="muted">No leave payouts this year.</p>';
};
const isPayable = (item) => !item.payment && item.gross > 0 && item.dueDate <= todayKey();
// Records the payment and freezes the payout. Returns an error message, or '' when paid.
const payLeavePayout = (item, date) => {
  const employee = employees.find((entry) => entry.id === item.employeeId);
  if (!isPayable(item)) return `${employee?.name || 'This'} payout cannot be paid yet.`;
  if (!employee.legalName) return `Add ${employee.name}'s legal name to the employee profile first.`;
  if (!isValidEmail(employee.email)) return `Add a valid personal email for ${employee.name} first.`;
  if (!date) return 'Choose the payment date.';
  leavePayouts[item.id] = { snapshot: { ...item, employee: JSON.parse(JSON.stringify(employee)), rules: { tdsPercent: payrollRules.tdsPercent }, lockedAt: todayKey(), payment: { date, sentAt: null } } };
  return '';
};
const payoutListFlash = (message, isError = false) => { field('payout-list-flash').textContent = message; field('payout-list-flash').className = isError ? 'notice' : 'flash'; setHidden('payout-list-flash', !message); };
const payFromList = (ids) => {
  const items = payoutItems(payoutView.year).filter((item) => ids.includes(item.id) && isPayable(item));
  if (!items.length) return;
  const total = items.reduce((sum, item) => sum + item.gross, 0);
  if (!window.confirm(`Record ${items.length === 1 ? `${employeeOfPayout(items[0]).name}'s leave payout` : `${items.length} leave payouts`} of ${rupees(total)}, paid today?`)) return;
  const errors = items.map((item) => payLeavePayout(item, todayKey())).filter(Boolean);
  persist(); renderLeavePayouts();
  const paid = items.length - errors.length;
  payoutListFlash([paid ? `${plural(paid, 'payout')} paid. Download each PDF to send it.` : '', ...errors].filter(Boolean).join(' '), errors.length > 0);
};
const currentPayout = () => payoutItems(payoutView.year).find((item) => item.id === payoutView.id);
const openLeavePayout = (id) => {
  payoutView.id = id;
  field('payout-date').value = todayKey(); setHidden('payout-error', true); setHidden('payout-flash', true);
  renderLeavePayoutEntry(); show('leave-payout-entry');
};
const renderLeavePayoutEntry = () => {
  const item = currentPayout(); if (!item) return;
  const employee = employeeOfPayout(item);
  field('payout-entry-kind').textContent = `Leave payout · ${payoutKindLabel(item)}`;
  field('payout-entry-name').textContent = employee.name;
  field('payout-entry-meta').textContent = `${employee.legalName} · ${employee.employmentType} · ${employee.designation || 'No designation'}`;
  field('payout-lock').textContent = item.payment ? `Frozen on ${formatStoredDate(item.lockedAt)} ${item.lockedAt.slice(0, 4)}, when the payment was recorded. Later leave or salary changes do not change it.` : item.dueDate > todayKey() ? `Projected from the balance today. It can be paid from ${formatStoredDate(item.dueDate)} ${item.dueDate.slice(0, 4)}.` : '';
  setHidden('payout-lock', !field('payout-lock').textContent);
  const basis = item.kind === 'final' ? 'Whole balance on the last day of employment (Sec. 49(2))' : `Balance above the caps (General ${num('General Leave', 'cap')}, Sick ${num('Sick Leave', 'cap')}) on 31 December (Sec. 49)`;
  field('payout-calc').innerHTML = [
    calcRow('General Leave', `${item.general} days`), calcRow('Sick Leave', `${item.sick} days`), calcRow('Total', `${item.days} days`, basis, true),
    calcRow('Amount', rupees(item.amount), `Days × basic daily rate (salary ÷ ${monthDays(item.dueDate.slice(0, 7)).length} days)`),
    calcRow('TDS', rupees(item.tds), `${item.rules?.tdsPercent ?? payrollRules.tdsPercent}% of the amount, to the nearest rupee`),
    calcRow('Gross Payment', rupees(item.gross), item.words, true)
  ].join('');
  field('payout-send-note').textContent = `In the app, the slip is emailed as a PDF to ${employee.email}. In this prototype the PDF button downloads it and marks it sent.`;
  field('payout-payment').innerHTML = item.payment ? `<div class="row"><span><strong>${payoutNumber(item)}</strong><small>${rupees(item.gross)} · paid ${formatStoredDate(item.payment.date)} · ${item.payment.sentAt ? `sent ${formatStoredDate(item.payment.sentAt)}` : 'not sent'}</small></span><button class="secondary download-leave-payout" data-payout="${item.id}" type="button">PDF</button></div>` : '<p class="muted">Not paid yet.</p>';
  setHidden('payout-pay-form', !isPayable(item));
};
const recordLeavePayout = () => {
  const item = currentPayout(); if (!item || item.payment) return;
  const error = payLeavePayout(item, field('payout-date').value);
  if (error) { field('payout-error').textContent = error; setHidden('payout-error', false); return; }
  setHidden('payout-error', true);
  persist(); renderLeavePayoutEntry();
  field('payout-flash').textContent = `Payout ${payoutNumber(item)} recorded: ${rupees(item.gross)}. Download the PDF to send it.`; setHidden('payout-flash', false);
};
const leavePayoutDocument = (item) => {
  const e = item.employee;
  const number = payoutNumber(item);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${number}</title><style>${DOCUMENT_STYLE}</style></head><body>
    <header><div><h1>Leave payout</h1><div class="muted">${number}</div></div><div style="text-align:right"><b>${item.kind === 'final' ? 'Final settlement' : `Year end ${item.year}`}</b><div class="muted">Paid ${docDate(item.payment.date)}</div></div></header>
    <div class="grid">${[docInfo('Employee name', e.legalName), docInfo('Employee ID', e.id), docInfo('PAN', e.pan), docInfo('Designation', e.designation), docInfo('Department', e.department), docInfo('Employment type', e.employmentType), docInfo('Joining date', docDate(e.joinDate)), item.kind === 'final' ? docInfo('Last day', docDate(item.dueDate)) : ''].join('')}</div>
    <p class="muted">${item.kind === 'final' ? 'Accumulated General (home) and Sick Leave paid out on separation' : `Accumulated General (home) and Sick Leave above the caps on 31 December ${item.year}, paid out`} at basic remuneration under Sec. 49 of the Labour Act, 2074.</p>
    <h2>Leave days paid out</h2><table><tr><td>General Leave</td><td class="num">${item.general} days</td></tr><tr><td>Sick Leave</td><td class="num">${item.sick} days</td></tr><tr class="total"><td>Total</td><td class="num">${item.days} days</td></tr></table>
    <div class="pay"><table>${docLine('Amount', item.amount)}${docLine('TDS', item.tds)}<tr class="total"><td>Gross pay</td><td class="num">${rupees(item.gross)}</td></tr></table><div class="words">${item.words}</div></div>
  </body></html>`;
};

// ---------- Employee form ----------
const EMPLOYEE_FIELDS = [
  ['name', 'Alias', 'text'], ['legalName', 'Legal name (as on citizenship)', 'text'], ['designation', 'Designation', 'text'], ['department', 'Department', 'text'],
  ['employmentType', 'Employment type', 'select', EMPLOYMENT_TYPES], ['status', 'Status', 'select', EMPLOYEE_STATUSES],
  ['salary', 'Basic salary per month (Rs.)', 'number'], ['rateBasis', 'Paid per', 'select', ['hour', 'day']], ['rate', 'Rate (Rs.)', 'number'],
  ['joinDate', 'Joining date', 'date'], ['noticeDate', 'Notice period date', 'date'], ['terminatedDate', 'Terminated date (last day)', 'date'],
  ['companyEmail', 'Company email', 'email'], ['email', 'Personal email (payslips are sent here)', 'email'], ['phone', 'Phone', 'tel'],
  ['pan', 'PAN', 'text'], ['bankName', 'Bank name', 'text'], ['bankAccount', 'Bank account number', 'text'], ['bankBranch', 'Bank branch', 'text'],
  ['gender', 'Gender (maternity and paternity eligibility)', 'select', ['Woman', 'Man']], ['married', 'Married (mourning eligibility)', 'checkbox']
];
let editingEmployeeId = null;
const updateEmployeeFormType = () => {
  const freelancer = field('emp-employmentType').value === 'Freelancer';
  field('emp-salary').closest('.form-field').hidden = freelancer;
  ['rateBasis', 'rate'].forEach((name) => { field(`emp-${name}`).closest('.form-field').hidden = !freelancer; });
};
const openEmployeeForm = (employeeId) => {
  editingEmployeeId = employeeId;
  const employee = employees.find((item) => item.id === employeeId) || { employmentType: 'Full Time', status: 'Active', rateBasis: 'hour', gender: 'Woman', joinDate: todayKey() };
  field('employee-form-title').textContent = employeeId ? `Edit ${employee.name}` : 'Add employee';
  field('employee-form-fields').innerHTML = EMPLOYEE_FIELDS.map(([name, label, type, options]) => {
    const value = employee[name] ?? '';
    if (type === 'checkbox') return `<div class="form-field"><label class="check"><input id="emp-${name}" type="checkbox" ${value ? 'checked' : ''} />${label}</label></div>`;
    const control = type === 'select' ? `<select id="emp-${name}">${options.map((option) => `<option ${option === value ? 'selected' : ''}>${option}</option>`).join('')}</select>` : `<input id="emp-${name}" type="${type}" value="${escapeHtml(type === 'number' && !value ? '' : value)}" ${type === 'number' ? 'min="0"' : ''} />`;
    return `<div class="form-field"><label for="emp-${name}">${label}</label>${control}</div>`;
  }).join('');
  updateEmployeeFormType();
  setHidden('employee-form-error', true);
  show('employee-form');
};
const saveEmployeeForm = () => {
  const values = Object.fromEntries(EMPLOYEE_FIELDS.map(([name, , type]) => { const input = field(`emp-${name}`); return [name, type === 'checkbox' ? input.checked : type === 'number' ? Number(input.value) || 0 : input.value.trim()]; }));
  const error = (message) => { field('employee-form-error').textContent = message; setHidden('employee-form-error', false); };
  const freelancer = values.employmentType === 'Freelancer';
  const existing = employees.find((item) => item.id === editingEmployeeId);
  if (!values.name) { error('Add an alias.'); return; }
  if (employees.some((item) => item.id !== editingEmployeeId && item.name.toLowerCase() === values.name.toLowerCase())) { error('Another employee already uses this alias.'); return; }
  if (!values.legalName) { error('Add the legal name as on the citizenship. It is printed on the payslip.'); return; }
  if (!isValidEmail(values.email)) { error('Add a valid personal email. Payslips are sent there.'); return; }
  if (values.companyEmail && !isValidEmail(values.companyEmail)) { error('The company email is not valid.'); return; }
  if (!values.joinDate) { error('Add the joining date.'); return; }
  if (values.noticeDate && values.noticeDate < values.joinDate) { error('The notice period date cannot be before the joining date.'); return; }
  if (values.terminatedDate && values.terminatedDate < values.joinDate) { error('The terminated date cannot be before the joining date.'); return; }
  if (values.status === 'Terminated' && !values.terminatedDate) { error('Add the terminated date (the last day of employment).'); return; }
  if (values.status === 'On notice' && !values.noticeDate) { error('Add the notice period date.'); return; }
  if (!freelancer && !(values.salary > 0)) { error('Add the basic monthly salary.'); return; }
  if (freelancer && !(values.rate > 0)) { error(`Add the rate per ${values.rateBasis}.`); return; }
  if (values.pan && !/^\d{9}$/.test(values.pan)) { error('A PAN has 9 digits.'); return; }
  if (freelancer) values.salary = 0; else values.rate = 0;
  if (existing) {
    // The alias is how leave records name the employee, so a rename carries over to them.
    const oldName = existing.name;
    if (oldName !== values.name) {
      [...leaves, ...substituteEntitlements, ...substituteRequests, ...substituteWorkedSubmissions].forEach((item) => { if (item.employee === oldName) item.employee = values.name; });
      if (state.me === oldName) state.me = values.name;
    }
    Object.assign(existing, values);
  } else {
    // Production uses the PocketBase record id; the prototype makes one of the same shape.
    const id = Array.from({ length: 15 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    employees.push({ id, ...values, accrualHours: 0 });
    editingEmployeeId = id;
  }
  saveAndRender(); renderEmployeeProfile(editingEmployeeId); show('employee-profile');
};

// ---------- Employee request flow ----------
const openLeaveForm = (type, base = null) => {
  state.type = type; state.extension = Boolean(base); state.extendsId = base?.id || null; state.substituteStage = null;
  const sick = type === 'Sick Leave'; const mourning = type === 'Mourning Leave'; const delivery = ['Maternity Leave', 'Paternity Leave'].includes(type);
  field('selected-type').textContent = base ? `Extend ${type}` : type;
  setHidden('substitute-fields', true); setHidden('standard-date-fields', false); setHidden('date-total', false);
  setHidden('delivery-field', Boolean(base) || !delivery);
  setHidden('mourning-field', !mourning);
  setHidden('reason-label', mourning); setHidden('reason', mourning);
  field('reason-label').textContent = 'Reason for leave';
  field('reason').value = ''; field('document').value = ''; field('appointment').value = '';
  setHidden('half-field', !HALF_TYPES.includes(type)); field('half').value = '';
  field('mourning-relation').value = ''; field('mourning-religious').checked = false; field('mourning-eligibility').textContent = '';
  const from = field('from'); const days = field('days');
  from.readOnly = false; days.readOnly = false; from.min = ''; from.max = ''; days.min = '1'; days.max = ''; from.value = '';
  if (base) {
    from.value = countsWorkingDays(type) ? nextWorkingDay(addDays(base.to, 1), meEmployee()) : addDays(base.to, 1); from.readOnly = true;
    days.value = type === 'Maternity Leave' ? String(num('Maternity Leave', 'extensionDays')) : sick ? '2' : '1';
    if (type === 'Maternity Leave') days.max = String(num('Maternity Leave', 'extensionDays'));
  } else if (type === 'General Leave') { from.min = inputDate(daysFromToday(2)); from.value = nextWorkingDay(from.min, meEmployee()); days.value = '2'; }
  else if (sick) { from.value = todayKey(); from.min = inputDate(daysFromToday(-num('Sick Leave', 'backdateDays'))); from.max = inputDate(daysFromToday(num('Sick Leave', 'aheadDays'))); days.value = '1'; days.readOnly = true; }
  else if (mourning) { from.value = todayKey(); from.min = inputDate(daysFromToday(-5)); from.max = todayKey(); days.value = ''; days.readOnly = true; field('mourning-eligibility').textContent = 'Select a relation to see eligible days.'; }
  else if (delivery) { field('expected').value = inputDate(daysFromToday(14)); }
  if (delivery && !base) updateEligibility(); else updateCalculatedTo();
  show('dates');
};
const openEducationForm = () => {
  state.type = 'Education Leave'; state.educationDays = [{ date: inputDate(daysFromToday(2)), note: '' }];
  field('education-proof').value = ''; field('education-note').value = '';
  renderEducationDays(); show('education-leave');
};
const reviewSubstitute = () => {
  const worked = state.substituteStage === 'worked';
  let error = '';
  if (worked) {
    const dates = state.workedDates;
    const earliest = inputDate(daysFromToday(-num('Substitute Leave', 'windowDays')));
    const previouslyClaimed = substituteEntitlements.filter((item) => item.employee === state.me && !['Rejected', 'Expired', 'Revoked'].includes(item.validationStatus)).map((item) => item.workedDate);
    if (!dates.length) error = 'Add at least one worked date.';
    else if (dates.some((date) => !date || date > todayKey())) error = 'Worked dates cannot be empty or in the future.';
    else if (dates.some((date) => date < earliest)) error = `Worked dates older than ${num('Substitute Leave', 'windowDays')} days can no longer be claimed.`;
    else if (new Set(dates).size !== dates.length) error = 'Each worked date must be unique.';
    else if (dates.some((date) => !isDayOff(date, meEmployee()))) error = 'Worked dates must be a Saturday, a public holiday or an office closure day.';
    else if (dates.some((date) => previouslyClaimed.includes(date))) error = 'One of these worked dates is already claimed.';
    else if (!field('reason').value.trim()) error = 'Add a note so your employer can check the work.';
    field('review-dates').textContent = `${plural(dates.length, 'worked date')} for validation`;
    field('review-days').textContent = plural(dates.length, 'possible day');
  } else {
    state.selectedSubstituteDates = [...document.querySelectorAll('.substitute-selection:checked')].map((checkbox) => ({ entitlementId: checkbox.dataset.entitlement, substituteDate: document.querySelector(`.substitute-date[data-entitlement="${checkbox.dataset.entitlement}"]`).value, portion: Number(document.querySelector(`.portion[data-entitlement="${checkbox.dataset.entitlement}"]`).value) }));
    error = state.selectedSubstituteDates.length ? substituteDateErrors(state.selectedSubstituteDates)[0] || '' : 'Select at least one approved worked date.';
    const total = round(state.selectedSubstituteDates.reduce((sum, entry) => sum + entry.portion, 0));
    field('review-dates').textContent = state.selectedSubstituteDates.map((entry) => formatStoredDate(entry.substituteDate)).join(', ') || '—';
    field('review-days').textContent = `${total} day${total === 1 ? '' : 's'}`;
  }
  field('review-type').textContent = worked ? 'Substitute worked dates' : 'Substitute Leave';
  field('review-reason').textContent = field('reason').value.trim() || '—';
  return error;
};
const reviewLeave = () => {
  if (state.type === 'Education Leave') return educationErrors();
  const days = calculatedDays();
  field('review-type').textContent = state.extension ? `${state.type} extension` : state.type;
  field('review-dates').textContent = !days ? '—' : selectedHalf() ? formatStoredDate(field('from').value) : `${formatStoredDate(field('from').value)} – ${formatStoredDate(field('to').value)}`;
  field('review-days').textContent = selectedHalf() ? dayLabel({ half: selectedHalf() }) : plural(days, countsWorkingDays(state.type) ? 'working day' : 'day');
  field('review-reason').textContent = state.type === 'Mourning Leave' ? (field('mourning-relation').selectedOptions[0]?.text || '—') : `${field('reason').value.trim() || '—'}${needsAppointment() && field('appointment').value.trim() ? ` · Appointment: ${field('appointment').value.trim()}` : ''}`;
  return formErrors();
};
const reviewEducation = () => {
  field('review-type').textContent = 'Education Leave';
  field('review-dates').textContent = state.educationDays.map((entry) => formatStoredDate(entry.date)).join(', ') || '—';
  field('review-days').textContent = plural(state.educationDays.length, 'exam day');
  field('review-education-notes').textContent = state.educationDays.map((entry) => `${formatStoredDate(entry.date)}: ${entry.note}`).join(' · ') || '—';
  setHidden('review-education-notes-row', false);
  field('review-reason').textContent = field('education-note').value.trim() || '—';
  return educationErrors();
};
const showReviewError = (error) => { setHidden('review-error', !error); field('review-error').textContent = error; return !error; };
const submitSubstitute = () => {
  if (state.substituteStage === 'worked') {
    const submissionId = `sub-worked-${Date.now()}`;
    const entries = state.workedDates.map((workedDate, index) => ({ id: `${submissionId}-${index}`, workedDate, status: 'Pending', note: '' }));
    substituteWorkedSubmissions.unshift({ id: submissionId, employee: state.me, status: 'Pending', notes: field('reason').value.trim(), entries });
    entries.forEach((entry) => substituteEntitlements.push({ id: `sub-entitlement-${entry.id}`, employee: state.me, workedDate: entry.workedDate, eligibleUntil: addDays(entry.workedDate, num('Substitute Leave', 'windowDays')), validationStatus: 'Pending', used: 0, reserved: 0, submissionId, submissionEntryId: entry.id }));
    field('submitted-dates').textContent = `${plural(entries.length, 'worked date')} submitted for validation`;
  } else {
    const requestId = `sub-request-${Date.now()}`;
    const entries = state.selectedSubstituteDates.map((entry) => { const entitlement = substituteEntitlements.find((item) => item.id === entry.entitlementId); entitlement.reserved = round((entitlement.reserved || 0) + entry.portion); return { id: `${requestId}-${entry.entitlementId}`, entitlementId: entry.entitlementId, workedDate: entitlement.workedDate, substituteDate: entry.substituteDate, portion: entry.portion, status: 'Pending', decisionNote: '' }; });
    substituteRequests.unshift({ id: requestId, employee: state.me, status: 'Pending', notes: field('reason').value.trim(), entries });
    field('submitted-dates').textContent = `${plural(entries.length, 'substitute date')} submitted for approval`;
  }
  field('submitted-type').textContent = 'Substitute Leave';
  setHidden('extend-sick', true);
  saveAndRender(); show('submitted');
};
const submitLeave = () => {
  const submitted = { id: `${state.me.toLowerCase()}-${Date.now()}`, employee: state.me, type: state.type, from: field('from').value, to: field('to').value, status: 'Pending', reason: field('reason').value.trim(), document: Boolean(field('document').files.length), documentRequired: needsDocument(), extension: state.extension, extendsId: state.extendsId };
  if (selectedHalf()) submitted.half = selectedHalf();
  if (needsAppointment()) submitted.appointment = field('appointment').value.trim();
  if (state.type === 'Mourning Leave') { submitted.relation = field('mourning-relation').value; submitted.mourningBasis = mourningBasis(); submitted.religious = field('mourning-religious').checked; }
  if (['Maternity Leave', 'Paternity Leave'].includes(state.type) && !state.extension) submitted.expected = field('expected').value;
  leaves.unshift(submitted);
  field('submitted-type').textContent = state.extension ? `${state.type} extension` : state.type;
  field('submitted-dates').textContent = `${storedRange(submitted)} · ${dayLabel(submitted)}`;
  setHidden('extend-sick', state.type !== 'Sick Leave');
  field('extend-sick').dataset.leaveId = submitted.id;
  saveAndRender(); show('submitted');
};
const submitEducation = () => {
  const dates = state.educationDays.map((entry) => entry.date).sort();
  const submitted = { id: `${state.me.toLowerCase()}-education-${Date.now()}`, employee: state.me, type: 'Education Leave', dates, from: dates[0], to: dates[dates.length - 1], status: 'Pending', reason: field('education-note').value.trim(), examNotes: Object.fromEntries(state.educationDays.map((entry) => [entry.date, entry.note])), document: true, documentRequired: true };
  leaves.unshift(submitted); field('submitted-type').textContent = 'Education Leave'; field('submitted-dates').textContent = `${storedRange(submitted)} · ${dayLabel(submitted)}`; setHidden('extend-sick', true); saveAndRender(); show('submitted');
};

// ---------- Admin review ----------
const renderAdminPayBreakdown = (entry, selectable) => {
  field('admin-pay').textContent = payTreatment(entry);
  field('admin-pay-breakdown').innerHTML = `<table class="allocation-table"><thead><tr><th>Date</th><th>Status</th><th>Reason</th>${selectable ? '<th>Not accepted</th>' : ''}</tr></thead><tbody>${payBreakdown(entry).map((item) => `<tr><td>${formatStoredDate(item.date)}</td><td class="allocation-${item.paid ? 'paid' : 'unpaid'}"><strong>${item.paid ? 'Paid' : 'Unpaid'}</strong></td><td>${item.reason}</td>${selectable ? `<td><input class="unpaid-date" type="checkbox" data-date="${item.date}" aria-label="Evidence not accepted for ${formatStoredDate(item.date)}" ${(entry.unpaidDates || []).includes(item.date) ? 'checked' : ''} /></td>` : ''}</tr>`).join('')}</tbody></table>`;
};
const selectableFor = (entry) => (entry.type === 'Sick Leave' && (entry.documentRequired || Boolean(entry.appointment))) || chargedTypes.includes(entry.type);
const adminDraft = () => {
  const request = leaves.find((item) => item.id === activeAdminRequestId);
  const draft = { ...request, unpaidDates: [...document.querySelectorAll('.unpaid-date:checked')].map((box) => box.dataset.date) };
  if (!field('admin-reschedule').hidden && field('admin-from').value && Number(field('admin-days-input').value) > 0) { draft.from = field('admin-from').value; const days = Number(field('admin-days-input').value); draft.to = countsWorkingDays(draft.type) ? addWorkingDays(draft.from, days, employeeFor(draft.employee)) : addDays(draft.from, days - 1); if (draft.from !== draft.to) delete draft.half; }
  return draft;
};
const resetAdminForm = () => { field('admin-note').value = ''; setHidden('admin-error', true); field('approve').disabled = false; field('disapprove').disabled = false; field('reject-document').disabled = false; };
const adminError = (message) => { field('admin-error').textContent = message; setHidden('admin-error', false); };
const openLeaveReview = (request) => {
  state.adminReviewKind = 'leave'; activeAdminRequestId = request.id;
  const right = isRight(request);
  const facility = request.type === 'General Leave' || request.type === 'Education Leave' || (request.type === 'Mourning Leave' && request.mourningBasis === 'other');
  field('admin-review-title').textContent = `${request.employee} · ${request.extension ? `${request.type} extension` : request.type}`;
  field('admin-employee').textContent = request.employee;
  field('admin-leave').textContent = request.type === 'Mourning Leave' ? `Mourning · ${request.relation}${request.religious ? ' (religious mourning)' : ''}` : request.type;
  field('admin-dates').textContent = storedRange(request);
  field('admin-days').textContent = dayLabel(request);
  const educationNotes = request.type === 'Education Leave' ? Object.entries(request.examNotes || {}).map(([date, note]) => `${formatStoredDate(date)}: ${note}`).join(' · ') : '';
  setHidden('admin-employee-note-row', !request.reason && !educationNotes); field('admin-employee-note').textContent = educationNotes || request.reason || '';
  setHidden('admin-appointment-row', !request.appointment); field('admin-appointment').textContent = request.appointment || '';
  setHidden('admin-document-row', !request.documentRequired); field('admin-document').textContent = request.document ? 'Uploaded' : 'Requested, not yet uploaded';
  setHidden('admin-allocation-card', false);
  setHidden('admin-substitute-validation', true);
  setHidden('admin-actions', false); setHidden('disapprove', right);
  field('admin-actions').style.gridTemplateColumns = right ? '1fr' : '';
  setHidden('reject-document', !request.documentRequired);
  setHidden('admin-reschedule', !facility || request.type === 'Education Leave');
  field('admin-from').value = request.from; field('admin-days-input').value = String(storedDays(request));
  resetAdminForm();
  renderAdminPayBreakdown(request, selectableFor(request));
  field('admin-right-note').textContent = request.type === 'Mourning Leave' ? 'Mourning leave cannot be refused for work reasons. If the relation or evidence is not acceptable, mark those dates as not accepted. They are charged to General Leave, and are unpaid once it runs out.' : request.type === 'Paternity Leave' ? 'Statutory right: paternity leave cannot be refused. If the claim is not valid, mark those dates as not accepted. They are charged to General Leave, and are unpaid once it runs out.' : 'Statutory right (Sec. 51): this leave cannot be refused. If the evidence is not acceptable, mark those dates as not accepted. They become unpaid and still use the sick balance.';
  setHidden('admin-right-note', !right && request.type !== 'Mourning Leave');
  show('admin-review');
};
const openWorkedReview = (submission) => {
  state.adminReviewKind = 'worked-submission'; activeAdminRequestId = submission.id;
  field('admin-review-title').textContent = `${submission.employee} · Substitute worked dates`;
  field('admin-employee').textContent = submission.employee;
  field('admin-leave').textContent = 'Substitute worked dates';
  field('admin-dates').textContent = plural(submission.entries.length, 'date');
  field('admin-days').textContent = plural(submission.entries.length, 'possible day');
  field('admin-pay').textContent = 'Validation only, not a leave day';
  setHidden('admin-employee-note-row', false); field('admin-employee-note').textContent = submission.notes;
  ['admin-appointment-row', 'admin-document-row', 'admin-right-note', 'admin-allocation-card', 'admin-reschedule', 'admin-actions', 'reject-document'].forEach((id) => setHidden(id, true));
  setHidden('admin-substitute-validation', false);
  resetAdminForm();
  renderAdminWorkedValidation(submission);
  show('admin-review');
};
const renderAdminWorkedValidation = (submission) => {
  field('admin-substitute-validation-list').innerHTML = submission.entries.map((entry) => `<div class="row"><div><strong>${formatStoredDate(entry.workedDate)} · ${WEEKDAYS[storedDate(entry.workedDate).getDay()]}</strong><br /><small>${dayOffLabel(entry.workedDate, employeeFor(submission.employee)) || 'Working day'}</small><br /><small>${entry.status === 'Pending' ? `Awaiting decision · expires ${formatStoredDate(addDays(entry.workedDate, num('Substitute Leave', 'windowDays')))}` : entry.status}${entry.note ? ` · ${entry.note}` : ''}</small></div><span><button class="secondary worked-date-decision" data-entry="${entry.id}" data-decision="Approved" type="button" ${entry.status !== 'Pending' ? 'disabled' : ''}>Approve</button> <button class="danger worked-date-decision" data-entry="${entry.id}" data-decision="Rejected" type="button" ${entry.status !== 'Pending' ? 'disabled' : ''}>Reject</button></span></div>`).join('');
};
const openSubstituteEntryReview = (request, entry) => {
  state.adminReviewKind = 'substitute-entry'; activeAdminRequestId = request.id; state.activeSubstituteEntryId = entry.id;
  field('admin-review-title').textContent = `${request.employee} · Substitute Leave`;
  field('admin-employee').textContent = request.employee;
  field('admin-leave').textContent = `For work on ${formatStoredDate(entry.workedDate)}`;
  field('admin-dates').textContent = formatStoredDate(entry.substituteDate);
  field('admin-days').textContent = entry.portion === 0.5 ? 'Half day' : '1 day';
  field('admin-pay').textContent = `${entry.portion === 0.5 ? 'Half day' : '1 day'} paid`;
  setHidden('admin-employee-note-row', !request.notes); field('admin-employee-note').textContent = request.notes;
  ['admin-appointment-row', 'admin-document-row', 'admin-right-note', 'admin-allocation-card', 'admin-reschedule', 'admin-substitute-validation', 'reject-document'].forEach((id) => setHidden(id, true));
  setHidden('admin-actions', false); setHidden('disapprove', false); field('admin-actions').style.gridTemplateColumns = '';
  resetAdminForm();
  show('admin-review');
};
// After a decision, return the admin to the dashboard with a confirmation of what was done.
let flashTimer = null;
const returnToAdmin = (message) => {
  field('admin-flash').textContent = message; setHidden('admin-flash', false);
  clearTimeout(flashTimer); flashTimer = setTimeout(() => setHidden('admin-flash', true), 5000);
  show('admin');
};
const finishAdminReview = (status, label) => {
  const note = field('admin-note').value.trim();
  if (state.adminReviewKind === 'substitute-entry') {
    const request = substituteRequests.find((item) => item.id === activeAdminRequestId);
    const entry = request?.entries.find((item) => item.id === state.activeSubstituteEntryId);
    if (!entry) return;
    if (status === 'Rejected' && !note) { adminError('Add a note explaining the rejection.'); return; }
    entry.status = status; entry.decisionNote = note;
    const entitlement = substituteEntitlements.find((item) => item.id === entry.entitlementId);
    if (entitlement) { entitlement.reserved = round(Math.max(0, entitlement.reserved - entry.portion)); if (status === 'Approved') entitlement.used = round((entitlement.used || 0) + entry.portion); }
    request.status = requestStatus(request);
  } else {
    const request = leaves.find((item) => item.id === activeAdminRequestId);
    if (!request) return;
    const draft = adminDraft();
    const rescheduled = draft.from !== request.from || draft.to !== request.to;
    if (status === 'Rejected' && !note) { adminError('Add a note explaining the rejection.'); return; }
    if (status === 'Approved' && draft.unpaidDates.length && !note) { adminError('Add a note explaining why the evidence was not accepted.'); return; }
    if (status === 'Approved' && rescheduled) {
      if (!note) { adminError('Add a note explaining the reduced or rescheduled dates.'); return; }
      if (countsWorkingDays(draft.type) && isDayOff(draft.from, employeeFor(draft.employee))) { adminError(`${formatStoredDate(draft.from)} is a day off (${dayOffLabel(draft.from, employeeFor(draft.employee))}). Choose a working day.`); return; }
      if (leaves.some((leave) => leave.id !== request.id && leave.employee === request.employee && leave.status !== 'Rejected' && leave.from <= draft.to && leave.to >= draft.from && !otherHalf(leave, draft.from, draft.to, draft.half))) { adminError('The new dates overlap another leave for this employee.'); return; }
      request.originalFrom = request.from; request.originalTo = request.to; request.from = draft.from; request.to = draft.to; if (!draft.half) delete request.half;
    }
    request.status = status; request.adminNote = note; request.unpaidDates = draft.unpaidDates; request.documentRejected = false;
  }
  saveAndRender();
  returnToAdmin(state.adminReviewKind === 'substitute-entry' ? `${label} · ${substituteRequests.find((item) => item.id === activeAdminRequestId)?.employee || ''} · Substitute Leave` : (() => { const request = leaves.find((item) => item.id === activeAdminRequestId); return `${label} · ${request.employee} · ${request.type} · ${storedRange(request)}`; })());
};

// ---------- Events ----------
renderAll();
field('open-admin').insertAdjacentHTML('afterend', '<button class="secondary" id="reset-demo" type="button">Reset demo</button>');
field('reset-demo').addEventListener('click', () => {
  if (!window.confirm('Reset all leave data to the demo state?')) return;
  leaves.splice(0, leaves.length, ...copy(seedLeaves));
  [substituteEntitlements, substituteRequests, substituteWorkedSubmissions].forEach((list) => list.splice(0, list.length));
  holidays.splice(0, holidays.length, ...copy(seedHolidays));
  employees.splice(0, employees.length, ...copy(seedEmployees));
  Object.keys(payroll).forEach((key) => delete payroll[key]);
  Object.keys(leavePayouts).forEach((key) => delete leavePayouts[key]);
  Object.assign(payrollRules, defaultPayrollRules);
  Object.keys(leaveRules).forEach((key) => delete leaveRules[key]);
  Object.assign(leaveRules, ruleValues(defaultRules));
  state.me = 'Sam';
  saveAndRender(); show('home');
});
field('viewer').addEventListener('change', (event) => { state.me = event.target.value; saveAndRender(); });
field('start-request').addEventListener('click', () => { renderLeaveTypes(); show('type'); });
field('open-my-leaves').addEventListener('click', () => { renderMyLeaves(); show('my-leaves'); });
field('open-admin').addEventListener('click', () => { const adminMode = field('open-admin').textContent === 'User'; renderAll(); show(adminMode ? 'home' : 'admin'); });
field('open-employees').addEventListener('click', () => { renderEmployees(); show('employees'); });
field('open-rules').addEventListener('click', () => { renderRules(); show('leave-rules'); });
field('open-holidays').addEventListener('click', () => { holidayYear = calendarMonth.getFullYear(); openHolidayForm(); });
field('holiday-kind').addEventListener('change', () => { setHidden('holiday-women-field', field('holiday-kind').value !== 'public'); field('holiday-women').checked = false; });
field('holiday-year').addEventListener('change', (event) => { holidayYear = Number(event.target.value); renderHolidays(); });
field('add-holiday').addEventListener('click', addHolidays);
field('holiday-list').addEventListener('click', (event) => {
  const button = event.target.closest('.remove-holiday'); if (!button) return;
  const index = holidays.findIndex((holiday) => holiday.id === button.dataset.holiday); if (index < 0 || holidays[index].statutory) return;
  if (!window.confirm(holidays[index].recurring ? `Remove ${holidays[index].name} from every year?` : `Remove ${holidays[index].name} on ${formatStoredDate(holidays[index].date)}?`)) return;
  holidays.splice(index, 1); saveAndRender(); renderHolidays();
});
field('employee-list').addEventListener('click', (event) => { const button = event.target.closest('[data-employee]'); if (!button) return; renderEmployeeProfile(button.dataset.employee); show('employee-profile'); });
field('employee-status-filter').addEventListener('change', renderEmployees);
field('add-employee').addEventListener('click', () => openEmployeeForm(null));
field('edit-employee').addEventListener('click', () => openEmployeeForm(field('profile-name').dataset.employee));
field('employee-form-back').addEventListener('click', () => { if (editingEmployeeId) { renderEmployeeProfile(editingEmployeeId); show('employee-profile'); } else { renderEmployees(); show('employees'); } });
field('employee-form-fields').addEventListener('change', (event) => { if (event.target.id === 'emp-employmentType') updateEmployeeFormType(); });
field('save-employee').addEventListener('click', saveEmployeeForm);

// ---------- Payroll events ----------
field('open-payroll').addEventListener('click', () => { renderPayroll(); show('payroll'); });
field('open-leave-payouts').addEventListener('click', () => { payoutListFlash(''); renderLeavePayouts(); show('leave-payouts'); });
['payout-prev', 'payout-next'].forEach((id) => field(id).addEventListener('click', () => { payoutView.year += id === 'payout-next' ? 1 : -1; renderLeavePayouts(); }));
field('payout-list').addEventListener('click', (event) => {
  const pay = event.target.closest('.pay-payout'); if (pay) { payFromList([pay.dataset.payPayout]); return; }
  if (event.target.closest('.download-leave-payout')) return;
  const button = event.target.closest('[data-payout]'); if (button) openLeavePayout(button.dataset.payout);
});
field('pay-all-payouts').addEventListener('click', () => payFromList(payoutItems(payoutView.year).filter(isPayable).map((item) => item.id)));
field('payroll-payout-summary').addEventListener('click', (event) => { if (!event.target.closest('#payroll-open-payouts')) return; payoutView.year = Number(payrollView.month.slice(0, 4)); payoutListFlash(''); renderLeavePayouts(); show('leave-payouts'); });
field('record-payout').addEventListener('click', recordLeavePayout);
// Download stands in for the email: the first download marks the slip as sent.
document.addEventListener('click', (event) => {
  const button = event.target.closest('.download-leave-payout'); if (!button) return;
  const record = leavePayouts[button.dataset.payout]; if (!record) return;
  printDocument(leavePayoutDocument(record.snapshot));
  if (!record.snapshot.payment.sentAt) { record.snapshot.payment.sentAt = todayKey(); persist(); }
  if (visibleScreen() === 'leave-payout-entry') renderLeavePayoutEntry();
  if (visibleScreen() === 'leave-payouts') renderLeavePayouts();
  if (visibleScreen() === 'employee-profile') renderEmployeeDetails(employees.find((item) => item.id === record.snapshot.employeeId));
});
['payroll-prev', 'payroll-next'].forEach((id) => field(id).addEventListener('click', () => { payrollView.month = shiftMonth(payrollView.month, id === 'payroll-next' ? 1 : -1); renderPayroll(); }));
field('payroll-list').addEventListener('click', (event) => { const button = event.target.closest('[data-payroll-employee]'); if (button) openPayrollEntry(button.dataset.payrollEmployee); });
document.querySelectorAll('.payroll-input').forEach((input) => input.addEventListener('input', () => {
  const entry = ensureEntry(payrollView.employeeId, payrollView.month);
  if (entry.snapshot) return;
  entry.inputs[input.dataset.input] = input.dataset.input === 'remarks' ? input.value : Math.max(0, Number(input.value) || 0);
  persist(); renderPayrollCalc();
}));
field('payroll-attendance').addEventListener('input', (event) => {
  if (!event.target.matches('.payroll-override')) return;
  const entry = ensureEntry(payrollView.employeeId, payrollView.month);
  if (entry.snapshot) return;
  entry.inputs.overrides = { ...(entry.inputs.overrides || {}), [event.target.dataset.field]: event.target.value === '' ? '' : Math.max(0, Number(event.target.value) || 0) };
  persist(); renderPayrollCalc();
});
field('record-payment').addEventListener('click', recordPayment);
field('save-payroll-rules').addEventListener('click', () => {
  document.querySelectorAll('.payroll-rule').forEach((input) => { payrollRules[input.dataset.key] = Math.max(0, Number(input.value) || 0); });
  persist(); renderPayroll(); renderCalendar('user');
  setHidden('payroll-rules-saved', false); setTimeout(() => setHidden('payroll-rules-saved', true), 1800);
});
// Download stands in for the email: the first download marks the payslip as sent.
document.addEventListener('click', (event) => {
  const button = event.target.closest('.download-payslip'); if (!button) return;
  const entry = payroll[entryKey(button.dataset.employee, button.dataset.month)];
  const payment = entry?.payments.find((item) => item.n === Number(button.dataset.payment));
  if (!entry?.snapshot || !payment) return;
  printDocument(payslipDocument(entry, payment));
  if (!payment.sentAt) { payment.sentAt = todayKey(); persist(); }
  if (visibleScreen() === 'payroll-entry') renderPayrollCalc();
  if (visibleScreen() === 'employee-profile') renderEmployeeDetails(employees.find((item) => item.id === button.dataset.employee));
});
field('profile-substitute').addEventListener('click', (event) => {
  const button = event.target.closest('.revoke-entitlement'); if (!button) return;
  const entitlement = substituteEntitlements.find((item) => item.id === button.dataset.entitlement);
  if (!entitlement || entitlement.used || entitlement.reserved) return;
  const note = window.prompt('Why is this worked date being revoked?');
  if (!note || !note.trim()) return;
  entitlement.validationStatus = 'Revoked'; entitlement.validationNote = `Revoked: ${note.trim()}`;
  const submission = substituteWorkedSubmissions.find((item) => item.id === entitlement.submissionId);
  const entry = submission?.entries.find((item) => item.id === entitlement.submissionEntryId);
  if (entry) { entry.status = 'Revoked'; entry.note = note.trim(); submission.status = submissionStatus(submission); }
  saveAndRender(); renderEmployeeProfile(field('profile-name').dataset.employee);
});
field('save-rules').addEventListener('click', () => {
  document.querySelectorAll('.rule-value').forEach((input) => { leaveRules[input.dataset.rule][input.dataset.key] = Math.max(0, Number(input.value) || 0); });
  saveAndRender(); renderRules();
  setHidden('rules-saved', false); setTimeout(() => setHidden('rules-saved', true), 1800);
});
document.querySelectorAll('.calendar-prev, .calendar-next').forEach((button) => button.addEventListener('click', () => { calendarMonth.setMonth(calendarMonth.getMonth() + (button.classList.contains('calendar-next') ? 1 : -1)); renderCalendar('user'); renderCalendar('admin'); }));
// Lists that change on a child screen are redrawn on the way back.
const BACK_RENDERERS = { payroll: () => renderPayroll(), 'leave-payouts': () => renderLeavePayouts(), employees: () => renderEmployees() };
document.querySelectorAll('[data-back]').forEach((button) => button.addEventListener('click', () => { BACK_RENDERERS[button.dataset.back]?.(); show(button.dataset.back); }));
document.querySelector('[data-screen="type"]').addEventListener('click', (event) => {
  const button = event.target.closest('[data-type]'); if (!button) return;
  if (button.dataset.type === 'Substitute Leave') { renderSubstituteLeaves(); show('substitute-leaves'); return; }
  if (button.dataset.type === 'Education Leave') { openEducationForm(); return; }
  openLeaveForm(button.dataset.type);
});
field('from').addEventListener('input', updateCalculatedTo);
field('days').addEventListener('input', updateCalculatedTo);
field('half').addEventListener('change', updateCalculatedTo);
field('expected').addEventListener('input', () => { field('from').value = ''; updateEligibility(); });
field('mourning-relation').addEventListener('change', updateMourningEligibility);
field('mourning-religious').addEventListener('change', updateMourningEligibility);
field('add-worked-date').addEventListener('click', () => { state.workedDates.push(latestDayOff(meEmployee())); renderWorkedDates(); });
field('add-education-day').addEventListener('click', () => { state.educationDays.push({ date: inputDate(daysFromToday(2)), note: '' }); renderEducationDays(); });
field('education-day-list').addEventListener('input', (event) => { const index = Number(event.target.dataset.index); if (event.target.matches('.education-date')) state.educationDays[index].date = event.target.value; if (event.target.matches('.education-exam')) state.educationDays[index].note = event.target.value; });
field('education-day-list').addEventListener('click', (event) => { const button = event.target.closest('.remove-education-day'); if (!button) return; state.educationDays.splice(Number(button.dataset.index), 1); renderEducationDays(); });
field('worked-date-list').addEventListener('input', (event) => { if (!event.target.matches('.worked-date')) return; const date = event.target.value; state.workedDates[Number(event.target.dataset.index)] = date; event.target.nextElementSibling.textContent = date ? dayOffLabel(date, meEmployee()) || 'Working day' : ''; });
field('worked-date-list').addEventListener('click', (event) => { const button = event.target.closest('.remove-worked-date'); if (!button) return; state.workedDates.splice(Number(button.dataset.index), 1); renderWorkedDates(); });
field('submit-worked-dates').addEventListener('click', () => setSubstituteStage('worked'));
field('new-substitute-request').addEventListener('click', () => setSubstituteStage('request'));
field('substitute-leave-list').addEventListener('click', (event) => { const button = event.target.closest('[data-substitute-detail]'); if (!button) return; renderSubstituteDetail(button.dataset.substituteDetail); show('substitute-detail'); });
field('review-request').addEventListener('click', () => { showReviewError(state.type === 'Substitute Leave' ? reviewSubstitute() : state.type === 'Education Leave' ? reviewEducation() : reviewLeave()); setHidden('review-education-notes-row', state.type !== 'Education Leave'); show('review'); });
field('submit-request').addEventListener('click', () => {
  if (state.type === 'Substitute Leave') { if (showReviewError(reviewSubstitute())) submitSubstitute(); return; }
  if (state.type === 'Education Leave') { if (showReviewError(reviewEducation())) submitEducation(); return; }
  if (showReviewError(reviewLeave())) submitLeave();
});
field('extend-sick').addEventListener('click', () => { const leave = leaves.find((item) => item.id === field('extend-sick').dataset.leaveId); if (leave) openLeaveForm('Sick Leave', leave); });
field('return-home').addEventListener('click', () => show('home'));
field('my-leaves-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-my-leave]'); if (!button) return;
  const leave = mine().find((item) => item.id === button.dataset.myLeave);
  field('leave-detail-title').textContent = leave.extension ? `${leave.type} extension` : leave.type;
  field('leave-detail-status').textContent = leave.documentRejected ? 'Pending · new evidence needed' : leave.status;
  field('leave-detail-dates').textContent = storedRange(leave);
  field('leave-detail-days').textContent = dayLabel(leave);
  setHidden('leave-detail-note-row', !leave.adminNote); field('leave-detail-note').textContent = leave.adminNote || '';
  setHidden('document-replacement-notice', !leave.documentRejected); setHidden('replace-document', !leave.documentRejected);
  field('replace-document').dataset.leaveId = leave.id;
  setHidden('extend-approved', !canExtend(leave)); field('extend-approved').dataset.leaveId = leave.id;
  show('leave-detail');
});
field('extend-approved').addEventListener('click', () => { const leave = mine().find((item) => item.id === field('extend-approved').dataset.leaveId); if (leave) openLeaveForm(leave.type, leave); });
field('replace-document').addEventListener('click', () => field('replacement-document').click());
field('replacement-document').addEventListener('change', (event) => {
  if (!event.target.files.length) return;
  const leave = mine().find((item) => item.id === field('replace-document').dataset.leaveId);
  if (!leave) return;
  leave.document = true; leave.documentRejected = false; leave.status = 'Pending';
  saveAndRender();
  field('leave-detail-status').textContent = 'Pending';
  setHidden('document-replacement-notice', true); setHidden('replace-document', true);
  event.target.value = '';
});
field('pending-list').addEventListener('click', (event) => {
  const button = event.target.closest('.review-request'); if (!button) return;
  if (button.dataset.kind === 'worked-submission') { const submission = substituteWorkedSubmissions.find((item) => item.id === button.dataset.request); if (submission) openWorkedReview(submission); return; }
  if (button.dataset.kind === 'substitute-entry') { const request = substituteRequests.find((item) => item.id === button.dataset.substituteRequest); const entry = request?.entries.find((item) => item.id === button.dataset.request); if (entry) openSubstituteEntryReview(request, entry); return; }
  const request = leaves.find((item) => item.id === button.dataset.request); if (request) openLeaveReview(request);
});
field('admin-pay-breakdown').addEventListener('change', () => { const draft = adminDraft(); renderAdminPayBreakdown(draft, selectableFor(draft)); });
['admin-from', 'admin-days-input'].forEach((id) => field(id).addEventListener('input', () => { const draft = adminDraft(); field('admin-dates').textContent = storedRange(draft); field('admin-days').textContent = dayLabel(draft); renderAdminPayBreakdown(draft, selectableFor(draft)); }));
field('admin-substitute-validation-list').addEventListener('click', (event) => {
  const button = event.target.closest('.worked-date-decision'); if (!button) return;
  const submission = substituteWorkedSubmissions.find((item) => item.id === activeAdminRequestId);
  const entry = submission?.entries.find((item) => item.id === button.dataset.entry);
  if (!entry || entry.status !== 'Pending') return;
  const note = field('admin-note').value.trim();
  if (button.dataset.decision === 'Rejected' && !note) { adminError('Add a note explaining the rejected worked date.'); return; }
  entry.status = button.dataset.decision; entry.note = note;
  const entitlement = substituteEntitlements.find((item) => item.submissionEntryId === entry.id);
  if (entitlement) { entitlement.validationStatus = entry.status; entitlement.validationNote = note; }
  submission.status = submissionStatus(submission);
  resetAdminForm(); saveAndRender(); renderAdminWorkedValidation(submission);
  if (submission.status !== 'Pending') returnToAdmin(`Worked dates validated · ${submission.employee}`);
});
field('approve').addEventListener('click', () => finishAdminReview('Approved', 'Request approved'));
field('disapprove').addEventListener('click', () => finishAdminReview('Rejected', 'Request disapproved'));
field('reject-document').addEventListener('click', () => {
  const note = field('admin-note').value.trim();
  if (!note) { adminError('Add a note explaining what evidence is needed.'); return; }
  const request = leaves.find((item) => item.id === activeAdminRequestId); if (!request) return;
  request.documentRejected = true; request.document = false; request.adminNote = note;
  saveAndRender();
  returnToAdmin(`New evidence requested · ${request.employee} · ${request.type} · ${storedRange(request)}`);
});
