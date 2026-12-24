/// <reference path="../pb_data/types.d.ts" />

// Payroll, payslips and Sec. 49 leave payouts
// (docs/modules/leave-payslip/architecture.md, "Payslip"). Admin-only.
// Loaded with require() by leave_routes.pb.js.
//
// A month's payroll entry is computed live from tracked time and the leave
// allocation until its first payment, which stores a snapshot and freezes it.
// Frozen months are never recomputed; corrections land on the next month.

const E = require(`${__hooks}/leave_engine.js`);

const DEFAULT_RULES = {
    workedHours: 7, // overtime and tardiness are measured against this
    overtimeMultiplier: 1.5,
    tdsPercent: 1, // paid instead of SSF
    tardinessGraceHours: 2, // forgiven each month
    paidHoursPerDay: 8, // 7 worked + 1 paid break; Hourly Rate = Daily Rate ÷ this
};
const EMPLOYMENT_TYPES = ["Full Time", "Part-Time", "Contract", "Temporary", "Internship", "Freelancer"];
const STATUSES = ["Active", "On notice", "Inactive", "Terminated"];
const ATTENDANCE_FIELDS = ["present", "paid", "unpaid", "overtimeHours", "tardinessHours"];
const ATTENDANCE_LABELS = {
    present: "Present days",
    paid: "Paid leave days",
    unpaid: "Unpaid leave days",
    overtimeHours: "Overtime (hrs)",
    tardinessHours: "Tardiness (hrs)",
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const fail = E.fail;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
// Indian digit grouping (1,23,45,678.50). goja has no Intl, so
// toLocaleString("en-IN") is not available here.
function rupees(n) {
    const v = round2(n);
    const parts = Math.abs(v).toFixed(2).split(".");
    const int = parts[0];
    const last3 = int.slice(-3);
    const rest = int.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
    return `Rs. ${v < 0 ? "-" : ""}${grouped}.${parts[1]}`;
}
const monthName = (month) => `${MONTHS[+month.slice(5, 7) - 1]} ${month.slice(0, 4)}`;

function shiftMonth(month, delta) {
    const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1 + delta, 1));
    return d.toISOString().slice(0, 7);
}
function monthDays(month) {
    const out = [];
    const end = E.monthEnd(month + "-01");
    for (let d = month + "-01"; d <= end; d = E.addDays(d, 1)) out.push(d);
    return out;
}
function parse(text, fallback) {
    try {
        const v = JSON.parse(text || "");
        return v == null ? fallback : v;
    } catch (_) {
        return fallback;
    }
}
function nowIso() {
    return new Date().toISOString();
}

// ── amounts in words (crore, lakh, thousand) ─────────────────────────────

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function twoDigits(v) {
    return v < 20 ? ONES[v] : `${TENS[Math.floor(v / 10)]}${v % 10 ? `-${ONES[v % 10]}` : ""}`;
}
function threeDigits(v) {
    return [v >= 100 ? `${ONES[Math.floor(v / 100)]} Hundred` : "", twoDigits(v % 100)].filter(Boolean).join(" ");
}
function nepaliWords(v) {
    if (v >= 10000000) return `${nepaliWords(Math.floor(v / 10000000))} Crore ${nepaliWords(v % 10000000)}`.trim();
    if (v >= 100000) return `${twoDigits(Math.floor(v / 100000))} Lakh ${nepaliWords(v % 100000)}`.trim();
    if (v >= 1000) return `${twoDigits(Math.floor(v / 1000))} Thousand ${nepaliWords(v % 1000)}`.trim();
    return threeDigits(v);
}
function rupeesInWords(amount) {
    const whole = Math.round(Math.abs(amount));
    return `${whole ? nepaliWords(whole) : "Zero"} Rupees Only`;
}

// ── configuration and employees ─────────────────────────────────────────

function loadRules() {
    let record = null;
    try {
        record = $app.findFirstRecordByFilter("payroll_config", "id != ''");
    } catch (_) {}
    const saved = parse(record && record.getString("rules"), {});
    const rules = Object.assign({}, DEFAULT_RULES);
    for (const key of Object.keys(rules)) {
        const v = Number(saved[key]);
        if (saved[key] !== undefined && Number.isFinite(v) && v >= 0) rules[key] = v;
    }
    return { rules, version: record ? record.getInt("version") || 1 : 1, record };
}

