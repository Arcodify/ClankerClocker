> This file is the **single source of truth** for fonts, colors, typography and design tokens.
> It is not specific to one project. Copy the token block (§8) into any project and build on it.

---

## 1. Principles

- **Calm, clean, confident.** Soft off-white surfaces, near-black ink, and one green accent.
- **Green is for meaning.** Use the primary color for actions, focus, active states and success. Don't use it as decoration or as a large background fill.
- **Tokens only.** Components use the semantic tokens (`--color-text`, `--color-surface`…). They never use raw hex values or palette steps directly.
- **Accessible by default.** Body text must reach WCAG AA (4.5:1) or better. Every pairing in this file is already checked.

---

## 2. Typeface

There are two font roles: **headings** and **body**. Both use Jost for now. Each has its own token, so you can change the heading font by editing one line.

| Role      | Token            | Family (current)                      | Used for                                          |
| --------- | ---------------- | ------------------------------------- | ------------------------------------------------- |
| Heading   | `--font-heading` | **Jost** (variable, 100–900, italics) | Display, h1–h6, card/section titles, stat numbers |
| Body      | `--font-body`    | **Jost** (variable, 100–900, italics) | Paragraphs, UI labels, buttons, inputs, tables    |
| Monospace | `--font-mono`    | System mono stack (no download)       | Code, keyboard keys, IDs                          |

**Rules**
- Components never name a font family directly. They use `var(--font-heading)` or `var(--font-body)`.
- Heading weights have their own tokens (`--font-weight-heading-strong`, `--font-weight-heading`). A new heading font may look best at different weights, and you'd only need to change those two tokens.
- Buttons, labels and nav use **body**, not heading. That keeps the UI readable if the heading font later becomes something more expressive.

**How to change the heading font**
1. Add the new font's `<link>` / `@import` next to Jost.
2. Change `--font-heading` (and the heading weight tokens if needed) in §8.
3. Check the heading styles in §3. If the new font is much larger or smaller at the same size, adjust `--tracking-tight` or the heading line heights. Leave the type scale alone.

```html
<!-- In <head> (preferred over @import for performance) -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Jost:ital,wght@0,100..900;1,100..900&display=swap" rel="stylesheet">
```

```css
/* Or in CSS */
@import url('https://fonts.googleapis.com/css2?family=Jost:ital,wght@0,100..900;1,100..900&display=swap');
```

### Weights

Jost is a variable font, but keep to these five weights so things stay consistent:

| Token                          | Value | Use                                                  |
| ------------------------------ | ----- | ---------------------------------------------------- |
| `--font-weight-light`          | 300   | Large display text only                              |
| `--font-weight-regular`        | 400   | Body copy                                            |
| `--font-weight-medium`         | 500   | UI labels, buttons, nav, table heads                 |
| `--font-weight-semibold`       | 600   | Headings h3–h6, emphasis                             |
| `--font-weight-bold`           | 700   | Headings h1–h2, display                              |
| `--font-weight-heading-strong` | → 700 | Display, h1–h2 (alias, change with the heading font) |
| `--font-weight-heading`        | → 600 | h3–h5 (alias, change with the heading font)          |

Don't use weights below 300 for text smaller than `--text-3xl`. Jost's thin weights get hard to read at small sizes.

---

## 3. Type Scale — Minor Second (1.067)

Base: **16px = 1rem**. Each step is `16 × 1.067ⁿ`, rounded to 3 decimals in rem.

| Step | Token          | rem   | px   | Default role           |
| ---- | -------------- | ----- | ---- | ---------------------- |
| −3   | `--text-3xs`   | 0.823 | 13.2 | Micro / legal / badges |
| −2   | `--text-2xs`   | 0.878 | 14.1 | Caption, helper text   |
| −1   | `--text-xs`    | 0.937 | 15.0 | Small, secondary UI    |
| 0    | `--text-base`  | 1.000 | 16.0 | **Body**               |
| 1    | `--text-sm-up` | 1.067 | 17.1 | Lead / large body, h6  |
| 2    | `--text-md`    | 1.138 | 18.2 | h5                     |
| 4    | `--text-lg`    | 1.296 | 20.7 | h4                     |
| 6    | `--text-xl`    | 1.476 | 23.6 | h3                     |
| 8    | `--text-2xl`   | 1.680 | 26.9 | h2                     |
| 10   | `--text-3xl`   | 1.913 | 30.6 | h1                     |
| 12   | `--text-4xl`   | 2.178 | 34.8 | Display / hero         |

