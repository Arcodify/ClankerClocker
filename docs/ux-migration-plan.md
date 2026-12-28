# UX migration plan: new user flow

Source: `USER FLOW-1.pdf` (repo root). Target window: 380 × 660.

The work is mostly moving existing UI into a new structure. It also needs two placeholder components and a set of server additions that the flow implies but the app doesn't have yet (§8).

---

## 1. Scope

| | |
|---|---|
| **In scope** | Dashboard, Leave, Team, user profile, user reports, Team leave, Payroll, Settings, API keys |
| **Out of scope** | Login, About, Tasks window, manual leave entry for a user (marked TBD in the flow) |
| **Removed** | Leave payout |
| **New, placeholder only** | `WorkCalendar` (dashboard), `ActivityGraph` (dashboard and user pages) |

## 2. Ground rules

`AGENTS.md` was written for the design-system migration, which forbids behaviour, `src/lib` and `src-tauri` changes. This plan changes all three on purpose. Its other rules still apply:

- Use only `components/globals` and tokens. Extend the kit instead of forking it, and demo new pieces in the gallery.
- Every touched `.svelte` file is in runes mode.
- Replace, don't wrap. Delete what a change makes unused, in the same commit.
- Run the `AGENTS.md` §5 checks before each commit.
- One phase (or one screen) per commit. The app builds and every feature stays reachable after each.
- `svelte`, `pb_hooks` and `pb_migrations` changes are additive until Phase 8, so installed clients keep working.

## 3. Decisions (answered)

| # | Decision |
|---|---|
| D1 | Keep the Leave calendar icon; admins also get a Team leave icon. |
| D2 | Team-wide reports and exports stay, from the Team page dropdown. |
| D3 | Leave payout screens move to `src/components/parked/leave-payout/`, not imported, for later. Server routes and data stay. |
| D4 | Actions the code can't perform yet get **the button only**: Revoke, Delete, owner Reschedule, and Reschedule of approved leave. No server logic. |
| D5 | No Revoke button on leave that is a legal right. |
| D6 | Employees view their own salary and bank details (masked). No edit, no payslip printing. |
| D7 | "Company bank" is the *Office* account. |
| D8 | Three tabs named **Leaves · Profile · Activity**. |
| D9 | Tiles in the order Work, Break, Time Loss, Idle %. |

**Keep server and database changes to a minimum.** Where this differs from §7 and §8 below, §3a wins.

## 3a. Minimal server scope (replaces parts of §8.2)

- Migration adds only `employees.emergency_contacts` and `employees.other_accounts` (JSON text). The existing bank fields are the *Salary* account, so payroll is untouched and no data is copied.
- `leave_api.js`: read and write those two fields; return `status` in the employee list and `is_external_staff` in the detail; add `GET /api/leave/me/profile`.
- Rust: `list_api_keys`, `remove_api_key`.
- **Not built:** roster route, month route, cancel, reschedule and revoke routes, new leave statuses, server-side sick-only extension (the button is hidden for General leave instead).
- Team page uses the existing employee list and filters inactive users in the client.
- U1 uses existing reports and the payroll entry. Leave balance is the current balance.

## 4. Screen map

```
Dashboard
├─ Leave (everyone) ─────────── month calendar + that month's leaves
│    ├─ Request Leaves → General | Sick | Mourning | Substitute forms
│    ├─ My Leaves → All leaves (date filter)
│    └─ leave item → Leave detail → Extend (sick only)
├─ Team leave (admin) ───────── calendar + all pending
│    ├─ All leaves (date, user, status)
│    └─ ⋯ Manage Leaves | Manage Substitute leaves | Manage Payrolls → Payslip
├─ Team (admin) ─────────────── all active users, search, inactive on demand
│    ├─ Header dropdown: team-wide reports (D2)
│    └─ View → User hub
│         ├─ Leaves tab   (U1)
│         ├─ Profile tab  (U2) → Edit profile (admin)
│         └─ Activity tab (U3): Leaves | Attendance | Summary | Activity | Network
├─ My profile (non-admin) ───── Profile (U2), own data only
├─ Settings
│    ├─ API Keys
│    └─ admin: Holidays | Payroll Rules | Leave Rules
└─ About · Login (unchanged)
```

Any leave item, anywhere, opens the same **Leave detail** screen, and Back returns to where you came from.

## 5. Where everything goes