function employeeOf(uid) {
    const base = E.loadProfile(uid);
    const r = E.findProfileRecord(uid);
    const get = (k) => (r ? r.getString(k) : "");
    return {
        id: uid,
        name: base.name,
        email: base.email,
        has_profile: base.has_profile,
        legal_name: get("legal_name"),
        designation: get("designation"),
        department: get("department"),
        company_email: get("company_email"),
        personal_email: get("personal_email"),
        phone: get("phone"),
        join_date: base.join_date,
        notice_date: get("notice_date"),
        terminated_date: base.terminated_date,
        employment_type: get("employment_type") || "Full Time",
        status: get("status") || "Active",
        basic_salary: r ? r.getFloat("basic_salary") || 0 : 0,
        rate: r ? r.getFloat("rate") || 0 : 0,
        rate_basis: get("rate_basis") === "day" ? "day" : "hour",
        pan: get("pan"),
        bank_name: get("bank_name"),
        bank_account: get("bank_account"),
        bank_branch: get("bank_branch"),
        gender: base.gender,
    };
}

const isFreelancer = (emp) => emp.employment_type === "Freelancer";
const employedOn = (emp, date) => date >= emp.join_date && (!emp.terminated_date || date <= emp.terminated_date);

function verifiedUsers() {
    const out = [];
    for (const u of $app.findRecordsByFilter("users", "verified = true", "name", 2000, 0)) out.push(u.id);
    return out;
}

// ── records ─────────────────────────────────────────────────────────────

function findEntry(uid, month) {
    try {
        return $app.findFirstRecordByFilter("payroll_entries", "user = {:u} && month = {:m}", { u: uid, m: month });
    } catch (_) {
        return null;
    }
}
function paymentsOf(uid, month) {
    return $app
        .findRecordsByFilter("payroll_payments", "user = {:u} && month = {:m}", "n", 100, 0, { u: uid, m: month })
        .map((p) => ({
            id: p.id,
            n: p.getInt("n"),
            amount: p.getFloat("amount"),
            paid_on: p.getString("paid_on"),
            number: p.getString("number"),
            sent_at: p.getString("sent_at"),
        }));
}
const paidTotal = (payments, beforeN) =>
    round2(payments.filter((p) => beforeN === undefined || p.n < beforeN).reduce((n, p) => n + p.amount, 0));

// ── attendance ──────────────────────────────────────────────────────────

// Per-user leave context with the month's tracked time loaded.
function leaveContext(uid, month, cache) {
    const key = `${uid}|${month}`;
    if (cache && cache[key]) return cache[key];
    const profile = E.loadProfile(uid);
    const start = E.ledgerStart(profile);
    const from = month + "-01" < start ? month + "-01" : start;
    const ctx = E.buildContext(uid, { workFrom: from });
    ctx.summary = E.summarize(ctx);
    if (cache) cache[key] = ctx;
    return ctx;
}

// Every calendar day falls in exactly one bucket. Check = present + paid +
// unpaid + pending + days off + days not employed = days in the month.
// A half-day leave date is 0.5 leave and 0.5 present; its overtime and
// tardiness are measured against half the worked hours.
function attendance(emp, ctx, month, rules) {
    const leave = {};
    const add = (date, kind, share, id) => {
        if (!date.startsWith(month)) return;
        const item = (leave[date] = leave[date] || { paid: 0, unpaid: 0, pending: 0, pendingIds: [] });
        item[kind] += share;
        if (kind === "pending") item.pendingIds.push(id);
    };
    for (const r of ctx.requests) {
        if (r.status === "approved") {
            for (const a of ctx.summary.allocation[r.id] || []) add(a.date, a.paid ? "paid" : "unpaid", a.amount, r.id);
        } else if (r.status === "pending") {
            for (const d of E.effectiveDates(r, ctx.profile.gender, ctx.holidays)) add(d, "pending", E.amountOf(r), r.id);
        }
    }
    const res = { present: 0, paid: 0, unpaid: 0, pending: 0, off: 0, notEmployed: 0, missing: 0, missingDates: [], upcoming: 0, workingDays: 0, overtimeMinutes: 0, shortMinutes: 0, pendingDates: [] };
    for (const date of monthDays(month)) {
        const off = !!E.dayOff(date, ctx.profile.gender, ctx.holidays);
        if (!off) res.workingDays += 1;
        if (!employedOn(emp, date)) {
            res.notEmployed += 1;
            continue;
        }
        const l = leave[date];
        const leaveShare = l ? Math.min(1, l.paid + l.unpaid + l.pending) : 0;
        if (l) {
            res.paid += l.paid;
            res.unpaid += l.unpaid;
            res.pending += l.pending;
            if (l.pending) res.pendingDates.push({ date, ids: l.pendingIds });
        }
        if (leaveShare >= 1) continue;
        if (off) {
            res.off += 1;
            continue;
        }
        const share = 1 - leaveShare;
        if (date >= ctx.today) {
            res.upcoming += share;
            continue;
        }
        const seconds = ctx.work[date] || 0;
        if (!seconds) {
            res.missing += share;
            res.missingDates.push(date);
            continue;
        }
        res.present += share;
        const minutes = seconds / 60;
        const standard = rules.workedHours * 60 * share;
        res.overtimeMinutes += Math.max(0, minutes - standard);
        res.shortMinutes += Math.max(0, standard - minutes);
    }
    return res;
}