> **Why some steps are skipped:** in a minor second scale, each step is only 6.7% bigger than the one before. Headings use every **second** step (2, 4, 6, 8, 10, 12) so the hierarchy is easy to see, while the scale stays tight and calm. The odd steps (3, 5, 7, 9, 11) are still in the token block for the rare in-between case.

### Line height & tracking

| Token               | Value    | Use                         |
| ------------------- | -------- | --------------------------- |
| `--leading-tight`   | 1.15     | Display, h1–h2              |
| `--leading-snug`    | 1.3      | h3–h6, buttons, labels      |
| `--leading-normal`  | 1.55     | Body copy                   |
| `--leading-relaxed` | 1.7      | Long-form reading           |
| `--tracking-tight`  | −0.015em | Display, h1–h2              |
| `--tracking-normal` | 0        | Everything else             |
| `--tracking-wide`   | 0.06em   | UPPERCASE labels, overlines |

### Text styles

| Style     | Font    | Size           | Weight         | Line height | Tracking | Color token          |
| --------- | ------- | -------------- | -------------- | ----------- | -------- | -------------------- |
| Display   | heading | `--text-4xl`   | heading-strong | tight       | tight    | `--color-text`       |
| H1        | heading | `--text-3xl`   | heading-strong | tight       | tight    | `--color-text`       |
| H2        | heading | `--text-2xl`   | heading-strong | tight       | tight    | `--color-text`       |
| H3        | heading | `--text-xl`    | heading        | snug        | normal   | `--color-text`       |
| H4        | heading | `--text-lg`    | heading        | snug        | normal   | `--color-text`       |
| H5        | heading | `--text-md`    | heading        | snug        | normal   | `--color-text`       |
| H6 / Lead | heading | `--text-sm-up` | 500            | snug        | normal   | `--color-text`       |
| Body      | body    | `--text-base`  | 400            | normal      | normal   | `--color-text`       |
| Secondary | body    | `--text-xs`    | 400            | normal      | normal   | `--color-text-muted` |
| Label     | body    | `--text-xs`    | 500            | snug        | normal   | `--color-text`       |
| Overline  | body    | `--text-2xs`   | 600, UPPERCASE | snug        | wide     | `--color-text-muted` |
| Caption   | body    | `--text-2xs`   | 400            | normal      | normal   | `--color-text-muted` |

Keep reading width to **60–75 characters** (`max-width: 68ch`).

---

## 4. Color

### 4.1 Primary — Arcodify Green

Brand anchor: **`rgb(46, 182, 84)` · `#2EB654` · `hsl(137 60% 45%)`** = `primary-500`.

| Token               | Hex       | Notes                                             |
| ------------------- | --------- | ------------------------------------------------- |
| `--green-50`        | `#EEFBF2` | Tinted backgrounds, selected rows                 |
| `--green-100`       | `#D5F6DE` | Success background, hover tint                    |
| `--green-200`       | `#ACEBBE` | Borders on tinted areas                           |
| `--green-300`       | `#78DD95` | Decorative, charts                                |
| `--green-400`       | `#4DCB71` | Hover state of primary fills                      |
| **`--green-500`**   | **`#2EB654`** | **Brand. Buttons, focus rings, active indicators** |
| `--green-600`       | `#269746` | Pressed state of primary fills                    |
| `--green-700`       | `#1E7637` | **Green text/links on light bg** (5.7:1 ✔ AA)     |
| `--green-800`       | `#165A29` | Text on green-50/100 backgrounds                  |
| `--green-900`       | `#0F3D1C` | Strong text on tints                              |
| `--green-950`       | `#092511` | **Text on primary-500 fills** (8.4:1 ✔ AAA)        |

