# UI Migration Ongoing

Working tracker for migrating ClankerClocker from the legacy UI to the `src/components/globals/` design system.

Source of truth: [UI Migration Guide.md](UI%20Migration%20Guide.md).

## Status legend

- **Not started** — legacy implementation is still active.
- **In progress** — migration work is actively being changed.
- **Blocked** — needs an owner decision, missing kit capability, or external dependency.
- **Migrated** — implementation is complete and verification checks pass.
- **Verified** — migrated and manually checked in relevant sizes, themes, and flows.

## Current baseline

As of 2026-12-10, the foundation and shared dialog/notification migration steps are implemented. Remaining application screens still use legacy markup and hard-coded styling. The old dialog and notification component files have been removed.

## Page and screen inventory

### Main window — 380 × 660

| Order | Page / screen | File(s) | Status | Notes |
| ---: | --- | --- | --- | --- |
| 0 | Foundation | `src/main.ts`, `src/App.svelte`, `src/components/tasks/TasksApp.svelte`, `src/components/globals/global.css`, `package.json` | **Migrated** | Token loading, migration-time theme, local Jost fonts, `Toaster`, and app-wide window globals are in place; manual runtime verification remains. |
| 1 | Shared dialogs | `src/components/globals/Dialog.svelte`, call sites in `App.svelte`, `Dashboard.svelte`, `TaskPanel.svelte`, `tasks/TasksApp.svelte` | **Migrated** | All call sites use the globals dialog; custom footers preserve time-loss and early-out cancel/dismiss semantics. |
| 2 | Notifications and errors | `src/components/globals/Banner.svelte`, `src/components/globals/Toast.svelte`, `src/App.svelte` | **Migrated** | Replaced the legacy banner and error card; store-driven error display and severity mapping are preserved. |
| 3 | Login | `src/components/Login.svelte` | **Migrated** | Runes-mode form built from globals; password visibility uses shared eye icons and callbacks preserve sign-in/offline flows. Manual runtime verification remains. |
| 4 | Dashboard | `src/components/Dashboard.svelte` | **Migrated** | Runes-mode dashboard with globals header, timer, banners, clock actions, stat cards, activity, network, and scrollable body. Manual runtime verification remains. |
| 5 | Task panel | `src/components/TaskPanel.svelte` | **Migrated** | Runes-mode task bar and quick-add panel using `TaskBar`, `QuickAdd`, `Chip`, and globals actions. Manual runtime verification remains. |
| 6 | Settings | `src/components/Settings.svelte` | **Migrated** | Runes-mode settings screen with PageShell, globals cards/fields/rows, preserved admin, diagnostics, authentication, and navigation flows. Manual runtime verification remains. |
| 7 | API keys | `src/components/ApiKeys.svelte` | **Migrated** | Runes-mode provider/key form with globals fields, select, card, button, and sign-in banner. Manual runtime verification remains. |
| 8 | About | `src/components/About.svelte` | **Migrated** | Runes-mode about page with shared shell, hero, release property list, credits, recording, and meeting cards. Manual runtime verification remains. |
| 9 | Team / admin | `src/components/AdminView.svelte` | **Migrated** | Rebuilt as a runes-mode globals screen; manual runtime verification remains. |

### Tasks window — 1000 × 660, minimum 720 × 480

| Order | Page / screen | File(s) | Status | Notes |
| ---: | --- | --- | --- | --- |
| 10 | Tasks window shell | `src/components/tasks/TasksApp.svelte` | **Migrated** | Three-pane layout, tokenized colours, `TaskBar`, globals dialog/toaster, and keyboard shortcuts preserved. Manual runtime verification remains. |
| 11 | Tasks sidebar | `src/components/tasks/Sidebar.svelte` | **Migrated** | Navigation rebuilt with `TreeSection`, `TreeItem`, `SearchInput`, `Spinner`, `IconButton`, and `LinkButton`. Manual runtime verification remains. |
| 12 | Issue list | `src/components/tasks/IssueList.svelte` | **Migrated** | Filters, grouped rows, keyboard navigation, quick add, loading, empty states, labels, assignees, and tracking state rebuilt with globals. Manual runtime verification remains. |
| 13 | Issue detail | `src/components/tasks/IssueDetail.svelte` | **Migrated** | Actions, properties, links, empty state, shortcut hints, assignees, dates, labels, and clock-in guidance rebuilt with globals. Manual runtime verification remains. |

