import { writable, derived } from "svelte/store";
import type { SessionState, ActivitySnapshot, NetworkConnection, AppSettings, TodayStats, TeamMember, TaskRecord, Role } from "./types";

export const session = writable<SessionState>({
  status: "idle",
  session_id: null,
  clock_in: null,
  break_start: null,
  break_name: null,
  total_break_seconds: 0,
  break_count: 0,
});

export const latestActivity = writable<ActivitySnapshot | null>(null);
export const networkFeed = writable<NetworkConnection[]>([]);
export const settings = writable<AppSettings>({
  pb_url: "",
  pb_email: "",
  pb_password: "",
  role: "user",
  clock_in_time: "09:00",
  clock_out_time: "18:00",
  auto_clock_out_enabled: true,
  diagnostics_enabled: false,
  pm_enabled: false,
  pm_workspace_slug: "",
  pm_base_url: "",
});
export const authToken = writable<string>("");
export const userId = writable<string>("");
export const role = writable<Role>("user");
export const isAdmin = derived(role, ($r) => $r === "admin");
/** Admin or manager: team views and leave review. */
export const isStaff = derived(role, ($r) => $r !== "user");
export const userName = writable<string>("");
export const errorMessage = writable<string>("");
export const todayStats = writable<TodayStats | null>(null);
export const teamStatus = writable<TeamMember[]>([]);
export const elapsedSeconds = writable<number>(0);

export const activeTask = writable<TaskRecord | null>(null);

/** Leave items needing attention: `action` for the employee (evidence or a
 *  doctor's note to upload), `review` for admins (pending requests and
 *  worked dates). Drives the dots on the Leave buttons. */
export const leaveBadge = writable<{ action: number; review: number }>({ action: 0, review: 0 });
export const taskElapsedSeconds = writable<number>(0);

export const formattedElapsed = derived(elapsedSeconds, ($s) => {
  const h = Math.floor($s / 3600).toString().padStart(2, "0");
  const m = Math.floor(($s % 3600) / 60).toString().padStart(2, "0");
  const s = ($s % 60).toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
});

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
