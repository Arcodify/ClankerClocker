/// <reference path="../pb_data/types.d.ts" />

// Handlers for the /api/leave/* routes (registered in leave_routes.pb.js).
// Every leave write goes through here; the collections' API rules block
// direct writes.

const E = require(`${__hooks}/leave_engine.js`);
const R = require(`${__hooks}/roles.js`);

// ── request helpers ─────────────────────────────────────────────────────

const isAdmin = R.isAdmin;
const isStaff = R.isStaff;
function requireAdmin(e) {
    if (!isAdmin(e)) throw new ForbiddenError("Admins only.");
}
function requireStaff(e) {
    if (!isStaff(e)) throw new ForbiddenError("Admins and managers only.");
}
// Managers review other people's leave, never their own.
function requireOtherThanSelf(e, uid) {
    if (!isAdmin(e) && e.auth.id === uid) throw new ForbiddenError("Someone else has to review your own leave.");
}
// Pay treatment is for admins. Others get the dates only, or nothing.
function datesOnly(allocation) {
    return allocation.map((a) => ({ date: a.date, amount: a.amount }));
}
function body(e) {
    const b = e.requestInfo().body || {};
    if (typeof b.payload === "string") {
        try {
            return JSON.parse(b.payload);
        } catch (_) {
            E.fail("Invalid request.");
        }
    }
    return b;
}
function query(e, key) {
    return (e.requestInfo().query || {})[key] || "";
}
function uploaded(e) {
    try {
        return e.findUploadedFiles("document") || [];
    } catch (_) {
        return [];
    }
}
function note(b) {
    return String(b.note || "").trim();
}
function nowIso() {
    return new Date().toISOString();
}
function monthParam(e) {
    const m = query(e, "month");
    return /^\d{4}-\d{2}$/.test(m) ? m : E.todayKey().slice(0, 7);
}

// Repeatable profile rows stored as JSON text.
function jsonList(record, key) {
    try {
        const list = JSON.parse((record && record.getString(key)) || "[]");
        return Array.isArray(list) ? list : [];
    } catch (_) {
        return [];
    }
}

const ACCOUNT_TYPES = ["Personal", "Office"];

function cleanContacts(raw) {
    const text = (v) => String(v == null ? "" : v).trim().slice(0, 200);
    const list = (Array.isArray(raw) ? raw : [])
        .slice(0, 10)
        .map((c) => ({ name: text(c.name), phone: text(c.phone), relation: text(c.relation), primary: !!c.primary }))
        .filter((c) => c.name || c.phone);
    if (list.filter((c) => c.primary).length > 1) E.fail("Only one emergency contact can be primary.");
    return list;
}

// Accounts besides the salary one, which stays in the bank_* fields.
function cleanAccounts(raw) {
    const text = (v) => String(v == null ? "" : v).trim().slice(0, 200);
    const list = (Array.isArray(raw) ? raw : [])
        .map((a) => ({ type: text(a.type), bank_name: text(a.bank_name), bank_account: text(a.bank_account), bank_branch: text(a.bank_branch) }))
        .filter((a) => a.bank_name || a.bank_account);
    if (list.some((a) => ACCOUNT_TYPES.indexOf(a.type) < 0)) E.fail("Choose Personal or Office for each extra account.");
    if (new Set(list.map((a) => a.type)).size !== list.length) E.fail("Add at most one account of each type.");
    return list;
}

function loadUsers() {
    const map = {};
    for (const u of E.staffUsers()) {
        map[u.id] = { id: u.id, name: u.getString("name") || u.getString("email").split("@")[0], email: u.getString("email") };
    }
    return map;
}

// ── views ───────────────────────────────────────────────────────────────

function canExtend(req, all) {
    const open = all.some((r) => r.extends === req.id && E.ACTIVE.indexOf(r.status) >= 0);
    if (open) return false;
    if (req.type === "sick") return E.ACTIVE.indexOf(req.status) >= 0;
    if (req.type === "general") return req.status === "approved";
    return false;
}

function viewRequest(req, ctx, allocation) {
    const dates = E.effectiveDates(req, ctx.profile.gender, ctx.holidays);
    const list = dates.length ? dates : req.dates;
    return {
        id: req.id,
        user: req.user,
        type: req.type,
        label: E.TYPE_LABELS[req.type] || req.type,
        kind: E.isRight(req) ? "right" : "facility",
        dates: dates,
        skipped: req.dates.filter((d) => dates.indexOf(d) < 0),
        from: list[0] || "",
        to: list[list.length - 1] || "",
        days: req.half ? 0.5 : dates.length,
        half: req.half,
        status: req.status,
        reason: req.reason,
        appointment: req.appointment,
        document_required: req.document_required,
        document_url: req.document ? `/api/files/leave_requests/${req.id}/${req.document}` : "",
        evidence_requested: req.evidence_requested,
        extends: req.extends,
        relation: req.relation,
        relation_label: E.MOURNING_RELATIONS[req.relation] || "",
        religious: req.religious,
        basis: req.basis,
        entitlement: req.entitlement,
        not_accepted: req.not_accepted,
        admin_note: req.admin_note,
        decided_at: req.decided_at,
        created: req.created,
        can_extend: canExtend(req, ctx.requests),
        allocation: allocation || undefined,
    };
}