// ── monthly calculation ─────────────────────────────────────────────────

function carryFrom(uid, month) {
    const prevMonth = shiftMonth(month, -1);
    const prev = findEntry(uid, prevMonth);
    const snap = prev ? parse(prev.getString("snapshot"), null) : null;
    if (!snap) return { amount: 0, prevMonth, snapshot: null };
    return { amount: round2(Math.max(0, snap.calc.grossPayment - paidTotal(paymentsOf(uid, prevMonth)))), prevMonth, snapshot: snap };
}

// Leave pending when last month was frozen: dates now rejected, or approved
// as unpaid, are deducted here at last month's daily rate.
function leaveAdjustment(ctx, carry) {
    const out = { days: 0, amount: 0, notes: [], stillPending: [] };
    const snap = carry.snapshot;
    if (!snap) return out;
    for (const item of snap.calc.pendingDates || []) {
        for (const id of item.ids || []) {
            const req = ctx.requests.find((r) => r.id === id);
            if (!req) continue;
            const share = E.amountOf(req);
            const label = `${E.TYPE_LABELS[req.type]} on ${E.formatKey(item.date)}`;
            if (req.status === "pending") {
                out.stillPending.push({ date: item.date, ids: [id] });
                out.notes.push(`${label} is still pending. It is checked again on the next payslip.`);
            } else if (req.status === "rejected") {
                out.days += share;
                out.notes.push(`${label} was rejected after the ${monthName(carry.prevMonth)} payslip. The day was not worked, so it is deducted as unpaid.`);
            } else {
                const a = (ctx.summary.allocation[id] || []).find((x) => x.date === item.date);
                if (a && !a.paid) {
                    out.days += share;
                    out.notes.push(`${label} was approved as unpaid after the ${monthName(carry.prevMonth)} payslip (${a.reason}).`);
                }
            }
        }
    }
    out.amount = round2(out.days * snap.calc.dailyRate);
    return out;
}

function cleanInputs(raw) {
    const r = raw || {};
    const n = (v) => round2(Math.max(0, Number(v) || 0));
    const overrides = {};
    for (const key of ATTENDANCE_FIELDS) {
        const v = r.overrides && r.overrides[key];
        if (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0) overrides[key] = round2(v);
    }
    return {
        allowance: n(r.allowance),
        bonus: n(r.bonus),
        incentives: n(r.incentives),
        advance: n(r.advance),
        units: n(r.units),
        remarks: String(r.remarks || "").trim().slice(0, 1000),
        overrides,
    };
}

