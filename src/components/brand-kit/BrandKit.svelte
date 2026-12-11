<script lang="ts">
  /**
   * Dev-only brand kit (/brand-kit).
   *
   * Sources (nothing is duplicated here):
   *   - Tokens: src/components/globals/global.css (what the app actually ships), imported + parsed.
   *   - Type-scale roles and the text-styles table (§3): parsed from the brand guidelines md.
   * Edit either file → Vite HMR reloads this page.
   */
  import { tick } from "svelte";
  import ComponentGallery from "./ComponentGallery.svelte";
  import "../globals/global.css";
  import globalCss from "../globals/global.css?raw";

  // ── Load the guidelines md ────────────────────────────────────────────
  const mdFiles = import.meta.glob("../../*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
  const mdEntry = Object.entries(mdFiles).find(([p]) => /brand.*guidelines|guidelines.*brand/i.test(p));
  const mdPath = mdEntry?.[0].replace("../../", "src/") ?? "";
  const md = (mdEntry?.[1] ?? "").replace(/\r\n/g, "\n");

  // ── Parse helpers ─────────────────────────────────────────────────────
  type Token = { name: string; value: string };

  function sectionAfter(heading: RegExp): string {
    const i = md.search(heading);
    if (i < 0) return "";
    const rest = md.slice(i + 1);
    const next = rest.search(/^## /m);
    return next < 0 ? rest : rest.slice(0, next);
  }

  function parseBlock(css: string, selector: RegExp): Token[] {
    const m = css.match(selector);
    if (!m) return [];
    const body = m[1].replace(/\/\*[\s\S]*?\*\//g, "");
    return [...body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map((x) => ({ name: x[1], value: x[2].trim() }));
  }

  /** First markdown table after `heading` (searched inside `scope`). */
  function parseTable(scope: string, heading?: RegExp): { header: string[]; rows: string[][] } {
    let s = scope;
    if (heading) {
      const i = s.search(heading);
      if (i < 0) return { header: [], rows: [] };
      s = s.slice(i);
    }
    const lines = s.split("\n");
    const start = lines.findIndex((l) => l.trim().startsWith("|"));
    if (start < 0) return { header: [], rows: [] };
    const table: string[][] = [];
    for (let i = start; i < lines.length && lines[i].trim().startsWith("|"); i++) {
      table.push(lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
    }
    const [header = [], , ...rows] = table;
    return { header: header.map((h) => h.toLowerCase()), rows };
  }

  const strip = (s: string) => s.replace(/[`*]/g, "").trim();

  // ── Parsed data ───────────────────────────────────────────────────────
  const css = globalCss;
  const rootTokens = parseBlock(css, /:root\s*\{([\s\S]*?)\n\}/);
  const darkTokens = parseBlock(css, /\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/);
  const darkMap = new Map(darkTokens.map((t) => [t.name, t.value]));
  const tok = (prefix: RegExp) => rootTokens.filter((t) => prefix.test(t.name));

  const greens = tok(/^green-\d+$/);
  const neutrals = tok(/^neutral-\d+$/);
  const statusNames = ["success", "warning", "danger", "info"];
  const semantic = tok(/^color-/);
  const fontWeights = tok(/^font-weight-/);
  const textSizes = tok(/^text-/).filter((t) => t.name !== "text-ratio");
  const leading = tok(/^leading-/);
  const tracking = tok(/^tracking-/);
  const spaces = tok(/^space-/);
  const radii = tok(/^radius-/);
  const shadows = tok(/^shadow-/);
  const durations = tok(/^duration-/);
  const eases = tok(/^ease-/);
  const layers = tok(/^z-/);
  const ratio = parseFloat(rootTokens.find((t) => t.name === "text-ratio")?.value ?? "1.067");

  const fontRoles = [
    { token: "font-heading", label: "Heading" },
    { token: "font-body", label: "Body" },
    { token: "font-mono", label: "Monospace" },
  ].filter((f) => rootTokens.some((t) => t.name === f.token));

  // Type scale roles from §3 table
  const scaleTable = parseTable(sectionAfter(/^## 3\./m));
  const scaleRoles = new Map<string, string>();
  {
    const ti = scaleTable.header.findIndex((h) => h.includes("token"));
    const ri = scaleTable.header.findIndex((h) => h.includes("role"));
    for (const r of scaleTable.rows) if (ti >= 0 && ri >= 0) scaleRoles.set(strip(r[ti]).replace(/^--/, ""), strip(r[ri]));
  }

  const scale = textSizes
    .map((t) => {
      const rem = parseFloat(t.value);
      return { ...t, rem, px: rem * 16, step: Math.round(Math.log(rem) / Math.log(ratio)), role: scaleRoles.get(t.name) ?? "" };
    })
    .sort((a, b) => a.rem - b.rem);

  // Text styles from §3 "### Text styles"
  type TextStyle = { name: string; font: string; size: string; weight: string; upper: boolean; lh: string; ls: string; color: string; raw: Record<string, string> };
  const textStyles: TextStyle[] = (() => {
    const { header, rows } = parseTable(sectionAfter(/^## 3\./m), /^### Text styles/m);
    const col = (row: string[], key: string) => strip(row[header.findIndex((h) => h.includes(key))] ?? "");
    const asVar = (prefix: string, v: string) => (/^[\d.]+$/.test(v) ? v : `var(--${prefix}${v})`);
    return rows.map((r) => {
      const weightRaw = col(r, "weight");
      const w = weightRaw.split(",")[0].trim();
      const font = col(r, "font") || "body";
      return {
        name: col(r, "style"),
        font: `var(--font-${font})`,
        size: `var(${col(r, "size")})`,
        weight: /^\d+$/.test(w) ? w : `var(--font-weight-${w})`,
        upper: /uppercase/i.test(weightRaw),
        lh: asVar("leading-", col(r, "line")),
        ls: asVar("tracking-", col(r, "tracking")),
        color: `var(${col(r, "color")})`,
        raw: { font, size: col(r, "size"), weight: weightRaw, lh: col(r, "line"), ls: col(r, "tracking"), color: col(r, "color") },
      };
    });
  })();

  // ── Contrast ──────────────────────────────────────────────────────────
  type RGB = [number, number, number];
  const parseRgb = (v: string): RGB | null => {
    const m = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    return m ? [+m[1], +m[2], +m[3]] : null;
  };
  const lum = ([r, g, b]: RGB) => {
    const f = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a: RGB | null, b: RGB | null) => {
    if (!a || !b) return 0;
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const toHex = (c: RGB | null) => (c ? "#" + c.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase() : "—");
  const grade = (r: number, kind: "text" | "ui" = "text") => {
    if (kind === "ui") return r >= 3 ? { label: "UI ✓", ok: true } : { label: "Fail", ok: false };
    if (r >= 7) return { label: "AAA", ok: true };
    if (r >= 4.5) return { label: "AA", ok: true };
    if (r >= 3) return { label: "AA Large", ok: "partial" as const };
    return { label: "Fail", ok: false };
  };

  const pairings: { fg: string; bg: string; note: string; kind: "text" | "ui" }[] = [
    { fg: "color-text", bg: "color-bg", note: "Body text on page", kind: "text" },
    { fg: "color-text", bg: "color-surface", note: "Body text on card", kind: "text" },
    { fg: "color-text-muted", bg: "color-bg", note: "Secondary text", kind: "text" },
    { fg: "color-text-subtle", bg: "color-bg", note: "Placeholder only", kind: "text" },
    { fg: "color-primary-text", bg: "color-bg", note: "Links / green text", kind: "text" },
    { fg: "color-on-primary", bg: "color-primary", note: "Primary button label", kind: "text" },
    { fg: "neutral-0", bg: "color-primary", note: "White on brand green (don't)", kind: "text" },
    { fg: "color-primary", bg: "color-bg", note: "Brand green as UI stroke", kind: "ui" },
    { fg: "green-600", bg: "color-bg", note: "Icons / thin strokes", kind: "ui" },
    { fg: "green-800", bg: "green-50", note: "Text on green tint", kind: "text" },
    ...statusNames.map((s) => ({ fg: `${s}-700`, bg: `${s}-50`, note: `${s} alert text`, kind: "text" as const })),
  ];

  // ── Live state ────────────────────────────────────────────────────────
  let theme = $state<"light" | "dark">("light");
  let colors = $state<Record<string, RGB | null>>({});
  let computed = $state<Record<string, string>>({});
  let toast = $state("");
  let motionOn = $state(false);
  let varWeight = $state(400);
  let sampleText = $state("Clock in, stay focused, ship the work.");
  let probe: HTMLSpanElement | undefined = $state();

  const colorNames = rootTokens
    .filter((t) => /^(green|neutral|success|warning|danger|info)-|^color-/.test(t.name))
    .map((t) => t.name);

  function refresh() {
    if (!probe) return;
    const rootStyle = getComputedStyle(document.documentElement);
    const c: Record<string, RGB | null> = {};
    for (const n of colorNames) {
      probe.style.color = `var(--${n})`;
      c[n] = parseRgb(getComputedStyle(probe).color);
    }
    const v: Record<string, string> = {};
    for (const t of rootTokens) v[t.name] = rootStyle.getPropertyValue(`--${t.name}`).trim();
    colors = c;
    computed = v;
  }

  // Page-only reset (tokens + base come from the imported global.css).
  $effect(() => {
    const style = document.createElement("style");
    style.id = "brand-kit-reset";
    style.textContent = `:where(*, *::before, *::after) { margin: 0; padding: 0; }`;
    document.head.appendChild(style);
    return () => {
      style.remove();
      delete document.documentElement.dataset.theme;
    };
  });

  $effect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    // fonts / css need a frame to apply before we read computed values
    tick().then(() => requestAnimationFrame(refresh));
  });

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast = `Copied ${text}`;
    } catch {
      toast = "Clipboard unavailable";
    }
    setTimeout(() => (toast = ""), 1400);
  }

  const familyName = (v: string) => (v.split(",")[0] ?? "").replace(/['"]/g, "").trim();
  const ratioFor = (fg: string, bg: string) => contrast(colors[fg], colors[bg]);
  const bestInk = (n: string) => {
    const onWhite = contrast(colors[n], [255, 255, 255]);
    const onInk = contrast(colors[n], colors["neutral-950"] ?? [0, 0, 0]);
    return onInk >= onWhite ? { ink: "var(--neutral-950)", r: onInk } : { ink: "#fff", r: onWhite };
  };

  const sections = [
    ["fonts", "Fonts"],
    ["scale", "Type scale"],
    ["styles", "Text styles"],
    ["colors", "Colors"],
    ["semantic", "Semantic colors"],
    ["contrast", "Contrast"],
    ["space", "Spacing & radius"],
    ["elevation", "Elevation"],
    ["motion", "Motion & layers"],
    ["components", "Components"],
    ["tokens", "All tokens"],
  ];
</script>

{#snippet swatch(name: string, hero = false)}
  {@const best = bestInk(name)}
  {@const onBg = ratioFor(name, "color-bg")}
  <button class="swatch" class:hero onclick={() => copy(`var(--${name})`)} title="Copy var(--{name})">
    <span class="chip" style:background="var(--{name})" style:color={best.ink}>
      <span class="chip-aa">Aa</span>
      <span class="chip-ratio">{best.r.toFixed(1)}:1</span>
    </span>
    <span class="swatch-meta">
      <code>--{name}</code>
      <span class="hex">{toHex(colors[name] ?? null)}</span>
      <span class="badge" class:ok={grade(onBg).ok === true} class:warn={grade(onBg).ok === "partial"}>
        {onBg.toFixed(2)} on bg · {grade(onBg).label}
      </span>
    </span>
  </button>
{/snippet}

<span bind:this={probe} aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"></span>

{#if !md}
  <div class="missing">
    <h1>Brand guidelines not found</h1>
    <p>Expected a markdown file in <code>src/</code> whose name contains "Brand Guidelines".</p>
  </div>
{:else}
  <div class="kit">
    <aside class="nav">
      <div class="nav-brand">
        <span class="logo-dot"></span>
        <div>
          <strong>Brand Kit</strong>
          <small>dev only</small>
        </div>
      </div>
      <nav>
        {#each sections as [id, label]}
          <a href="#{id}">{label}</a>
        {/each}
      </nav>
      <div class="nav-foot">
        <div class="seg" role="group" aria-label="Theme">
          <button class:active={theme === "light"} onclick={() => (theme = "light")}>Light</button>
          <button class:active={theme === "dark"} onclick={() => (theme = "dark")}>Dark</button>
        </div>
        <small class="src" title={mdPath}>Tokens: src/components/globals/global.css<br />Docs: {mdPath}</small>
      </div>
    </aside>

    <main class="content">
      <header class="hero">
        <p class="overline">Arcodify design system</p>
        <h1 class="display">Brand Kit</h1>
        <p class="lead">
          Live preview of the design system. Tokens come from <code>src/components/globals/global.css</code>, type roles
          from the brand guidelines md, and every component below is the real one from <code>src/components/globals/</code>.
          Click any swatch or token to copy its <code>var()</code>.
        </p>
      </header>

      <!-- ── Fonts ─────────────────────────────────────────────── -->
      <section id="fonts">
        <h2>Fonts</h2>
        <p class="muted">Two font roles plus mono. Components use the role tokens, never a family name.</p>
        <label class="sample-input">
          <span class="label">Sample text</span>
          <input bind:value={sampleText} />
        </label>
        <div class="grid-3">
          {#each fontRoles as f}
            <article class="card font-card">
              <header class="font-head">
                <span class="overline">{f.label}</span>
                <button class="tok" onclick={() => copy(`var(--${f.token})`)}>--{f.token}</button>
              </header>
              <div class="aa" style:font-family="var(--{f.token})">Aa</div>
              <p class="family">{familyName(computed[f.token] ?? "")}</p>
              <p class="glyphs" style:font-family="var(--{f.token})">
                ABCDEFGHIJKLMNOPQRSTUVWXYZ<br />abcdefghijklmnopqrstuvwxyz<br />0123456789 !?&amp;@#%()
              </p>
              <div class="weights" style:font-family="var(--{f.token})">
                {#each fontWeights.filter((w) => /^\d+$/.test(w.value)) as w}
                  <div class="weight-row">
                    <span style:font-weight={w.value}>{sampleText}</span>
                    <small>{w.value} · {w.name.replace("font-weight-", "")}</small>
                  </div>
                {/each}
                <div class="weight-row">
                  <span style:font-style="italic">{sampleText}</span>
                  <small>italic 400</small>
                </div>
              </div>
            </article>
          {/each}
        </div>

        <div class="card variable">
          <div class="variable-head">
            <span class="label">Variable weight (heading font)</span>
            <input type="range" min="100" max="900" step="10" bind:value={varWeight} />
            <code>{varWeight}</code>
          </div>
          <p style:font-family="var(--font-heading)" style:font-weight={varWeight} style:font-size="var(--text-4xl)">
            {sampleText}
          </p>
          <p class="muted small">
            Production weights are limited to the tokens above; this is for exploration only. Use weights below 300 only at <code>--text-3xl</code> or larger.
          </p>
        </div>

        <h3 class="sub">Weight tokens</h3>
        <div class="token-list">
          {#each fontWeights as w}
            <button class="token-row" onclick={() => copy(`var(--${w.name})`)}>
              <code>--{w.name}</code><span>{w.value}</span><span class="resolved">{computed[w.name]}</span>
            </button>
          {/each}
        </div>
      </section>

      <!-- ── Type scale ────────────────────────────────────────── -->
      <section id="scale">
        <h2>Type scale</h2>
        <p class="muted">Ratio <strong>{ratio}</strong> on a 16px base. Every step is <code>16 × {ratio}ⁿ</code>.</p>
        <div class="scale">
          {#each scale as s}
            <button class="scale-row" class:unassigned={!s.role} onclick={() => copy(`var(--${s.name})`)}>
              <span class="scale-meta">
                <span class="step">{s.step > 0 ? "+" : ""}{s.step}</span>
                <code>--{s.name}</code>
                <small>{s.rem}rem · {s.px.toFixed(1)}px</small>
                {#if s.role}<span class="role">{s.role}</span>{:else}<span class="role faint">in-between step</span>{/if}
              </span>
              <span class="scale-sample" style:font-size="var(--{s.name})">{sampleText}</span>
            </button>
          {/each}
        </div>
      </section>

      <!-- ── Text styles ───────────────────────────────────────── -->
      <section id="styles">
        <h2>Text styles</h2>
        <p class="muted">Rendered from the "Text styles" table in §3.</p>
        <div class="styles">
          {#each textStyles as t}
            <div class="style-row">
              <div class="style-meta">
                <strong>{t.name}</strong>
                <small>{t.raw.font} · <code>{t.raw.size}</code> · {t.raw.weight}</small>
                <small>leading {t.raw.lh} · tracking {t.raw.ls}</small>
                <small><code>{t.raw.color}</code></small>
              </div>
              <p
                class="style-sample"
                style:font-family={t.font}
                style:font-size={t.size}
                style:font-weight={t.weight}
                style:line-height={t.lh}
                style:letter-spacing={t.ls}
                style:color={t.color}
                style:text-transform={t.upper ? "uppercase" : "none"}
              >
                {#if /body|secondary|caption/i.test(t.name)}
                  {sampleText} Each step in the minor second scale is only 6.7% apart, so headings skip a step to stay legible.
                {:else}
                  {sampleText}
                {/if}
              </p>
            </div>
          {/each}
        </div>

        <h3 class="sub">Leading & tracking</h3>
        <div class="grid-2">
          <div class="token-list">
            {#each leading as l}
              <button class="token-row" onclick={() => copy(`var(--${l.name})`)}>
                <code>--{l.name}</code><span>{l.value}</span>
              </button>
            {/each}
          </div>
          <div class="token-list">
            {#each tracking as l}
              <button class="token-row" onclick={() => copy(`var(--${l.name})`)}>
                <code>--{l.name}</code><span>{l.value}</span>
                <span style:letter-spacing="var(--{l.name})" class="track-demo">TRACKING</span>
              </button>
            {/each}
          </div>
        </div>
      </section>

      <!-- ── Colors ────────────────────────────────────────────── -->
      <section id="colors">
        <h2>Colors</h2>
        <p class="muted">Chip text shows the best ink (white or near-black) and its ratio. Badges show the ratio against <code>--color-bg</code>.</p>

        <h3 class="sub">Brand green</h3>
        <div class="ramp">
          {#each greens as g}
            {@render swatch(g.name, g.name === "green-500")}
          {/each}
        </div>

        <h3 class="sub">Neutrals</h3>
        <div class="ramp">
          {#each neutrals as n}
            {@render swatch(n.name)}
          {/each}
        </div>

        <h3 class="sub">Status</h3>
        <div class="grid-4">
          {#each statusNames as s}
            <div class="status-col">
              <span class="overline">{s}</span>
              {#each ["50", "500", "700"] as step}
                {#if rootTokens.some((t) => t.name === `${s}-${step}`)}
                  {@render swatch(`${s}-${step}`)}
                {/if}
              {/each}
            </div>
          {/each}
        </div>
      </section>

      <!-- ── Semantic ──────────────────────────────────────────── -->
      <section id="semantic">
        <h2>Semantic colors <small class="muted">({theme})</small></h2>
        <p class="muted">What components use. Toggle the theme to see dark overrides. Tokens marked ◐ change in dark mode.</p>
        <div class="semantic">
          {#each semantic as s}
            <button class="sem-row" onclick={() => copy(`var(--${s.name})`)}>
              <span class="sem-chip" style:background="var(--{s.name})"></span>
              <code>--{s.name}{darkMap.has(s.name) ? " ◐" : ""}</code>
              <span class="muted small">{theme === "dark" && darkMap.has(s.name) ? darkMap.get(s.name) : s.value}</span>
              <span class="hex">{toHex(colors[s.name] ?? null)}</span>
            </button>
          {/each}
        </div>

        <h3 class="sub">Surface layering</h3>
        <div class="layering">
          <div class="layer bg">
            <span class="label">--color-bg</span>
            <div class="layer surface">
              <span class="label">--color-surface</span>
              <div class="layer sunken"><span class="label">--color-surface-sunken</span></div>
            </div>
          </div>
        </div>
      </section>

      <!-- ── Contrast ──────────────────────────────────────────── -->
      <section id="contrast">
        <h2>Contrast pairings <small class="muted">({theme})</small></h2>
        <p class="muted">Text needs 4.5:1 (AA). Large text and non-text UI need 3:1.</p>
        <div class="pairs">
          {#each pairings as p}
            {@const r = ratioFor(p.fg, p.bg)}
            {@const g = grade(r, p.kind)}
            <div class="pair">
              <div class="pair-demo" style:background="var(--{p.bg})" style:color="var(--{p.fg})">
                {#if p.kind === "ui"}
                  <span class="ui-demo" style:border-color="var(--{p.fg})">✓</span>
                {:else}
                  <span>Aa — {p.note}</span>
                {/if}
              </div>
              <div class="pair-meta">
                <small><code>--{p.fg}</code> on <code>--{p.bg}</code></small>
                <span class="badge" class:ok={g.ok === true} class:warn={g.ok === "partial"} class:bad={g.ok === false}>
                  {r.toFixed(2)}:1 · {g.label}
                </span>
              </div>
            </div>
          {/each}
        </div>
      </section>

      <!-- ── Spacing & radius ──────────────────────────────────── -->
      <section id="space">
        <h2>Spacing & radius</h2>
        <div class="grid-2">
          <div class="spaces">
            {#each spaces as s}
              <button class="space-row" onclick={() => copy(`var(--${s.name})`)}>
                <code>--{s.name}</code>
                <span class="small muted">{s.value} · {(parseFloat(s.value) * 16 || 0)}px</span>
                <span class="space-bar" style:width="var(--{s.name})"></span>
              </button>
            {/each}
          </div>
          <div class="radii">
            {#each radii as r}
              <button class="radius" onclick={() => copy(`var(--${r.name})`)}>
                <span class="radius-box" style:border-radius="var(--{r.name})"></span>
                <code>--{r.name}</code>
                <small class="muted">{r.value}</small>
              </button>
            {/each}
          </div>
        </div>
      </section>

      <!-- ── Elevation ─────────────────────────────────────────── -->
      <section id="elevation">
        <h2>Elevation</h2>
        <div class="shadows">
          {#each shadows as s}
            <button class="shadow-card" style:box-shadow="var(--{s.name})" onclick={() => copy(`var(--${s.name})`)}>
              <code>--{s.name}</code>
            </button>
          {/each}
        </div>
      </section>

      <!-- ── Motion & layers ───────────────────────────────────── -->
      <section id="motion">
        <h2>Motion & layers</h2>
        <button class="play-btn" onclick={() => (motionOn = !motionOn)}>
          {motionOn ? "Reset" : "Play"} motion
        </button>
        <div class="motion">
          {#each durations as d}
            <div class="motion-row">
              <code>--{d.name}</code><small class="muted">{d.value} · ease-standard</small>
              <div class="track"><span class="dot" class:on={motionOn} style:transition="transform var(--{d.name}) var(--ease-standard)"></span></div>
            </div>
          {/each}
          {#each eases as e}
            <div class="motion-row">
              <code>--{e.name}</code><small class="muted">{e.value} · duration-slow</small>
              <div class="track"><span class="dot" class:on={motionOn} style:transition="transform var(--duration-slow) var(--{e.name})"></span></div>
            </div>
          {/each}
        </div>

        <h3 class="sub">Layers</h3>
        <div class="token-list">
          {#each layers as z}
            <button class="token-row" onclick={() => copy(`var(--${z.name})`)}>
              <code>--{z.name}</code><span>{z.value}</span>
            </button>
          {/each}
        </div>
      </section>

      <!-- ── Components ────────────────────────────────────────── -->
      <section id="components">
        <h2>Components</h2>
        <p class="muted">The spec for the shared UI kit (<code>src/components/ui/</code>), built from patterns already used in the app. Tab through to see focus rings.</p>
        <ComponentGallery />
      </section>

      <!-- ── All tokens ────────────────────────────────────────── -->
      <section id="tokens">
        <h2>All tokens</h2>
        <p class="muted">{rootTokens.length} tokens in <code>:root</code>, {darkTokens.length} dark overrides.</p>
        <table class="all">
          <thead><tr><th>Token</th><th>Light / root</th><th>Dark</th><th>Computed ({theme})</th></tr></thead>
          <tbody>
            {#each rootTokens as t}
              <tr onclick={() => copy(`var(--${t.name})`)}>
                <td><code>--{t.name}</code></td>
                <td>{t.value}</td>
                <td class="muted">{darkMap.get(t.name) ?? ""}</td>
                <td class="muted">{colors[t.name] ? toHex(colors[t.name]) : computed[t.name]}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </section>
    </main>
  </div>

  {#if toast}<div class="toast">{toast}</div>{/if}
{/if}

<style>
  .kit {
    display: grid;
    grid-template-columns: 232px minmax(0, 1fr);
    min-height: 100vh;
  }

  /* ── Nav ── */
  .nav {
    position: sticky;
    top: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    padding: var(--space-6) var(--space-4);
    border-right: 1px solid var(--color-border);
    background: var(--color-surface);
  }
  .nav-brand { display: flex; align-items: center; gap: var(--space-3); }
  .nav-brand div { display: flex; flex-direction: column; line-height: var(--leading-snug); }
  .nav-brand strong { font-family: var(--font-heading); font-weight: var(--font-weight-heading); font-size: var(--text-md); }
  .nav-brand small { font-size: var(--text-2xs); color: var(--color-text-muted); }
  .logo-dot { width: 28px; height: 28px; border-radius: var(--radius-md); background: var(--color-primary); }
  .nav nav { display: flex; flex-direction: column; gap: 2px; }
  .nav nav a {
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    color: var(--color-text-muted);
    text-decoration: none;
    font-size: var(--text-xs);
    font-weight: var(--font-weight-medium);
    transition: background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
  }
  .nav nav a:hover { background: var(--color-surface-sunken); color: var(--color-text); }
  .nav-foot { margin-top: auto; display: flex; flex-direction: column; gap: var(--space-3); }
  .src { font-size: var(--text-3xs); color: var(--color-text-subtle); word-break: break-all; }

  .seg { display: flex; padding: 3px; gap: 3px; background: var(--color-surface-sunken); border-radius: var(--radius-md); }
  .seg button {
    flex: 1; border: 0; background: transparent; padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-sm); font: inherit; font-size: var(--text-xs); color: var(--color-text-muted); cursor: pointer;
  }
  .seg button.active { background: var(--color-surface); color: var(--color-text); box-shadow: var(--shadow-xs); font-weight: var(--font-weight-medium); }

  /* ── Content ── */
  .content { padding: var(--space-12) var(--space-10) var(--space-24); max-width: 1180px; }
  .hero { margin-bottom: var(--space-12); }
  .hero .display { margin: var(--space-2) 0 var(--space-4); }
  .lead { font-size: var(--text-sm-up); color: var(--color-text-muted); max-width: 68ch; line-height: var(--leading-normal); }
  section { padding-top: var(--space-12); margin-top: var(--space-4); border-top: 1px solid var(--color-border); scroll-margin-top: var(--space-4); }
  section > h2 { margin-bottom: var(--space-2); }
  .sub { margin: var(--space-8) 0 var(--space-3); }
  .muted { color: var(--color-text-muted); }
  .small { font-size: var(--text-xs); }
  .faint { color: var(--color-text-subtle); }
  .label { font-size: var(--text-xs); font-weight: var(--font-weight-medium); line-height: var(--leading-snug); }
  .overline {
    font-size: var(--text-2xs); font-weight: var(--font-weight-semibold); letter-spacing: var(--tracking-wide);
    text-transform: uppercase; color: var(--color-text-muted);
  }
  section > p.muted { margin-bottom: var(--space-4); }
  code { font-family: var(--font-mono); font-size: 0.86em; }

  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); }
  .grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-4); }

  .card {
    background: var(--color-surface); border: 1px solid var(--color-border);
    border-radius: var(--radius-lg); box-shadow: var(--shadow-xs); padding: var(--space-5);
  }

  button { font: inherit; color: inherit; }
  .tok, .token-row, .swatch, .scale-row, .sem-row, .space-row, .radius, .shadow-card { cursor: copy; }

  /* ── Fonts ── */
  .sample-input { display: flex; flex-direction: column; gap: var(--space-1); max-width: 480px; margin-bottom: var(--space-6); }
  .sample-input input {
    font: inherit; font-size: var(--text-base); padding: var(--space-2) var(--space-3);
    background: var(--color-surface); color: var(--color-text);
    border: 1px solid var(--color-border-strong); border-radius: var(--radius-md);
    transition: box-shadow var(--duration-fast) var(--ease-standard);
  }
  .font-card { display: flex; flex-direction: column; gap: var(--space-3); }
  .font-head { display: flex; justify-content: space-between; align-items: center; }
  .tok { border: 0; background: var(--color-surface-sunken); border-radius: var(--radius-sm); padding: 2px var(--space-2); font-family: var(--font-mono); font-size: var(--text-3xs); }
  .aa { font-size: 4.5rem; line-height: 1; font-weight: var(--font-weight-medium); }
  .family { font-weight: var(--font-weight-medium); }
  .glyphs { font-size: var(--text-xs); color: var(--color-text-muted); line-height: var(--leading-relaxed); word-break: break-all; }
  .weights { display: flex; flex-direction: column; gap: var(--space-2); border-top: 1px solid var(--color-border); padding-top: var(--space-3); }
  .weight-row { display: flex; flex-direction: column; }
  .weight-row span { font-size: var(--text-md); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .weight-row small { font-size: var(--text-3xs); color: var(--color-text-subtle); font-family: var(--font-body); }
  .variable { margin-top: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3); }
  .variable-head { display: flex; align-items: center; gap: var(--space-3); }
  .variable-head input { flex: 1; accent-color: var(--color-primary); }
  .variable p:not(.muted) { line-height: var(--leading-tight); }

  .token-list { display: flex; flex-direction: column; border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; background: var(--color-surface); }
  .token-row {
    display: grid; grid-template-columns: 1.4fr 1fr 1fr; align-items: center; gap: var(--space-3);
    text-align: left; border: 0; background: transparent; padding: var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--color-border); font-size: var(--text-xs);
  }
  .token-row:last-child { border-bottom: 0; }
  .token-row:hover, .sem-row:hover, .space-row:hover, .scale-row:hover { background: var(--color-surface-sunken); }
  .resolved { color: var(--color-text-subtle); }
  .track-demo { font-weight: var(--font-weight-semibold); font-size: var(--text-2xs); }

  /* ── Scale ── */
  .scale { display: flex; flex-direction: column; border-top: 1px solid var(--color-border); }
  .scale-row {
    display: grid; grid-template-columns: 260px minmax(0, 1fr); align-items: center; gap: var(--space-6);
    text-align: left; background: transparent; border: 0; border-bottom: 1px solid var(--color-border);
    padding: var(--space-3) var(--space-2);
  }
  .scale-row.unassigned .scale-sample { color: var(--color-text-subtle); }
  .scale-meta { display: grid; grid-template-columns: 36px 1fr; gap: 0 var(--space-2); font-size: var(--text-xs); }
  .scale-meta small, .scale-meta .role { grid-column: 2; }
  .scale-meta small { color: var(--color-text-muted); }
  .step {
    grid-row: span 3; align-self: start; font-family: var(--font-mono); font-size: var(--text-2xs);
    background: var(--color-primary-subtle); color: var(--color-primary-text); border-radius: var(--radius-sm);
    text-align: center; padding: 2px 0;
  }
  .role { font-size: var(--text-2xs); color: var(--color-primary-text); font-weight: var(--font-weight-medium); }
  .role.faint { color: var(--color-text-subtle); font-weight: var(--font-weight-regular); }
  .scale-sample { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: var(--leading-snug); }

  /* ── Text styles ── */
  .styles { display: flex; flex-direction: column; }
  .style-row { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: var(--space-6); padding: var(--space-4) 0; border-bottom: 1px solid var(--color-border); align-items: baseline; }
  .style-meta { display: flex; flex-direction: column; gap: 2px; font-size: var(--text-2xs); color: var(--color-text-muted); }
  .style-meta strong { color: var(--color-text); font-size: var(--text-xs); font-weight: var(--font-weight-semibold); }
  .style-sample { margin: 0; max-width: 68ch; }

  /* ── Swatches ── */
  .ramp { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--space-3); }
  .swatch {
    display: flex; flex-direction: column; text-align: left; padding: 0; border: 1px solid var(--color-border);
    border-radius: var(--radius-lg); overflow: hidden; background: var(--color-surface);
    transition: transform var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard);
  }
  .swatch:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
  .swatch.hero { outline: 2px solid var(--color-primary); outline-offset: 2px; }
  .chip { height: 84px; display: flex; justify-content: space-between; align-items: flex-end; padding: var(--space-2) var(--space-3); border-bottom: 1px solid var(--color-border); }
  .chip-aa { font-size: var(--text-xl); font-weight: var(--font-weight-semibold); line-height: 1; }
  .chip-ratio { font-size: var(--text-3xs); font-weight: var(--font-weight-medium); }
  .swatch-meta { display: flex; flex-direction: column; gap: 2px; padding: var(--space-2) var(--space-3) var(--space-3); font-size: var(--text-2xs); }
  .hex { font-family: var(--font-mono); font-size: var(--text-3xs); color: var(--color-text-muted); }
  .status-col { display: flex; flex-direction: column; gap: var(--space-3); }

  .badge {
    align-self: flex-start; font-size: var(--text-3xs); font-weight: var(--font-weight-medium);
    padding: 1px var(--space-2); border-radius: var(--radius-full);
    background: var(--danger-50); color: var(--danger-700);
  }
  .badge.ok { background: var(--success-50); color: var(--success-700); }
  .badge.warn { background: var(--warning-50); color: var(--warning-700); }

  /* ── Semantic ── */
  .semantic { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 var(--space-6); }
  .sem-row {
    display: grid; grid-template-columns: 28px 1.3fr 1fr auto; gap: var(--space-3); align-items: center;
    background: transparent; border: 0; border-bottom: 1px solid var(--color-border); padding: var(--space-2); text-align: left; font-size: var(--text-xs);
  }
  .sem-chip { width: 28px; height: 28px; border-radius: var(--radius-sm); border: 1px solid var(--color-border); }
  .layering { margin-top: var(--space-2); }
  .layer { border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3); }
  .layer .label { font-family: var(--font-mono); font-size: var(--text-3xs); color: var(--color-text-muted); }
  .layer.bg { background: var(--color-bg); }
  .layer.surface { background: var(--color-surface); box-shadow: var(--shadow-sm); }
  .layer.sunken { background: var(--color-surface-sunken); min-height: 60px; }

  /* ── Contrast ── */
  .pairs { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: var(--space-3); }
  .pair { border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; background: var(--color-surface); }
  .pair-demo { height: 72px; display: flex; align-items: center; padding: 0 var(--space-4); font-weight: var(--font-weight-medium); text-transform: none; }
  .pair-demo span:first-letter { text-transform: uppercase; }
  .ui-demo { width: 28px; height: 28px; display: grid; place-items: center; border: 2px solid; border-radius: var(--radius-sm); }
  .pair-meta { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-2) var(--space-3) var(--space-3); }
  .pair-meta small { font-size: var(--text-3xs); color: var(--color-text-muted); }

  /* ── Space / radius / shadow ── */
  .spaces { display: flex; flex-direction: column; }
  .space-row { display: grid; grid-template-columns: 100px 110px 1fr; gap: var(--space-3); align-items: center; border: 0; background: transparent; padding: var(--space-1) var(--space-2); text-align: left; font-size: var(--text-xs); }
  .space-bar { height: 14px; background: var(--color-primary); border-radius: 2px; min-width: 1px; }
  .radii { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: var(--space-3); align-content: start; }
  .radius { display: flex; flex-direction: column; align-items: center; gap: var(--space-2); border: 0; background: transparent; padding: var(--space-2); font-size: var(--text-2xs); }
  .radius-box { width: 72px; height: 72px; background: var(--color-primary-subtle); border: 2px solid var(--color-primary); }
  .shadows { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: var(--space-6); padding: var(--space-4); background: var(--color-bg); }
  .shadow-card { height: 110px; border: 0; border-radius: var(--radius-lg); background: var(--color-surface); display: grid; place-items: center; font-size: var(--text-2xs); }

  /* ── Motion ── */
  .motion { display: flex; flex-direction: column; gap: var(--space-2); margin-top: var(--space-4); }
  .motion-row { display: grid; grid-template-columns: 160px 260px 1fr; gap: var(--space-3); align-items: center; font-size: var(--text-xs); }
  .track { height: 24px; background: var(--color-surface-sunken); border-radius: var(--radius-full); position: relative; }
  .dot { position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: var(--radius-full); background: var(--color-primary); }
  .dot.on { transform: translateX(min(280px, 30vw)); }

  .play-btn {
    height: 32px; padding: 0 var(--space-3); border-radius: var(--radius-md); cursor: pointer;
    background: var(--color-surface); border: 1px solid var(--color-border-strong); font-size: var(--text-2xs); font-weight: var(--font-weight-medium);
  }
  .play-btn:hover { background: var(--color-surface-sunken); }

  /* ── All tokens ── */
  .all { width: 100%; border-collapse: collapse; font-size: var(--text-2xs); background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); }
  .all th { text-align: left; font-weight: var(--font-weight-medium); color: var(--color-text-muted); background: var(--color-surface-sunken); position: sticky; top: 0; }
  .all th, .all td { padding: var(--space-2) var(--space-3); border-bottom: 1px solid var(--color-border); vertical-align: top; }
  .all td { word-break: break-word; }
  .all tr { cursor: copy; }
  .all tbody tr:hover { background: var(--color-surface-sunken); }

  .toast {
    position: fixed; bottom: var(--space-6); left: 50%; transform: translateX(-50%);
    background: var(--neutral-900); color: var(--neutral-50); padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-full); font-size: var(--text-xs); box-shadow: var(--shadow-lg); z-index: var(--z-toast);
  }
  .missing { padding: var(--space-12); }

  @media (max-width: 960px) {
    .kit { grid-template-columns: 1fr; }
    .nav { position: static; height: auto; }
    .grid-2, .grid-3, .grid-4, .semantic { grid-template-columns: 1fr; }
    .scale-row, .style-row { grid-template-columns: 1fr; gap: var(--space-2); }
  }
</style>
