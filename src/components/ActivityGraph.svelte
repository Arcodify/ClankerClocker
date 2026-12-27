<script lang="ts">
  import { invoke } from "@tauri-apps/api/core";
  import { Card, Checkbox, LinkButton } from "./globals/index.ts";
  import { formatDuration as duration } from "../lib/stores";
  import { formatDate, nptDate, nptTime } from "../lib/leave";
  import type { ActivityTimeline, TimeSpan } from "../lib/types";

  type Props = {
    /** "YYYY-MM-DD" in Nepal time; empty asks the reader to pick a day. */
    from?: string;
    /** Last day of a range, plotted one point per day. Defaults to `from`. */
    to?: string;
    /** Defaults to the signed-in user. */
    userId?: string;
    /** The current reading, shown in place of the day's idle total. */
    live?: { idle: number; inCall: boolean };
  };
  let { from = nptDate(), to, userId, live }: Props = $props();

  const end = $derived(to || from);
  const isRange = $derived(end > from);

  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const SNAPSHOT_SECONDS = 30;
  /** One day is plotted in points of this length. */
  const POINT = 5 * MINUTE;
  /** Pauses up to this long are thinking or reading, not idling. */
  const IDLE_AFTER_SECONDS = 40;

  let data = $state<ActivityTimeline | null>(null);
  let failed = $state(false);
  let now = $state(Date.now());
  let merged = $state(false);
  let hover = $state<number | null>(null);
  /** The part of the day zoomed to; null follows the tracked time. */
  let zoom = $state<{ a: number; b: number } | null>(null);
  // Guards against a slow reply for a day no longer shown.
  let request = 0;

  async function load(fromDate: string, toDate: string, forUser: string | undefined) {
    const id = ++request;
    const reply = await invoke<ActivityTimeline>("get_activity_timeline", { fromDate, toDate, userId: forUser ?? null }).catch(
      () => null,
    );
    if (id !== request) return;
    failed = !reply;
    // A failed refresh keeps the last reading.
    if (reply) data = reply;
    now = Date.now();
  }
  $effect(() => {
    const [fromDate, toDate, forUser] = [from, end, userId];
    data = null;
    failed = false;
    hover = null;
    zoom = null;
    if (!fromDate) return;
    load(fromDate, toDate, forUser);
    // Only a single day in progress is worth refreshing.
    if (fromDate !== toDate || fromDate !== nptDate()) return;
    const timer = setInterval(() => load(fromDate, toDate, forUser), SNAPSHOT_SECONDS * 1000);
    return () => clearInterval(timer);
  });

  const isToday = $derived(!isRange && from === nptDate(now));
  const snapshots = $derived(data?.snapshots ?? []);
  type Snapshot = ActivityTimeline["snapshots"][number];
  const isIdle = (s: Snapshot) => !s.in_call && s.idle_seconds > IDLE_AFTER_SECONDS;
  // Idle seconds each snapshot adds. The first of a pause also counts the
  // seconds that led up to it; a longer reading (after a break) is capped.
  const counted = $derived.by(() => {
    const seconds = new Map<Snapshot, number>();
    let previous: Snapshot | undefined;
    for (const s of [...snapshots].sort((a, b) => a.timestamp.localeCompare(b.timestamp))) {
      const continues =
        !!previous && isIdle(previous) && Date.parse(s.timestamp) - Date.parse(previous.timestamp) < SNAPSHOT_SECONDS * 2000;
      seconds.set(
        s,
        !isIdle(s) ? 0 : continues ? SNAPSHOT_SECONDS : Math.min(s.idle_seconds, IDLE_AFTER_SECONDS + SNAPSHOT_SECONDS),
      );
      previous = s;
    }
    return seconds;
  });
  const idleOf = (s: Snapshot) => counted.get(s) ?? 0;
  const totals = $derived(
    snapshots.reduce(
      (sum, s) => ({ keys: sum.keys + s.keystrokes, clicks: sum.clicks + s.mouse_clicks, idle: sum.idle + idleOf(s) }),
      { keys: 0, clicks: 0, idle: 0 },
    ),
  );
  const idleText = $derived(
    live ? (live.inCall ? "In call" : `${live.idle > IDLE_AFTER_SECONDS ? live.idle : 0}s`) : duration(totals.idle),
  );

  // ── Plot ──
  /** `seconds` is the time the point's idle total is measured against. */
  type Point = { at: number; keys: number; clicks: number; idle: number; seconds: number };
  const DAY = 24 * HOUR;
  const midnightOf = (key: string) => new Date(`${key}T00:00:00+05:45`).getTime();
  const times = $derived(snapshots.map((s) => new Date(s.timestamp).getTime()));
  // Points of one day start on the clock's five-minute marks.
  const onMark = (at: number) => Math.floor(at / POINT) * POINT;
  const first = $derived(isRange ? midnightOf(from) : times.length ? onMark(Math.min(...times)) : 0);
  const last = $derived(isRange ? midnightOf(end) : times.length ? onMark(Math.max(...times)) : 0);
  const step = $derived(isRange ? DAY : POINT);
  // What the plot spans: the zoomed part, otherwise everything tracked.
  const viewFrom = $derived(zoom?.a ?? first);
  const viewSpan = $derived(zoom ? zoom.b - zoom.a : Math.max(last - first, step));
  const points = $derived.by(() => {
    if (!snapshots.length) return [];
    const buckets = new Map<number, Point>();
    const empty = (at: number): Point => ({ at, keys: 0, clicks: 0, idle: 0, seconds: isRange ? 0 : step / 1000 });
    // Days without tracking are shown as zero, not skipped over.
    if (isRange) for (let at = first; at <= Math.min(last, now); at += DAY) buckets.set(at, empty(at));
    for (const s of snapshots) {
      const at = first + Math.floor((new Date(s.timestamp).getTime() - first) / step) * step;
      const p = buckets.get(at) ?? empty(at);
      p.keys += s.keystrokes;
      p.clicks += s.mouse_clicks;
      p.idle += idleOf(s);
      if (isRange) p.seconds += SNAPSHOT_SECONDS;
      buckets.set(at, p);
    }
    return [...buckets.values()].sort((a, b) => a.at - b.at);
  });
  // Keys and clicks share one count scale. Idle is its share of each point's time.
  const visible = $derived(points.filter((p) => p.at >= viewFrom && p.at <= viewFrom + viewSpan));
  // Scaled to what is on screen, so a quiet stretch fills the plot when zoomed.
  const peak = $derived(Math.max(1, ...visible.map((p) => (merged ? p.keys + p.clicks : Math.max(p.keys, p.clicks)))));
  const series = $derived(
    merged
      ? [
          { id: "keys", value: (p: Point) => (p.keys + p.clicks) / peak },
          { id: "idle", value: (p: Point) => p.idle / (p.seconds || 1) },
        ]
      : [
          { id: "keys", value: (p: Point) => p.keys / peak },
          { id: "clicks", value: (p: Point) => p.clicks / peak },
          { id: "idle", value: (p: Point) => p.idle / (p.seconds || 1) },
        ],
  );
  const x = (at: number) => ((at - viewFrom) / viewSpan) * 100;
  // A gap in tracking (a break, clocked out) breaks the line. A point with no
  // neighbour is drawn as a dot.
  const joined = (a: Point | undefined, b: Point | undefined) => !!a && !!b && b.at - a.at <= step * 2;
  const path = (value: (p: Point) => number) =>
    points
      .map((p, i) => {
        const after = joined(points[i - 1], p);
        const at = `${x(p.at).toFixed(2)},${(100 - Math.min(1, value(p)) * 100).toFixed(2)}`;
        return `${after ? "L" : "M"}${at}${after || joined(p, points[i + 1]) ? "" : "h0.01"}`;
      })
      .join("");
  const stamp = (at: number) => (isRange ? formatDate(nptDate(at)) : nptTime(new Date(at).toISOString()));
  // Times across one day, dates across a range; no more than six.
  const ticks = $derived.by(() => {
    if (!points.length) return [];
    const units = isRange ? [DAY, 2 * DAY, 7 * DAY, 14 * DAY, 28 * DAY] : [5, 10, 15, 30, 60, 120, 180, 360].map((m) => m * MINUTE);
    const unit = units.find((u) => viewSpan / u <= 6) ?? units[units.length - 1];
    const origin = midnightOf(from);
    const all = [];
    for (let at = origin + Math.ceil((viewFrom - origin) / unit) * unit; at <= viewFrom + viewSpan; at += unit)
      all.push({ at, left: x(at), label: stamp(at) });
    return all;
  });

  const shown = $derived(hover === null ? null : (visible[hover] ?? null));
  function move(e: PointerEvent) {
    if (!visible.length) return;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const at = viewFrom + ((e.clientX - box.left) / box.width) * viewSpan;
    hover = visible.reduce((best, p, i) => (Math.abs(p.at - at) < Math.abs(visible[best].at - at) ? i : best), 0);
  }
  function keydown(e: KeyboardEvent) {
    const delta = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!delta || !visible.length) return;
    e.preventDefault();
    hover = Math.min(visible.length - 1, Math.max(0, (hover ?? visible.length - 1) + delta));
  }

  // ── Day strip ──
  const midnight = $derived(from && !isRange ? midnightOf(from) : 0);
  const hourOf = (iso: string) => (new Date(iso).getTime() - midnight) / HOUR;
  const spans = $derived(isRange ? [] : [...(data?.sessions ?? []), ...(data?.breaks ?? [])]);
  // 09:00 to 21:00, stretched to fit anything tracked outside it.
  const open = $derived(Math.max(0, Math.min(9, ...spans.map((s) => Math.floor(hourOf(s.start))))));
  const close = $derived(Math.min(24, Math.max(21, ...spans.map((s) => Math.ceil(s.end ? hourOf(s.end) : (now - midnight) / HOUR)))));
  const percent = (hour: number) => Math.min(100, Math.max(0, ((hour - open) / (close - open)) * 100));
  const place = (s: TimeSpan) => {
    const start = percent(hourOf(s.start));
    const end = percent(s.end ? hourOf(s.end) : (now - midnight) / HOUR);
    return `left: ${start}%; width: ${Math.max(0, end - start)}%`;
  };
  const hours = $derived(Array.from({ length: close - open }, (_, i) => open + i));
  const labelEvery = $derived(Math.ceil((close - open) / 12));

  // ── Zoom: the strip is the scale of the plot ──
  const MIN_SPAN = 15 * MINUTE;
  const dayStart = $derived(midnight + open * HOUR);
  const dayEnd = $derived(midnight + close * HOUR);
  function setZoom(a: number, b: number) {
    const span = Math.min(dayEnd - dayStart, Math.max(MIN_SPAN, b - a));
    const start = Math.min(dayEnd - span, Math.max(dayStart, a));
    zoom = { a: start, b: start + span };
    hover = null;
  }
  /** Scales the view by `factor`, keeping the time at `anchor` (0–1) in place. */
  function zoomBy(factor: number, anchor = 0.5) {
    const span = Math.max(MIN_SPAN, viewSpan * factor);
    const start = viewFrom + (viewSpan - span) * anchor;
    setZoom(start, start + span);
  }
  // Ctrl + wheel (or a pinch), so a plain wheel still scrolls the page.
  function wheel(e: WheelEvent) {
    if (!e.ctrlKey || isRange) return;
    e.preventDefault();
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    zoomBy(e.deltaY > 0 ? 1.25 : 0.8, (e.clientX - box.left) / box.width);
  }

  /** Pixels either side of an edge that grab it. */
  const GRAB = 10;
  let drag: { mode: "start" | "end" | "move" | "new"; at: number; a: number; b: number } | null = null;
  const timeAt = (e: PointerEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return dayStart + ((e.clientX - box.left) / box.width) * (dayEnd - dayStart);
  };
  function grab(e: PointerEvent) {
    const strip = e.currentTarget as HTMLElement;
    const at = timeAt(e);
    const reach = (GRAB / strip.getBoundingClientRect().width) * (dayEnd - dayStart);
    const [a, b] = [viewFrom, viewFrom + viewSpan];
    // A narrow window keeps a middle to move it by.
    const inner = Math.min(reach, (b - a) / 4);
    const mode =
      at >= a - reach && at <= a + inner
        ? "start"
        : at >= b - inner && at <= b + reach
          ? "end"
          : at > a && at < b
            ? "move"
            : "new";
    drag = { mode, at, a, b };
    strip.setPointerCapture(e.pointerId);
  }
  function dragTo(e: PointerEvent) {
    if (!drag) return;
    const at = timeAt(e);
    if (drag.mode === "start") setZoom(Math.min(at, drag.b - MIN_SPAN), drag.b);
    else if (drag.mode === "end") setZoom(drag.a, Math.max(at, drag.a + MIN_SPAN));
    else if (drag.mode === "move") setZoom(drag.a + at - drag.at, drag.b + at - drag.at);
    else if (Math.abs(at - drag.at) > MINUTE) setZoom(Math.min(at, drag.at), Math.max(at, drag.at));
  }
  function stripKey(e: KeyboardEvent) {
    const shift = viewSpan / 5;
    if (e.key === "ArrowLeft") setZoom(viewFrom - shift, viewFrom + viewSpan - shift);
    else if (e.key === "ArrowRight") setZoom(viewFrom + shift, viewFrom + viewSpan + shift);
    else if (e.key === "+" || e.key === "=") zoomBy(0.8);
    else if (e.key === "-") zoomBy(1.25);
    else if (e.key === "Home") zoom = null;
    else return;
    e.preventDefault();
  }
  const left = $derived(percent((viewFrom - midnight) / HOUR));
  const right = $derived(percent((viewFrom + viewSpan - midnight) / HOUR));

  const count = (n: number) => n.toLocaleString();