// Tracked net seconds on one date, so admins can check a worked-date claim
// against the time actually clocked that day.
function trackedOn(userId, date) {
    return E.workByDay(userId, date, date)[date] || 0;
}

function monthDays(month) {
    const out = [];
    const end = E.monthEnd(month + "-01");
    for (let d = month + "-01"; d <= end; d = E.addDays(d, 1)) out.push(d);
    return out;
}

function holidayLabel(date, holidays) {
    const h = E.holidayOn(date, holidays);
    return h ? { name: h.name, kind: h.kind, women_only: h.women_only } : null;
}

function rulesView(config) {
    return { rules: config.rules, version: config.version, defaults: E.DEFAULT_RULES };
}

// ── employee ────────────────────────────────────────────────────────────

function me(e) {
    const uid = e.auth.id;
    const month = monthParam(e);
    const config = E.loadConfig();
    const profile = E.loadProfile(uid);
    const start = profile.opening_date || profile.join_date;
    const monthStart = month + "-01";
    const ctx = E.buildContext(uid, { config, workFrom: monthStart < start ? monthStart : start });
    const summary = E.summarize(ctx);
    const worked = E.entitlements(E.loadWorked(uid), ctx.requests, ctx.rules, ctx.today);

    const calendar = monthDays(month).map((date) => {
        const leaves = ctx.requests
            .filter((r) => r.status !== "cancelled" && E.effectiveDates(r, profile.gender, ctx.holidays).indexOf(date) >= 0)
            .map((r) => ({ id: r.id, type: r.type, label: E.TYPE_LABELS[r.type], status: r.status, half: r.half }));
        return {
            date,
            off: E.dayOff(date, profile.gender, ctx.holidays),
            holiday: holidayLabel(date, ctx.holidays),
            leaves,
            work_seconds: ctx.work[date] || 0,
        };
    });

    return e.json(200, {
        today: ctx.today,
        month,
        profile: {
            name: profile.name,
            gender: profile.gender,
            married: profile.married,
            has_profile: profile.has_profile,
            join_date: profile.join_date,
        },
        balance: {
            general: summary.balance.general,
            sick: summary.balance.sick,
            substitute: worked.filter((w) => w.usable).reduce((n, w) => n + w.remaining, 0),
        },
        requests: ctx.requests
            .slice()
            .reverse()
            .map((r) => viewRequest(r, ctx)),
        worked,
        calendar,
        rules: ctx.rules,
        relations: E.MOURNING_RELATIONS,
    });
}

function requestInput(b, hasDocument) {
    return {
        type: b.type,
        from: b.from,
        days: b.days,
        half: b.half,
        reason: b.reason,
        appointment: b.appointment,
        extends: b.extends,
        relation: b.relation,
        religious: b.religious === true || b.religious === "true",
        entitlement: b.entitlement,
        has_document: hasDocument,
    };
}

// Validates a draft without saving, so the form can show the computed dates.
// The doctor's-note check is reported, not enforced, here.
function previewRequest(e) {
    const b = body(e);
    const ctx = E.buildContext(e.auth.id, { workFrom: E.todayKey() });
    const fields = E.validateNew(ctx, requestInput(b, true));
    return e.json(200, {
        dates: fields.dates.split(","),
        document_required: fields.document_required,
        basis: fields.basis || "",
    });
}

function createRequest(e) {
    const uid = e.auth.id;
    const b = body(e);
    const files = uploaded(e);
    const ctx = E.buildContext(uid, { workFrom: E.todayKey() });
    const fields = E.validateNew(ctx, requestInput(b, files.length > 0));
    const record = new Record($app.findCollectionByNameOrId("leave_requests"));
    record.set("user", uid);
    for (const key of Object.keys(fields)) record.set(key, fields[key]);
    if (files.length) record.set("document", files[0]);
    $app.save(record);
    const req = E.requestFromRecord(record);
    ctx.requests.push(req);
    return e.json(200, viewRequest(req, ctx));
}

function uploadDocument(e) {
    const id = e.request.pathValue("id");
    let record;
    try {
        record = $app.findRecordById("leave_requests", id);
    } catch (_) {
        throw new NotFoundError("Leave not found.");
    }
    if (record.getString("user") !== e.auth.id) throw new ForbiddenError("Not your leave.");
    if (record.getString("status") === "rejected") E.fail("This leave was rejected.");
    const files = uploaded(e);
    if (!files.length) E.fail("Choose a file to upload.");
    record.set("document", files[0]);
    record.set("evidence_requested", false);
    $app.save(record);
    return e.json(200, { ok: true });
}