function calculate(emp, month, inputs, rules, cache) {
    const days = monthDays(month);
    const freelancer = isFreelancer(emp);
    const notes = [];
    const employedDays = days.filter((d) => employedOn(emp, d)).length;
    const carry = carryFrom(emp.id, month);
    const paidBefore = $app.findRecordsByFilter("payroll_payments", "user = {:u} && month < {:m}", "", 1, 0, { u: emp.id, m: carry.prevMonth }).length > 0;
    if (carry.amount > 0) notes.push(`Prev Month: ${rupees(carry.amount)} still owed from the ${monthName(carry.prevMonth)} payslip.`);
    else if (!carry.snapshot && paidBefore && employedOn(emp, carry.prevMonth + "-28")) {
        notes.push(`${monthName(carry.prevMonth)} has no payment recorded, so nothing is carried from it. Pay it on its own month.`);
    }
    const ctx = freelancer ? null : leaveContext(emp.id, month, cache);
    const adjustment = freelancer ? { days: 0, amount: 0, notes: [], stillPending: [] } : leaveAdjustment(ctx, carry);
    notes.push(...adjustment.notes);

    const c = {
        month,
        freelancer,
        daysInMonth: days.length,
        employedDays,
        prevMonth: carry.amount,
        carriedFrom: carry.amount > 0 ? carry.prevMonth : null,
        adjustmentDays: adjustment.days,
        adjustmentAmount: adjustment.amount,
        allowance: inputs.allowance,
        bonus: inputs.bonus,
        incentives: inputs.incentives,
        advance: inputs.advance,
        remarks: inputs.remarks,
    };

    if (freelancer) {
        c.units = inputs.units;
        c.rate = emp.rate;
        c.rateBasis = emp.rate_basis;
        c.salary = round2(c.units * c.rate);
        c.dailyRate = 0;
        c.hourlyRate = 0;
        c.check = true;
        c.workingDays = 0;
        c.system = { present: 0, paid: 0, unpaid: 0, overtimeHours: 0, tardinessHours: 0 };
        c.used = Object.assign({}, c.system);
        c.pendingDates = [];
        if (!c.units) notes.push(`Enter the ${c.rateBasis === "day" ? "days" : "hours"} worked this month.`);
    } else {
        const a = attendance(emp, ctx, month, rules);
        const shortHours = a.shortMinutes / 60;
        c.system = {
            present: round2(a.present),
            paid: round2(a.paid),
            unpaid: round2(a.unpaid),
            overtimeHours: round2(a.overtimeMinutes / 60),
            tardinessHours: round2(Math.max(0, shortHours - rules.tardinessGraceHours)),
        };
        c.used = {};
        for (const key of ATTENDANCE_FIELDS) {
            const o = inputs.overrides[key];
            c.used[key] = o !== undefined ? o : c.system[key];
            if (o !== undefined && o !== c.system[key]) notes.push(`${ATTENDANCE_LABELS[key]} set by admin to ${o} (system: ${c.system[key]}).`);
        }
        Object.assign(c, { pending: a.pending, off: a.off, notEmployed: a.notEmployed, missing: a.missing, missingDates: a.missingDates, upcoming: a.upcoming, workingDays: a.workingDays });
        c.checkTotal = round2(c.used.present + c.used.paid + c.used.unpaid + a.pending + a.off + a.notEmployed);
        c.check = Math.abs(c.checkTotal - days.length) < 0.001;
        c.pendingDates = a.pendingDates.concat(adjustment.stillPending);
        if (shortHours > 0) notes.push(`Tardiness: ${round2(shortHours)} h short this month, minus the ${rules.tardinessGraceHours} h monthly grace.`);
        if (a.pending) {
            notes.push(`${a.pending} day${a.pending === 1 ? "" : "s"} of pending leave (${a.pendingDates.map((x) => E.formatKey(x.date)).join(", ")}) are paid as normal for now. Once decided, any unpaid day is deducted on the next payslip.`);
        }
        if (!c.check) {
            if (a.missingDates.length) notes.push(`No tracked time and no leave on ${a.missingDates.map(E.formatKey).join(", ")}. Record leave for it, or set the days by hand.`);
            if (a.upcoming) notes.push(`${a.upcoming} working day${a.upcoming === 1 ? " is" : "s are"} still to come. The Check passes once the month is over.`);
            notes.push(`Check: ${c.checkTotal} of ${days.length} days are accounted for.`);
        }
        c.dailyRate = emp.basic_salary / days.length;
        c.hourlyRate = c.dailyRate / rules.paidHoursPerDay;
        c.salary = round2((emp.basic_salary * employedDays) / days.length);
        if (employedDays < days.length) {
            notes.push(
                emp.join_date > days[0]
                    ? `Joined ${E.formatKey(emp.join_date)}: salary for ${employedDays} of ${days.length} days.`
                    : `Last day ${E.formatKey(emp.terminated_date)}: salary for ${employedDays} of ${days.length} days.`
            );
        }
        if (!emp.basic_salary) notes.push("No basic salary on the employee profile.");
    }

    c.overtimeAmount = round2(c.used.overtimeHours * c.hourlyRate * rules.overtimeMultiplier);
    c.unpaidAmount = round2(c.used.unpaid * c.dailyRate);
    c.tardinessAmount = round2(c.used.tardinessHours * c.hourlyRate);
    if (!freelancer && emp.terminated_date && emp.terminated_date.startsWith(month)) {
        notes.push("Final payslip. The leave balance is paid separately on the Leave payouts screen.");
    }
    c.totalEarnings = round2(c.salary + c.prevMonth + c.allowance + c.bonus + c.incentives + c.overtimeAmount);
    c.totalDeductions = round2(c.unpaidAmount + c.adjustmentAmount + c.tardinessAmount + c.advance);
    c.netPay = round2(c.totalEarnings - c.totalDeductions);
    // Prev Month was taxed on its own payslip, so it stays out of the TDS base.
    c.tds = Math.round((Math.max(0, c.netPay - c.prevMonth) * rules.tdsPercent) / 100);
    c.grossPayment = Math.round(c.netPay - c.tds);
    c.grossPayWords = rupeesInWords(c.grossPayment);
    if (c.prevMonth > 0 && c.tds) notes.push("TDS leaves out Prev Month, which was taxed on its own payslip.");
    if (c.netPay < 0) notes.push("NET PAY is negative. Check the deductions before paying.");
    c.notes = notes;
    return c;
}

