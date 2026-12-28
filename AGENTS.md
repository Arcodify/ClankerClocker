# AGENTS.md: UI Migration Agent

You are migrating ClankerClocker's UI to the new design system. Work **forward-only**: rebuild each screen with the new system and delete what it replaces in the same change. When you finish, **no legacy UI code remains**.

This file sets the rules. **`src/UI Migration Guide.md`** has the step-by-step plan (phases, per-screen specs, mapping table). Where the two disagree, **this file wins**.

---

## 1. Mission

Rebuild every screen in `src/App.svelte` and `src/components/**` using only:
- components from `src/components/globals/` (import from `src/components/globals/index.ts`)
- tokens from `src/components/globals/global.css`
- layout CSS (flex/grid/gap/padding/sizing) written with those tokens

Target designs and live examples are on the dev page **http://localhost:1420/brand-kit** (run `npm run dev`). Its source is `src/components/brand-kit/ComponentGallery.svelte`; the *Compositions* section shows the target Dashboard, Settings and Tasks window.

---

## 2. Forward-only rules

1. **Replace, don't wrap.** No adapter components or compatibility shims. No "legacy" or "old" props, CSS classes or files kept "just in case", and no re-exports of old names.
2. **Delete in the same commit.** When a screen moves to the new system:
   - delete every old CSS rule, class, helper, glyph and file it no longer uses, in that commit
   - delete dead code, unused imports and unused stores fields that only served the old UI
   - leave no commented-out code
3. **Every file you touch ends in Svelte 5 runes mode.** No partial conversions:
   - `export let` → `$props()`
   - `$:` → `$derived` / `$effect`
   - reactive `let` → `$state`
   - `on:event` → `onevent`
   - `createEventDispatcher` → callback props
   - `<slot>` → snippets
   - `$$props` / `$$restProps` → rest props

   Update every call site of a converted component in the same commit (`on:back` → `onback`). A leftover `on:x` on a runes component **silently never fires**.
4. **No temporary code survives.** If a step needs something temporary (e.g. forcing `data-theme="dark"` while old and new screens coexist), mark it `// MIGRATION-TEMP: <reason>` and remove it before you finish. At the end, `grep -rn "MIGRATION-TEMP" src` must return nothing.
5. **No hard-coded design values in screens.** No hex or `rgb()` colours, no `px` font sizes, no one-off shadows or radii, no unicode or emoji icons (⚙ ↗ ⇄ ⟳ ▶ ✓ ■ ‹ › 👥 ◉ ◌ ⏱ ☕). Use `<Icon name>`, and add missing icons to `globals/icons.ts` in the same stroke style.
6. **Don't fork the kit.** If a `globals` component can't do what a screen needs, extend it generically: add a prop or snippet, keep it token-only, add a demo to `ComponentGallery.svelte` and export it from `index.ts`. Don't copy a kit component into a screen, and don't use `:global()` overrides to restyle kit internals from a screen.
7. **No new design tokens without the docs.** A new token goes into `src/Clanker Clocker Brand Guidelines & Design Tokens.md` (§8 and its changelog) first, then into `global.css`.

---

## 3. What does NOT change

- **Behaviour.** Every flow works exactly as before: clock in/out, breaks and overtime, tasks start/switch/end, admin tabs, filters, pagination and CSV/JSON export, settings save, diagnostics, updates, notifications, keyboard shortcuts.
- **Logic and data.** `src/lib/*` (stores, types, `plane.ts`, `app-meta.ts`), Tauri `invoke` calls, polling and timers, and everything in `src-tauri/`. `svelte/store` stores are **not** legacy UI. Keep them, and read them with `$store` in runes mode.
- **Copy.** User-facing text, unless the guide says to change it.
- **Window setup.** The main window opens at **380 × 660** and can be resized larger, never smaller (min 380 × 660); the Tasks window is **1000 × 660, min 720 × 480**. Design for these sizes; don't change them.

If a behaviour change looks necessary, stop and ask (§7).

---

## 4. Workflow per screen

Use the order from the guide:

| Step | Scope |
| ---- | ----- |
| 0 | Foundation |
| 1 | Dialog + notifications |
| 2 | Settings, ApiKeys, About, Login |
| 3 | Dashboard + TaskPanel |
| 4a | AdminView, split into `src/components/admin/*` |
| 4b | Tasks window |
| 5 | Cleanup + theme |

For each screen:

1. Read the screen's current file(s) completely: markup, script and styles. List every behaviour, state and edge case: loading, empty, error, offline, admin-only and break-overtime branches.
2. Open its section in the guide, and its Composition on `/brand-kit` if it has one.
3. Rewrite the file in runes mode using kit components. Delete the entire old `<style>` block and keep only token-based layout rules.
4. Update call sites. Delete files, components, CSS and helpers that are now unused.
5. Run the checks in §5. Fix everything before committing.
6. Commit the one screen (§6).

---

## 5. Checks before every commit

All must pass. Paste the output in the commit body.

