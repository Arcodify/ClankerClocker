<script lang="ts">
  import { onMount } from "svelte";
  import Button from "./Button.svelte";
  import IconButton from "./IconButton.svelte";
  import SegmentedControl from "./SegmentedControl.svelte";
  import {
    addDays,
    placeDay,
    toMinutes,
    viewDays,
    type CalendarBand,
    type CalendarEvent,
    type CalendarView,
  } from "./calendar";

  type Props = {
    events?: CalendarEvent[];
    view?: CalendarView;
    /** The day shown, or any day of the week shown. "YYYY-MM-DD". */
    date?: string;
    bands?: CalendarBand[];
    /** The hours the grid covers; time outside them is not shown. */
    startHour?: number;
    endHour?: number;
    /** Days off: named in red. */
    redDays?: string[];
    /** Timezone the grid is drawn in. Defaults to this computer's. */
    utcOffsetMinutes?: number;
    /** The visible days changed: load events for them. */
    onrange?: (from: string, to: string) => void;
    onselect?: (event: CalendarEvent) => void;
  };
  let {
    events = [],
    view = $bindable("day"),
    date = $bindable(),
    redDays = [],
    bands = [],
    startHour = 0,
    endHour = 24,
    utcOffsetMinutes = -new Date().getTimezoneOffset(),
    onrange,
    onselect,
  }: Props = $props();

  let now = $state(Date.now());
  let scroller = $state<HTMLDivElement>();

  const local = (at: number) => new Date(at + utcOffsetMinutes * 60_000).toISOString();
  const today = $derived(local(now).slice(0, 10));
  const nowMinutes = $derived(Number(local(now).slice(11, 13)) * 60 + Number(local(now).slice(14, 16)));
  const shownDate = $derived(date ?? today);
  const days = $derived(viewDays(shownDate, view));

  $effect(() => onrange?.(days[0], days[days.length - 1]));

  const first = $derived(startHour * 60);
  const span = $derived((endHour - startHour) * 60);
  const top = (minutes: number) => ((minutes - first) / span) * 100;

  onMount(() => {
    // Opens an hour above the current time.
    if (scroller) scroller.scrollTop = ((nowMinutes - 60 - first) / span) * scroller.scrollHeight;
    const timer = setInterval(() => (now = Date.now()), 30_000);
    return () => clearInterval(timer);
  });

  const format = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
  // Short, so the toolbar stays on one row; the year shows only when it isn't this one.
  const title = $derived.by(() => {
    const last = days[days.length - 1];
    const current = today.slice(0, 4);
    const year = days[0].startsWith(current) || last.startsWith(current) ? "" : ` ${last.slice(0, 4)}`;
    const short = (day: string) => format(day, { day: "numeric", month: "short" });
    if (view === "day") return `${format(shownDate, { weekday: "short" })}, ${short(shownDate)}${year}`;
    const sameMonth = days[0].slice(0, 7) === last.slice(0, 7);
    return `${sameMonth ? Number(days[0].slice(8)) : short(days[0])} – ${short(last)}${year}`;
  });
  const step = (direction: 1 | -1) => (date = addDays(shownDate, direction * (view === "day" ? 1 : 7)));

  const clock = (minutes: number) =>
    `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;
  const hours = $derived(Array.from({ length: endHour - startHour }, (_, i) => startHour + i));
  const columns = $derived(
    days.map((day) => ({
      day,
      events: placeDay(events, day, utcOffsetMinutes, first, first + span),
      bands: bands
        .filter((b) => b.date === day)
        .map((b) => ({ ...b, start: Math.max(first, toMinutes(b.from)), end: Math.min(first + span, toMinutes(b.to)) }))
        .filter((b) => b.end > b.start),
    })),
  );
  const allDay = $derived(
    days.map((day) => events.filter((e) => e.allDay && e.start <= day && e.end >= day)),
  );
  const hasAllDay = $derived(allDay.some((list) => list.length));
</script>

<div class="calendar" style="--days: {days.length}; --hours: {hours.length}">
  <header>
    <div class="nav">
      <IconButton size="sm" icon="chevron-left" label={view === "day" ? "Previous day" : "Previous week"} onclick={() => step(-1)} />
      <IconButton size="sm" icon="chevron-right" label={view === "day" ? "Next day" : "Next week"} onclick={() => step(1)} />
      <h3 aria-live="polite" class:red={view === "day" && redDays.includes(shownDate)}>{title}</h3>
    </div>
    <div class="nav">
      {#if !days.includes(today)}
        <Button size="sm" variant="ghost" onclick={() => (date = undefined)}>Today</Button>
      {/if}
      <SegmentedControl
        size="sm"
        label="Calendar view"
        options={[
          { value: "day" as const, label: "Day" },
          { value: "week" as const, label: "Week" },
        ]}
        bind:value={view}
      />
    </div>
  </header>

  <!-- One day is already named by the toolbar. -->
  {#if view === "week"}
    <div class="heads row">
      <span></span>
      {#each days as day (day)}
        <button
          type="button"
          class="head"
          class:today={day === today}
          class:red={redDays.includes(day)}
          aria-label={format(day, { weekday: "long", day: "numeric", month: "long" })}
          onclick={() => {
            date = day;
            view = "day";
          }}
        >
          <span class="weekday">{format(day, { weekday: "short" })}</span>
          <span class="number">{Number(day.slice(8))}</span>
        </button>
      {/each}
    </div>
  {/if}

  {#if hasAllDay}
    <div class="all-day row">
      <span class="gutter">All day</span>
      {#each allDay as list, i (days[i])}
        <div class="cell">
          {#each list as event (event.id)}
            <button type="button" class="event {event.tone ?? 'primary'}" title={event.title} onclick={() => onselect?.(event)}>
              {event.title}
            </button>
          {/each}
        </div>
      {/each}
    </div>
  {/if}

  <div class="scroller" bind:this={scroller}>
    <div class="grid row">
      <div class="times">
        {#each hours as hour (hour)}<span class="time">{clock(hour * 60)}</span>{/each}
      </div>
      {#each columns as column (column.day)}
        <div class="column">
          {#each column.bands as b (b.id)}
            <span class="band" style="top: {top(b.start)}%; height: {top(b.end) - top(b.start)}%" title={`${b.title} · ${b.from} – ${b.to}`}>
              {b.title}
            </span>
          {/each}
          {#each column.events as p (p.event.id)}
            {@const times = `${clock(p.from)} – ${clock(p.to)}`}
            <button
              type="button"
              class="event timed {p.event.tone ?? 'primary'}"
              class:full={p.event.fullWidth}
              style="top: {top(p.from)}%; height: {top(p.to) - top(p.from)}%; left: {(p.column / p.columns) * 100}%; width: {100 / p.columns}%"
              title={`${p.event.title} · ${times}`}
              onclick={() => onselect?.(p.event)}
            >
              <span class="name">{p.event.title}</span>
              {#if p.to - p.from >= 45}<span class="span">{times}</span>{/if}
            </button>
          {/each}
          {#if column.day === today && nowMinutes >= first && nowMinutes <= first + span}
            <span class="now" style="top: {top(nowMinutes)}%"></span>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .calendar {
    --hour: var(--space-10);
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding-bottom: var(--space-2);
    border-bottom: 1px solid var(--color-border);
  }
  .nav {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  h3 {
    margin: 0 0 0 var(--space-1);
    font-size: var(--text-sm);
    font-weight: var(--font-weight-semibold);
    white-space: nowrap;
  }
  .row {
    display: grid;
    grid-template-columns: var(--space-10) repeat(var(--days), minmax(0, 1fr));
  }
  /* Lines the headings up with the columns beside the grid's scrollbar. */
  .heads,
  .all-day {
    border-bottom: 1px solid var(--color-border);
    overflow-y: auto;
    scrollbar-gutter: stable;
  }
  .head {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-2) 0 var(--space-1);
    border: 0;
    background: transparent;
    font-family: var(--font-body);
    color: var(--color-text-muted);
    cursor: pointer;
  }
  .weekday {
    font-size: var(--text-3xs);
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
  }
  .number {
    display: grid;
    place-items: center;
    width: var(--space-6);
    height: var(--space-6);
    border-radius: var(--radius-full);
    font-size: var(--text-xs);
    color: var(--color-text);
  }
  .head:hover .number {
    background: var(--color-surface-sunken);
  }
  .today .weekday {
    color: var(--color-primary-text);
  }
  .today .number {
    background: var(--color-primary);
    color: var(--color-on-primary);
    font-weight: var(--font-weight-semibold);
  }
  h3.red,
  .red:not(.today) .weekday,
  .red:not(.today) .number {
    color: var(--color-danger-text);
  }
  .gutter,
  .time {
    padding-right: var(--space-1);
    font-size: var(--text-3xs);
    text-align: right;
    color: var(--color-text-subtle);
  }
  /* A busy day scrolls rather than pushing the hours off screen. */
  .all-day {
    max-height: 6rem;
  }
  .gutter {
    padding-top: var(--space-1);
  }
  .cell .event {
    flex-shrink: 0;
  }
  .cell {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
    padding: var(--space-1) 1px;
    border-left: 1px solid var(--color-border);
  }
  .scroller {
    max-height: 24rem;
    overflow-y: auto;
    scrollbar-gutter: stable;
    /* Room for the first hour's label, which sits half above its line. */
    padding-top: var(--space-2);
  }
  .times {
    display: flex;
    flex-direction: column;
  }
  /* Each label sits on its hour's line. */
  .time {
    height: var(--hour);
    transform: translateY(-0.6em);
  }
  .column {
    position: relative;
    height: calc(var(--hour) * var(--hours));
    border-left: 1px solid var(--color-border);
    background: repeating-linear-gradient(
      to bottom,
      transparent 0 calc(var(--hour) - 1px),
      var(--color-border) calc(var(--hour) - 1px) var(--hour)
    );
  }
  /* Sits behind events: it is the plan, they are what happened. */
  .band {
    position: absolute;
    left: 0;
    right: 0;
    padding: 0 var(--space-1);
    /* A short break keeps its true height; its name may spill out of it. */
    overflow-x: clip;
    border-block: 1px dashed var(--color-warning);
    background: color-mix(in srgb, var(--color-warning) 22%, transparent);
    font-size: var(--text-3xs);
    line-height: 1;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-warning-text);
  }
  .event {
    min-width: 0;
    padding: 0 var(--space-1);
    overflow: hidden;
    border: 0;
    border-left: 3px solid var(--accent);
    border-radius: var(--radius-sm);
    background: var(--fill);
    color: var(--color-text);
    font-family: var(--font-body);
    font-size: var(--text-3xs);
    line-height: var(--leading-snug);
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
  .timed {
    position: absolute;
    display: flex;
    flex-direction: column;
    /* A hairline of surface keeps touching events apart. */
    outline: 1px solid var(--color-surface);
    outline-offset: -1px;
  }
  .timed.full {
    outline: 0;
    background: color-mix(in srgb, var(--color-warning) 45%, var(--color-surface));
    line-height: 1;
  }
  .name,
  .span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .name {
    font-weight: var(--font-weight-medium);
  }
  .span {
    color: var(--color-text-muted);
  }
  .primary {
    --accent: var(--color-primary);
    --fill: var(--color-primary-subtle);
  }
  .success {
    --accent: var(--color-success);
    --fill: var(--color-success-subtle);
  }
  .warning {
    --accent: var(--color-warning);
    --fill: var(--color-warning-subtle);
  }
  .danger {
    --accent: var(--color-danger);
    --fill: var(--color-danger-subtle);
  }
  .info {
    --accent: var(--color-info);
    --fill: var(--color-info-subtle);
  }
  .neutral {
    --accent: var(--color-border-strong);
    --fill: var(--color-surface-sunken);
  }
  .now {
    position: absolute;
    left: 0;
    right: 0;
    height: 2px;
    margin-top: -1px;
    background: var(--color-danger);
    pointer-events: none;
  }
  .now::before {
    content: "";
    position: absolute;
    left: calc(var(--space-1) * -1);
    top: calc(1px - var(--space-1));
    width: var(--space-2);
    height: var(--space-2);
    border-radius: var(--radius-full);
    background: inherit;
  }
</style>