function entryState(emp, month, config, cache) {
    const record = findEntry(emp.id, month);
    const snapshot = record ? parse(record.getString("snapshot"), null) : null;
    const inputs = cleanInputs(snapshot ? snapshot.inputs : parse(record && record.getString("inputs"), {}));
    const calc = snapshot ? snapshot.calc : calculate(emp, month, inputs, config.rules, cache);
    const payments = paymentsOf(emp.id, month);
    const paid = paidTotal(payments);
    const balance = round2(calc.grossPayment - paid);
    let status;
    if (!payments.length) {
        status = calc.freelancer && !calc.units ? `Needs ${calc.rateBasis === "day" ? "days" : "hours"}` : calc.check ? "Ready" : "Check failed";
    } else {
        status = balance > 0 ? "Partly paid" : "Paid";
    }
    const next = findEntry(emp.id, shiftMonth(month, 1));
    const nextSnap = next ? parse(next.getString("snapshot"), null) : null;
    return {
        record,
        snapshot,
        inputs,
        calc,
        payments,
        paid,
        balance,
        status,
        frozen: !!snapshot,
        frozen_at: record ? record.getString("frozen_at") : "",
        unsent: payments.filter((p) => !p.sent_at).length,
        carried_into: !!(nextSnap && nextSnap.calc.carriedFrom === month),
    };
}

function inPayrollMonth(emp, month) {
    if (!emp.has_profile) return false;
    const days = monthDays(month);
    const employed = emp.join_date <= days[days.length - 1] && (!emp.terminated_date || emp.terminated_date >= days[0]);
    if (!employed) return false;
    return emp.status !== "Inactive" || paymentsOf(emp.id, month).length > 0;
}

// ── leave payouts (Sec. 49) ─────────────────────────────────────────────

function payoutAmounts(salary, days, dueDate, rules) {
    const dailyRate = salary / monthDays(dueDate.slice(0, 7)).length;
    const amount = round2(days * dailyRate);
    const tds = Math.round((amount * rules.tdsPercent) / 100);
    const gross = Math.round(amount - tds);
    return { daily_rate: dailyRate, amount, tds, gross, words: rupeesInWords(gross) };
}

const payoutNumber = (uid, kind, year) => `${uid}-LEAVE-${kind === "final" ? "FINAL" : year}`;

// Year end: General and Sick days above the caps on the leave year end.
// Final: the whole balance on the last day of employment (no year-end payout
// in the year an employee leaves). Before the due date, days are projected.
function livePayout(emp, year, config) {
    if (!emp.has_profile || isFreelancer(emp)) return null;
    if (emp.join_date > `${year}-12-31`) return null;
    if (emp.terminated_date && emp.terminated_date < `${year}-01-01`) return null;
    const final = !!(emp.terminated_date && emp.terminated_date.startsWith(String(year)));
    const ctx = E.buildContext(emp.id);
    const summary = E.summarize(ctx);
    let general, sick, due;
    if (final) {
        general = summary.balance.general;
        sick = summary.balance.sick;
        due = emp.terminated_date;
    } else {
        const s = summary.allSettlements.find((x) => x.year === year);
        if (!s) return null;
        general = s.general;
        sick = s.sick;
        due = s.date;
    }
    general = round2(Math.max(0, general));
    sick = round2(Math.max(0, sick));
    const days = round2(general + sick);
    if (!final && !days) return null;
    const kind = final ? "final" : "year_end";
    return Object.assign(
        { user: emp.id, name: emp.name, kind, year, due_date: due, general, sick, days, number: payoutNumber(emp.id, kind, year) },
        payoutAmounts(emp.basic_salary, days, due, config.rules)
    );
}

function payoutRecordView(r) {
    const snap = parse(r.getString("snapshot"), {});
    return Object.assign({}, snap.item || {}, {
        id: r.id,
        paid_on: r.getString("paid_on"),
        sent_at: r.getString("sent_at"),
        number: r.getString("number"),
        employee: snap.employee || null,
        frozen: true,
    });
}

