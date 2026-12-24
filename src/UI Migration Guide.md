# UI Migration Guide: Legacy UI → `globals` Design System

> **Who this is for:** an engineer or coding agent moving ClankerClocker's screens onto the new design system.
> **What you're doing:** rebuilding the **presentation** of every screen using only `src/components/globals/` and the design tokens.
> Behaviour, data flow, stores, Tauri commands and copy stay the same unless a step below says otherwise.
>
> **Forward-only.** `AGENTS.md` (repo root) sets the working rules: replace and delete in the same commit, no compatibility shims, no legacy code left. **Where this guide and `AGENTS.md` disagree, `AGENTS.md` wins.**

---

## 0. Read these first (in this order)

| File | Why |
| ---- | --- |
| `src/Clanker Clocker Brand Guidelines & Design Tokens.md` | Brand rules: colours, type scale, contrast rules, token names. Source of truth. |
| `src/components/globals/global.css` | The tokens and base styles the app ships, plus the shared `.cc-control` input style. |
| `src/components/globals/index.ts` | Every component you're allowed to use. Import from here. |
| `src/components/brand-kit/ComponentGallery.svelte` | Working usage examples of every component, plus the **Compositions** section: target designs for Dashboard, Settings and the Tasks window. |
| `/brand-kit` page (`npm run dev` → http://localhost:1420/brand-kit) | Visual reference. It has a light/dark toggle. Compare your screen against it. |

If what you're building isn't in the gallery, read §8 (Extending the kit) before writing CSS.

---

## 1. Ground rules

1. **Presentation only.** Don't change stores (`src/lib/stores.ts`), Tauri `invoke` calls, polling or timers, business logic, or user-facing copy. Exception: when a step in §6 explicitly says to change copy or behaviour.
2. **Only kit components and tokens.** Build screens from `globals` components. Screen-level CSS may do layout only (grid, flex, gap, padding, sizes) using tokens.
   - No hex, `rgb()` or `px` font sizes.
   - No new colours.
   - Use `var(--space-*)`, `var(--text-*)` and `var(--color-*)`.
3. **Status colours** come from the Status mapping on `/brand-kit`:

   | State | Colour |
   | ----- | ------ |
   | Active | `success` (green) |
   | On break | `warning` (amber) |
   | Overtime / time loss / errors | `danger` (red) |
   | In call | `info` (blue) |
   | Idle / offline | `neutral` (grey) |

   Use the `<StatusDot status>` and `<Badge tone>` props. Never colour these by hand.
4. **Icons:** use `<Icon name>` and the names in `globals/icons.ts`. Remove unicode glyphs and emoji used as icons (⚙ ↗ ⇄ ⟳ ▶ ✓ ■ ‹ › 👥 ◉ ◌ ⏱ ☕). If an icon is missing, add it to `icons.ts` in the same stroke style (24×24, stroke-based, round caps).
5. **One screen per commit.** Each commit should leave the app fully working.
6. **Don't edit `globals` components to fit one screen.** If a component can't do what you need, extend it in a generic way (§8) and add a demo to the gallery.
7. **Keep accessibility intact or better.** Every `IconButton` needs a `label`. Keep keyboard shortcuts working, and keep focus rings visible.

---

## 2. Facts about this codebase you need to know

| Fact | Consequence |
| ---- | ----------- |
| **Main window opens at 380 × 660 and resizes larger only** (min 380 × 660, `src-tauri/tauri.conf.json`). | Every main-window screen must work at 380px, including **AdminView**, and still look right when the window is enlarged. Use horizontal scroll for wide tables. |
| **Tasks window is 1000 × 660, min 720 × 480, resizable** (`commands.rs → open_tasks_window`). It loads `index.html?window=tasks` → `TasksApp.svelte`. | Three-pane layout (sidebar · list · detail). Test it at 720px wide. |
| Legacy screens use **Svelte 4 syntax** (`export let`, `$:`, `on:click`, `createEventDispatcher`). `globals` uses **Svelte 5 runes** (`$props`, callback props like `onclick`, snippets). | See §3 for how to mix them safely. |
| The legacy UI is **hard-coded dark** (`#0d0d0f` page, `#e8e8ec` text, Inter font) via `:global(body)` in `App.svelte` and `TasksApp.svelte`. | Phase 0 replaces this with tokens. |
| `global.css` base styles use `:where()` (zero specificity). | Importing it can't override any existing rule. It's safe to load before migration starts. |
| WebKitGTK (Linux) draws native `<select>` popups using `color-scheme`. | `global.css` sets `color-scheme` per theme. Don't remove it. |
| **Windows paths are case-insensitive.** `./toast.svelte` resolves to `Toast.svelte`. | Never give a `.ts` module the same name as a component with different casing. That's why the store is called `toast-store.svelte.ts`. |
| There is no `svelte-check` in the repo. | Run the compile check in §7. Install `svelte-check` (dev dependency) if you want full type checking. |

---

## 3. Svelte 4 ↔ 5 interop rules

- You **can** use `globals` components inside a legacy (Svelte 4 syntax) file. Pass callbacks as props: `<Button onclick={save}>`. On a *component*, `onclick` is just a prop, so it doesn't clash with `on:click` used on DOM elements elsewhere in the file.
- On **DOM elements**, one file can't mix `on:click` and `onclick` (Svelte error `mixed_event_handler_syntaxes`). Pick one syntax per file.
- **Required:** when you migrate a screen, convert that file fully to runes (forward-only, see `AGENTS.md`):
  - `export let x` → `let { x } = $props()`
  - `$: y = …` → `const y = $derived(…)`
  - side effects → `$effect`
  - `let v` used reactively → `$state`
  - `createEventDispatcher` + `dispatch("back")` → callback prop `onback` (`let { onback } = $props()`)
- **When a child switches from `dispatch` to callback props, update its call site in the same commit:**
  `<Settings on:back={…} />` → `<Settings onback={…} />`.
  A `on:back` left on a runes component **silently never fires**.
- `$store` auto-subscriptions (`$session`, `$view`, …) keep working in runes mode.
- Snippets (`{#snippet}`) work in both modes. Most kit components take snippets for slots, for example `actions`, `footer`, `control`, `trailing`, `leading`.

---

## 4. Legacy → kit mapping

Use this to find what replaces each piece of existing markup. Props are listed on `/brand-kit` under each component's **Props & migration**.

| Legacy markup / class | Replace with | Notes |
| --------------------- | ------------ | ----- |
| `.btn-in` (Clock In) | `<Button variant="primary" size="lg" icon="play" block>` | The one primary action on screen. |
| `.btn-out` (Clock Out) | `<Button icon="log-out">` (secondary) | Not red: clocking out is routine. Use `variant="danger"` only in the confirm dialog. |
| `.btn-break` + `.break-menu` + `.overlay` | `<Menu items>` with a `<Button variant="warning" icon="coffee" iconEnd="chevron-down">` trigger | Menu handles outside-click, Esc and arrow keys. Delete the overlay div. |
| `.btn-resume` (End Break) | `<Button variant="primary" size="lg" block>` | |
| `.btn-save`, `.btn-schedule`, `.btn-integrations`, `.btn-tasks`, `.csv-btn`, `.add`, `.clear` | `<Button>` with the right `variant` / `size` | Replace `"…"` / "Saving…" label swaps with `loading={saving}`. |
| `.btn-end`, `.btn.stop` | `<Button size="sm" icon="stop">End</Button>` | |
| `.icon-btn`, `.icon`, `.ext`, `.close`, `.update-btn` | `<IconButton icon label>` | `indicator` for "update available"; `active` for toggles. |
| `.warn-link`, `.link`, `.back-btn` | `<LinkButton>`; back buttons → `PageHeader onback` | |
| `header` + `.back-btn` + `.title-wrap` + `.version` | `<PageHeader title tag onback actions>` | |
| `label > span + input` | `<TextField label bind:value type>` | Use `hint` / `error` instead of separate `<p class="note">`. |
| `.search`, `.filter`, `.nfilter` | `<SearchInput bind:value>` | Esc clears, then blurs (matches current behaviour). |
| `select`, `.user-sel`, filter selects with `class:on` | `<Select bind:value options active={…}>` | `active` replaces `class:on`. |
| `.dialog-input` | `<Textarea>` | |
| `.switch-row`, `.diagnostics-switch`, `.expand-toggle` | `<Switch label bind:checked>`; inside settings lists → `<SettingRow>` with a `control` snippet | |
| `.preset-btns` / `.preset-btn` | `<SegmentedControl options bind:value label>` | |
| `.main-tabs .mtab`, `.tabs .tab`, `.tab-count` | `<Tabs tabs bind:value variant="line" \| "pill">` | |
| `.card`, `.card-title`, `.card-sub`, `.live-dot` | `<Card title subtitle live icon actions footer>` | |
| `.schedule-card`, `.integration-card`, `.diagnostics-card` | `<Card padding="none">` + `<SettingRow>`s | |
| `.timer-block`, `.timer`, `.timer-sub`, `.break-sub`, `.timer-session-paused`, `.overtime` | `<Timer seconds \| value caption meta tone>` | `tone`: `active`, `break`, `overtime`, `paused`. |
| `.stat-row`, `.stat`, `.sv`, `.sl`, `.stat-divider`, `.today-grid`, `.today-stat`, `.sum-card`, `.mstats` | `<StatGroup layout>` + `<Stat value label tone>` | `row` = dividers, `tiles` = boxed. |
| `.status-dot`, `.dot`, `.dot.on-break` | `<StatusDot status>` | |
| `.badge*`, `.status-badge`, `.badge-call`, `.badge-ext` | `<Badge tone variant dot icon>` | External → `variant="outline"`; offline → `variant="outline" icon="wifi-off"`. |
| `.count`, `.tab-count` | `<Count value>` | |
| `.chip` (recent tasks) | `<Chip icon="play" onclick>` | |
| `.progress-bar` / `.progress-fill` | `<ProgressBar value label>` | |
| `.app-list .arow .aname .bwrap .bfill .adur` | `<BarList items>` | |
| `.active-app-row`, `.net-row` | `<MetaRow icon primary secondary mono>` | |
| `.data-table` + `.scroll-x` + `.pagination .pg-btn .pg-info` | `<DataTable columns rows cell>` + `<Pagination>` | Custom cells (badges, user + email) go in the `cell` snippet. |
| `.placeholder`, `.nodata`, `.empty`, `.idle-hint`, `.hint` ("Loading…") | `<EmptyState title description icon loading action>` | |
| `.warn-banner`, `.update-banner`, `.note` | `<Banner tone title progress action>` | |
| `.error-toast` (App) | `<Toast>` / `toast.danger()` | See Phase 1. |
| `NotificationBanner.svelte` | `<Banner>` (see Phase 1) | |
| `components/Dialog.svelte` | `globals/Dialog.svelte` | **Read the cancel-semantics warning in Phase 1.** |
| Member rows (AdminView) | `<MemberCard>` | |
| `.task-bar` (TaskPanel) | `<TaskBar>` | |
| `.quick-row`, `footer.quick` | `<QuickAdd>` | |
| Sidebar `.nav`, `.section`, `.tree .row`, `.group` | `<TreeSection>` + `<TreeItem>` | |
| IssueList `.row`, `.group-head`, `.prio`, `.av` | `<ListRow>`, `<GroupHeader>`, `<PriorityIcon>`, `<Avatar>` / `<AvatarStack>` | `ListRow` passes `data-*` through, so keep `data-issue`. |
| IssueDetail `dl.props` | `<PropertyList items>` | |
| `kbd`, `.keys` | `<Kbd>`, `<ShortcutHints>` | |

---

## 5. Phase 0: Foundation (one commit, before any screen)

1. **Load the tokens app-wide.** In `src/main.ts`, add as the first import:
   ```ts
   import "./components/globals/global.css";
   ```
2. **Theme during migration: dark.** Mixed old and new screens must look coherent, and the legacy UI is dark. In `main.ts`, before mounting:
   ```ts
   // MIGRATION-TEMP: dark while legacy screens remain. Final default decided in Phase 5.
   document.documentElement.dataset.theme = "dark";
   ```
3. **Replace the hard-coded globals** in `App.svelte` and `TasksApp.svelte`:
   - Delete these rules:
     - `:global(*, *::before, *::after) { … margin: 0; padding: 0 }`: if not-yet-migrated screens visibly break without it, keep it marked `/* MIGRATION-TEMP: legacy reset */` and delete it in Phase 5.
     - `:global(html) { color-scheme: dark }`: `global.css` handles this now.
   - Change `:global(body)` to:
     ```css
     :global(body) {
       background: var(--color-bg);
       color: var(--color-text);
       font-family: var(--font-body);
       height: 100vh;
       overflow: hidden;      /* app window, not a web page */
       user-select: none;     /* main window only; keep as it was in each file */
       -webkit-user-select: none;
     }
     ```
   - Remove `:global(button) { font-family: inherit; }` from TasksApp only if buttons still render in Jost afterwards.
4. **Bundle the font locally.** `global.css` loads Jost from Google Fonts, which fails when the desktop app starts offline.
   - Add `@fontsource-variable/jost` as a dependency.
   - Replace the `@import url('https://fonts.googleapis.com/…')` line at the top of `global.css` with `@import "@fontsource-variable/jost";` (and its italic file if italics are used).
   - Set `--font-body` / `--font-heading` to `'Jost Variable', 'Jost', var(--font-fallback-sans)`.
   - Leave the brand guidelines md alone: it documents the generic Google Fonts route for other projects. Add one line to `global.css`'s header comment saying the font is self-hosted here.
   - **Ask the owner before adding the dependency** if you aren't authorised to add packages.
5. **Mount the toaster.** Add `<Toaster />` once at the end of `App.svelte`'s `<main>` and once in `TasksApp.svelte`.
6. **Verify:** every legacy screen still works and looks the same apart from the font and the slightly different dark background. Run the checks in §7.

---

## 6. Screen-by-screen plan

Do these in order. Each one gets its own commit. Before you start a screen, open its target design on `/brand-kit` (Compositions) where one exists.

### Phase 1: Shared pieces (other screens depend on them)

**1a. Dialogs.** Move every `components/Dialog.svelte` usage to `globals/Dialog.svelte`. Call sites:
- `App.svelte`: the time-loss dialog
- `Dashboard.svelte`: early clock-out, session already active
- `TaskPanel.svelte`: end task

| Old prop / event | New |
| ---------------- | --- |
| `open={x}` | `bind:open={x}`, or `open={x}` plus your own close handling |
| `body` | `description` (supports `\n`; rendered with `white-space: pre-line`) |
| `showInput` + `inputPlaceholder` + internal `reason` | Put `<Textarea bind:value={reason} placeholder=… />` as children and read `reason` in your confirm handler |
| `danger` | `danger` |
| `on:confirm` / `on:secondary` | `onconfirm` / `onsecondary` |
| `on:cancel` **and** `on:dismiss` | ⚠️ **See warning** |

> ⚠️ **Cancel vs dismiss.** In the old Dialog, **Cancel button** (`on:cancel`) and **Esc / backdrop** (`on:dismiss`) were separate events. Some call sites give them **different meanings**. In `App.svelte` the time-loss dialog's *cancel* button is **"Clock Out"**, while dismiss only hides the dialog.
> The new Dialog sends Cancel button, Esc, backdrop and ✕ all to `oncancel`.
> **If a call site's cancel button does something other than close, don't use `confirmLabel` / `cancelLabel`.** Pass a `footer` snippet with explicit buttons, and keep `oncancel` for "just close":
> ```svelte
> <Dialog bind:open={showTimeLossDialog} title="Office time is over" description={…} oncancel={() => (showTimeLossDialog = false)}>
>   {#snippet footer()}
>     <Button onclick={onTimeLossClockOut} icon="log-out">Clock out</Button>
>     <Button variant="primary" onclick={onTimeLossContinue}>Keep working</Button>
>   {/snippet}
> </Dialog>
> ```
> Check every call site for this before you delete the old component.

Delete `components/Dialog.svelte` once nothing imports it.

**1b. Notifications and errors.**
- `NotificationBanner.svelte` → render a `<Banner>` in the same place in `App.svelte`. Keep the existing severity mapping (it matches the alert sounds in `audio.rs`): `critical → tone="danger"`, `warning → "warning"`, `info → "info"`. Map `title` / `body` across and keep the dismiss behaviour (`ondismiss`). If the old banner's entry animation or "flash" matters, add an `in:fly` on a wrapper in `App.svelte`, not inside `Banner`.
- `$errorMessage` toast in `App.svelte` → `{#if $errorMessage}<div class="error-toast-pos"><Toast tone="danger" message={$errorMessage} /></div>{/if}`. Position it fixed, bottom-centre, `z-index: var(--z-toast)`. Keep the store-driven show/hide exactly as it is. Don't convert it to `toast()` calls in this phase.

### Phase 2: Simple main-window screens

**2a. Settings** (`Settings.svelte`). Target: the *Settings* composition.
- `PageHeader` with `title="Settings"`, `tag="v{APP_VERSION}"`, `onback`, and an `actions` snippet containing an About `Button variant="ghost" size="sm"`.
- Account form: `Card title="Account" icon="user"` with three `TextField`s and `Button variant="primary" icon="log-in" block loading={saving}`. Show success with `toast.success("Saved")` and the button's ✓ state (from the existing `saveOk` flag). Keep the existing save behaviour.
- Admin-only blocks (`{#if $isAdmin}`):
  - *Company work schedule:* `Card` with two `TextField type="time"` in a 2-column grid, `Switch` for auto clock-out and a save `Button`.
  - *Project management integration:* a `Switch`, two `TextField`s and a save `Button`.
- Integrations and Diagnostics: one `Card padding="none"` with two `SettingRow`s.
  - Integrations: `control` = `IconButton icon="chevron-right" label="Manage integrations"` or `Button size="sm" iconEnd="chevron-right"`.
  - Diagnostics: `control` = `Switch`, keeping `disabled={diagnosticsBusy}` and the change handler. `Switch` doesn't take `onchange` as a dedicated prop, so pass `onchange` through (it's spread onto the input) or react to `bind:checked` with `$effect`. Don't double-fire `toggleDiagnostics`.