| Today | Moves to |
|---|---|
| Dashboard Timer card + "Today" card | One card: session timer left, Today (Worked, Break, Time Left, Idle %) right |
| Dashboard "Activity" card (keys, clicks, idle, in call) | `ActivityGraph` box; the same live numbers sit in its header |
| Dashboard "Advanced" section | Stays, below the calendar |
| `AdminView` Live list | Team page |
| `AdminView` member detail: Since In, Today Work/Break, Time Loss | User hub → Activity tab → Activity, "Today" block |
| `AdminView` member detail: app usage, connections, breakdown | Same tab: Activity (usage, breakdown) and Network (connections) |
| `AdminView` "Mark as External" | Edit profile, "Employment and pay" |
| `AdminView` Attendance / Summary / Activity / Network | User hub → Activity tab (one user); Team dropdown (all, D2) |
| `AdminView` date presets (Today, Week, Month, Custom) | Start date / End date fields only, as drawn |
| `AdminView` window resize to 1050 × 700 | Removed; every new screen fits 380 |
| `LeaveApp` home, request, list, forms | Same screens; home list is now the selected month |
| `LeaveAdmin` tabs (Calendar, All requests, Substitute) | Calendar becomes the page; the other two become sub-pages |
| `LeaveAdmin` menu → Employees | Team page |
| `LeaveAdmin` menu → Holidays, Leave rules | Settings cards |
| `LeaveAdmin` menu → Leave payouts | Removed |
| `Employees` list, search, badges (Left, No profile, pending count) | Team page |
| `Employees` detail | Profile tab |
| `Employees` edit form | Edit profile |
| `Employees` revoke worked date | Substitute worked dates page, scoped to the user |
| `Employees` "Leave payouts (Sec. 49)" card | Removed |
| `ReviewRequest` + `LeaveDetail` | One Leave detail screen |
| `Payroll` rules accordion | Settings → Payroll Rules |
| `Payroll` "Leave payouts due" card | Removed |

## 6. Navigation

`view` in `src/lib/stores.ts` is a flat string, and `LeaveApp`, `LeaveAdmin` and `Employees` each keep a private `screen` state. That can't express "open this leave from anywhere and come back", or a preselected user.

Add `src/lib/router.ts`: a stack of typed routes.

```ts
type Route =
  | { name: "dashboard" } | { name: "login" } | { name: "about" }
  | { name: "settings" } | { name: "apiKeys" }
  | { name: "holidays" } | { name: "payrollRules" } | { name: "leaveRules" }
  | { name: "leave" } | { name: "leaveRequest" }
  | { name: "leaveForm"; type: LeaveType; extendsId?: string; entitlementId?: string }
  | { name: "substituteClaim" }
  | { name: "allLeaves"; scope: "mine" | "team" | { user: string } }
  | { name: "leaveDetail"; id: string }
  | { name: "teamLeave" } | { name: "substituteReview"; user?: string }
  | { name: "payroll" } | { name: "payslip"; user: string; month: string }
  | { name: "team" } | { name: "teamReport"; report: Report }
  | { name: "user"; user: string; tab: "leaves" | "profile" | "activity"; report?: Report }
  | { name: "editProfile"; user: string };
```

- API: `go(route)`, `back()`, `replace(route)`, `reset(route)`.
- `reset` on login, logout and expired auth, so Back can't reach signed-in screens.
- Admin-only routes check `$isAdmin` in one place and fall back to the dashboard.
- State that must survive Back (selected month, filters, search text, tab) lives in the route or a small store, not in component locals.
- `App.svelte` renders from the top of the stack.

## 7. Screens

### 7.1 Dashboard

Order, top to bottom: header, banners, timer + Today card, task bar ("What are you working on? / All Tasks"), `WorkCalendar`, `ActivityGraph`, Advanced, sticky footer (Break / Clock Out, unchanged).

**Header icons**

| Icon | Who | Goes to | Badge |
|---|---|---|---|
| theme, about, update, log in | as today | | |
| Leave | signed in | Leave | `leaveBadge.action` |
| Team leave | admin | Team leave | `leaveBadge.review` |
| Team | admin | Team | |
| My profile | non-admin | own Profile | |
| Settings | everyone | Settings | |

An admin can show eight icons at once (with update and log in). At 380 px the name must truncate first; verify this.

**`ActivityGraph` visibility.** Show it only when clocked in and active, signed in, and with no warning or update banner. Hide it when not clocked in, on break or overtime, offline, or when any banner shows. The timer, calendar and core details always show.