> ⚠️ **Contrast rule:** `#2EB654` on white is only **2.6:1**, so it fails as text, including white text on a green button.
> - **Primary buttons:** green-500 fill + **green-950 (dark) label**. Don't use white labels.
> - **Green text / links:** use **green-700**, not 500.
> - **Meaningful icons and thin strokes** (1px borders, checkmarks, status icons) should use **green-600** or darker, which reaches 3.6:1 and passes the 3:1 rule for non-text UI. green-500 reaches only ~2.5:1 on the off-white bg, so keep it for fills, large indicators and the 2px focus ring.

### 4.2 Neutrals — soft, slightly green-tinted greys

The greys have a slight tint toward the brand hue (~140°, low saturation), so the off-white background and ink feel like they belong with the green instead of looking clinically grey.

| Token            | Hex       | Role                                            |
| ---------------- | --------- | ----------------------------------------------- |
| `--neutral-0`    | `#FFFFFF` | Raised surfaces (cards, popovers, inputs)       |
| `--neutral-50`   | `#F6F7F5` | **App background (soft muted white)**           |
| `--neutral-100`  | `#EDEFEC` | Subtle/sunken surfaces, table stripes           |
| `--neutral-200`  | `#DFE2DE` | Default borders, dividers                       |
| `--neutral-300`  | `#C6CBC5` | Strong borders, input outlines                  |
| `--neutral-400`  | `#9BA29A` | Disabled text, placeholder icons                |
| `--neutral-500`  | `#737A72` | Placeholder text (≈4:1 — not for body text)     |
| `--neutral-600`  | `#575E57` | **Muted / secondary text** (≈6:1 ✔ AA)          |
| `--neutral-700`  | `#3F453F` | Icons, strong secondary text                    |
| `--neutral-800`  | `#2A2F2A` | Headings alt, dark surfaces                     |
| `--neutral-900`  | `#1B1F1C` | **Primary text / ink** (≈15:1 ✔ AAA)            |
| `--neutral-950`  | `#0F1210` | Dark-mode background                            |

### 4.3 Status colors

| Status  | Fill (500)          | Text-safe (700) | Tint bg (50) |
| ------- | ------------------- | --------------- | ------------ |
| Success | `#2EB654` (= brand) | `#1E7637`       | `#EEFBF2`    |
| Warning | `#E5A100`           | `#8A5A00`       | `#FFF7E0`    |
| Danger  | `#D94141`           | `#A82828`       | `#FDEEEE`    |
| Info    | `#3A86C8`           | `#215F96`       | `#EAF3FB`    |

Rule: **fill** for icons/badges/bars, **700** for text, **50** for alert/banner backgrounds.

In components, use the **theme-aware status tokens** instead of the raw palette: `--color-{success|warning|danger|info}` (fill), `--color-…-text` and `--color-…-subtle`. They switch to dark-safe values in dark mode. The raw `-50` tints would glare on a dark background.

### 4.4 Semantic tokens (what components actually use)

| Token                    | Light       | Dark        |
| ------------------------ | ----------- | ----------- |
| `--color-bg`             | neutral-50  | neutral-950 |
| `--color-surface`        | neutral-0   | `#171B18`   |
| `--color-surface-sunken` | neutral-100 | `#0B0D0C`   |
| `--color-border`         | neutral-200 | `#2A2F2A`   |
| `--color-border-strong`  | neutral-300 | `#3F453F`   |
| `--color-text`           | neutral-900 | `#ECEFEB`   |
| `--color-text-muted`     | neutral-600 | `#A3AAA2`   |
| `--color-text-subtle`    | neutral-500 | `#7C837B`   |
| `--color-text-disabled`  | neutral-400 | `#575E57`   |
| `--color-primary`        | green-500   | green-500   |
| `--color-primary-hover`  | green-400   | green-400   |
| `--color-primary-active` | green-600   | green-300   |
| `--color-on-primary`     | green-950   | green-950   |
| `--color-primary-text`   | green-700   | green-300   |
| `--color-primary-subtle` | green-50    | `#0F2A17`   |
| `--color-focus`          | green-500   | green-400   |

---

## 5. Spacing, Radius, Elevation