- Scrollable body: `overflow-y: auto` on the content area under the header, with padding `var(--space-4)` and gap `var(--space-3)`.

**2b. ApiKeys** (`ApiKeys.svelte`): `PageHeader` with subtitle, then a `Card` holding `Select label="Provider"`, a conditional `TextField` for the custom name, `TextField type="password"` for the key and a save `Button`. The "sign in first" `.note` becomes `<Banner tone="neutral">`.

**2c. About** (`About.svelte`): `PageHeader title="About" tag="v…" onback`. The hero becomes a heading plus a muted paragraph. Release metadata becomes `Card` + `PropertyList`. Keep all copy.

**2d. Login** (`Login.svelte`)
- Logo block: replace the ⏱ glyph with `<Icon name="clock" size={28} />` in a `var(--color-primary-subtle)` rounded square. Product name uses the heading font; the "by @arcodify" line is caption style.
- Email: `TextField`.
- Password: `TextField` with a `trailing` snippet holding an `IconButton size="sm"` for show/hide. There are no eye icons in `icons.ts` yet, so add `eye` and `eye-off` in the same stroke style. Keep Enter-to-submit.
- "Advanced" toggle: `LinkButton tone="muted" iconEnd={showAdvanced ? "chevron-up" : "chevron-down"}`.
- Connect: `Button variant="primary" block loading`. Skip/offline: `Button variant="ghost" block`.