```bash
# 1. Every .svelte file compiles with zero errors and zero warnings
node --input-type=module -e "
import { compile } from 'svelte/compiler'; import fs from 'fs'; import path from 'path';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.svelte') ? [path.join(d, e.name)] : []);
let bad = 0; for (const f of walk('src')) { try { const r = compile(fs.readFileSync(f, 'utf8'), { filename: f }); for (const w of r.warnings) { bad++; console.log(f, w.code, w.message.split('\n')[0]); } } catch (e) { bad++; console.log('ERROR', f, e.message.split('\n')[0]); } }
console.log(bad ? bad + ' problems' : 'clean');"

# 2. Production build succeeds
npx vite build

# 3. Files you migrated contain no legacy syntax and no hard-coded design values (must print nothing)
grep -nE "export let |^\s*\\\$:|on:[a-z]+[=|]|createEventDispatcher|<slot|\\\$\\\$(rest)?[pP]rops" <your files>
grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|font-size:\s*[0-9.]+px" <your files>
```

4. **Run `npm run tauri dev`** and walk through every flow of the screen:
   - **light and dark**: toggle with `document.documentElement.dataset.theme` in devtools
   - **window size**: main window at 380 wide and enlarged; Tasks window at 1000 and at 720 wide
   - **keyboard**: Tab through; focus rings are visible; Esc closes menus and dialogs; the Tasks shortcuts (↑ ↓ Enter O N Ctrl+K) work
   - **text overflow**: long names truncate; scroll areas scroll
5. **Visual parity**: the screen matches `/brand-kit` (spacing, type, colour, status mapping).

If you can't run the Tauri app, say so in the commit body and list what you could not verify. Don't claim it was tested.

---

## 6. Commits

- One screen or one phase step per commit. The app builds and works after every commit.
- Message: `ui: migrate <Screen> to globals design system`. In the body, list:
  - files deleted
  - kit components added or extended
  - the check output
  - anything not verified
- Don't commit `.env`, credentials or `src-tauri` build output. Don't push, open PRs or merge unless the owner asks.

---

## 7. Stop and ask the owner

Ask about these instead of guessing:

- adding any dependency (e.g. `@fontsource-variable/jost` to bundle the font offline in Phase 0)
- any behaviour or copy change, or any change to `src/lib/*` or `src-tauri/`
- splitting or merging screens beyond what the guide describes
- MemberCard: show the Active / On break badge in addition to the avatar status dot?
- **final default theme** (Phase 5): light, follow the OS (recommended), stay dark, or a user setting

---

## 8. Final audit (Phase 5): all must be true

Run from the repo root. Every command below must print **nothing**.

```bash
# No Svelte 4 syntax anywhere
grep -rnE "export let |^\s*\\\$:|on:[a-z]+[=|]|createEventDispatcher|<slot|\\\$\\\$(rest)?[pP]rops|beforeUpdate|afterUpdate" src --include=*.svelte

# No hard-coded colours or px font sizes outside the design system
grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(|font-size:\s*[0-9.]+px" src --include=*.svelte | grep -v "src/components/globals/\|src/components/brand-kit/"

# No leftover legacy UI classes (from the guide's mapping table)
grep -rnE "class=\"[^\"]*\b(btn-in|btn-out|btn-break|btn-resume|btn-save|btn-end|icon-btn|warn-banner|update-banner|error-toast|data-table|pg-btn|csv-btn|preset-btn|sum-card|timer-block|status-dot|switch-row|dlg-btn|chip|av)\b" src --include=*.svelte | grep -v "src/components/globals/\|src/components/brand-kit/"

# No temporary migration code
grep -rn "MIGRATION-TEMP" src

# Legacy components are gone
ls src/components/Dialog.svelte src/components/NotificationBanner.svelte 2>/dev/null
```

Also confirm:
- [ ] `App.svelte` and `tasks/TasksApp.svelte` have no hard-coded theme styles. The page background, text and font come from tokens.
- [ ] `global.css` is imported once in `src/main.ts`, and the theme default matches the owner's decision.
- [ ] Every flow in §3 works in both themes at the real window sizes.
- [ ] `CHANGELOG.md` has a "UI refresh" entry in the existing format.
- [ ] The guide's §9 "Definition of done" checklist is fully ticked.

---

## 9. Reference

| What | Where |
| ---- | ----- |
| Step-by-step plan, per-screen specs, legacy → kit mapping | `src/UI Migration Guide.md` |
| Brand rules, tokens, contrast | `src/Clanker Clocker Brand Guidelines & Design Tokens.md` |
| Tokens + base + `.cc-control` | `src/components/globals/global.css` |
| Components (import from here) | `src/components/globals/index.ts` |
| Icons | `src/components/globals/icons.ts` |
| Shared types (`Status`, `Tone`, `Priority`, `MenuItem`) | `src/components/globals/types.ts` |
| Toasts | `toast()` / `toast.success|warning|danger()` + one `<Toaster />` per window |
| Live gallery + target screens | `/brand-kit` → `src/components/brand-kit/ComponentGallery.svelte` |

**Gotchas**
- Windows paths are case-insensitive. Never give a module the same name as a component with different casing (e.g. `toast.svelte.ts` vs `Toast.svelte`).
- **Dialog cancel vs dismiss.** The old Dialog fired separate events for its Cancel button and for Esc/backdrop. The new one routes both to `oncancel`. Any call site whose cancel button *does* something (e.g. the time-loss dialog's "Clock Out") must use a `footer` snippet with explicit buttons. See guide Phase 1a.
- `ListRow` passes extra attributes through. Keep `data-issue` on issue rows, because the Tasks keyboard navigation depends on it.
- In runes mode, use the kit's `bind:element` on `SearchInput`, `TextField` and `QuickAdd` to get at the underlying input (e.g. Ctrl+K / N focus).