### Spacing — 4px base

| Token        | rem  | px  |
| ------------ | ---- | --- |
| `--space-0`  | 0    | 0   |
| `--space-1`  | 0.25 | 4   |
| `--space-2`  | 0.5  | 8   |
| `--space-3`  | 0.75 | 12  |
| `--space-4`  | 1    | 16  |
| `--space-5`  | 1.25 | 20  |
| `--space-6`  | 1.5  | 24  |
| `--space-8`  | 2    | 32  |
| `--space-10` | 2.5  | 40  |
| `--space-12` | 3    | 48  |
| `--space-16` | 4    | 64  |
| `--space-20` | 5    | 80  |
| `--space-24` | 6    | 96  |

### Radius

| Token           | Value  | Use                           |
| --------------- | ------ | ----------------------------- |
| `--radius-sm`   | 4px    | Badges, checkboxes, tags      |
| `--radius-md`   | 8px    | **Buttons, inputs (default)** |
| `--radius-lg`   | 12px   | Cards, panels                 |
| `--radius-xl`   | 16px   | Modals, large containers      |
| `--radius-full` | 9999px | Pills, avatars, toggles       |

### Elevation (soft, tinted shadows)

| Token            | Value                                                              |
| ---------------- | ------------------------------------------------------------------ |
| `--shadow-xs`    | `0 1px 2px rgb(15 18 16 / 0.05)`                                   |
| `--shadow-sm`    | `0 1px 3px rgb(15 18 16 / 0.08), 0 1px 2px rgb(15 18 16 / 0.04)`   |
| `--shadow-md`    | `0 4px 12px rgb(15 18 16 / 0.08), 0 2px 4px rgb(15 18 16 / 0.04)`  |
| `--shadow-lg`    | `0 12px 32px rgb(15 18 16 / 0.12), 0 4px 8px rgb(15 18 16 / 0.05)` |
| `--shadow-focus` | `0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-focus)`          |

---

### Controls

| Token                | Value  | Use                                         |
| -------------------- | ------ | ------------------------------------------- |
| `--control-h-sm`     | 32px   | Small buttons, inputs, compact toolbars     |
| `--control-h-md`     | 40px   | **Default** buttons and inputs              |
| `--control-h-lg`     | 48px   | Primary page actions (Clock In)             |
| `--icon-sm/md/lg`    | 14 / 16 / 20px | Icon sizes inside sm / md / lg controls |
| `--ring`             | 3px green glow | Focus state for text inputs (with a green border) |

---

## 6. Motion, Layers, Breakpoints

| Token             | Value                        |
| ----------------- | ---------------------------- |
| `--duration-fast` | 120ms (hover, color changes) |
| `--duration-base` | 200ms (dropdowns, toggles)   |
| `--duration-slow` | 320ms (modals, drawers)      |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `--ease-out`      | `cubic-bezier(0, 0, 0.2, 1)` |
| `--ease-in`       | `cubic-bezier(0.4, 0, 1, 1)` |

Always respect `prefers-reduced-motion: reduce`.

| Layer          | z-index |
| -------------- | ------- |
| `--z-dropdown` | 1000    |
| `--z-sticky`   | 1100    |
| `--z-overlay`  | 1200    |
| `--z-modal`    | 1300    |
| `--z-toast`    | 1400    |
| `--z-tooltip`  | 1500    |

| Breakpoint | Min width |
| ---------- | --------- |
| `sm`       | 640px     |
| `md`       | 768px     |
| `lg`       | 1024px    |
| `xl`       | 1280px    |
| `2xl`      | 1536px    |

---

## 7. Component Quick Rules

- **Primary button:** bg `--color-primary`, label `--color-on-primary`, weight 500, `--radius-md`, padding `--space-2` × `--space-4`, height 40px (32 small / 48 large).
- **Secondary button:** bg `--color-surface`, 1px `--color-border-strong`, label `--color-text`.
- **Ghost / link:** text `--color-primary-text`, underline on hover.
- **Inputs:** bg `--color-surface`, 1px `--color-border-strong`, `--radius-md`, focus → `--shadow-focus`.
- **Cards:** bg `--color-surface`, 1px `--color-border`, `--radius-lg`, `--shadow-xs`.
- **Focus:** always visible; use `--shadow-focus`. Never remove an outline without replacing it.
- **Icons:** stroke 1.5–2px, sized at 16 / 20 / 24px, colored `currentColor`.