function submitWorked(e) {
    const uid = e.auth.id;
    const b = body(e);
    const text = note(b);
    if (!text) E.fail("Add a note explaining the work.");
    const dates = Array.isArray(b.dates) ? b.dates.map(String) : [];
    if (!dates.length) E.fail("Add at least one worked date.");
    if (new Set(dates).size !== dates.length) E.fail("Each worked date must be unique.");
    const config = E.loadConfig();
    const holidays = E.loadHolidays();
    const profile = E.loadProfile(uid);
    const today = E.todayKey();
    const existing = E.loadWorked(uid).filter((w) => w.status !== "rejected");
    for (const d of dates) {
        if (!E.isKey(d)) E.fail("Choose valid worked dates.");
        if (d > today) E.fail("Worked dates can't be in the future.");
        if (E.diffDays(d, today) > config.rules.substitute.windowDays) {
            E.fail(`${E.formatKey(d)} is more than ${config.rules.substitute.windowDays} days ago.`);
        }
        if (!E.dayOff(d, profile.gender, holidays)) {
            E.fail(`${E.formatKey(d)} is a working day. Substitute Leave is only for work on a Saturday, public holiday or office closure.`);
        }
        if (existing.some((w) => w.worked_date === d)) E.fail(`${E.formatKey(d)} was already submitted.`);
    }
    const collection = $app.findCollectionByNameOrId("substitute_worked");
    for (const d of dates) {
        const r = new Record(collection);
        r.set("user", uid);
        r.set("worked_date", d);
        r.set("note", text);
        r.set("status", "pending");
        $app.save(r);
    }
    return e.json(200, { ok: true });
}

// ── notifications ───────────────────────────────────────────────────────

// PocketBase autodates use "YYYY-MM-DD HH:MM:SS.sssZ"; decided_at is ISO.
function stamp(value) {
    return String(value || "").replace(" ", "T");
}

function rangeText(req, ctx) {
    const v = viewRequest(req, ctx);
    return v.from === v.to ? E.formatKey(v.from) : `${E.formatKey(v.from)} – ${E.formatKey(v.to)}`;
}

// Leave events since `since` (ISO) for the signed-in user, plus badge counts.
// Without `since` it returns no events, so a fresh client starts quiet.
function notifications(e) {
    const uid = e.auth.id;
    const staff = isStaff(e);
    const reviewable = (r) => isAdmin(e) || r.user !== uid;
    const now = new Date().toISOString();
    const since = stamp(query(e, "since"));
    const items = [];
    const config = E.loadConfig();
    const holidays = E.loadHolidays();
    const profile = E.loadProfile(uid);
    const ctx = { profile, holidays, requests: [] };

    const mine = E.loadRequests(uid);
    const myWorked = E.loadWorked(uid);
    if (since) {
        for (const r of mine) {
            if ((r.status === "approved" || r.status === "rejected") && stamp(r.decided_at) > since) {
                items.push({
                    id: `${r.id}:${r.status}`,
                    kind: r.status === "approved" ? "leave_approved" : "leave_rejected",
                    title: r.status === "approved" ? "Leave approved" : "Leave rejected",
                    body: `${E.TYPE_LABELS[r.type]} · ${rangeText(r, ctx)}${r.admin_note ? ` — ${r.admin_note}` : ""}`,
                });
            }
        }
        for (const rec of $app.findRecordsByFilter("leave_requests", "user = {:u} && evidence_requested = true && updated > {:s}", "", 100, 0, { u: uid, s: since.replace("T", " ") })) {
            const r = E.requestFromRecord(rec);
            items.push({
                id: `${r.id}:evidence:${rec.getString("updated")}`,
                kind: "leave_evidence",
                title: "Evidence requested",
                body: `${E.TYPE_LABELS[r.type]} · ${rangeText(r, ctx)}${r.admin_note ? ` — ${r.admin_note}` : ""}`,
            });
        }
        for (const rec of $app.findRecordsByFilter("substitute_worked", "user = {:u} && decided_at != '' && updated > {:s}", "", 100, 0, { u: uid, s: since.replace("T", " ") })) {
            const w = E.workedFromRecord(rec);
            if (stamp(rec.getString("decided_at")) <= since) continue;
            items.push({
                id: `${w.id}:${w.status}`,
                kind: "worked_decided",
                title: `Worked date ${w.status}`,
                body: `${E.formatKey(w.worked_date)}${w.admin_note ? ` — ${w.admin_note}` : ""}`,
            });
        }
    }

    const today = E.todayKey();
    const action = mine.filter(
        (r) => r.status === "pending" && (r.evidence_requested || (r.document_required && !r.document))
    ).length;
    let review = 0;

    if (staff) {
        const users = loadUsers();
        const pending = $app.findRecordsByFilter("leave_requests", "status = 'pending'", "created", 2000, 0).map(E.requestFromRecord);
        const worked = E.entitlements(
            $app.findRecordsByFilter("substitute_worked", "status = 'pending'", "created", 2000, 0).map(E.workedFromRecord),
            [],
            config.rules,
            today
        ).filter((w) => w.status === "pending");
        review =
            pending.filter((r) => users[r.user] && reviewable(r)).length +
            worked.filter((w) => users[w.user] && reviewable(w)).length;
        if (since) {
            for (const r of pending) {
                if (r.user === uid || !users[r.user] || stamp(r.created) <= since) continue;
                items.push({
                    id: `${r.id}:new`,
                    kind: "leave_new",
                    title: "New leave request",
                    body: `${users[r.user].name} · ${E.TYPE_LABELS[r.type]} · ${rangeText(r, { profile: E.loadProfile(r.user), holidays, requests: [] })}`,
                });
            }
            const newWorked = worked.filter((w) => w.user !== uid && users[w.user] && stamp(w.created) > since);
            if (newWorked.length) {
                const names = Array.from(new Set(newWorked.map((w) => users[w.user].name)));
                items.push({
                    id: `worked:${newWorked.map((w) => w.id).join(",")}`,
                    kind: "worked_new",
                    title: newWorked.length === 1 ? "Worked date to validate" : `${newWorked.length} worked dates to validate`,
                    body: names.join(", "),
                });
            }
        }
    }

    return e.json(200, { now, items, badge: { action, review } });
}