### Admin sub-screens

These are currently embedded in `AdminView.svelte`; split them before visual migration.

| Page / screen | Target file | Status |
| --- | --- | --- |
| Live tab | `src/components/admin/LiveTab.svelte` | **Migrated** | Implemented in the migrated admin screen. |
| Attendance tab | `src/components/admin/AttendanceTab.svelte` | **Migrated** | Implemented in the migrated admin screen. |
| Activity tab | `src/components/admin/ActivityTab.svelte` | **Migrated** | Implemented in the migrated admin screen. |
| Network tab | `src/components/admin/NetworkTab.svelte` | **Migrated** | Implemented in the migrated admin screen. |
| Member detail | `src/components/admin/MemberDetail.svelte` | **Migrated** | Implemented in the migrated admin screen. |

## Migration order

1. Foundation
2. Shared dialogs
3. Notifications and errors
4. Settings
5. API keys
6. About
7. Login
8. Dashboard and task panel
9. Split AdminView into tab files
10. Migrate admin tabs and member detail
11. Migrate tasks window shell, sidebar, issue list, and issue detail
12. Cleanup, theme decision, and final verification

## Per-screen completion checklist

- [ ] Behaviour, stores, Tauri commands, polling, timers, shortcuts, and copy are unchanged unless the guide allows a change.
- [ ] Screen uses globals components and token-based layout CSS.
- [ ] No legacy colours, unicode icon glyphs, or emoji icons remain.
- [ ] Accessibility and focus rings are preserved.
- [ ] Main window works at 380 × 660; tasks window works at 1000px and 720px wide.
- [ ] Light and dark themes are checked when ready.
- [ ] Svelte compile check and production build pass.
- [ ] Relevant flows are manually exercised.
- [ ] Worklog entry is added below with files changed, verification, and follow-up decisions.

## Verification

Use the compile check in section 7 of `UI Migration Guide.md`, then run `npx vite build` and `npm run tauri dev`. For migrated files, run `rg -n '#[0-9a-fA-F]{3,8}\\b|rgba?\\(' <migrated-files>` and confirm it prints nothing.

## Open decisions and decisions made

### UI convention

- Do not use CSS `text-transform: uppercase` in migrated or future screen styles. Preserve natural casing in all visible labels and headings.

| Phase | Decision | Status |
| --- | --- | --- |
| Foundation | Use locally bundled Jost fonts; do not fetch from Google Fonts. | **Decided** |
| Admin | Show Active / On break badge in addition to the avatar status dot? | **Defer until final cleanup** |
| Cleanup | Follow the OS theme by default, with a user-toggleable light/dark override. | **Decided** |

## Worklog

### 2026-12-10 — Tracker created

- Read `src/UI Migration Guide.md`.
- Inventoried main-window pages, tasks-window screens, and embedded admin sub-screens.
- Confirmed the baseline: globals components exist, but app screens still contain legacy styling and the legacy dialog/notification components are still wired in.
- Added this tracker with ordered statuses, checklists, verification, open decisions, and a worklog format.
- Next: complete Foundation, then migrate shared dialogs and notifications before screen-by-screen work.

### 2026-12-10 — Local font and theme decisions clarified

- Moved the supplied Jost bundle from `src/Jost` to `src/assets/fonts/Jost`.
- Replaced the Google Fonts import with local regular and italic variable `@font-face` declarations.
- Set the design-system body and heading font tokens to the local Jost family.
- Recorded the theme direction as OS-following with a user toggle.
- Added the global stylesheet to `src/main.ts`; `cmd /c npx vite build` passes and bundles both local variable font files.

### 2026-12-10  Foundation implementation started

- Added the migration-time dark theme before mounting either window, and mounted the shared `Toaster` in `App.svelte` and `tasks/TasksApp.svelte`.
- Replaced the app and tasks window body globals with design-system background, text, and font tokens; removed their duplicate reset and `color-scheme` rules.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime and manual theme, window-size, keyboard, and flow checks remain to be run.
- Follow-up: remove the migration-time theme marker during Phase 5 after the final default-theme decision is applied.

### 2026-12-10  Shared dialogs and notifications migrated