### Phase 3: Dashboard (`Dashboard.svelte`, `TaskPanel.svelte`). Target: the *Dashboard* composition

- **Header:**
  - Replace the status dot, label and name with `Avatar name={$userName} status={…}` plus a two-line block: name, then a muted status line like "Clocked in since 9:02" / "On break · Lunch" / "Not clocked in".
  - Map status: `active → "active"`, `on_break → "break"`, `idle → "idle"`, offline → `"offline"`.
  - Offline badge: `Badge variant="outline" icon="wifi-off"` as a clickable `Button variant="ghost" size="sm"` that opens settings.
  - Icon buttons:
    - Team (admin only): `icon="users"`
    - Update: `icon="arrow-up" indicator`, disabled while installing
    - Settings: `icon="sliders"`
- **Update banners:** `Banner tone="info" title=… progress={updateProgress}` while installing; `Banner tone="success"` when done.
- **Timer:** `<Timer value={$formattedElapsed} …>`. It splits off the trailing `:ss` automatically.
  - Idle: `tone="paused"`, caption "Ready to clock in".
  - Active: `tone="active"`, caption = the existing subtitle.
  - Break: `tone="break"`, or `tone="overtime"` when `breakOvertime`. Caption is the existing break text; `meta` = "Session paused at …".
  - Size `xl`. Leave space above and below (see composition).