// ── holidays ────────────────────────────────────────────────────────────

function listHolidays(e) {
    const y = query(e, "year");
    const year = /^\d{4}$/.test(y) ? +y : +E.todayKey().slice(0, 4);
    const config = E.loadConfig();
    const items = [];
    let publicDays = 0;
    let womenDays = 0;
    for (const h of E.loadHolidays()) {
        const dates = E.holidayDatesInYear(h, year);
        if (!dates.length) continue;
        if (h.kind === "public") {
            womenDays += dates.length;
            if (!h.women_only) publicDays += dates.length;
        }
        items.push(Object.assign({}, h, { dates }));
    }
    items.sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
    return e.json(200, {
        year,
        items,
        public_days: publicDays,
        women_days: womenDays,
        baseline: config.rules.public.baseline,
        baseline_women: config.rules.public.baselineWomen,
    });
}

function createHoliday(e) {
    requireAdmin(e);
    const b = body(e);
    const start = String(b.start || "");
    const days = Math.floor(Number(b.days) || 1);
    const name = String(b.name || "").trim();
    const kind = b.kind === "closure" ? "closure" : "public";
    const recurring = !!b.recurring;
    const womenOnly = kind === "public" && !!b.women_only;
    if (!E.isKey(start)) E.fail("Choose a start date.");
    if (days < 1 || days > 60) E.fail("Choose 1 to 60 days.");
    if (!name) E.fail("Add a name.");
    const existing = E.loadHolidays();
    const draft = { start, days, name, kind, recurring, women_only: womenOnly };
    // One holiday or closure per date, including future dates of recurring days.
    const year = +start.slice(0, 4);
    for (let i = 0; i < days; i++) {
        const d = E.addDays(start, i);
        const clash = E.holidayOn(d, existing);
        if (clash) E.fail(`${E.formatKey(d)} already has ${clash.name}.`);
    }
    if (recurring) {
        for (const h of existing) {
            if (h.recurring) continue;
            for (const d of E.holidayDatesInYear(h, +h.start.slice(0, 4))) {
                if (+d.slice(0, 4) >= year && E.holidayOn(d, [draft])) E.fail(`${E.formatKey(d)} already has ${h.name}.`);
            }
        }
    }
    const r = new Record($app.findCollectionByNameOrId("holidays"));
    r.set("start", start);
    r.set("days", days);
    r.set("name", name);
    r.set("kind", kind);
    r.set("recurring", recurring);
    r.set("women_only", womenOnly);
    r.set("statutory", false);
    $app.save(r);
    return e.json(200, E.holidayFromRecord(r));
}

function deleteHoliday(e) {
    requireAdmin(e);
    let r;
    try {
        r = $app.findRecordById("holidays", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Holiday not found.");
    }
    if (r.getBool("statutory")) E.fail("Statutory holidays can't be removed.");
    $app.delete(r);
    return e.json(200, { ok: true });
}

// ── configuration ───────────────────────────────────────────────────────

function getConfig(e) {
    return e.json(200, rulesView(E.loadConfig()));
}

function putConfig(e) {
    requireAdmin(e);
    const b = body(e);
    const incoming = b.rules || {};
    const config = E.loadConfig();
    const next = {};
    for (const group of Object.keys(E.DEFAULT_RULES)) {
        next[group] = {};
        for (const key of Object.keys(E.DEFAULT_RULES[group])) {
            const raw = incoming[group] && incoming[group][key];
            const v = raw === undefined ? config.rules[group][key] : Number(raw);
            if (!Number.isFinite(v) || v < 0) E.fail("Rule values must be zero or more.");
            next[group][key] = v;
        }
    }
    if (next.general.presentDaysPerDay < 1) E.fail("Present days per General Leave day must be at least 1.");
    const m = next.year.endMonth;
    const d = next.year.endDay;
    const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > monthDays[m - 1]) {
        E.fail("Choose a valid leave year end (month 1–12 and a day in that month; not 29 February).");
    }
    let record = config.record;
    if (!record) record = new Record($app.findCollectionByNameOrId("leave_config"));
    record.set("rules", JSON.stringify(next));
    record.set("version", config.version + 1);
    $app.save(record);
    return e.json(200, rulesView(E.loadConfig()));
}

// ── admin ───────────────────────────────────────────────────────────────

