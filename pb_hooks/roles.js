// Roles: admin, manager, user (users.role). is_admin mirrors role = "admin",
// so admin-only checks and API rules keep working.

const ROLES = ["admin", "manager", "user"];

function isAdmin(e) {
    return e.hasSuperuserAuth() || (e.auth != null && e.auth.getBool("is_admin"));
}

// Admin or manager: team views and leave review.
function isStaff(e) {
    return isAdmin(e) || (e.auth != null && e.auth.getString("role") === "manager");
}

// Keeps is_admin in step with role, however the record is saved.
function syncRole(record) {
    if (!record.getString("role")) record.set("role", record.getBool("is_admin") ? "admin" : "user");
    record.set("is_admin", record.getString("role") === "admin");
}

module.exports = { ROLES, isAdmin, isStaff, syncRole };