- **Warnings** (unsynced session, monitoring): `Banner tone="warning"`. For the unsynced banner put a `Button size="sm" icon="log-in"` "Log in to sync" in the `action` snippet, replacing the inline `.warn-link`.
- **Actions:**
  - Idle: `Button variant="primary" size="lg" icon="play" block`, "Clock in".
  - Active: a two-column grid holding a `Menu` (Break trigger, `variant="warning"`) and `Button icon="log-out" block` "Clock out".
    - Menu items come from `breakConfigs`: label = `formatBreakLabel(bc)`, icon `coffee` (or another icon per `type_key`), `onselect: () => startBreak(bc.type_key, bc.name)`.
    - Remove `showBreakMenu` and the overlay div.
  - Break: `Button variant="primary" size="lg" block` "End break".
  - Keep `loading` / `disabled` exactly as they are.
- **TaskPanel:**
  - Active task → `TaskBar name timer={taskTimerLabel}`. Actions:
    - `IconButton icon="external"` when there's an issue URL
    - `IconButton icon="swap"` when PM is enabled
    - `Button size="sm" icon="stop"` "End"
  - Idle → `QuickAdd icon="play" submitLabel="Start" placeholder="What are you working on?"`, with `suffix` = `Button variant="ghost" size="sm" icon="folder"` "Tasks" when PM is enabled, then a row of `Chip icon="play"` for recent tasks.
  - Map `starting` to `busy` / `disabled`.