// Per-user context cache for one admin request.
function contexts(config, holidays, allRequests) {
    const cache = {};
    return (uid) => {
        if (!cache[uid]) {
            cache[uid] = E.buildContext(uid, {
                config,
                holidays,
                requests: allRequests.filter((r) => r.user === uid),
            });
            cache[uid].summary = E.summarize(cache[uid]);
        }
        return cache[uid];
    };
}

function allocationFor(ctx, req) {
    if (req.status === "approved") return ctx.summary.allocation[req.id] || [];
    if (req.status === "rejected") return [];
    return E.summarize(ctx, req).allocation[req.id] || [];
}

function adminOverview(e) {
    requireStaff(e);
    const month = monthParam(e);
    const config = E.loadConfig();
    const holidays = E.loadHolidays();
    const users = loadUsers();
    const all = E.loadRequests("");
    const ctxOf = contexts(config, holidays, all);
    const days = monthDays(month);
    const first = days[0];
    const last = days[days.length - 1];

    const admin = isAdmin(e);
    const named = (req, ctx, alloc) =>
        Object.assign(viewRequest(req, ctx, admin ? alloc : undefined), { user_name: (users[req.user] || {}).name || "Former employee" });

    const pending = all
        .filter((r) => r.status === "pending" && users[r.user])
        .map((r) => {
            const ctx = ctxOf(r.user);
            return named(r, ctx, allocationFor(ctx, r));
        });

    const inMonth = all.filter((r) => r.status !== "rejected" && users[r.user] && r.dates.some((d) => d >= first && d <= last));
    const calendar = days.map((date) => ({ date, holiday: holidayLabel(date, holidays), saturday: E.weekday(date) === 6, items: [] }));
    const byDate = {};
    calendar.forEach((c) => (byDate[c.date] = c));
    for (const r of inMonth) {
        const ctx = ctxOf(r.user);
        const alloc = allocationFor(ctx, r);
        for (const a of alloc) {
            if (!byDate[a.date]) continue;
            byDate[a.date].items.push({
                id: r.id,
                user_name: users[r.user].name,
                type: r.type,
                label: E.TYPE_LABELS[r.type],
                status: r.status,
                half: r.half,
                paid: admin ? a.paid : undefined,
            });
        }
    }

    const worked = E.entitlements(E.loadWorked(""), all, config.rules, E.todayKey())
        .filter((w) => w.status === "pending" && users[w.user])
        .map((w) =>
            Object.assign(w, {
                user_name: users[w.user].name,
                day_off: E.dayOff(w.worked_date, ctxOf(w.user).profile.gender, holidays),
                tracked_seconds: trackedOn(w.user, w.worked_date),
            })
        );

    const recent = all
        .filter((r) => users[r.user])
        .slice()
        .reverse()
        .map((r) => named(r, ctxOf(r.user)));

    return e.json(200, { today: E.todayKey(), month, pending, worked, calendar, requests: recent });
}