</script>

<Card padding="sm">
  <div class="graph">
    <header>
      <h3>
        Activity{#if from && !isToday}<span class="on">{formatDate(from)}{isRange ? ` – ${formatDate(end)}` : ""}</span>{/if}
      </h3>
      <div class="legend">
        <span class="item"><i class="swatch keys"></i>{merged ? "Input" : "Keys"} <b>{count(merged ? totals.keys + totals.clicks : totals.keys)}</b></span>
        {#if !merged}<span class="item"><i class="swatch clicks"></i>Clicks <b>{count(totals.clicks)}</b></span>{/if}
        <span class="item"><i class="swatch idle"></i>Idle <b>{idleText}</b></span>
        <Checkbox round label="Merged" bind:checked={merged} />
      </div>
    </header>

    {#if !points.length}
      <div class="empty">
        {!from ? "Pick a day to see its activity" : failed ? "Couldn't load activity" : data ? "No activity recorded" : "Loading…"}
      </div>
    {:else}
      <div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
        <div
          class="plot"
          role="img"
          aria-label="Activity over time. Use left and right arrows to read values."
          tabindex="0"
          onpointermove={move}
          onpointerleave={() => (hover = null)}
          onblur={() => (hover = null)}
          onkeydown={keydown}
          onwheel={wheel}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {#each [0, 50, 100] as y (y)}<line class="grid" x1="0" x2="100" y1={y} y2={y} />{/each}
            {#each series as s (s.id)}<path class="line {s.id}" d={path(s.value)} />{/each}
            {#if shown}<line class="cross" x1={x(shown.at)} x2={x(shown.at)} y1="0" y2="100" />{/if}
          </svg>
          {#if shown}
            <div class="tip" class:flip={x(shown.at) > 50} style="left: {x(shown.at)}%">
              <b>{stamp(shown.at)}{isRange ? "" : ` – ${stamp(shown.at + step)}`}</b>
              <span>Keys {count(shown.keys)}</span>
              <span>Clicks {count(shown.clicks)}</span>
              <span>Idle {duration(shown.idle)}</span>
            </div>
          {/if}
        </div>
        <div class="axis">
          {#each ticks as tick (tick.at)}<span style="left: {tick.left}%; transform: translateX(-{tick.left}%)">{tick.label}</span>{/each}
        </div>
      </div>
    {/if}

    {#if from && !isRange}
      <div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
        <div
          class="strip"
          role="group"
          aria-label="Time shown on the graph. Arrows move it, plus and minus zoom, Home resets."
          tabindex="0"
          onpointerdown={grab}
          onpointermove={dragTo}
          onpointerup={() => (drag = null)}
          onpointercancel={() => (drag = null)}
          ondblclick={() => (zoom = null)}
          onkeydown={stripKey}
        >
          {#each data?.sessions ?? [] as s (s.start)}<span class="work" style={place(s)}></span>{/each}
          {#each data?.breaks ?? [] as s (s.start)}<span class="rest" style={place(s)}></span>{/each}
          {#if isToday}<span class="now" style="left: {percent((now - midnight) / HOUR)}%"></span>{/if}
          {#if points.length}
            <span class="window" style="left: {left}%; width: {right - left}%">
              <span class="handle start"></span>
              <span class="handle end"></span>
            </span>
          {/if}
        </div>
        <div class="hours">
          {#each hours as hour, i (hour)}<span>{i % labelEvery ? "" : String(hour).padStart(2, "0")}</span>{/each}
        </div>
      </div>
      <div class="key">
        <span class="item"><i class="swatch work"></i>Working</span>
        <span class="item"><i class="swatch rest"></i>Break</span>
        {#if isToday}<span class="item"><i class="swatch ahead"></i>Not yet reached</span>{/if}
        {#if zoom}<span class="reset"><LinkButton onclick={() => (zoom = null)}>Reset zoom</LinkButton></span>{/if}
      </div>
    {/if}
  </div>
</Card>

<style>
  .graph {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-3);
  }
  h3 {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
  }
  .on {
    margin-left: var(--space-2);
    font-size: var(--text-2xs);
    font-weight: var(--font-weight-regular);
    color: var(--color-text-muted);
  }
  .legend,
  .key {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    font-size: var(--text-2xs);
    color: var(--color-text-muted);
  }
  .item {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  b {
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }
  .swatch {
    width: var(--space-2);
    height: var(--space-2);
    border-radius: var(--space-0);
  }
  .swatch.keys {
    background: var(--color-info);
  }
  .swatch.clicks {
    background: var(--color-success);
  }
  .swatch.idle {
    background: var(--color-danger);
  }
  .swatch.work,
  .strip .work {
    background: color-mix(in srgb, var(--color-success) 40%, var(--color-surface));
  }
  .swatch.rest,
  .strip .rest {
    background: var(--color-warning);
  }
  .swatch.ahead {
    background: var(--color-surface-sunken);
    border: 1px solid var(--color-border);
  }
  .empty {
    display: grid;
    place-items: center;
    min-height: 7rem;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .plot {
    position: relative;
    height: 9rem;
    overflow-x: clip;
    touch-action: pan-y;
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    /* Clips the sides when zoomed, not the line along the top and bottom. */
    clip-path: inset(calc(var(--space-1) * -1) 0);
  }
  .grid,
  .cross,
  .line {
    fill: none;
    vector-effect: non-scaling-stroke;
  }
  .grid {
    stroke: var(--color-border);
    stroke-width: 1;
  }
  .cross {
    stroke: var(--color-border-strong);
    stroke-width: 1;
  }
  .line {
    stroke-width: 1.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .line.keys {
    stroke: var(--color-info);
  }
  .line.clicks {
    stroke: var(--color-success);
  }
  .line.idle {
    stroke: var(--color-danger);
  }
  .tip {
    position: absolute;
    top: 0;
    display: flex;
    flex-direction: column;
    margin-left: var(--space-2);
    padding: var(--space-1) var(--space-2);
    white-space: nowrap;
    pointer-events: none;
    font-size: var(--text-3xs);
    color: var(--color-text-muted);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-md);
  }
  .tip.flip {
    transform: translateX(calc(-100% - var(--space-4)));
  }
  .axis {
    position: relative;
    height: 1.2em;
    margin-top: var(--space-1);
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
  }
  .axis span {
    position: absolute;
    white-space: nowrap;
  }
  .strip {
    position: relative;
    height: var(--space-6);
    background: var(--color-surface-sunken);
    border-radius: var(--radius-sm);
    overflow: hidden;
    cursor: crosshair;
    touch-action: none;
    user-select: none;
  }
  .strip span {
    position: absolute;
    top: 0;
    bottom: 0;
  }
  .strip .window {
    border: 1px solid var(--color-text-muted);
    border-radius: var(--radius-sm);
    cursor: grab;
  }
  .strip .handle {
    width: var(--space-1);
    background: var(--color-text-muted);
    cursor: ew-resize;
  }
  .handle.start {
    left: 0;
  }
  .handle.end {
    right: 0;
  }
  .reset {
    margin-left: auto;
  }
  .strip .now {
    width: 2px;
    margin-left: -1px;
    background: var(--color-text);
  }
  .hours {
    display: flex;
    margin-top: var(--space-1);
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
  }
  .hours span {
    flex: 1;
    min-width: 0;
  }
</style>
