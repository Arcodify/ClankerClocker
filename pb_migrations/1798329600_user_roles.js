/// <reference path="../pb_data/types.d.ts" />

// Adds users.role (admin | manager | user) and lets managers read the work
// data that admins read. Payroll and employee records stay admin-only.

const READ_COLLECTIONS = ["users", "work_sessions", "breaks", "tasks", "activity_snapshots", "network_connections"];
const ADMIN_ONLY = /@request\.auth\.is_admin\s*=\s*true/g;
const STAFF = '(@request.auth.is_admin = true || @request.auth.role = "manager")';

function rewrite(app, change) {
    for (const name of READ_COLLECTIONS) {
        const collection = app.findCollectionByNameOrId(name);
        for (const key of ["listRule", "viewRule"]) {
            const rule = collection[key];
            if (rule === null || rule === undefined) {
                console.log(`[user_roles] ${name}.${key} is superuser only; left as is`);
                continue;
            }
            collection[key] = change(String(rule));
        }
        app.save(collection);
    }
}

migrate(
    (app) => {
        const users = app.findCollectionByNameOrId("users");
        users.fields.add(new Field({ type: "select", name: "role", maxSelect: 1, values: ["admin", "manager", "user"] }));
        app.save(users);
        for (const u of app.findRecordsByFilter("users", "id != ''", "", 0, 0)) {
            u.set("role", u.getBool("is_admin") ? "admin" : "user");
            app.save(u);
        }
        rewrite(app, (rule) => rule.replace(ADMIN_ONLY, STAFF));
    },
    (app) => {
        rewrite(app, (rule) => rule.split(STAFF).join("@request.auth.is_admin = true"));
        const users = app.findCollectionByNameOrId("users");
        users.fields.removeByName("role");
        app.save(users);
    }
);