function payoutItems(year, config) {
    const paid = $app.findRecordsByFilter("leave_payouts", "year = {:y}", "due_date", 2000, 0, { y: year }).map(payoutRecordView);
    const paidKeys = new Set(paid.map((p) => `${p.user}|${p.kind}`));
    const live = [];
    for (const uid of verifiedUsers()) {
        const emp = employeeOf(uid);
        const item = livePayout(emp, year, config);
        if (item && !paidKeys.has(`${uid}|${item.kind}`)) live.push(item);
    }
    const today = E.todayKey();
    return paid
        .concat(live.map((x) => Object.assign(x, { frozen: false, payable: x.due_date <= today })))
        .sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : a.name < b.name ? -1 : 1));
}

function payPayout(uid, kind, year, date, config) {
    if (!E.isKey(date)) fail("Choose the payment date.");
    const emp = employeeOf(uid);
    const item = livePayout(emp, year, config);
    if (!item || item.kind !== kind) fail("This payout is not due.");
    try {
        $app.findFirstRecordByFilter("leave_payouts", "user = {:u} && kind = {:k} && year = {:y}", { u: uid, k: kind, y: year });
        fail("This payout was already paid.");
    } catch (err) {
        if (err instanceof BadRequestError) throw err;
    }
    if (item.due_date > E.todayKey()) fail(`${emp.name}'s payout is due on ${E.formatKey(item.due_date)}.`);
    if (date < item.due_date) fail("The payment date can't be before the due date.");
    if (!emp.legal_name) fail(`Add ${emp.name}'s legal name to the employee profile first.`);
    if (!emp.basic_salary) fail(`Add ${emp.name}'s basic salary to the employee profile first.`);
    const r = new Record($app.findCollectionByNameOrId("leave_payouts"));
    r.set("user", uid);
    r.set("kind", kind);
    r.set("year", year);
    r.set("due_date", item.due_date);
    r.set("paid_on", date);
    r.set("number", item.number);
    r.set("snapshot", JSON.stringify({ item, employee: emp, rules: config.rules, rule_version: config.version }));
    $app.save(r);
    return r;
}

// ── handlers ────────────────────────────────────────────────────────────

function requireAdmin(e) {
    if (!(e.hasSuperuserAuth() || (e.auth != null && e.auth.getBool("is_admin")))) throw new ForbiddenError("Admins only.");
}
function body(e) {
    return e.requestInfo().body || {};
}
function query(e, key) {
    return (e.requestInfo().query || {})[key] || "";
}
function monthParam(raw) {
    const m = String(raw || "");
    if (/^\d{4}-\d{2}$/.test(m)) return m;
    return shiftMonth(E.todayKey().slice(0, 7), -1); // last month by default
}
function userParam(raw) {
    const uid = String(raw || "");
    try {
        $app.findRecordById("users", uid);
    } catch (_) {
        throw new NotFoundError("Employee not found.");
    }
    return uid;
}

function rulesView(config) {
    return { rules: config.rules, version: config.version, defaults: DEFAULT_RULES };
}

function getConfig(e) {
    requireAdmin(e);
    return e.json(200, rulesView(loadRules()));
}

function putConfig(e) {
    requireAdmin(e);
    const incoming = body(e).rules || {};
    const config = loadRules();
    const next = {};
    for (const key of Object.keys(DEFAULT_RULES)) {
        const v = incoming[key] === undefined ? config.rules[key] : Number(incoming[key]);
        if (!Number.isFinite(v) || v < 0) fail("Payroll rule values must be zero or more.");
        next[key] = v;
    }
    if (next.paidHoursPerDay <= 0 || next.workedHours <= 0) fail("Hours per day must be more than zero.");
    if (next.tdsPercent > 100) fail("TDS can't be more than 100%.");
    let record = config.record;
    if (!record) record = new Record($app.findCollectionByNameOrId("payroll_config"));
    record.set("rules", JSON.stringify(next));
    record.set("version", config.version + 1);
    $app.save(record);
    return e.json(200, rulesView(loadRules()));
}

