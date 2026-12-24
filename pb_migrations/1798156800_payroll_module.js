/// <reference path="../pb_data/types.d.ts" />

// Payroll module (docs/modules/leave-payslip/architecture.md, "Payslip").
// Admin-only: every read and write goes through /api/leave/payroll/* in
// pb_hooks/leave_routes.pb.js, so all API rules are superuser-only (null).

function text(name, extra) {
    return Object.assign({ type: "text", name: name, max: 0 }, extra || {});
}
function num(name) {
    return { type: "number", name: name };
}
function timestamps() {
    return [
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
        { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ];
}
function locked(def) {
    return Object.assign(
        { type: "base", listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null },
        def
    );
}

const EMPLOYEE_FIELDS = [
    text("legal_name"),
    text("designation"),
    text("department"),
    text("company_email"),
    text("personal_email"),
    text("phone"),
    text("notice_date"),
    text("employment_type"), // Full Time | Part-Time | Contract | Temporary | Internship | Freelancer
    text("status"), // Active | On notice | Inactive | Terminated
    num("basic_salary"),
    num("rate"),
    text("rate_basis"), // hour | day (freelancers)
    text("pan"),
    text("bank_name"),
    text("bank_account"),
    text("bank_branch"),
];

migrate(
    (app) => {
        const users = app.findCollectionByNameOrId("users");

        // Payroll details are admin-only: employees can still read their own
        // leave profile, so the record's list/view rules become admin-only and
        // the leave routes serve employees what they need.
        const employees = app.findCollectionByNameOrId("employees");
        for (const f of EMPLOYEE_FIELDS) employees.fields.add(new Field(f));
        employees.listRule = "@request.auth.is_admin = true";
        employees.viewRule = "@request.auth.is_admin = true";
        app.save(employees);

        const config = new Collection(locked({ name: "payroll_config", fields: [text("rules"), num("version")].concat(timestamps()) }));
        app.save(config);
        const cfg = new Record(config);
        cfg.set("rules", "{}");
        cfg.set("version", 1);
        app.save(cfg);

        const user = { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: false };

        app.save(
            new Collection(
                locked({
                    name: "payroll_entries",
                    fields: [
                        user,
                        text("month", { required: true }), // YYYY-MM
                        text("inputs"), // JSON: allowance, bonus, incentives, advance, units, remarks, overrides
                        text("snapshot"), // JSON, set by the first payment (freezes the month)
                        text("frozen_at"),
                    ].concat(timestamps()),
                    indexes: ["CREATE UNIQUE INDEX idx_payroll_entries_user_month ON payroll_entries (user, month)"],
                })
            )
        );

        app.save(
            new Collection(
                locked({
                    name: "payroll_payments",
                    fields: [
                        user,
                        text("month", { required: true }),
                        num("n"),
                        num("amount"),
                        text("paid_on"),
                        text("number"), // <ID>-PAY-<YYYY-MM>-<n>
                        text("sent_at"),
                    ].concat(timestamps()),
                    indexes: ["CREATE UNIQUE INDEX idx_payroll_payments_number ON payroll_payments (number)"],
                })
            )
        );

        app.save(
            new Collection(
                locked({
                    name: "leave_payouts",
                    fields: [
                        user,
                        text("kind", { required: true }), // year_end | final
                        num("year"),
                        text("due_date"),
                        text("snapshot"), // JSON: days, amounts, employee details, rule version
                        text("paid_on"),
                        text("number"), // <ID>-LEAVE-<year> | <ID>-LEAVE-FINAL
                        text("sent_at"),
                    ].concat(timestamps()),
                    indexes: ["CREATE UNIQUE INDEX idx_leave_payouts_user_kind_year ON leave_payouts (user, kind, year)"],
                })
            )
        );
    },
    (app) => {
        for (const name of ["leave_payouts", "payroll_payments", "payroll_entries", "payroll_config"]) {
            try {
                app.delete(app.findCollectionByNameOrId(name));
            } catch (_) {}
        }
        const employees = app.findCollectionByNameOrId("employees");
        for (const f of EMPLOYEE_FIELDS) employees.fields.removeByName(f.name);
        employees.listRule = "@request.auth.is_admin = true || user = @request.auth.id";
        employees.viewRule = "@request.auth.is_admin = true || user = @request.auth.id";
        app.save(employees);
    }
);