---

## 8. Token Block (copy into any project)

```css
@import url('https://fonts.googleapis.com/css2?family=Jost:ital,wght@0,100..900;1,100..900&display=swap');

:root {
  /* ── Font ─────────────────────────────────────────── */
  --font-fallback-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --font-body: 'Jost', var(--font-fallback-sans);
  --font-heading: 'Jost', var(--font-fallback-sans); /* ← change this line to swap the heading font */
  --font-mono: ui-monospace, SFMono-Regular, 'Cascadia Code', Menlo, Consolas, 'Liberation Mono', monospace;

  --font-weight-light: 300;
  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  /* Heading weights: change these together with --font-heading if needed */
  --font-weight-heading-strong: var(--font-weight-bold); /* display, h1–h2 */
  --font-weight-heading: var(--font-weight-semibold);    /* h3–h5 */

  /* ── Type scale: Minor Second (1.067), base 16px ──── */
  --text-ratio: 1.067;
  --text-3xs: 0.823rem;   /* -3 */
  --text-2xs: 0.878rem;   /* -2 */
  --text-xs: 0.937rem;    /* -1 */
  --text-base: 1rem;      /*  0 */
  --text-sm-up: 1.067rem; /*  1 */
  --text-md: 1.138rem;    /*  2 */
  --text-step-3: 1.215rem;
  --text-lg: 1.296rem;    /*  4 */
  --text-step-5: 1.383rem;
  --text-xl: 1.476rem;    /*  6 */
  --text-step-7: 1.575rem;
  --text-2xl: 1.680rem;   /*  8 */
  --text-step-9: 1.793rem;
  --text-3xl: 1.913rem;   /* 10 */
  --text-step-11: 2.041rem;
  --text-4xl: 2.178rem;   /* 12 */

  --leading-tight: 1.15;
  --leading-snug: 1.3;
  --leading-normal: 1.55;
  --leading-relaxed: 1.7;

  --tracking-tight: -0.015em;
  --tracking-normal: 0;
  --tracking-wide: 0.06em;

  /* ── Palette: Green (brand = 500) ─────────────────── */
  --green-50: #EEFBF2;
  --green-100: #D5F6DE;
  --green-200: #ACEBBE;
  --green-300: #78DD95;
  --green-400: #4DCB71;
  --green-500: #2EB654; /* rgb(46,182,84) */
  --green-600: #269746;
  --green-700: #1E7637;
  --green-800: #165A29;
  --green-900: #0F3D1C;
  --green-950: #092511;

  /* ── Palette: Neutral (green-tinted) ──────────────── */
  --neutral-0: #FFFFFF;
  --neutral-50: #F6F7F5;
  --neutral-100: #EDEFEC;
  --neutral-200: #DFE2DE;
  --neutral-300: #C6CBC5;
  --neutral-400: #9BA29A;
  --neutral-500: #737A72;
  --neutral-600: #575E57;
  --neutral-700: #3F453F;
  --neutral-800: #2A2F2A;
  --neutral-900: #1B1F1C;
  --neutral-950: #0F1210;

  /* ── Palette: Status ──────────────────────────────── */
  --warning-50: #FFF7E0;  --warning-500: #E5A100;  --warning-700: #8A5A00;
  --danger-50: #FDEEEE;   --danger-500: #D94141;   --danger-700: #A82828;
  --info-50: #EAF3FB;     --info-500: #3A86C8;     --info-700: #215F96;
  --success-50: var(--green-50); --success-500: var(--green-500); --success-700: var(--green-700);

  /* ── Semantic (light) ─────────────────────────────── */
  --color-bg: var(--neutral-50);
  --color-surface: var(--neutral-0);
  --color-surface-sunken: var(--neutral-100);
  --color-border: var(--neutral-200);
  --color-border-strong: var(--neutral-300);

  --color-text: var(--neutral-900);
  --color-text-muted: var(--neutral-600);
  --color-text-subtle: var(--neutral-500);
  --color-text-disabled: var(--neutral-400);

  --color-primary: var(--green-500);
  --color-primary-hover: var(--green-400);
  --color-primary-active: var(--green-600);
  --color-on-primary: var(--green-950);
  --color-primary-text: var(--green-700);
  --color-primary-subtle: var(--green-50);
  --color-focus: var(--green-500);
  --color-on-danger: #FFFFFF;

  /* Status: use these in components (theme-aware), not the raw palette */
  --color-success: var(--success-500); --color-success-text: var(--success-700); --color-success-subtle: var(--success-50);
  --color-warning: var(--warning-500); --color-warning-text: var(--warning-700); --color-warning-subtle: var(--warning-50);
  --color-danger: var(--danger-500);   --color-danger-text: var(--danger-700);   --color-danger-subtle: var(--danger-50);
  --color-info: var(--info-500);       --color-info-text: var(--info-700);       --color-info-subtle: var(--info-50);
  --color-scrim: rgb(15 18 16 / 0.45);

  /* ── Spacing (4px base) ───────────────────────────── */
  --space-0: 0;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --space-20: 5rem;
  --space-24: 6rem;

  /* ── Radius ───────────────────────────────────────── */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-full: 9999px;

  /* ── Elevation ────────────────────────────────────── */
  --shadow-xs: 0 1px 2px rgb(15 18 16 / 0.05);
  --shadow-sm: 0 1px 3px rgb(15 18 16 / 0.08), 0 1px 2px rgb(15 18 16 / 0.04);
  --shadow-md: 0 4px 12px rgb(15 18 16 / 0.08), 0 2px 4px rgb(15 18 16 / 0.04);
  --shadow-lg: 0 12px 32px rgb(15 18 16 / 0.12), 0 4px 8px rgb(15 18 16 / 0.05);
  --shadow-focus: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-focus);

  /* ── Motion ───────────────────────────────────────── */
  --duration-fast: 120ms;
  --duration-base: 200ms;
  --duration-slow: 320ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);

  /* ── Layers ───────────────────────────────────────── */
  --z-dropdown: 1000;
  --z-sticky: 1100;
  --z-overlay: 1200;
  --z-modal: 1300;
  --z-toast: 1400;
  --z-tooltip: 1500;

  /* ── Controls ─────────────────────────────────────── */
  --control-h-sm: 2rem;    /* 32px */
  --control-h-md: 2.5rem;  /* 40px */
  --control-h-lg: 3rem;    /* 48px */
  --icon-sm: 14px;
  --icon-md: 16px;
  --icon-lg: 20px;
  --ring: 0 0 0 3px rgb(46 182 84 / 0.28); /* soft focus glow for inputs */
}

/* ── Dark theme (opt-in via [data-theme="dark"]) ───── */
[data-theme="dark"] {
  color-scheme: dark; /* native controls (select popups, date pickers) follow the theme */
  --color-bg: var(--neutral-950);
  --color-surface: #171B18;
  --color-surface-sunken: #0B0D0C;
  --color-border: #2A2F2A;
  --color-border-strong: #3F453F;

  --color-text: #ECEFEB;
  --color-text-muted: #A3AAA2;
  --color-text-subtle: #7C837B;
  --color-text-disabled: #575E57;

  --color-primary-hover: var(--green-400);
  --color-primary-active: var(--green-300);
  --color-primary-text: var(--green-300);
  --color-primary-subtle: #0F2A17;
  --color-focus: var(--green-400);

  --color-success-text: var(--green-300); --color-success-subtle: #0F2A17;
  --color-warning-text: #F2C14E;          --color-warning-subtle: #2B2108;
  --color-danger-text: #F28B8B;           --color-danger-subtle: #2E1414;
  --color-info-text: #8DBFEA;             --color-info-subtle: #0F2233;
  --color-scrim: rgb(0 0 0 / 0.6);

  --shadow-xs: 0 1px 2px rgb(0 0 0 / 0.3);
  --shadow-sm: 0 1px 3px rgb(0 0 0 / 0.35), 0 1px 2px rgb(0 0 0 / 0.2);
  --shadow-md: 0 4px 12px rgb(0 0 0 / 0.4), 0 2px 4px rgb(0 0 0 / 0.2);
  --shadow-lg: 0 12px 32px rgb(0 0 0 / 0.5), 0 4px 8px rgb(0 0 0 / 0.25);
}

/* ── Base ───────────────────────────────────────────
   Every selector is wrapped in :where() (zero specificity), so any existing
   project style wins. Safe to import into an app that already has its own CSS. */
:where(*, *::before, *::after) { box-sizing: border-box; }
:where(html) {
  color-scheme: light;
  font-family: var(--font-body);
  font-size: 100%; /* 16px — never hardcode px, respect user settings */
  color: var(--color-text);
  background: var(--color-bg);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
:where(body) { margin: 0; font-size: var(--text-base); line-height: var(--leading-normal); font-weight: var(--font-weight-regular); }

:where(h1, h2, h3, h4, h5, h6, .display) { margin: 0; color: var(--color-text); font-family: var(--font-heading); }
:where(.display) { font-size: var(--text-4xl); font-weight: var(--font-weight-heading-strong); line-height: var(--leading-tight); letter-spacing: var(--tracking-tight); }
:where(h1) { font-size: var(--text-3xl); font-weight: var(--font-weight-heading-strong); line-height: var(--leading-tight); letter-spacing: var(--tracking-tight); }
:where(h2) { font-size: var(--text-2xl); font-weight: var(--font-weight-heading-strong); line-height: var(--leading-tight); letter-spacing: var(--tracking-tight); }
:where(h3) { font-size: var(--text-xl);  font-weight: var(--font-weight-heading); line-height: var(--leading-snug); }
:where(h4) { font-size: var(--text-lg);  font-weight: var(--font-weight-heading); line-height: var(--leading-snug); }
:where(h5) { font-size: var(--text-md);  font-weight: var(--font-weight-heading); line-height: var(--leading-snug); }
:where(h6) { font-size: var(--text-sm-up); font-weight: var(--font-weight-medium); line-height: var(--leading-snug); }

:where(a) { color: var(--color-primary-text); text-underline-offset: 0.2em; }
:where(code, kbd, pre, samp) { font-family: var(--font-mono); font-size: 0.937em; }
:where(:focus-visible) { outline: none; box-shadow: var(--shadow-focus); }
:where(::selection) { background: var(--green-200); color: var(--green-950); }

/* ── Utilities ────────────────────────────────────── */
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.tabular { font-variant-numeric: tabular-nums; }
@keyframes cc-spin { to { transform: rotate(360deg); } }
@keyframes cc-fade-in { from { opacity: 0; } }
@keyframes cc-pop-in { from { opacity: 0; transform: translateY(6px) scale(0.98); } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

---

## 9. Do / Don't

| ✅ Do                                                                                   | ❌ Don't                                                 |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Use dark (`--color-on-primary`) labels on green buttons                                | Put white text on `#2EB654` (2.6:1, fails)              |
| Use `--color-primary-text` (green-700) for links                                       | Use green-500 for text on light backgrounds             |
| Use `--color-bg` (#F6F7F5) as the page background, `--color-surface` (white) for cards | Use pure white everywhere. That loses the soft layering |
| Pick headings from the defined text styles                                             | Invent in-between sizes such as `19px`                  |
| Reference semantic tokens in components                                                | Hardcode hex values in components                       |
| Keep green to ≤10% of any screen                                                       | Flood large areas with the brand green                  |

---

## 10. Changelog

| Date       | Change                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-10 | v1.2. Added theme-aware status tokens, control sizes, `--ring`, `--color-scrim`, dark shadows; base styles now use `:where()`; utilities + keyframes |
| 2026-12-10 | v1.1. Split fonts into `--font-heading` / `--font-body` (both Jost) and added heading weight tokens                                                  |
| 2026-12-10 | v1.0. Initial token system: Jost, Minor Second scale, Arcodify Green `#2EB654`, soft off-white neutrals                                              |