function monthOverview(e) {
    requireAdmin(e);
    const month = monthParam(query(e, "month"));
    const config = loadRules();
    const cache = {};
    const rows = [];
    for (const uid of verifiedUsers()) {
        const emp = employeeOf(uid);
        if (!inPayrollMonth(emp, month)) continue;
        const s = entryState(emp, month, config, cache);
        rows.push({
            user: uid,
            name: emp.name,
            employment_type: emp.employment_type,
            status: s.status,
            gross: s.calc.grossPayment,
            paid: s.paid,
            balance: s.balance,
            unsent: s.unsent,
            frozen: s.frozen,
        });
    }
    rows.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    const payouts = payoutItems(+month.slice(0, 4), config).filter((p) => p.due_date.startsWith(month));
    const sum = (list, key) => round2(list.reduce((n, x) => n + (Number(x[key]) || 0), 0));
    const missingProfiles = verifiedUsers().filter((uid) => !E.findProfileRecord(uid)).length;
    return e.json(200, {
        month,
        today: E.todayKey(),
        rows,
        payouts,
        totals: {
            gross: sum(rows, "gross"),
            paid: sum(rows, "paid"),
            balance: sum(rows, "balance"),
            payouts: sum(payouts, "gross"),
            combined: round2(sum(rows, "gross") + sum(payouts, "gross")),
        },
        missing_profiles: missingProfiles,
        rules: config.rules,
    });
}

function entryView(emp, month, s) {
    return {
        user: emp.id,
        month,
        month_label: monthName(month),
        next_month_label: monthName(shiftMonth(month, 1)),
        employee: s.snapshot ? s.snapshot.employee : emp,
        inputs: s.inputs,
        calc: s.calc,
        payments: s.payments,
        paid: s.paid,
        balance: s.balance,
        status: s.status,
        frozen: s.frozen,
        frozen_at: s.frozen_at,
        carried_into: s.carried_into,
        can_pay: !s.carried_into && s.balance > 0 && (s.frozen || (s.calc.check && s.calc.netPay >= 0 && (!s.calc.freelancer || s.calc.units > 0))),
    };
}

function getEntry(e) {
    requireAdmin(e);
    const uid = userParam(query(e, "user"));
    const month = monthParam(query(e, "month"));
    const emp = employeeOf(uid);
    return e.json(200, entryView(emp, month, entryState(emp, month, loadRules(), {})));
}

function saveEntry(e) {
    requireAdmin(e);
    const b = body(e);
    const uid = userParam(b.user);
    const month = monthParam(b.month);
    let record = findEntry(uid, month);
    if (record && record.getString("snapshot")) fail("This month is frozen by a payment. Corrections go on the next month.");
    if (!record) {
        record = new Record($app.findCollectionByNameOrId("payroll_entries"));
        record.set("user", uid);
        record.set("month", month);
    }
    record.set("inputs", JSON.stringify(cleanInputs(b.inputs)));
    $app.save(record);
    const emp = employeeOf(uid);
    return e.json(200, entryView(emp, month, entryState(emp, month, loadRules(), {})));
}

function payEntry(e) {
    requireAdmin(e);
    const b = body(e);
    const uid = userParam(b.user);
    const month = monthParam(b.month);
    const amount = round2(b.amount);
    const date = String(b.date || "");
    const config = loadRules();
    const emp = employeeOf(uid);
    const s = entryState(emp, month, config, {});
    if (s.carried_into) fail(`This balance was carried into ${monthName(shiftMonth(month, 1))} as Prev Month. Pay it there.`);
    if (!E.isKey(date)) fail("Choose the payment date.");
    if (date > E.todayKey()) fail("The payment date can't be in the future.");
    if (!(amount > 0)) fail("Enter the amount paid.");
    if (amount > s.balance + 0.001) fail(`The balance is ${rupees(s.balance)}.`);
    if (!s.frozen) {
        if (!emp.legal_name) fail(`Add ${emp.name}'s legal name to the employee profile first.`);
        if (s.calc.freelancer && !s.calc.units) fail(`Enter the ${s.calc.rateBasis === "day" ? "days" : "hours"} worked first.`);
        if (!s.calc.check) fail("The Check fails. Account for every day before paying.");
        if (s.calc.netPay < 0) fail("NET PAY is negative. Check the deductions before paying.");
    }
    $app.runInTransaction((txApp) => {
        let record = s.record;
        if (!s.frozen) {
            if (!record) {
                record = new Record(txApp.findCollectionByNameOrId("payroll_entries"));
                record.set("user", uid);
                record.set("month", month);
                record.set("inputs", JSON.stringify(s.inputs));
            }
            record.set("snapshot", JSON.stringify({ month, employee: emp, calc: s.calc, inputs: s.inputs, rules: config.rules, rule_version: config.version }));
            record.set("frozen_at", nowIso());
            txApp.save(record);
        }
        const n = s.payments.length + 1;
        const p = new Record(txApp.findCollectionByNameOrId("payroll_payments"));
        p.set("user", uid);
        p.set("month", month);
        p.set("n", n);
        p.set("amount", amount);
        p.set("paid_on", date);
        p.set("number", `${uid}-PAY-${month}-${n}`);
        txApp.save(p);
    });
    return e.json(200, entryView(emp, month, entryState(emp, month, config, {})));
}