- Replaced every application use of the legacy dialog with `globals/Dialog`; custom footer snippets preserve the time-loss and early-clock-out cancel behavior.
- Replaced `NotificationBanner` with `Banner` and the store-driven error card with `Toast`, preserving severity mapping and auto-dismiss behavior.
- Deleted `src/components/Dialog.svelte` and `src/components/NotificationBanner.svelte`.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime and manual theme, window-size, keyboard, and flow checks remain to be run.
- Next: migrate Login, then Settings, API Keys, and About according to the guide.

### 2026-12-10 — Login migrated

- Rebuilt `Login.svelte` in runes mode with `TextField`, `Button`, `Icon`, `IconButton`, and `LinkButton`.
- Added shared `eye` and `eye-off` icons; preserved advanced server settings, Enter-to-submit, authentication state updates, validation, loading state, and offline mode.
- Updated `App.svelte` to use the new `ondone` / `onskip` callback props.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime, manual theme, window-size, keyboard, and authentication-flow checks remain to be run.
- Next: migrate Settings, then API Keys and About.

### 2026-12-10 — Settings migrated

- Rebuilt `Settings.svelte` in runes mode with `PageHeader`, `PageShell`, `Card`, `TextField`, `Switch`, `SettingRow`, `Button`, and `IconButton`.
- Preserved account authentication, company schedule, Plane settings, diagnostics toggle/export, sign-out, admin gating, save feedback, and navigation behavior.
- Updated `App.svelte` to use the `onback` callback prop.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime, manual theme, window-size, keyboard, and settings-flow checks remain to be run.
- Next: migrate API Keys, then About.

### 2026-12-10 — API Keys and About migrated

- Rebuilt `ApiKeys.svelte` and `About.svelte` in runes mode with `PageHeader`, `PageShell`, `Card`, `Select`, `TextField`, `PropertyList`, `Banner`, and `Button`.
- Preserved all copy, provider/custom-key behavior, authentication gating, save feedback, release metadata, credits, recording details, and navigation behavior.
- Updated `App.svelte` to use `onback` callbacks for both sub-pages.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime, manual theme, window-size, keyboard, API key, and About-flow checks remain to be run.
- Next: migrate Dashboard and TaskPanel.

### 2026-12-10 — Dashboard and TaskPanel migrated

- Rebuilt `Dashboard.svelte` and `TaskPanel.svelte` in runes mode with the globals design system.
- Preserved clock in/out, early-out and active-session dialogs, breaks and overtime, update installation, monitoring/unsynced warnings, activity/network data, task start/switch/end, recent tasks, and PM task-window actions.
- Updated `App.svelte` to use `onsettings` / `onadmin` callbacks.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime, manual theme, window-size, keyboard, and Dashboard/TaskPanel flow checks remain to be run.
- Next: split AdminView into tab files and migrate the admin screens.

### 2026-12-10 — Admin panel migrated

- Rebuilt `AdminView.svelte` in runes mode with `PageShell`, `PageHeader`, `Tabs`, `SegmentedControl`, `Select`, `TextField`, `MemberCard`, `DataTable`, `StatGroup`, `BarList`, `Pagination`, and token-based layout CSS.
- Preserved admin window sizing, live polling, member detail loading, external-staff toggle, date presets, user filters, attendance pagination/sorting, summary/activity/network loaders, and CSV exports.
- Updated `App.svelte` to use the `onback` callback prop.
- Verification: Svelte compiler check is `clean`; `cmd /c npx vite build` passes. Tauri runtime, manual theme, window-size, keyboard, and admin-flow checks remain to be run.

### 2026-12-10 â€” Admin top-level navigation repositioned

- Moved the Live, Attendance, Summary, Activity, and Network navigation into the top-right `PageHeader` actions area.
- Replaced the full-width navigation control with a shared `Menu` custom select using the existing tab-switching behavior and current-page check indicator.
- Verification: `AdminView.svelte` compiles cleanly; production build and manual runtime checks remain to be run.

### 2026-12-10 â€” Team page filters consolidated

- Reworked the shared Team filters into a single compact sunken panel for Attendance, Summary, Activity, and Network.
- Grouped date presets, custom date fields, user selectors, and Apply into a consistent responsive grid; Activity’s user selector now stays inside the same panel.
- Verification: full Svelte compiler check and `cmd /c npx vite build` pass; manual 380px visual verification remains to be run.

### 2026-12-10 â€” Team page scrolling fixed

