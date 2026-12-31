/// <reference path="../pb_data/types.d.ts" />

// Leave rules engine (docs/modules/leave-payslip/architecture.md).
// Plain .js so PocketBase doesn't run it directly; leave_routes.pb.js loads it
// with require() inside each handler.
//
// Dates are "YYYY-MM-DD" keys in Nepal time. Maternity, Paternity and
// Education Leave are out of scope for this release (owner decision).

const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;
const DAY_MS = 86400000;

const TYPES = ["general", "sick", "mourning", "substitute"];
const TYPE_LABELS = {
    general: "General Leave",
    sick: "Sick Leave",
    mourning: "Mourning Leave",
    substitute: "Substitute Leave",
};
// These count working days and skip days off; Mourning is a calendar period.
const WORKING_DAY_TYPES = ["general", "sick", "substitute"];
const HALF_DAY_TYPES = ["general", "sick", "substitute"];
const ACTIVE = ["pending", "approved"];

const MOURNING_RELATIONS = {
    spouse: "Spouse",
    father: "Father",
    mother: "Mother",
    father_in_law: "Father-in-law",
    mother_in_law: "Mother-in-law",
    other: "Other relation",
};

const DEFAULT_RULES = {
    general: { presentDaysPerDay: 20, cap: 90, noticeDays: 2 },
    sick: { joinCutoffDay: 15, cap: 45, backDays: 3, aheadDays: 14, appointmentAfterDays: 2, plannedMaxDays: 2, noteRunDays: 3 },
    mourning: { statutoryDays: 13, otherPaidDays: 5, otherMaxDays: 13, backDays: 5 },
    substitute: { windowDays: 21, maxConsecutive: 3 },
    public: { baseline: 13, baselineWomen: 14 },
    // Leave year end (Sec. 50): balances above the caps are paid out on this
    // date each year. 31 December when the employment contract uses the
    // calendar year; set it to the fiscal year end otherwise.
    year: { endMonth: 12, endDay: 31 },
};

// ── dates ────────────────────────────────────────────────────────────────