**Idle %** is new on this card. `TodayStats.total_net_loss_seconds` is the likely source; confirm its definition in Rust before dividing it by tracked time. Show "—" with no data.

### 7.2 Leave (everyone)

- `MonthCalendar` (existing), Sunday first. Saturdays shown as holidays.
- List below: leaves with at least one date in the shown month. Changing month changes the list.
- Selecting a day keeps today's behaviour (day detail).
- Footer: **Request Leaves**, **My Leaves**.
- Header: refresh; admins also get the Team leave shortcut.
- Delete the two commented-out cards in `LeaveApp`.

**All leaves:** Start date and End date filters, empty by default (= everything). Request leave and the four forms are unchanged.

### 7.3 Leave detail

One screen replacing `LeaveDetail` and `ReviewRequest`.

Content: status badges, properties, document, note from employer. Admins also get **Pay allocation** (with "Not accepted" checkboxes) and **Decision** (note to the employee).

Buttons live in a sticky footer:

| Viewer | Leave state | Buttons |
|---|---|---|
| Admin | pending | Approve · Reject (not for rights) · Reschedule · Request evidence (where allowed today) |
| Admin | approved | Revoke (D4, D5) · Reschedule |
| Owner | pending | Delete · Reschedule |
| Owner | approved sick | Extend |
| Anyone | rejected | none |

- An admin viewing their own leave gets both rows' buttons.
- Delete and Revoke confirm in a `Dialog`. Revoke requires a note.
- **Extend is now sick leave only.** Today approved General leave can be extended too; that goes away (server: `canExtend` and `validateNew`).
- Evidence upload stays for the owner.

### 7.4 Team leave (admin)

- `MonthCalendar` with team leaves; selecting a day shows who is off.
- List: **all pending** requests, whatever month is shown.
- **All leaves** button under the card → filters: Start date, End date, User (All users), Status (default Pending, as drawn).
- Header: refresh and ⋯ with **Manage Leaves** (All leaves), **Manage Substitute leaves**, **Manage Payrolls**.
- Tabs are removed.

**Substitute worked dates:** the current card with Approve/Reject. Scoped to one user, it also lists decided dates with Revoke. Approve, Reject and Revoke are admin only.

**Payroll:** month navigation, missing-profile banner (now linking to Team), totals, rows → Payslip (unchanged). No rules accordion, no payouts card. "Payslips and payouts" total becomes the payslip total.

### 7.5 Team (admin)

- Header: back, "Team", report dropdown (Live by default).
- Search by name or email.
- Every active user, clocked in or not. Order: active, on break, not clocked in.
- Card: name, status badge, current window, Worked / Break / Time Left, **View**. Keep External and In Call badges. Add "No profile" and pending-leave badges from the Employees list.
- Not clocked in: "Not clocked in" badge; today's totals if they worked earlier, otherwise "—".
- Below: **Show inactive users** button. It fetches on click, not before. Inactive = status Inactive or Terminated, or a last day in the past.
- Keep the 30 s refresh.

### 7.6 User hub: Leaves tab (U1)

Header: back, user name, live status.

