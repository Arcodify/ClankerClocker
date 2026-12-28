/// <reference path="../pb_data/types.d.ts" />

// Leave module (docs/modules/leave-payslip/architecture.md).
// Every write goes through the /api/leave/* routes in pb_hooks/leave_routes.pb.js,
// so create/update/delete rules are superuser-only (null). Dates are plain
// "YYYY-MM-DD" text in Nepal time, never datetimes.

const ADMIN = "@request.auth.is_admin = true";

function text(name, extra) {
    return Object.assign({ type: "text", name: name, max: 0 }, extra || {});
}
function num(name) {
    return { type: "number", name: name };
}
function bool(name) {
    return { type: "bool", name: name };
}
function timestamps() {
    return [
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
        { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ];
}

migrate(
    (app) => {
        const users = app.findCollectionByNameOrId("users");
        const ownOrAdmin = `${ADMIN} || user = @request.auth.id`;

        const employees = new Collection({
            type: "base",
            name: "employees",
            listRule: ownOrAdmin,
            viewRule: ownOrAdmin,
            createRule: null,
            updateRule: null,
            deleteRule: null,
            fields: [
                { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
                text("join_date"),
                text("terminated_date"),
                text("gender"), // "woman" | "man" | ""
                bool("married"),
                // Balances carried in from before ClankerClocker tracked time.
                text("opening_date"),
                num("general_opening"),
                num("sick_opening"),
            ].concat(timestamps()),
            indexes: ["CREATE UNIQUE INDEX idx_employees_user ON employees (user)"],
        });
        app.save(employees);

        const config = new Collection({
            type: "base",
            name: "leave_config",
            listRule: "@request.auth.id != ''",
            viewRule: "@request.auth.id != ''",
            createRule: null,
            updateRule: null,
            deleteRule: null,
            fields: [text("rules"), num("version")].concat(timestamps()),
        });
        app.save(config);

        const holidays = new Collection({
            type: "base",
            name: "holidays",
            listRule: "@request.auth.id != ''",
            viewRule: "@request.auth.id != ''",
            createRule: null,
            updateRule: null,
            deleteRule: null,
            fields: [
                text("start", { required: true }),
                num("days"),
                text("name", { required: true }),
                text("kind", { required: true }), // "public" | "closure"
                bool("recurring"),
                bool("women_only"),
                bool("statutory"),
            ].concat(timestamps()),
        });
        app.save(holidays);

        const worked = new Collection({
            type: "base",
            name: "substitute_worked",
            listRule: ownOrAdmin,
            viewRule: ownOrAdmin,
            createRule: null,
            updateRule: null,
            deleteRule: null,
            fields: [
                { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
                text("worked_date", { required: true }),
                text("note"),
                text("status"), // pending | approved | rejected | revoked
                text("admin_note"),
                text("decided_at"),
            ].concat(timestamps()),
        });
        app.save(worked);

        const requests = new Collection({
            type: "base",
            name: "leave_requests",
            listRule: ownOrAdmin,
            viewRule: ownOrAdmin,
            createRule: null,
            updateRule: null,
            deleteRule: null,
            fields: [
                { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
                text("type", { required: true }), // general | sick | mourning | substitute
                text("dates"), // comma-separated YYYY-MM-DD, as booked
                text("half"), // "" | "first" | "second"
                text("status"), // pending | approved | rejected
                text("reason"),
                text("appointment"),
                bool("document_required"),
                { type: "file", name: "document", maxSelect: 1, maxSize: 10485760, mimeTypes: ["application/pdf", "image/jpeg", "image/png"] },
                bool("evidence_requested"),
                text("extends"),
                text("relation"),
                bool("religious"),
                text("basis"), // mourning: "statutory" | "other"
                text("entitlement"), // substitute_worked id
                text("not_accepted"), // comma-separated dates
                text("admin_note"),
                text("decided_by"),
                text("decided_at"),
                text("allocation"), // JSON snapshot stored on approval
                num("rule_version"),
            ].concat(timestamps()),
            indexes: ["CREATE INDEX idx_leave_requests_user ON leave_requests (user)"],
        });
        app.save(requests);

        // Sec. 41(1) names these two days; they are recurring and cannot be removed.
        const seed = [
            { start: "2000-05-01", name: "May Day (Labour Day)", women_only: false },
            { start: "2000-03-08", name: "International Women's Day", women_only: true },
        ];
        for (const h of seed) {
            const r = new Record(holidays);
            r.set("start", h.start);
            r.set("days", 1);
            r.set("name", h.name);
            r.set("kind", "public");
            r.set("recurring", true);
            r.set("women_only", h.women_only);
            r.set("statutory", true);
            app.save(r);
        }

        const cfg = new Record(config);
        cfg.set("rules", "{}");
        cfg.set("version", 1);
        app.save(cfg);
    },
    (app) => {
        for (const name of ["leave_requests", "substitute_worked", "holidays", "leave_config", "employees"]) {
            try {
                app.delete(app.findCollectionByNameOrId(name));
            } catch (_) {}
        }
    }
);