function parseKey(key) {
    const p = key.split("-");
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
}
function keyOf(date) {
    return date.toISOString().slice(0, 10);
}
function isKey(key) {
    return typeof key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(key) && keyOf(parseKey(key)) === key;
}
function addDays(key, n) {
    return keyOf(new Date(parseKey(key).getTime() + n * DAY_MS));
}
function diffDays(a, b) {
    return Math.round((parseKey(b) - parseKey(a)) / DAY_MS);
}
function weekday(key) {
    return parseKey(key).getUTCDay();
}
function nepalKey(date) {
    return keyOf(new Date(date.getTime() + NEPAL_OFFSET_MS));
}
function todayKey() {
    return nepalKey(new Date());
}
function monthEnd(key) {
    const d = parseKey(key.slice(0, 7) + "-01");
    return keyOf(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}
function nextMonthStart(key) {
    return addDays(monthEnd(key), 1);
}
function pbTime(date) {
    return date.toISOString().replace("T", " ");
}
function splitDates(text) {
    return (text || "").split(",").map((s) => s.trim()).filter(Boolean);
}
function round1(n) {
    return Math.round(n * 10) / 10;
}

// ── configuration ───────────────────────────────────────────────────────

function loadConfig() {
    let record = null;
    try {
        record = $app.findFirstRecordByFilter("leave_config", "id != ''");
    } catch (_) {}
    let saved = {};
    try {
        saved = JSON.parse((record && record.getString("rules")) || "{}") || {};
    } catch (_) {}
    const rules = {};
    for (const group of Object.keys(DEFAULT_RULES)) {
        rules[group] = Object.assign({}, DEFAULT_RULES[group]);
        const values = saved[group] || {};
        for (const key of Object.keys(rules[group])) {
            const v = Number(values[key]);
            if (values[key] !== undefined && Number.isFinite(v) && v >= 0) rules[group][key] = v;
        }
    }
    return { rules, version: record ? record.getInt("version") || 1 : 1, record };
}

// ── holidays ────────────────────────────────────────────────────────────

function holidayFromRecord(r) {
    return {
        id: r.id,
        start: r.getString("start"),
        days: Math.max(1, r.getInt("days") || 1),
        name: r.getString("name"),
        kind: r.getString("kind"),
        recurring: r.getBool("recurring"),
        women_only: r.getBool("women_only"),
        statutory: r.getBool("statutory"),
    };
}

function loadHolidays() {
    return $app.findRecordsByFilter("holidays", "id != ''", "start", 2000, 0).map(holidayFromRecord);
}

// The holiday or closure on `key`, or null. A one-off closure on a Saturday is
// skipped, because Saturday is already off.
function holidayOn(key, holidays) {
    const year = +key.slice(0, 4);
    for (const h of holidays) {
        for (let i = 0; i < h.days; i++) {
            const d = addDays(h.start, i);
            let hit;
            if (h.recurring) {
                hit = d.slice(5) === key.slice(5) && year >= +h.start.slice(0, 4);
            } else {
                hit = d === key;
            }
            if (!hit) continue;
            if (h.kind === "closure" && !h.recurring && weekday(key) === 6) continue;
            return h;
        }
    }
    return null;
}

// Day-off label for this employee, or "" for a working day.
function dayOff(key, gender, holidays) {
    const h = holidayOn(key, holidays);
    if (h && (!h.women_only || gender === "woman")) return h.name;
    if (weekday(key) === 6) return "Weekly off";
    return "";
}

// Every date a holiday record covers in `year` (recurring days expanded).
function holidayDatesInYear(h, year) {
    const out = [];
    for (let i = 0; i < h.days; i++) {
        let d = addDays(h.start, i);
        if (h.recurring) {
            if (year < +h.start.slice(0, 4)) continue;
            d = year + d.slice(4);
            if (!isKey(d)) continue; // 29 Feb outside leap years
        } else if (+d.slice(0, 4) !== year) {
            continue;
        }
        if (h.kind === "closure" && !h.recurring && weekday(d) === 6) continue;
        out.push(d);
    }
    return out;
}

// ── employees ───────────────────────────────────────────────────────────

function findProfileRecord(userId) {
    try {
        return $app.findFirstRecordByFilter("employees", "user = {:u}", { u: userId });
    } catch (_) {
        return null;
    }
}

// User records that staff and payroll lists cover: verified accounts, plus
// terminated people (unverified, but still owed final pay and restorable).
function staffUsers() {
    const left = {};
    for (const p of $app.findRecordsByFilter("employees", "terminated_date != ''", "", 2000, 0)) left[p.getString("user")] = true;
    return $app
        .findRecordsByFilter("users", "id != ''", "name", 2000, 0)
        .filter((u) => u.getBool("verified") || left[u.id]);
}

function loadProfile(userId) {
    const user = $app.findRecordById("users", userId);
    const r = findProfileRecord(userId);
    const created = nepalKey(new Date(user.getString("created").replace(" ", "T")));
    const join = (r && r.getString("join_date")) || created;
    const opening = (r && r.getString("opening_date")) || "";
    return {
        user_id: userId,
        name: user.getString("name") || user.getString("email").split("@")[0],
        email: user.getString("email"),
        has_profile: !!r,
        join_date: join,
        terminated_date: (r && r.getString("terminated_date")) || "",
        gender: (r && r.getString("gender")) || "",
        married: r ? r.getBool("married") : false,
        opening_date: opening,
        general_opening: r ? r.getFloat("general_opening") || 0 : 0,
        sick_opening: r ? r.getFloat("sick_opening") || 0 : 0,
    };
}

// ── requests ────────────────────────────────────────────────────────────

function requestFromRecord(r) {
    return {
        id: r.id,
        user: r.getString("user"),
        type: r.getString("type"),
        dates: splitDates(r.getString("dates")),
        half: r.getString("half"),
        status: r.getString("status"),
        reason: r.getString("reason"),
        appointment: r.getString("appointment"),
        document_required: r.getBool("document_required"),
        document: r.getString("document"),
        evidence_requested: r.getBool("evidence_requested"),
        extends: r.getString("extends"),
        relation: r.getString("relation"),
        religious: r.getBool("religious"),
        basis: r.getString("basis"),
        entitlement: r.getString("entitlement"),
        not_accepted: splitDates(r.getString("not_accepted")),
        admin_note: r.getString("admin_note"),
        decided_at: r.getString("decided_at"),
        created: r.getString("created"),
    };
}

function loadRequests(userId) {
    const filter = userId ? "user = {:u}" : "id != ''";
    return $app
        .findRecordsByFilter("leave_requests", filter, "created", 5000, 0, { u: userId || "" })
        .map(requestFromRecord);
}

// Dates actually taken as leave: a holiday added after booking takes its date
// out of a working-day leave.
function effectiveDates(req, gender, holidays) {
    if (WORKING_DAY_TYPES.indexOf(req.type) < 0) return req.dates.slice();
    return req.dates.filter((d) => !dayOff(d, gender, holidays));
}

function amountOf(req) {
    return req.half ? 0.5 : 1;
}

function isRight(req) {
    return req.type === "sick" || (req.type === "mourning" && req.basis === "statutory");
}

// ── tracked time ────────────────────────────────────────────────────────

// Net tracked seconds per Nepal date for one user, between two keys (inclusive).
function workByDay(userId, fromKey, toKey) {
    const out = {};
    const from = new Date(parseKey(fromKey).getTime() - NEPAL_OFFSET_MS);
    const to = new Date(parseKey(addDays(toKey, 1)).getTime() - NEPAL_OFFSET_MS);
    const now = new Date();
    const PER_PAGE = 500;
    for (let page = 0; ; page++) {
        const rows = $app.findRecordsByFilter(
            "work_sessions",
            "user_id = {:u} && clock_in >= {:f} && clock_in < {:t}",
            "clock_in",
            PER_PAGE,
            page * PER_PAGE,
            { u: userId, f: pbTime(from), t: pbTime(to) }
        );
        for (const s of rows) {
            const start = new Date(s.getString("clock_in").replace(" ", "T"));
            if (Number.isNaN(start.getTime())) continue;
            const endText = s.getString("clock_out");
            const end = endText ? new Date(endText.replace(" ", "T")) : now;
            const net = Math.max(0, Math.floor((end - start) / 1000) - (s.getInt("total_break_seconds") || 0));
            const key = nepalKey(start);
            out[key] = (out[key] || 0) + net;
        }
        if (rows.length < PER_PAGE) break;
    }
    return out;
}

// ── ledger and date-level allocation ────────────────────────────────────

// ctx: { profile, rules, holidays, today, work, requests }
function ledgerStart(profile) {
    return profile.opening_date || profile.join_date;
}

function sickCredits(ctx, horizon) {
    const p = ctx.profile;
    const out = [];
    const stop = p.terminated_date && p.terminated_date < horizon ? p.terminated_date : horizon;
    let next;
    if (p.opening_date) {
        next = nextMonthStart(p.opening_date);
    } else {
        if (+p.join_date.slice(8) <= ctx.rules.sick.joinCutoffDay && p.join_date <= stop) {
            out.push({ date: p.join_date, amount: 1 });
        }
        next = nextMonthStart(p.join_date);
    }
    while (next <= stop) {
        out.push({ date: next, amount: 1 });
        next = nextMonthStart(next);
    }
    return out;
}

// Present Days: working days with tracked time. An approved half-day leave
// date counts 0.5; a full leave day counts 0.
function presentDays(ctx, fromKey, toKey, leaveByDate) {
    let n = 0;
    for (let d = fromKey; d <= toKey; d = addDays(d, 1)) {
        if (dayOff(d, ctx.profile.gender, ctx.holidays)) continue;
        if (!(ctx.work[d] > 0)) continue;
        const leave = leaveByDate[d] || 0;
        n += Math.max(0, 1 - leave);
    }
    return n;
}

// General Leave accrues daily (owner decision): each Present Day credits
// 1/20 of a day (= 8 h ÷ 160 h) on that date, so leave later in the month can
// use what was earned earlier in it. Only days before today are credited;
// today's session is still in progress.
function generalCredits(ctx, leaveByDate) {
    const p = ctx.profile;
    const out = [];
    const start = p.opening_date ? addDays(p.opening_date, 1) : p.join_date;
    let stop = addDays(ctx.today, -1);
    if (p.terminated_date && p.terminated_date < stop) stop = p.terminated_date;
    const perDay = 1 / ctx.rules.general.presentDaysPerDay;
    for (let d = start; d <= stop; d = addDays(d, 1)) {
        const present = presentDays(ctx, d, d, leaveByDate);
        if (present > 0) out.push({ date: d, amount: present * perDay, present });
    }
    return out;
}

// Daily General credits are 1/20 each; summing them in floating point can
// land a hair under a whole day, so balance checks allow a tiny tolerance.
const EPS = 1e-9;

function decideUse(entry, bal, rules) {
    const req = entry.req;
    const amt = entry.amount - EPS;
    const chargeGeneral = (why) => {
        if (bal.general >= amt) {
            bal.general -= entry.amount;
            return { paid: true, reason: `${why}; charged to General Leave` };
        }
        return { paid: false, reason: `${why}; General Leave balance exhausted` };
    };
    if (req.type === "general") {
        if (bal.general >= amt) {
            bal.general -= entry.amount;
            return { paid: true, reason: "Paid from General Leave balance" };
        }
        return { paid: false, reason: "General Leave balance exhausted" };
    }
    if (req.type === "sick") {
        if (bal.sick >= amt) {
            bal.sick -= entry.amount;
            return entry.notAccepted
                ? { paid: false, reason: "Evidence not accepted; sick balance used" }
                : { paid: true, reason: "Paid from accumulated sick balance" };
        }
        return { paid: false, reason: entry.notAccepted ? "Evidence not accepted" : "Sick balance exhausted" };
    }
    if (req.type === "mourning") {
        if (entry.notAccepted) return chargeGeneral("Not accepted");
        if (req.basis === "statutory") return { paid: true, reason: "Statutory mourning leave (Sec. 48)" };
        if (entry.index < rules.mourning.otherPaidDays) {
            return { paid: true, reason: `Mourning: first ${rules.mourning.otherPaidDays} days are paid` };
        }
        return req.status === "approved"
            ? { paid: true, reason: "Approved by the employer" }
            : { paid: true, reason: "Paid if the employer approves" };
    }
    if (req.type === "substitute") return { paid: true, reason: "Substitute for holiday work" };
    return { paid: false, reason: "Unknown leave type" };
}

// Runs the Sec. 49 ledger in date order over `requests` (already filtered to
// the ones that consume balance). Scheduled sick credits run up to the last
// leave date when allocating, and only up to today for displayed balances.
function runLedger(ctx, requests, forBalance) {
    const p = ctx.profile;
    const rules = ctx.rules;
    const entries = [];
    const approvedLeave = {};
    for (const req of requests) {
        const dates = effectiveDates(req, p.gender, ctx.holidays);
        dates.forEach((date, index) => {
            entries.push({ date, req, index, amount: amountOf(req), notAccepted: req.not_accepted.indexOf(date) >= 0 });
            if (req.status === "approved") approvedLeave[date] = (approvedLeave[date] || 0) + amountOf(req);
        });
    }
    let horizon = ctx.today;
    if (!forBalance) for (const e of entries) if (e.date > horizon) horizon = e.date;

    const events = [];
    for (const c of sickCredits(ctx, horizon)) events.push({ date: c.date, order: 0, kind: "sick", amount: c.amount });
    for (const c of generalCredits(ctx, approvedLeave)) events.push({ date: c.date, order: 0, kind: "general", amount: c.amount });
    for (const e of entries) events.push({ date: e.date, order: 1, kind: "use", entry: e });
    const startYear = +ledgerStart(p).slice(0, 4);
    const lastYear = Math.max(+horizon.slice(0, 4), +ctx.today.slice(0, 4));
    const endMmDd = `${String(rules.year.endMonth).padStart(2, "0")}-${String(rules.year.endDay).padStart(2, "0")}`;
    for (let y = startYear; y <= lastYear; y++) {
        const date = `${y}-${endMmDd}`;
        if (!isKey(date) || date < ledgerStart(p)) continue;
        // An opening balance is the balance after that day's settlement.
        if (p.opening_date && date <= p.opening_date) continue;
        if (p.terminated_date && p.terminated_date <= date) break; // final settlement instead
        if (forBalance && date >= ctx.today) break; // excess can still be taken until year end
        events.push({ date, order: 2, kind: "settle" });
    }
    events.sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        if (a.order !== b.order) return a.order - b.order;
        if (a.entry && b.entry && a.entry.req.created !== b.entry.req.created) return a.entry.req.created < b.entry.req.created ? -1 : 1;
        return 0;
    });

    const bal = { general: p.general_opening, sick: p.sick_opening };
    const allocation = {};
    const settlements = [];
    for (const ev of events) {
        if (ev.kind === "sick") bal.sick += ev.amount;
        else if (ev.kind === "general") bal.general += ev.amount;
        else if (ev.kind === "use") {
            const e = ev.entry;
            const result = decideUse(e, bal, rules);
            (allocation[e.req.id] = allocation[e.req.id] || []).push({
                date: e.date,
                amount: e.amount,
                paid: result.paid,
                reason: result.reason,
            });
        } else if (ev.kind === "settle") {
            const general = Math.max(0, bal.general - rules.general.cap);
            const sick = Math.max(0, bal.sick - rules.sick.cap);
            bal.general -= general;
            bal.sick -= sick;
            settlements.push({ year: +ev.date.slice(0, 4), date: ev.date, general: round1(general), sick: round1(sick), past: ev.date < ctx.today });
        }
    }
    return { allocation, balance: { general: bal.general, sick: bal.sick }, settlements };
}

