import type { Tone } from "./types";

export type CalendarView = "day" | "week";

export type CalendarEvent = {
  id: string;
  title: string;
  /** ISO timestamps. For `allDay`, "YYYY-MM-DD" dates, `end` inclusive. */
  start: string;
  end: string;
  allDay?: boolean;
  /** Spans the whole day column, over other events, at its exact length. */
  fullWidth?: boolean;
  tone?: Tone;
};

/** A set time of day on one date, shaded behind the events. Times are "HH:MM". */
export type CalendarBand = { id: string; title: string; date: string; from: string; to: string };

/** "HH:MM" as minutes from midnight. */
export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** A timed event's share of one day, in minutes from midnight, placed in a
 *  column beside whatever it overlaps. */
export type PlacedEvent = { event: CalendarEvent; from: number; to: number; column: number; columns: number };

const DAY = 86_400_000;
/** Shorter events are drawn this long so they stay readable. */
const MIN_MINUTES = 20;

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The days on screen. Weeks start on Sunday. */
export function viewDays(date: string, view: CalendarView): string[] {
  if (view === "day") return [date];
  const sunday = addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
  return Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
}

/** `first` and `last` are the minutes the grid spans; time outside is cut off. */
export function placeDay(
  events: CalendarEvent[],
  date: string,
  utcOffsetMinutes: number,
  first = 0,
  last = 1440,
): PlacedEvent[] {
  const midnight = Date.parse(`${date}T00:00:00Z`) - utcOffsetMinutes * 60_000;
  const minutes = (iso: string) => (Date.parse(iso) - midnight) / 60_000;
  const placed = events
    .filter((e) => !e.allDay && minutes(e.start) < last && minutes(e.end) > first)
    .map((event) => {
      const from = Math.max(first, minutes(event.start));
      const to = Math.min(last, Math.max(minutes(event.end), from + (event.fullWidth ? 0 : MIN_MINUTES)));
      return { event, from, to, column: 0, columns: 1 };
    })
    .sort((a, b) => a.from - b.from || b.to - a.to);

  // Events that overlap, directly or through others, share a set of columns.
  let group: PlacedEvent[] = [];
  let groupEnd = 0;
  const close = () => {
    const columns = Math.max(0, ...group.map((p) => p.column + 1));
    for (const p of group) p.columns = columns;
    group = [];
  };
  for (const p of placed.filter((p) => !p.event.fullWidth)) {
    if (p.from >= groupEnd) close();
    let column = 0;
    while (group.some((o) => o.column === column && o.to > p.from)) column++;
    p.column = column;
    group.push(p);
    groupEnd = Math.max(groupEnd, p.to);
  }
  close();
  // Full-width events come last, so they are drawn over the rest.
  return placed.sort((a, b) => Number(!!a.event.fullWidth) - Number(!!b.event.fullWidth));
}
