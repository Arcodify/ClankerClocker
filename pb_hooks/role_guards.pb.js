/// <reference path="../pb_data/types.d.ts" />

// Guards on the users collection. Only admins may set a role.

onRecordCreateRequest((e) => {
    const R = require(`${__hooks}/roles.js`);
    const role = e.record.getString("role");
    if (!R.isAdmin(e) && (e.record.getBool("is_admin") || (role && role !== "user"))) {
        throw new ForbiddenError("Only admins can set roles.");
    }
    e.next();
}, "users");

onRecordUpdateRequest((e) => {
    const R = require(`${__hooks}/roles.js`);
    const before = e.record.original();
    const changed =
        e.record.getString("role") !== before.getString("role") ||
        e.record.getBool("is_admin") !== before.getBool("is_admin");
    if (changed && !R.isAdmin(e)) throw new ForbiddenError("Only admins can set roles.");
    e.next();
}, "users");

onRecordCreate((e) => {
    require(`${__hooks}/roles.js`).syncRole(e.record);
    e.next();
}, "users");

onRecordUpdate((e) => {
    require(`${__hooks}/roles.js`).syncRole(e.record);
    e.next();
}, "users");

// Saved API keys are for their owner and admins, not for managers who can
// otherwise read the user record.
onRecordEnrich((e) => {
    const auth = e.requestInfo.auth;
    const allowed = e.requestInfo.hasSuperuserAuth() || (auth != null && (auth.id === e.record.id || auth.getBool("is_admin")));
    if (!allowed) e.record.hide("pm_api");
    e.next();
}, "users");