// Payslip document data for one payment: the frozen month and this payment.
function getPayment(e) {
    requireAdmin(e);
    let p;
    try {
        p = $app.findRecordById("payroll_payments", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Payslip not found.");
    }
    const uid = p.getString("user");
    const month = p.getString("month");
    const entry = findEntry(uid, month);
    const snap = entry ? parse(entry.getString("snapshot"), null) : null;
    if (!snap) throw new NotFoundError("Payslip not found.");
    const payments = paymentsOf(uid, month);
    const n = p.getInt("n");
    const before = paidTotal(payments, n);
    const after = round2(snap.calc.grossPayment - before - p.getFloat("amount"));
    return e.json(200, {
        id: p.id,
        number: p.getString("number"),
        n,
        amount: p.getFloat("amount"),
        paid_on: p.getString("paid_on"),
        sent_at: p.getString("sent_at"),
        month,
        month_label: monthName(month),
        next_month_label: monthName(shiftMonth(month, 1)),
        employee: snap.employee,
        calc: snap.calc,
        multiple: payments.length > 1 || after > 0,
        before,
        after: Math.max(0, after),
    });
}

function markPaymentSent(e) {
    requireAdmin(e);
    let p;
    try {
        p = $app.findRecordById("payroll_payments", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Payslip not found.");
    }
    if (!p.getString("sent_at")) {
        p.set("sent_at", nowIso());
        $app.save(p);
    }
    return e.json(200, { ok: true });
}

function listPayouts(e) {
    requireAdmin(e);
    const y = query(e, "year");
    const year = /^\d{4}$/.test(y) ? +y : +E.todayKey().slice(0, 4);
    const items = payoutItems(year, loadRules());
    return e.json(200, { year, today: E.todayKey(), items });
}

function payOnePayout(e) {
    requireAdmin(e);
    const b = body(e);
    const config = loadRules();
    const r = payPayout(userParam(b.user), String(b.kind), Number(b.year), String(b.date || ""), config);
    return e.json(200, payoutRecordView(r));
}

function payDuePayouts(e) {
    requireAdmin(e);
    const year = Number(body(e).year);
    const config = loadRules();
    const today = E.todayKey();
    const due = payoutItems(year, config).filter((x) => !x.frozen && x.payable);
    const paid = [];
    const failed = [];
    for (const item of due) {
        try {
            payPayout(item.user, item.kind, year, today, config);
            paid.push(item.name);
        } catch (err) {
            failed.push(`${item.name}: ${err.message || err}`);
        }
    }
    return e.json(200, { paid, failed });
}

function getPayout(e) {
    requireAdmin(e);
    try {
        return e.json(200, payoutRecordView($app.findRecordById("leave_payouts", e.request.pathValue("id"))));
    } catch (_) {
        throw new NotFoundError("Payout not found.");
    }
}

function markPayoutSent(e) {
    requireAdmin(e);
    let r;
    try {
        r = $app.findRecordById("leave_payouts", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Payout not found.");
    }
    if (!r.getString("sent_at")) {
        r.set("sent_at", nowIso());
        $app.save(r);
    }
    return e.json(200, { ok: true });
}

// Payslips and payout slips for the employee profile.
function slipsFor(uid) {
    const payslips = $app.findRecordsByFilter("payroll_payments", "user = {:u}", "-month,-n", 500, 0, { u: uid }).map((p) => ({
        id: p.id,
        number: p.getString("number"),
        month: p.getString("month"),
        month_label: monthName(p.getString("month")),
        amount: p.getFloat("amount"),
        paid_on: p.getString("paid_on"),
        sent_at: p.getString("sent_at"),
    }));
    const payouts = $app.findRecordsByFilter("leave_payouts", "user = {:u}", "-due_date", 100, 0, { u: uid }).map(payoutRecordView);
    return { payslips, payouts };
}

module.exports = {
    EMPLOYMENT_TYPES,
    STATUSES,
    DEFAULT_RULES,
    rupeesInWords,
    loadRules,
    employeeOf,
    calculate,
    cleanInputs,
    slipsFor,
    getConfig,
    putConfig,
    monthOverview,
    getEntry,
    saveEntry,
    payEntry,
    getPayment,
    markPaymentSent,
    listPayouts,
    payOnePayout,
    payDuePayouts,
    getPayout,
    markPayoutSent,
};