// Balances and per-request allocation for one employee.
// `extra`: a pending request to allocate provisionally on top of approved leave.
function summarize(ctx, extra) {
    const approved = ctx.requests.filter((r) => r.status === "approved");
    const forAllocation = extra && extra.status !== "approved" ? approved.concat([extra]) : approved;
    const alloc = runLedger(ctx, forAllocation, false);
    const active = ctx.requests.filter((r) => ACTIVE.indexOf(r.status) >= 0);
    const shown = runLedger(ctx, active, true);
    return {
        allocation: alloc.allocation,
        settlements: alloc.settlements.filter((s) => s.past && (s.general > 0 || s.sick > 0)),
        // Every year-end settlement, including this year's projection (payouts).
        allSettlements: alloc.settlements,
        balance: { general: round1(Math.max(0, shown.balance.general)), sick: round1(Math.max(0, shown.balance.sick)) },
    };
}

function buildContext(userId, opts) {
    const o = opts || {};
    const profile = loadProfile(userId);
    const today = todayKey();
    const config = o.config || loadConfig();
    const holidays = o.holidays || loadHolidays();
    const requests = o.requests || loadRequests(userId);
    const workFrom = o.workFrom || ledgerStart(profile);
    return {
        profile,
        rules: config.rules,
        version: config.version,
        holidays,
        today,
        requests,
        work: workByDay(userId, workFrom < today ? workFrom : today, today),
    };
}