1. `MonthCalendar`
2. `ActivityGraph`
3. Tiles: Work · Break · Time Loss · Idle %
4. Tiles: Days present · Leave days · Tardiness · Overtime
5. Leave balance: General · Sick · Substitute, as of the shown month (current month or later: today's)
6. Leaves in the shown month → Leave detail
7. Footer: **View Profile** (Profile tab) · **View in Detail** (Activity tab)

Tiles cover the shown month. Selecting a day switches rows 3 and 4 to that day; selecting it again returns to the month. Label the range above the tiles.

| Value | Source |
|---|---|
| Work, Break, Days present | `get_time_summary` / `get_sessions_report` |
| Time Loss | same; "—" for external staff |
| Idle % | `get_activity_report.idle_pct` |
| Leave days | approved leave amounts in range |
| Tardiness, Overtime | new month endpoint (§8.2), computed by the payroll engine's rules so they match the payslip |

### 7.7 Profile (U2)

| Card | Content | Who |
|---|---|---|
| Days available | General, Sick, Substitute | General and Sick: admin only. Substitute: both. |
| Profile | existing fields; **Edit** | Edit: admin only |
| Sensitive | Salary (or rate), PAN, bank accounts, company bank; masked, eye toggles each | admin, or own |
| Contact | personal email, company email, phone | both |
| Emergency contacts | name, number, relation, primary | both |
| Substitute worked dates | summary → substitute page for this user | own → claim page; admin → review page |
| Payslips | as today, without payout rows | admin, or own (D6) |
| Leave requests | pending only, plus **View all** → All leaves for this user | both |

- Masked values reset when you leave the screen. Masking hides from onlookers only: the data is still in the app's memory, so access control must be on the server.
- Keep the "Profile not set up" banner.

**Edit profile:** the current form, plus:

- **Emergency contacts**, repeatable: full name, contact number, relation, primary (at most one).
- **Bank accounts**, repeatable: type (Salary, Personal, Office), bank name, account number, branch. At most one per type.
- "Mark as External" switch.

### 7.8 Activity tab and team reports (U3)

The user is preselected, so there is no user picker. Start/End date on top, **Apply**. The header dropdown switches between Leaves, Attendance, Summary, Activity, Network.

| Report | Layout |
|---|---|
| Leaves | that user's leaves in range |
| Attendance | one card per row (all current columns as label/value), paginated; CSV/JSON; sessions switch |
| Summary | one card with that user's totals; CSV/JSON |
| Activity | Today block, stat tiles, `ActivityGraph`, then app usage, window titles, breakdown; CSV/JSON |
| Network | top hosts, top processes, table view toggle; CSV/JSON |

Team-wide reports (D2) reuse these components without a preselected user. Attendance and Summary keep their tables there, because cards for every user would be unreadable.

Export files and columns stay identical.

### 7.9 Settings

Existing cards unchanged. Admins get three more, styled like "Project Integrations": **Holidays**, **Payroll Rules**, **Leave Rules**, each with a short line and a Manage button.

- Holidays and Leave rules: existing screens, now returning to Settings.
- Payroll Rules: new screen holding the fields from the `Payroll` accordion, using `GET/PUT /api/leave/payroll/config`. No month navigation.
- Existing gap, not part of this work: the Holidays form's "Religion based" option is never sent to the server, so it is silently discarded.

**API Keys:** add a list of saved keys (provider name, never the value) with Remove, confirmed by a dialog.

## 8. New work

### 8.1 Components

| Component | Notes |
|---|---|
| `components/calendar/WorkCalendar.svelte` | Placeholder: a `Card` with the text "WorkCalendar", about the height of a month grid. |
| `components/ActivityGraph.svelte` | Placeholder: a `Card` with "ActivityGraph" and optional header numbers. |
| `components/leave/LeaveList.svelte` | Shared leave rows (Leave, All leaves, U1, U2). |
| `components/profile/*` | Profile cards and edit sections. |
| `components/reports/*` | Split of `AdminView` by report. |
| Kit: masked value row | `PropertyList` extension with a reveal button; add `eye` and `eye-off` to `icons.ts`. |
| Kit: page footer | One sticky footer, replacing the copies in Dashboard and `LeaveApp`; used by Leave detail and U1. |

The small month picker on Leave, Team leave and U1 is the existing `MonthCalendar`, not the new `WorkCalendar`.

**Future `WorkCalendar` spec (not built now):** Day, Week, Month (and Year, as in the mock) views; weeks Sunday to Saturday; Saturdays as holidays; shows holidays, leave days (half or full), breaks, and Plane tasks by start and due date.

**Future `ActivityGraph`:** keys, clicks and idle over time, a merged toggle, and a day strip of working / break / not yet reached.

### 8.2 Server (`pb_hooks`, `pb_migrations`)

| Change | For |
|---|---|
| Migration: `employees.emergency_contacts`, `employees.bank_accounts` (JSON); copy the current bank fields into a *Salary* account | 7.7 |
| `saveEmployee`, `adminEmployee`, `payroll.employeeOf` read and write the new fields | 7.7, payslips |
| `GET /api/leave/me/profile`: own profile, sensitive fields, contacts, payslip list | non-admin U2 |
| `GET /api/leave/admin/roster?inactive=0\|1`: light list with status, profile flag, pending count. Don't compute balances here. | Team |
| `GET /api/leave/admin/employees/{id}/month?month=`: days (holiday, off, leaves, worked, overtime, tardiness), that month's requests, balances as of month end | U1 |
| `POST /api/leave/requests/{id}/cancel` (owner, pending only) | Delete |
| `POST /api/leave/requests/{id}/reschedule` (owner, pending only; re-validate, excluding itself) | owner Reschedule |
| `decide`: new `revoke` action, and `reschedule` on approved leave (same type limits as today), with D4/D5 checks | admin |
| `canExtend` / `validateNew`: sick only | 7.3 |
| Notifications for revoked and rescheduled leave | owner is told |

Delete and revoke should **not** remove the record. Set status `cancelled` (owner) or `revoked` (admin), then audit every status check:

- `leave_engine.js`: only `pending` and `approved` count against balance.
- `leave_api.js`: `adminOverview` calendar excludes only `rejected` today.
- `payroll.js` `leaveAdjustment`: anything not pending or rejected is treated as approved. It must handle the new statuses.
- `src/lib/leave.ts`: extend `LeaveStatus`.
- Substitute leave cancelled or revoked must free its worked-date entitlement.

New routes must check ownership or admin in the handler, because the collections' API rules block direct access.

### 8.3 Rust (`src-tauri`)

| Command | Purpose |
|---|---|
| `list_api_keys` | provider names only, from `users.pm_api` |
| `remove_api_key` | delete one entry |

Register both in `lib.rs`. The new leave routes go through `leave_get` / `leave_send`, so they need no new commands. `get_sessions_report`, `get_time_summary`, `get_activity_report`, `get_network_report` and `set_user_external_staff` already exist.

`get_all_users` is built from the latest 500 work sessions, so it misses people who never clocked in. Use the roster route for the Team page.

## 9. Phases

Deploy migrations and hooks **before** releasing an app build that needs them.

| Phase | Work | Done when |
|---|---|---|
| **0. Router** | `router.ts`; move `view` and the private `screen` states onto it. No visual change. | Every current path and Back behaves as before. |
| **1. Dashboard** | Timer + Today card, both placeholders, visibility rule, header icons. | Each state in §10 checked. |
| **2. Server** | §8.2 and §8.3, additive only (no "sick only" change yet). | Routes tested for admin, owner and other user; old app still works. |
| **3. Profile** | Profile, Edit profile (with External switch), substitute page scoped to a user (with Revoke), My profile icon. The `Employees` list opens the new Profile, which replaces its detail and edit views. Leave requests card lists all requests until Phase 5. | Everything in the old employee detail is reachable. |
| **4. Team, user hub, reports** | Team page, the three tabs including U1, team reports. Delete `AdminView.svelte` and `Employees.svelte`. | Everything in the Live list and member detail is reachable; exports are identical on the same range. |
| **5. Leave** | Month list, date filter, merged Leave detail with footer actions, sick-only extension. Delete `ReviewRequest.svelte`. Profile now shows pending requests plus **View all**. | Full button matrix works; balances and payroll correct after cancel and revoke. |
| **6. Team leave + Payroll** | New layout, All leaves filters, substitute page, payroll without rules and payouts. | All pending visible from any month. |
| **7. Settings** | Three admin cards, Payroll Rules screen, API key list. | Rules save and apply as before. |
| **8. Cleanup** | Delete `LeavePayouts.svelte`, payout types and `payoutDocument` (D3), dead stores (`teamStatus` if unused). Update `CHANGELOG.md` and `docs/modules/leave-payslip/`. | No unused files or exports; §11 passes. |

## 10. Test states

Run each touched screen in light and dark, at 380 px and enlarged.

- **Roles:** admin, employee, external staff, account with no profile, signed out.
- **Dashboard:** not clocked in, active, on break, overtime, offline, unsynced session, input-monitoring warning, update available / installing / installed.
- **Leave:** pending, approved, rejected, cancelled, revoked; half day; multi-month range; extension; substitute; evidence requested; frozen payroll month.
- **Team:** nobody clocked in, long names, many users, inactive list, fetch failure.
- **Data:** empty month, future month, join date mid-month.
- **Access:** as an employee, call every admin route and another user's routes directly; all must be refused.

## 11. Definition of done

- [ ] Every row in §5 has its new home, or is listed as removed.
- [ ] No route to Leave payouts remains.
- [ ] Both placeholders render where §7 puts them.
- [ ] Sensitive values are masked by default and refused by the server to other users.
- [ ] `AdminView`, `Employees`, `ReviewRequest`, `LeavePayouts` are deleted.
- [ ] Svelte compile is clean and `npx vite build` passes.
- [ ] `npm run tauri dev` walkthrough of §10 done; anything unverified is written down.
- [ ] `CHANGELOG.md` updated, noting the sick-only extension, removed payouts and removed date presets.