- Bounded the Team screen to the available window height and made the body a flexible vertical scroll region beneath the header.
- Verification: full Svelte compiler check and `cmd /c npx vite build` pass; manual runtime scrolling verification remains to be run.

### 2026-12-11 â€” Live team member summaries refined

- Updated Live member cards to show the active window, Worked, Break, and Time Left values, with a right-aligned View button.
- Extended `MemberCard` with a generic `actions` snippet and added a gallery demo for the new pattern.
- Verification: full Svelte compiler check and `cmd /c npx vite build` pass; manual Live-flow verification remains to be run.

### 2026-12-11 â€” Tasks window migrated

- Rebuilt `TasksApp.svelte`, `Sidebar.svelte`, `IssueList.svelte`, and `IssueDetail.svelte` in Svelte 5 runes mode with the globals design system.
- Preserved task start/switch/end, Plane navigation, filtering, grouped issue rows, quick add, persisted filters, loading/empty/error states, and ↑ ↓ Enter O N Ctrl+K shortcuts.
- Extended `TreeItem` and `GroupHeader` with generic callbacks needed for task expansion and collapsed group state.
- Verification: full Svelte compiler check is `clean`; `cmd /c npx vite build` passes; migrated-file legacy syntax, hard-coded colour/font-size, and unicode-icon audits are clean. Tauri runtime, manual theme, window-size, keyboard, and task-flow checks remain to be run.

### 2026-12-11 — Tasks follow-up fixes

- Fixed project caret collapse handling and replaced the Tasks shell's remaining custom error button with the shared `Toast` component.
- Removed unused task-screen helpers/imports.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, `cmd /c npx vite build` passes, and the Tasks legacy/design-value audit remains clean.

### 2026-12-11 — Selected issue detail cleanup

- Prevented the issue key and Plane action links from wrapping apart; grouped the actions and added a narrow-window layout so the selected detail header stays readable at the Tasks minimum width.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, `cmd /c npx vite build` passes, and `git diff --check` passes.

### 2026-12-11 — Tasks sizing and spacing pass

- Matched the Tasks shell to the wide brand-kit composition with continuous panes, refined pane proportions, and consistent surface spacing.
- Tightened sidebar/detail spacing and made issue-row metadata responsive so optional dates, tracked totals, and labels yield to the issue name and primary tracking action on narrow windows.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, `cmd /c npx vite build` passes, and the Tasks legacy/design-value audit remains clean.

### 2026-12-11 — Selected issue action buttons

- Replaced the selected issue's wrapping Copy link and Open in Plane text actions with compact accessible `IconButton`s; Copy link changes to a check icon after copying.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, `cmd /c npx vite build` passes, and the Tasks legacy/design-value audit remains clean.

### 2026-12-11 — Selected issue action footer

- Moved selected-issue tracking actions into a persistent bottom footer; `Done` uses a reusable green `success-outline` Button variant on the left, while `Start tracking` / `End tracking` stays on the right.
- Made the detail content independently scrollable and added the new Button variant to the component gallery.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, and `cmd /c npx vite build` passes.

### 2026-12-11 — Selected issue property rhythm

- Tightened the detail property grid with token-based label sizing, consistent compact controls, and a responsive assignee chip/picker row that no longer lets option text dictate the panel width.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, and `cmd /c npx vite build` passes.

### 2026-12-11 — Compact property rows

- Added a generic compact density to `PropertyList` and applied it to the selected issue detail so vertical spacing follows the small control height and the property rows no longer feel over-separated.
- Verification: Svelte compiler `clean`, `cmd /c npx tsc --noEmit` passes, `cmd /c npx vite build` passes, and `git diff --check` passes.

### 2026-12-11 — Expanded project tree cleanup

- Removed redundant Modules/Cycles group labels, added a compact `TreeItem` density for the Tasks sidebar, and replaced the child indentation constant with the shared spacing token.
- Updated the TreeItem gallery specification and verified Svelte compilation, TypeScript, production build, and diff checks.

### 2026-12-11 — Compact issue rows

- Replaced the leading no-priority glyph with the start-tracking icon action, reduced issue IDs and list heading typography, tightened date/tracked metadata, and replaced assignee avatars with compact name pills.
- Updated compact ListRow spacing/indentation and verified Svelte compilation, TypeScript, production build, legacy/design-value audit, and diff checks.
