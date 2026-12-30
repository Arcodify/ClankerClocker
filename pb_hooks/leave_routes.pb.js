/// <reference path="../pb_data/types.d.ts" />

// Leave module routes. Handlers live in leave_api.js; each handler require()s
// it because PocketBase runs every handler in its own JS runtime.

const auth = $apis.requireAuth();

routerAdd("GET", "/api/leave/notifications", (e) => require(`${__hooks}/leave_api.js`).notifications(e), auth);
routerAdd("GET", "/api/leave/me", (e) => require(`${__hooks}/leave_api.js`).me(e), auth);
routerAdd("GET", "/api/leave/me/profile", (e) => require(`${__hooks}/leave_api.js`).meProfile(e), auth);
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
routerAdd("GET", "/api/leave/admin/users", (e) => require(`${__hooks}/leave_api.js`).adminUsers(e), auth);
routerAdd("POST", "/api/leave/admin/users", (e) => require(`${__hooks}/leave_api.js`).createUser(e), auth);
routerAdd("GET", "/api/leave/admin/employees", (e) => require(`${__hooks}/leave_api.js`).adminEmployees(e), auth);
routerAdd("GET", "/api/leave/admin/employees/{id}", (e) => require(`${__hooks}/leave_api.js`).adminEmployee(e), auth);
routerAdd("PUT", "/api/leave/admin/employees/{id}", (e) => require(`${__hooks}/leave_api.js`).saveEmployee(e), auth);
routerAdd("POST", "/api/leave/admin/employees/{id}/termination", (e) => require(`${__hooks}/leave_api.js`).setTermination(e), auth);

// Payroll (admin only). Handlers live in payroll.js.
routerAdd("GET", "/api/leave/payroll/config", (e) => require(`${__hooks}/payroll.js`).getConfig(e), auth);
routerAdd("PUT", "/api/leave/payroll/config", (e) => require(`${__hooks}/payroll.js`).putConfig(e), auth);
routerAdd("GET", "/api/leave/payroll/month", (e) => require(`${__hooks}/payroll.js`).monthOverview(e), auth);
routerAdd("GET", "/api/leave/payroll/entry", (e) => require(`${__hooks}/payroll.js`).getEntry(e), auth);
routerAdd("PUT", "/api/leave/payroll/entry", (e) => require(`${__hooks}/payroll.js`).saveEntry(e), auth);
routerAdd("POST", "/api/leave/payroll/entry/pay", (e) => require(`${__hooks}/payroll.js`).payEntry(e), auth);
routerAdd("GET", "/api/leave/payroll/payments/{id}", (e) => require(`${__hooks}/payroll.js`).getPayment(e), auth);
routerAdd("POST", "/api/leave/payroll/payments/{id}/sent", (e) => require(`${__hooks}/payroll.js`).markPaymentSent(e), auth);
routerAdd("GET", "/api/leave/payroll/payouts", (e) => require(`${__hooks}/payroll.js`).listPayouts(e), auth);
routerAdd("POST", "/api/leave/payroll/payouts/pay", (e) => require(`${__hooks}/payroll.js`).payOnePayout(e), auth);
routerAdd("POST", "/api/leave/payroll/payouts/pay-due", (e) => require(`${__hooks}/payroll.js`).payDuePayouts(e), auth);
routerAdd("GET", "/api/leave/payroll/payouts/{id}", (e) => require(`${__hooks}/payroll.js`).getPayout(e), auth);
routerAdd("POST", "/api/leave/payroll/payouts/{id}/sent", (e) => require(`${__hooks}/payroll.js`).markPayoutSent(e), auth);