// ── substitute entitlements ─────────────────────────────────────────────

function workedFromRecord(r) {
    return {
        id: r.id,
        user: r.getString("user"),
        worked_date: r.getString("worked_date"),
        note: r.getString("note"),
        status: r.getString("status"),
        admin_note: r.getString("admin_note"),
        created: r.getString("created"),
    };
}

function loadWorked(userId) {
    const filter = userId ? "user = {:u}" : "id != ''";
    return $app.findRecordsByFilter("substitute_worked", filter, "worked_date", 5000, 0, { u: userId || "" }).map(workedFromRecord);
}

// Each worked date with its derived state: expired when unreviewed after the
// window, remaining = 1 day minus active substitute leave booked against it.
function entitlements(worked, requests, rules, today) {
    return worked.map((w) => {
        const deadline = addDays(w.worked_date, rules.substitute.windowDays);
        const status = w.status === "pending" && today > deadline ? "expired" : w.status;
        const used = requests
            .filter((r) => r.type === "substitute" && r.entitlement === w.id && ACTIVE.indexOf(r.status) >= 0)
            .reduce((n, r) => n + amountOf(r), 0);
        const remaining = status === "approved" ? Math.max(0, 1 - used) : 0;
        return Object.assign({}, w, {
            status,
            deadline,
            used,
            remaining,
            usable: status === "approved" && remaining > 0 && deadline >= today,
            revocable: status === "approved" && used === 0,
        });
    });
}

