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

As of 2026-12-10, migration is at the planning/baseline stage. The globals kit and `/brand-kit` reference screens exist, but application screens still use legacy markup and hard-coded styling. The old `components/Dialog.svelte` and `NotificationBanner.svelte` are still wired in.

## Page and screen inventory

### Main window — 380 × 660

| Order | Page / screen | File(s) | Status | Notes |
| ---: | --- | --- | --- | --- |
| 0 | Foundation | `src/main.ts`, `src/App.svelte`, `src/components/tasks/TasksApp.svelte`, `src/components/globals/global.css`, `package.json` | **In progress** | Local Jost fonts are wired; token loading, temporary theme, `Toaster`, and app-wide theme cleanup remain. |
| 1 | Shared dialogs | `src/components/Dialog.svelte`, `src/components/globals/Dialog.svelte`, call sites in `App.svelte`, `Dashboard.svelte`, `TaskPanel.svelte` | **Not started** | Preserve cancel/dismiss semantics before deleting the legacy dialog. |
| 2 | Notifications and errors | `src/components/NotificationBanner.svelte`, `src/App.svelte` | **Not started** | Replace banner with `Banner`; preserve the store-driven error toast. |
| 3 | Login | `src/components/Login.svelte` | **Not started** | Use `Icon`, `TextField`, `IconButton`, `LinkButton`, and `Button`; add eye icons if needed. |
| 4 | Dashboard | `src/components/Dashboard.svelte` | **Not started** | Header, status, timer, update/warning banners, clock actions, and scrollable body. |
| 5 | Task panel | `src/components/TaskPanel.svelte` | **Not started** | Use `TaskBar`, `QuickAdd`, `Chip`, and kit buttons while preserving task flows. |
| 6 | Settings | `src/components/Settings.svelte` | **Not started** | Account, admin schedule, integrations, diagnostics, and save feedback. |
| 7 | API keys | `src/components/ApiKeys.svelte` | **Not started** | Provider/custom-name/key form and sign-in banner. |
| 8 | About | `src/components/About.svelte` | **Not started** | Header, hero, release metadata, and property list. |
| 9 | Team / admin | `src/components/AdminView.svelte` | **Not started** | Split tabs into `src/components/admin/` first, then migrate at 380px. |

### Tasks window — 1000 × 660, minimum 720 × 480

| Order | Page / screen | File(s) | Status | Notes |
| ---: | --- | --- | --- | --- |
| 10 | Tasks window shell | `src/components/tasks/TasksApp.svelte` | **Not started** | Three-pane layout, tokenized colours, now bar, and legacy dialog/error cleanup. |
| 11 | Tasks sidebar | `src/components/tasks/Sidebar.svelte` | **Not started** | Migrate navigation to `TreeSection`, `TreeItem`, `SearchInput`, `Spinner`, and `LinkButton`. |
| 12 | Issue list | `src/components/tasks/IssueList.svelte` | **Not started** | Filters, grouped rows, keyboard navigation, quick add, loading, and empty states. |
| 13 | Issue detail | `src/components/tasks/IssueDetail.svelte` | **Not started** | Issue actions, properties, links, empty state, and clock-in guidance. |

### Admin sub-screens

These are currently embedded in `AdminView.svelte`; split them before visual migration.

| Page / screen | Target file | Status |
| --- | --- | --- |
| Live tab | `src/components/admin/LiveTab.svelte` | **Not started** |
| Attendance tab | `src/components/admin/AttendanceTab.svelte` | **Not started** |
| Activity tab | `src/components/admin/ActivityTab.svelte` | **Not started** |
| Network tab | `src/components/admin/NetworkTab.svelte` | **Not started** |
| Member detail | `src/components/admin/MemberDetail.svelte` | **Not started** |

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