function adminRequest(e) {
    requireStaff(e);
    let record;
    try {
        record = $app.findRecordById("leave_requests", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Leave not found.");
    }
    const req = E.requestFromRecord(record);
    const ctx = E.buildContext(req.user);
    ctx.summary = E.summarize(ctx);
    const users = loadUsers();
    let stored = null;
    try {
        stored = JSON.parse(record.getString("allocation") || "null");
    } catch (_) {}
    const allocation = req.status === "approved" && stored ? stored : allocationFor(ctx, req);
    const view = viewRequest(req, ctx, isAdmin(e) ? allocation : datesOnly(allocation));
    view.user_name = (users[req.user] || {}).name || "Former employee";
    view.balance = ctx.summary.balance;
    if (req.type === "substitute") {
        const w = E.loadWorked(req.user).find((x) => x.id === req.entitlement);
        view.worked_date = w ? w.worked_date : "";
    }
    return e.json(200, view);
}

function decideRequest(e) {
    requireStaff(e);
    const b = body(e);
    const action = String(b.action || "");
    const text = note(b);
    let record;
    try {
        record = $app.findRecordById("leave_requests", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Leave not found.");
    }
    const req = E.requestFromRecord(record);
    requireOtherThanSelf(e, req.user);
    if (req.status !== "pending") E.fail("This leave was already decided.");
    const right = E.isRight(req);
    const ctx = E.buildContext(req.user);

    if (action === "request_evidence") {
        if (!text) E.fail("Add a note saying what evidence is needed.");
        record.set("evidence_requested", true);
        record.set("admin_note", text);
        $app.save(record);
        return e.json(200, { ok: true });
    }

    if (action === "reject") {
        if (right) E.fail("This leave is a right and can't be refused. Mark dates as not accepted instead.");
        if (!text) E.fail("Add a note explaining the decision.");
        record.set("status", "rejected");
        record.set("admin_note", text);
        record.set("decided_by", e.auth ? e.auth.id : "");
        record.set("decided_at", nowIso());
        $app.save(record);
        return e.json(200, { ok: true });
    }

    if (action === "reschedule") {
        const canReschedule = req.type === "general" || (req.type === "mourning" && req.basis === "other");
        if (!canReschedule) E.fail("This leave can't be rescheduled.");
        if (!text) E.fail("Add a note explaining the change.");
        const days = Math.floor(Number(b.days));
        const half = days === 1 ? req.half : "";
        const dates = E.planDates(req.type, String(b.from || ""), days, half, ctx.profile.gender, ctx.holidays);
        if (req.type === "mourning" && dates.length > ctx.rules.mourning.otherMaxDays) {
            E.fail(`Mourning leave can be up to ${ctx.rules.mourning.otherMaxDays} days.`);
        }
        E.checkOverlap(ctx, dates, half, req.id);
        req.dates = dates;
        req.half = half;
        record.set("dates", dates.join(","));
        record.set("half", half);
    } else if (action !== "approve") {
        E.fail("Unknown action.");
    }

    // Approve (or approve as rescheduled).
    let notAccepted = [];
    if (action === "approve") {
        notAccepted = Array.isArray(b.not_accepted) ? b.not_accepted.map(String) : [];
        if (notAccepted.length) {
            if (req.type !== "sick" && req.type !== "mourning") E.fail("Only sick and mourning dates can be marked not accepted.");
            const dates = E.effectiveDates(req, ctx.profile.gender, ctx.holidays);
            if (notAccepted.some((d) => dates.indexOf(d) < 0)) E.fail("Not-accepted dates must be dates of this leave.");
            if (!text) E.fail("Add a note explaining why the dates are not accepted.");
        }
    }
    req.status = "approved";
    req.not_accepted = notAccepted;
    const i = ctx.requests.findIndex((r) => r.id === req.id);
    if (i >= 0) ctx.requests[i] = req;
    const allocation = E.summarize(ctx).allocation[req.id] || [];

    record.set("status", "approved");
    record.set("not_accepted", notAccepted.join(","));
    record.set("evidence_requested", false);
    if (text) record.set("admin_note", text);
    record.set("decided_by", e.auth ? e.auth.id : "");
    record.set("decided_at", nowIso());
    record.set("allocation", JSON.stringify(allocation));
    record.set("rule_version", ctx.version);
    $app.save(record);
    return e.json(200, { ok: true });
}

function decideWorked(e) {
    requireStaff(e);
    const b = body(e);
    const action = String(b.action || "");
    const text = note(b);
    let record;
    try {
        record = $app.findRecordById("substitute_worked", e.request.pathValue("id"));
    } catch (_) {
        throw new NotFoundError("Worked date not found.");
    }
    const uid = record.getString("user");
    requireOtherThanSelf(e, uid);
    const config = E.loadConfig();
    const ent = E.entitlements([E.workedFromRecord(record)], E.loadRequests(uid), config.rules, E.todayKey())[0];
    if (action === "revoke") {
        if (!ent.revocable) E.fail("Only an approved, unused worked date can be revoked.");
        if (!text) E.fail("Add a note explaining the revocation.");
        record.set("status", "revoked");
    } else if (action === "approve" || action === "reject") {
        if (ent.status !== "pending") E.fail(ent.status === "expired" ? "This worked date expired before it was reviewed." : "This worked date was already decided.");
        if (action === "reject" && !text) E.fail("Add a note explaining the rejection.");
        record.set("status", action === "approve" ? "approved" : "rejected");
    } else {
        E.fail("Unknown action.");
    }
    record.set("admin_note", text);
    record.set("decided_at", nowIso());
    $app.save(record);
    return e.json(200, { ok: true });
}

function employeeSummary(uid, users, config, holidays, all) {
    const ctx = E.buildContext(uid, { config, holidays, requests: all.filter((r) => r.user === uid) });
    const summary = E.summarize(ctx);
    const worked = E.entitlements(E.loadWorked(uid), ctx.requests, config.rules, ctx.today);
    const record = E.findProfileRecord(uid);
    return { ctx, summary, worked, base: {
        user_id: uid,
        name: users[uid].name,
        email: users[uid].email,
        has_profile: ctx.profile.has_profile,
        join_date: ctx.profile.join_date,
        terminated_date: ctx.profile.terminated_date,
        status: (record && record.getString("status")) || "Active",
        balance: {
            general: summary.balance.general,
            sick: summary.balance.sick,
            substitute: worked.filter((w) => w.usable).reduce((n, w) => n + w.remaining, 0),
        },
        pending: ctx.requests.filter((r) => r.status === "pending").length,
    } };
}

// Verified accounts only, for user pickers. Runs with server rights, so it
// sees every user record, unlike a client token.
function adminUsers(e) {
    requireStaff(e);
    const users = $app.findRecordsByFilter("users", "verified = true", "name", 2000, 0).map((u) => ({
        id: u.id,
        name: u.getString("name") || u.getString("email").split("@")[0],
        email: u.getString("email"),
        is_external_staff: u.getBool("is_external_staff"),
    }));
    users.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    return e.json(200, users);
}

// Admins add accounts here. They start verified (unverified accounts are
// hidden everywhere) and with a profile, so leave and payroll work at once.
function createUser(e) {
    requireAdmin(e);
    const b = body(e);
    const name = String(b.name || "").trim().slice(0, 200);
    const email = String(b.email || "").trim().toLowerCase();
    const password = String(b.password || "");
    const role = String(b.role || "user");
    const join = String(b.join_date || "");
    if (!name) E.fail("Add a name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) E.fail("Enter a valid email address.");
    if (password.length < 8) E.fail("The password needs at least 8 characters.");
    if (R.ROLES.indexOf(role) < 0) E.fail("Choose a valid role.");
    if (!E.isKey(join)) E.fail("Add the joining date.");
    let taken = false;
    try {
        $app.findAuthRecordByEmail("users", email);
        taken = true;
    } catch (_) {}
    if (taken) E.fail("An account with this email already exists.");

    let id = "";
    $app.runInTransaction((app) => {
        const user = new Record(app.findCollectionByNameOrId("users"));
        user.setEmail(email);
        user.setPassword(password);
        user.setVerified(true);
        user.set("name", name);
        user.set("role", role);
        app.save(user);
        id = user.id;
        const profile = new Record(app.findCollectionByNameOrId("employees"));
        profile.set("user", id);
        profile.set("join_date", join);
        profile.set("employment_type", "Full Time");
        profile.set("status", "Active");
        app.save(profile);
    });
    return e.json(200, { id });
}

// Sets the last day, or removes it when `date` is empty. Terminating
// unverifies the account (removing it verifies again) and, if the person has
// an employee profile, records the date and status there.
function setTermination(e) {
    requireAdmin(e);
    const uid = e.request.pathValue("id");
    const date = String(body(e).date || "");
    if (e.auth && e.auth.id === uid) E.fail("You can't terminate yourself.");
    if (date && !E.isKey(date)) E.fail("Choose a valid last day.");
    const record = E.findProfileRecord(uid);
    if (record && date && date < record.getString("join_date")) E.fail("The last day can't be before the joining date.");
    if ($app.findRecordsByFilter("leave_payouts", "user = {:u} && kind = 'final'", "", 1, 0, { u: uid }).length) {
        E.fail("The final leave payout is already recorded, so the termination can't be changed.");
    }
    const status = !date ? "Active" : date <= E.todayKey() ? "Terminated" : "On notice";
    $app.runInTransaction((app) => {
        const user = app.findRecordById("users", uid);
        user.setVerified(!date);
        app.save(user);
        if (!record) return;
        record.set("terminated_date", date);
        record.set("status", status);
        if (!date) record.set("notice_date", "");
        app.save(record);
    });
    return e.json(200, { terminated_date: date, status });
}

function adminEmployees(e) {
    requireStaff(e);
    const users = loadUsers();
    const config = E.loadConfig();
    const holidays = E.loadHolidays();
    const all = E.loadRequests("");
    const out = Object.keys(users).map((uid) => employeeSummary(uid, users, config, holidays, all).base);
    out.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    return e.json(200, out);
}

function adminEmployee(e) {
    requireStaff(e);
    const uid = e.request.pathValue("id");
    const detail = employeeDetail(uid);
    if (isAdmin(e)) return e.json(200, detail);
    return e.json(200, uid === e.auth.id ? withoutPayTreatment(detail) : withoutPrivate(detail));
}

// The signed-in user's own profile; never takes an id from the request.
function meProfile(e) {
    const detail = employeeDetail(e.auth.id);
    return e.json(200, isAdmin(e) ? detail : withoutPayTreatment(detail));
}

function withoutPayTreatment(detail) {
    detail.requests.forEach((r) => delete r.allocation);
    return detail;
}

// What a manager may see of someone else: job and leave details, phone and
// email. No pay, bank, tax, payslips, emergency contacts or personal status.
const PRIVATE_KEYS = [
    "gender", "married", "basic_salary", "rate", "rate_basis", "pan",
    "bank_name", "bank_account", "bank_branch", "emergency_contacts", "other_accounts",
];
function withoutPrivate(detail) {
    PRIVATE_KEYS.forEach((k) => delete detail.profile[k]);
    delete detail.slips;
    return withoutPayTreatment(detail);
}

function employeeDetail(uid) {
    const users = loadUsers();
    if (!users[uid]) throw new NotFoundError("Employee not found.");
    const config = E.loadConfig();
    const s = employeeSummary(uid, users, config, E.loadHolidays(), E.loadRequests(uid));
    s.ctx.summary = s.summary;
    const p = s.ctx.profile;
    const P = require(`${__hooks}/payroll.js`);
    const emp = P.employeeOf(uid);
    const PAYROLL_KEYS = ["legal_name", "designation", "department", "company_email", "personal_email", "phone", "notice_date", "employment_type", "status", "basic_salary", "rate", "rate_basis", "pan", "bank_name", "bank_account", "bank_branch"];
    const payroll = {};
    for (const k of PAYROLL_KEYS) payroll[k] = emp[k];
    const record = E.findProfileRecord(uid);
    let external = false;
    try {
        external = $app.findRecordById("users", uid).getBool("is_external_staff");
    } catch (_) {}
    let role = "user";
    try {
        role = $app.findRecordById("users", uid).getString("role") || "user";
    } catch (_) {}
    return Object.assign(s.base, {
        role,
        is_external_staff: external,
        profile: Object.assign(
            {
                join_date: p.has_profile ? p.join_date : "",
                terminated_date: p.terminated_date,
                gender: p.gender,
                married: p.married,
                opening_date: p.opening_date,
                general_opening: p.general_opening,
                sick_opening: p.sick_opening,
            },
            payroll,
            {
                emergency_contacts: jsonList(record, "emergency_contacts"),
                other_accounts: jsonList(record, "other_accounts"),
            }
        ),
        slips: P.slipsFor(uid),
        employment_types: P.EMPLOYMENT_TYPES,
        statuses: P.STATUSES,
        settlements: s.summary.settlements,
        // Sec. 49(2): what would be paid out if employment ended today.
        final_payout: { general: s.summary.balance.general, sick: s.summary.balance.sick },
        worked: s.worked.map((w) => Object.assign(w, { tracked_seconds: trackedOn(uid, w.worked_date) })),
        requests: s.ctx.requests
            .slice()
            .reverse()
            .map((r) => viewRequest(r, s.ctx, allocationFor(s.ctx, r))),
    });
}

function saveEmployee(e) {
    requireAdmin(e);
    const uid = e.request.pathValue("id");
    try {
        $app.findRecordById("users", uid);
    } catch (_) {
        throw new NotFoundError("Employee not found.");
    }
    const b = body(e);
    const dateOrEmpty = (v, label) => {
        const s = String(v || "");
        if (s && !E.isKey(s)) E.fail(`${label} must be a valid date.`);
        return s;
    };
    const join = dateOrEmpty(b.join_date, "Joining date");
    if (!join) E.fail("Add the joining date.");
    const terminated = dateOrEmpty(b.terminated_date, "Last day");
    const opening = dateOrEmpty(b.opening_date, "Opening balance date");
    if (terminated && terminated < join) E.fail("The last day can't be before the joining date.");
    if (opening && opening < join) E.fail("The opening balance date can't be before the joining date.");
    const gender = b.gender === "woman" || b.gender === "man" ? b.gender : "";
    const general = Number(b.general_opening) || 0;
    const sick = Number(b.sick_opening) || 0;
    if (general < 0 || sick < 0) E.fail("Opening balances can't be negative.");

    const role = String(b.role || "");
    if (role) {
        if (R.ROLES.indexOf(role) < 0) E.fail("Choose a valid role.");
        if (e.auth && e.auth.id === uid && role !== "admin") E.fail("You can't remove your own admin role.");
    }

    let r = E.findProfileRecord(uid);
    if (!r) {
        r = new Record($app.findCollectionByNameOrId("employees"));
        r.set("user", uid);
    }
    r.set("join_date", join);
    r.set("terminated_date", terminated);
    r.set("gender", gender);
    r.set("married", !!b.married);
    r.set("opening_date", opening);
    r.set("general_opening", opening ? general : 0);
    r.set("sick_opening", opening ? sick : 0);

    // Payroll details (admin only).
    const P = require(`${__hooks}/payroll.js`);
    const str = (k, max) => String(b[k] == null ? "" : b[k]).trim().slice(0, max || 200);
    const notice = dateOrEmpty(b.notice_date, "Notice period date");
    const type = P.EMPLOYMENT_TYPES.indexOf(b.employment_type) >= 0 ? b.employment_type : "Full Time";
    const status = P.STATUSES.indexOf(b.status) >= 0 ? b.status : "Active";
    const salary = Number(b.basic_salary) || 0;
    const rate = Number(b.rate) || 0;
    if (salary < 0 || rate < 0) E.fail("Salary and rate can't be negative.");
    for (const k of ["company_email", "personal_email"]) {
        const v = str(k);
        if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) E.fail("Enter valid email addresses.");
    }
    for (const k of ["legal_name", "designation", "department", "company_email", "personal_email", "phone", "pan", "bank_name", "bank_account", "bank_branch"]) r.set(k, str(k));
    r.set("notice_date", notice);
    r.set("employment_type", type);
    r.set("status", status);
    r.set("basic_salary", type === "Freelancer" ? 0 : salary);
    r.set("rate", type === "Freelancer" ? rate : 0);
    r.set("rate_basis", b.rate_basis === "day" ? "day" : "hour");
    // Older clients don't send these; leave what is stored alone.
    if (b.emergency_contacts !== undefined) r.set("emergency_contacts", JSON.stringify(cleanContacts(b.emergency_contacts)));
    if (b.other_accounts !== undefined) r.set("other_accounts", JSON.stringify(cleanAccounts(b.other_accounts)));
    $app.save(r);
    if (role) {
        const user = $app.findRecordById("users", uid);
        user.set("role", role);
        $app.save(user);
    }
    return e.json(200, { ok: true });
}

module.exports = {
    notifications,
    me,
    previewRequest,
    createRequest,
    uploadDocument,
    submitWorked,
    listHolidays,
    createHoliday,
    deleteHoliday,
    getConfig,
    putConfig,
    adminOverview,
    adminRequest,
    decideRequest,
    decideWorked,
    adminUsers,
    createUser,
    setTermination,
    adminEmployees,
    adminEmployee,
    saveEmployee,
    meProfile,
};