// ── validation helpers ──────────────────────────────────────────────────

function fail(msg) {
    throw new BadRequestError(msg);
}

function formatKey(key) {
    const d = parseKey(key);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// Dates for a booking. Working-day types start on a working day and skip days off.
function planDates(type, from, days, half, gender, holidays) {
    if (!isKey(from)) fail("Choose a valid start date.");
    const n = half ? 1 : Math.floor(Number(days));
    if (!(n >= 1) || n > 366) fail("Enter a number of days.");
    const dates = [];
    if (WORKING_DAY_TYPES.indexOf(type) >= 0) {
        const off = dayOff(from, gender, holidays);
        if (off) fail(`${formatKey(from)} is a day off (${off}). You don't need leave for it.`);
        let d = from;
        while (dates.length < n) {
            if (!dayOff(d, gender, holidays)) dates.push(d);
            d = addDays(d, 1);
        }
    } else {
        for (let i = 0; i < n; i++) dates.push(addDays(from, i));
    }
    return dates;
}

function nextWorkingDay(key, gender, holidays) {
    let d = addDays(key, 1);
    while (dayOff(d, gender, holidays)) d = addDays(d, 1);
    return d;
}

// Date → which halves are taken by the employee's own active leave.
function occupancy(ctx, excludeId) {
    const occ = {};
    for (const r of ctx.requests) {
        if (r.id === excludeId || ACTIVE.indexOf(r.status) < 0) continue;
        for (const d of effectiveDates(r, ctx.profile.gender, ctx.holidays)) {
            const o = (occ[d] = occ[d] || { first: false, second: false });
            if (r.half === "first" || r.half === "second") o[r.half] = true;
            else o.first = o.second = true;
        }
    }
    return occ;
}

function checkOverlap(ctx, dates, half, excludeId) {
    const occ = occupancy(ctx, excludeId);
    for (const d of dates) {
        const o = occ[d];
        if (!o) continue;
        if (half ? o[half] : o.first || o.second) {
            fail(`You already have leave on ${formatKey(d)}.`);
        }
    }
}

// Length of the consecutive sick run (working days; a day off does not break
// it) that would contain `dates`. A half day counts as a full day.
function sickRun(ctx, dates, excludeId) {
    const set = {};
    for (const r of ctx.requests) {
        if (r.type !== "sick" || r.id === excludeId || ACTIVE.indexOf(r.status) < 0) continue;
        for (const d of effectiveDates(r, ctx.profile.gender, ctx.holidays)) set[d] = true;
    }
    for (const d of dates) set[d] = true;
    const g = ctx.profile.gender;
    const sorted = dates.slice().sort();
    let first = sorted[0];
    for (;;) {
        let prev = addDays(first, -1);
        while (dayOff(prev, g, ctx.holidays)) prev = addDays(prev, -1);
        if (!set[prev]) break;
        first = prev;
    }
    let count = 0;
    for (let d = first; set[d]; d = nextWorkingDay(d, g, ctx.holidays)) count++;
    return count;
}

function mourningBasis(profile, relation, religious) {
    if (relation === "spouse" || religious) return "statutory";
    const parent = ["father", "mother", "father_in_law", "mother_in_law"].indexOf(relation) >= 0;
    if (parent && profile.gender === "woman" && profile.married) return "statutory";
    return "other";
}

function substituteRunLength(ctx, newDates, excludeId) {
    const set = {};
    for (const r of ctx.requests) {
        if (r.type !== "substitute" || r.id === excludeId || ACTIVE.indexOf(r.status) < 0) continue;
        for (const d of r.dates) set[d] = true;
    }
    let longest = 0;
    for (const d of newDates) set[d] = true;
    for (const d of newDates) {
        let a = d;
        while (set[addDays(a, -1)]) a = addDays(a, -1);
        let n = 0;
        for (let x = a; set[x]; x = addDays(x, 1)) n++;
        if (n > longest) longest = n;
    }
    return longest;
}

// Validates a new request or extension. Returns the fields to save.
// input: { type, from, days, half, reason, appointment, extends, relation,
//          religious, entitlement, has_document }
function validateNew(ctx, input) {
    const rules = ctx.rules;
    const today = ctx.today;
    const g = ctx.profile.gender;
    const type = input.type;
    if (TYPES.indexOf(type) < 0) fail("Choose a leave type.");
    if (ctx.profile.terminated_date && ctx.profile.terminated_date < today) fail("Your employment has ended.");
    const half = input.half === "first" || input.half === "second" ? input.half : "";
    if (half && HALF_DAY_TYPES.indexOf(type) < 0) fail("This leave can't be taken as a half day.");
    const reason = String(input.reason || "").trim();
    if (type !== "mourning" && !reason) fail("Add a reason.");

    const out = { type, half, reason, status: "pending", document_required: false };
    let from = String(input.from || "");
    let days = input.days;

    let base = null;
    if (input.extends) {
        base = ctx.requests.find((r) => r.id === input.extends);
        if (!base || base.type !== type) fail("The leave to extend was not found.");
        const ok = type === "sick" ? ACTIVE.indexOf(base.status) >= 0 : type === "general" ? base.status === "approved" : false;
        if (!ok) fail("This leave can't be extended.");
        const last = effectiveDates(base, g, ctx.holidays).slice(-1)[0] || base.dates.slice(-1)[0];
        from = nextWorkingDay(last, g, ctx.holidays);
        out.extends = base.id;
    }

    if (type === "mourning") {
        const relation = String(input.relation || "");
        if (!MOURNING_RELATIONS[relation]) fail("Choose the relation.");
        if (!isKey(from)) fail("Choose a valid start date.");
        if (from > today || diffDays(from, today) > rules.mourning.backDays) {
            fail(`Mourning leave can start today or up to ${rules.mourning.backDays} days back.`);
        }
        out.relation = relation;
        out.religious = !!input.religious;
        out.basis = mourningBasis(ctx.profile, relation, out.religious);
        if (out.basis === "statutory") days = rules.mourning.statutoryDays;
        else if (!(Number(days) >= 1 && Number(days) <= rules.mourning.otherMaxDays)) {
            fail(`Choose 1 to ${rules.mourning.otherMaxDays} days.`);
        }
    }

    if (type === "substitute") {
        const ent = entitlements(loadWorked(ctx.profile.user_id), ctx.requests, rules, today).find((e) => e.id === input.entitlement);
        if (!ent || !ent.usable) fail("Choose an approved worked date that is still available.");
        if (ent.remaining < (half ? 0.5 : 1)) fail("Only a half day is left on this worked date.");
        if (!isKey(from)) fail("Choose a valid date.");
        if (from <= ent.worked_date) fail("Substitute leave must be after the worked date.");
        if (from > ent.deadline) fail(`Use this worked date by ${formatKey(ent.deadline)}.`);
        days = 1;
        out.entitlement = ent.id;
    }

    const dates = planDates(type, from, days, half, g, ctx.holidays);

    if (type === "general" && !base && diffDays(today, from) < rules.general.noticeDays) {
        fail(`General Leave must start at least ${rules.general.noticeDays} days from today.`);
    }
    if (type === "sick" && !base) {
        const ahead = diffDays(today, from);
        if (ahead < -rules.sick.backDays || ahead > rules.sick.aheadDays) {
            fail(`Sick leave can start up to ${rules.sick.backDays} days back or ${rules.sick.aheadDays} days ahead.`);
        }
        const planned = ahead > rules.sick.appointmentAfterDays;
        const appointment = String(input.appointment || "").trim();
        if (planned && !appointment) fail("Add the appointment details (doctor or clinic, date and time).");
        const max = planned ? rules.sick.plannedMaxDays : 1;
        if (!half && dates.length > max) {
            fail(planned ? `Planned sick leave can be up to ${max} days. Extend it later if needed.` : "Sick leave starts as one day. Extend it after submitting if needed.");
        }
        out.appointment = appointment;
    }
    if (type === "substitute" && substituteRunLength(ctx, dates) > rules.substitute.maxConsecutive) {
        fail(`Substitute Leave can't run for more than ${rules.substitute.maxConsecutive} days in a row.`);
    }

    checkOverlap(ctx, dates, half);

    if (type === "sick" && sickRun(ctx, dates) >= rules.sick.noteRunDays) {
        out.document_required = true;
        if (!input.has_document) fail(`Attach a doctor's note: sick leave of ${rules.sick.noteRunDays} or more days in a row needs one.`);
    }
    out.dates = dates.join(",");
    return out;
}

module.exports = {
    ledgerStart,
    TYPES,
    TYPE_LABELS,
    MOURNING_RELATIONS,
    DEFAULT_RULES,
    ACTIVE,
    parseKey,
    keyOf,
    isKey,
    addDays,
    diffDays,
    weekday,
    todayKey,
    monthEnd,
    formatKey,
    loadConfig,
    loadHolidays,
    holidayFromRecord,
    holidayOn,
    holidayDatesInYear,
    dayOff,
    findProfileRecord,
    staffUsers,
    loadProfile,
    loadRequests,
    requestFromRecord,
    effectiveDates,
    amountOf,
    isRight,
    workByDay,
    buildContext,
    summarize,
    loadWorked,
    workedFromRecord,
    entitlements,
    planDates,
    checkOverlap,
    validateNew,
    fail,
};
