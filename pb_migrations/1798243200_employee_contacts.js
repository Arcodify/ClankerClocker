/// <reference path="../pb_data/types.d.ts" />

// Repeatable profile rows, as JSON text. The bank_* fields stay the salary
// account, so payroll is unaffected.
const FIELDS = ["emergency_contacts", "other_accounts"];

migrate(
    (app) => {
        const employees = app.findCollectionByNameOrId("employees");
        for (const name of FIELDS) employees.fields.add(new Field({ type: "text", name: name, max: 0 }));
        app.save(employees);
    },
    (app) => {
        const employees = app.findCollectionByNameOrId("employees");
        for (const name of FIELDS) employees.fields.removeByName(name);
        app.save(employees);
    }
);
