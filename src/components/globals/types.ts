/** Shared types for the globals component kit. */

/** App status → colour. Keep in sync with the "Status mapping" in the brand kit. */
export type Status = "active" | "break" | "danger" | "call" | "idle" | "offline";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "primary";

export type Priority = "urgent" | "high" | "medium" | "low" | "none";

import type { IconName } from "./icons";

export type MenuItem =
  | { label: string; icon?: IconName; hint?: string; danger?: boolean; disabled?: boolean; onselect: () => void }
  | "separator";