- **Today card:** `Card title="Today" icon="calendar" padding="sm"` with a `StatGroup` of Worked / Breaks / Time loss. Also show sessions and break count, either as 4 stats in `layout="grid" columns={2}` or as a caption under the group. Time loss: `tone="danger"` when `deficitSeconds > 0`, otherwise `tone="muted"` showing "—", and add "of Xh required" as a caption line.
- **Activity card:** `Card title="Activity" subtitle="live" live` (use `subtitle="last 30s"` without `live` for the fallback snapshot). Keys / Clicks / Idle-or-In-call go in a `StatGroup` of `Stat size="sm"`, with in-call as `tone="info"`. Active app: `MetaRow icon="play" primary secondary`.
- **Network card:** `Card title="Network" subtitle="recent"` with up to 7 `MetaRow mono icon="globe" primary={process} secondary={"→ " + host + ":" + port}`.
- **Idle hint:** `EmptyState size="sm" icon="clock" title="No sessions today yet" description="Clock in to start tracking."`
- Body: a scroll container with padding `var(--space-4)` and gap `var(--space-3)`, under a non-scrolling header.

### Phase 4a: AdminView (`AdminView.svelte`, ~1300 lines, 380px wide)

**Split it as you migrate it.** Write each tab fresh, in runes mode with kit components, as its own file under `src/components/admin/`. Don't do a pure move of legacy code first:
- `LiveTab.svelte`
- `AttendanceTab.svelte`
- `ActivityTab.svelte`
- `NetworkTab.svelte`
- `MemberDetail.svelte`

