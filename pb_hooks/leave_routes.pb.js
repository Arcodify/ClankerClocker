/// <reference path="../pb_data/types.d.ts" />

// Leave module routes. Handlers live in leave_api.js; each handler require()s
// it because PocketBase runs every handler in its own JS runtime.

const auth = $apis.requireAuth();

routerAdd("GET", "/api/leave/notifications", (e) => require(`${__hooks}/leave_api.js`).notifications(e), auth);
routerAdd("GET", "/api/leave/me", (e) => require(`${__hooks}/leave_api.js`).me(e), auth);
routerAdd("POST", "/api/leave/preview", (e) => require(`${__hooks}/leave_api.js`).previewRequest(e), auth);
routerAdd("POST", "/api/leave/requests", (e) => require(`${__hooks}/leave_api.js`).createRequest(e), auth);
routerAdd("POST", "/api/leave/requests/{id}/document", (e) => require(`${__hooks}/leave_api.js`).uploadDocument(e), auth);
routerAdd("POST", "/api/leave/worked", (e) => require(`${__hooks}/leave_api.js`).submitWorked(e), auth);

routerAdd("GET", "/api/leave/holidays", (e) => require(`${__hooks}/leave_api.js`).listHolidays(e), auth);
routerAdd("POST", "/api/leave/holidays", (e) => require(`${__hooks}/leave_api.js`).createHoliday(e), auth);
routerAdd("DELETE", "/api/leave/holidays/{id}", (e) => require(`${__hooks}/leave_api.js`).deleteHoliday(e), auth);

routerAdd("GET", "/api/leave/config", (e) => require(`${__hooks}/leave_api.js`).getConfig(e), auth);
routerAdd("PUT", "/api/leave/config", (e) => require(`${__hooks}/leave_api.js`).putConfig(e), auth);

routerAdd("GET", "/api/leave/admin/overview", (e) => require(`${__hooks}/leave_api.js`).adminOverview(e), auth);
routerAdd("GET", "/api/leave/admin/requests/{id}", (e) => require(`${__hooks}/leave_api.js`).adminRequest(e), auth);
routerAdd("POST", "/api/leave/admin/requests/{id}/decide", (e) => require(`${__hooks}/leave_api.js`).decideRequest(e), auth);
routerAdd("POST", "/api/leave/admin/worked/{id}/decide", (e) => require(`${__hooks}/leave_api.js`).decideWorked(e), auth);
routerAdd("GET", "/api/leave/admin/employees", (e) => require(`${__hooks}/leave_api.js`).adminEmployees(e), auth);
routerAdd("GET", "/api/leave/admin/employees/{id}", (e) => require(`${__hooks}/leave_api.js`).adminEmployee(e), auth);
routerAdd("PUT", "/api/leave/admin/employees/{id}", (e) => require(`${__hooks}/leave_api.js`).saveEmployee(e), auth);
