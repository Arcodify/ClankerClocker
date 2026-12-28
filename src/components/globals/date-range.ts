/** Date range presets. Dates are "YYYY-MM-DD"; weeks start on Sunday (Saturday
 *  is the weekly day off) and quarters are calendar quarters. */
export type DateRange = { from: string; to: string };

export const RANGE_PRESETS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week", label: "This week" },
  { value: "lastWeek", label: "Last week" },
  { value: "month", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "quarter", label: "This quarter" },
  { value: "lastQuarter", label: "Last quarter" },
  { value: "custom", label: "Custom" },
] as const;

/** "all" is no date bound, for lists that start unfiltered. */
export type RangePreset = (typeof RANGE_PRESETS)[number]["value"] | "all";

/** The whole period, including any part of it after `today`. */
export function presetRange(preset: Exclude<RangePreset, "custom" | "all">, today: string): DateRange {
  const [y, m, d] = today.split("-").map(Number);
  const day = (year: number, month: number, date: number) => new Date(Date.UTC(year, month, date)).toISOString().slice(0, 10);
  const span = (from: string, to: string) => ({ from, to });
  const sunday = d - new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const month = m - 1;
  const quarter = month - (month % 3);
  switch (preset) {
    case "today":
      return span(today, today);
    case "yesterday":
      return span(day(y, month, d - 1), day(y, month, d - 1));
    case "week":
      return span(day(y, month, sunday), day(y, month, sunday + 6));
    case "lastWeek":
      return span(day(y, month, sunday - 7), day(y, month, sunday - 1));
    case "month":
      return span(day(y, month, 1), day(y, month + 1, 0));
    case "lastMonth":
      return span(day(y, month - 1, 1), day(y, month, 0));
    case "quarter":
      return span(day(y, quarter, 1), day(y, quarter + 3, 0));
    case "lastQuarter":
      return span(day(y, quarter - 3, 1), day(y, quarter, 0));
  }
}

/** The preset matching a stored range, so a screen can be restored. */
export function presetFor({ from, to }: DateRange, today: string, max?: string): RangePreset {
  if (!from && !to) return "all";
  const clamp = (date: string) => (max && date > max ? max : date);
  for (const { value } of RANGE_PRESETS) {
    if (value === "custom") continue;
    const range = presetRange(value, today);
    if (range.from === from && clamp(range.to) === to) return value;
  }
  return "custom";
}

export function presetLabel(preset: RangePreset, { from, to }: DateRange): string {
  if (preset === "all") return "All time";
  if (preset !== "custom") return RANGE_PRESETS.find((p) => p.value === preset)!.label;
  return from || to ? `${from || "…"} – ${to || "…"}` : "Custom";
}