Migrate one tab per commit. The remaining legacy parts of `AdminView.svelte` shrink with each commit, and the file is deleted (or reduced to the runes-mode shell) when the last tab is done.

- **Shell:** `PageHeader title="Team" onback`. Below it, `Tabs variant="line"` for the main tabs, with counts where available. Below that, a filter bar: `SegmentedControl size="sm"` for presets, then two `TextField type="date" size="sm"` for Custom range (show them only when Custom is selected, if the current behaviour allows).
- **Live tab:**
  - Each member → `MemberCard name email status badges activity stats onclick`.
    - Badges: External `Badge variant="outline" size="sm"`; In call `Badge tone="info" icon="headphones" size="sm"`.
    - Status comes from the avatar dot. Drop the separate Active / On Break badge unless the owner wants both.
  - CSV export → `Button size="sm" icon="download"` in a toolbar row above the list.
  - Empty / loading → `EmptyState`.
- **Member detail:**
  - Summary stats → `StatGroup layout="tiles"`.
  - Detail tabs → `Tabs variant="pill"`.
  - Activity bars → `BarList`.
  - Connections → `SearchInput size="sm"` + `DataTable dense` + `Pagination`.
  - Sessions → `DataTable dense`.
- **Attendance:**
  - `DataTable` with `cell` snippets:
    - user column: `Avatar size="xs"` + name/email
    - status column: `Badge`
    - time-loss column: `--color-danger-text` when non-zero
  - Header row: `Count`, the expand `Switch layout="inline" size="sm"`, and the CSV / JSON `Button size="sm" icon="download"` buttons.
  - `Pagination` with `total` / `pageSize`.
  - At 380px the table **must scroll horizontally** (DataTable's wrapper already scrolls). Make the name column the widest.
- Keep every existing filter, pagination state, CSV/JSON export and ticker exactly as it is.

### Phase 4b: Tasks window (`tasks/TasksApp.svelte`, `Sidebar.svelte`, `IssueList.svelte`, `IssueDetail.svelte`). Target: the *Tasks window* composition

- **Shell (TasksApp):**
  - Three panes: sidebar `var(--color-surface)` with a right border; list `var(--color-surface)`; detail `var(--color-bg)` with a left border.
  - "Now bar" (if present) → `TaskBar`.
  - Remove the hard-coded colours.
- **Sidebar:**
  - "My issues" → `TreeItem icon="star" active=…`.
  - Projects → `TreeSection label="Projects"`, with the filter `SearchInput size="sm"` in its `action` snippet (only when there are more than 6 projects, as now).
  - Each project → `TreeItem prefix={p.identifier} expandable bind:expanded` (wire it to the existing `expanded` Set) with `trailing` = `IconButton icon="external" size="sm"`.
  - Modules → `TreeItem icon="layers" depth={1}`; cycles → `TreeItem icon="cycle" depth={1} muted={completed}`.
  - Group labels ("Modules" / "Cycles") → small overline text, or one `TreeSection` per group.
  - Loading → `Spinner size="sm"`.
  - Keep the "show done cycles" toggle as a `LinkButton tone="muted"`.
- **IssueList:**
  - Header: title + `Count`, with `IconButton`s for `external` and `refresh` (`disabled={loading}`).
  - Filters: `SearchInput size="sm"` (keep `bind:this` for the Ctrl+K focus; use the `element` prop: `bind:element={searchEl}`), then `Select size="sm" inline active={…}` for state, assignee, priority and label. `LinkButton tone="muted"` "Clear" when filters are active.
  - Groups → `GroupHeader label count state={g.group} bind:collapsed` (map to the existing `collapsedGroups` Set).
  - Rows → `ListRow keyLabel selected tracking indent data-issue={issue.id} onclick ondblclick`:
    - `leading` = sub-issue caret (`IconButton size="sm" icon="chevron-right|down"`, which must stop click propagation) + `PriorityIcon`
    - `trailing` = labels as `Badge size="sm"` + `AvatarStack people max={2}`
  - **Keep keyboard navigation working** (↑/↓/Enter/O/N/Ctrl+K). It finds rows via `data-issue`, which `ListRow` passes through.
  - Footer: `QuickAdd` with `prefix` = project `Select size="sm" inline` (in the "mine" view), `bind:element={quickEl}` for the N shortcut, `busy={creating}`.
  - Empty / loading → `EmptyState`.
- **IssueDetail:**
  - Empty state: `EmptyState icon="inbox" title="Select an issue"` with `ShortcutHints` in the `action` snippet.
  - Top row: mono key + `LinkButton icon="copy"` "Copy link" (keep the "Copied" feedback, or switch to `toast("Link copied")`) + `LinkButton strong iconEnd="external"` "Open in Plane".
  - Title: `h2` (heading font, `--text-lg`).
  - Description: muted paragraph.
  - Actions:
    - `Button variant="primary" size="sm" icon="play"` "Start tracking" / "Switch to this" (disabled + `title` when not clocked in)
    - `Button size="sm" icon="stop"` "End tracking"
    - `Button size="sm" icon="check"` "Done"
  - "Clock in first" note → `Banner tone="neutral"`.
  - Properties → `PropertyList` with `content` snippets holding `Select size="sm" inline` for state and priority (use `PriorityIcon` in the label if practical).

### Phase 5: Cleanup and theme decision

1. Delete anything legacy that's still left: `Dialog.svelte`, `NotificationBanner.svelte`, orphaned CSS, and every `MIGRATION-TEMP` line. Then run the final audit in `AGENTS.md` §8.
2. Confirm that no legacy colours remain (see §7).
3. **Theme default: ask the owner.** Options:
   - **(a)** light by default (the brand default)
   - **(b)** follow the OS: `matchMedia("(prefers-color-scheme: dark)")`, with a listener for changes
   - **(c)** stay dark
   - **(d)** add a light/dark/system setting in Settings, persisted with the existing settings store

   **Recommendation:** (b), plus (d) if the owner wants a setting. Then replace the temporary line from Phase 0.
4. Check both themes on every screen.
5. Update `README` / `CHANGELOG.md` with a short "UI refresh" entry (follow the existing changelog format).

---

## 7. Verification (every commit)

Run all of these. Paste results in the commit or PR description.

1. **Compile all Svelte files with zero errors and zero warnings:**
   ```bash
   node --input-type=module -e "
   import { compile } from 'svelte/compiler'; import fs from 'fs'; import path from 'path';
   const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.svelte') ? [path.join(d, e.name)] : []);
   let bad = 0; for (const f of walk('src')) { try { const r = compile(fs.readFileSync(f, 'utf8'), { filename: f }); for (const w of r.warnings) { bad++; console.log(f, w.code, w.message.split('\n')[0]); } } catch (e) { bad++; console.log('ERROR', f, e.message.split('\n')[0]); } }
   console.log(bad ? bad + ' problems' : 'clean');"
   ```
2. **Production build:** `npx vite build` succeeds.
3. **No legacy colours in migrated files.** This should print nothing (`globals/`, `brand-kit/` and the md are allowed to contain hex):
   ```bash
   grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(" <migrated files>
   ```
4. **Run the app** with `npm run tauri dev`:
   - Exercise the screen's flows in **both themes**. Switch theme temporarily via devtools: `document.documentElement.dataset.theme = "light"`.
   - Main window at 380 × 660: nothing clipped, long names truncate with an ellipsis, the body scrolls when it overflows.
   - Tasks window at 1000 wide and at 720 wide.
   - **Keyboard:** Tab through. Every control shows a focus ring. Esc closes menus and dialogs. The tasks shortcuts still work.
5. **Compare with `/brand-kit`:** spacing, type sizes and colours should match the gallery and Compositions.

---

## 8. Extending the kit (when something is missing)

1. **Prefer composition.** Build it from existing components in the screen file. Only add to `globals/` if at least two screens need it, or it's clearly a generic UI primitive.
2. **New component checklist:**
   - Svelte 5 runes, `lang="ts"`, a typed `Props`, `class` prop merged into the root element.
   - Tokens only. Visible `:focus-visible` using `var(--shadow-focus)`. Text inputs use the shared `.cc-control` class from `global.css`.
   - Status colours via `--color-{success|warning|danger|info}{,-text,-subtle}`: these are the theme-aware tokens.
   - Shared types go in `globals/types.ts`. Don't `export type` from a component's instance script.
   - Export it from `globals/index.ts`.
   - Add a demo + spec entry to `ComponentGallery.svelte` (the `S` map + an `<article class="spec">`).
3. **New token?** Add it to the md (§8 Token Block + the relevant table + Changelog) **first**, then mirror it into `global.css`. `/brand-kit` picks it up automatically.
4. **New icon?** Add it to `globals/icons.ts`: 24×24 viewBox, stroke only, no fills unless the icon needs them, and visually consistent with the rest. The gallery's icon grid shows it automatically.

---

## 9. Definition of done

- [ ] Every screen in `src/components/**` (except `brand-kit/` and `globals/`) renders only through `globals` components plus token-based layout CSS.
- [ ] No hex or rgb colours, unicode icon glyphs or emoji icons remain in app screens.
- [ ] `components/Dialog.svelte` and `components/NotificationBanner.svelte` are deleted.
- [ ] `App.svelte` and `TasksApp.svelte` contain no hard-coded theme styles.
- [ ] The theme default is set per the owner's decision (Phase 5).
- [ ] All flows still work: clock in/out, breaks (including overtime), tasks start/switch/end, admin tabs and exports, settings save, diagnostics, updates, notifications, Tasks window shortcuts.
- [ ] The §7 checks pass on the final commit.

---

## 10. Open decisions for the owner

Ask these when you reach them. Don't guess.

| When | Question |
| ---- | -------- |
| Phase 0 | OK to add `@fontsource-variable/jost` to bundle the font offline? |
| Phase 4a | MemberCard: show the Active / On break badge in addition to the avatar status dot? |
| Phase 5 | Default theme: light, follow OS, stay dark, or a user setting? |
