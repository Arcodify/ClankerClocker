export type SessionStatus = "idle" | "active" | "on_break";

export interface SessionState {
  status: SessionStatus;
  session_id: string | null;
  clock_in: string | null;
  break_start: string | null;
  break_name: string | null;
  total_break_seconds: number;
  break_count: number;
}

export interface ActivitySnapshot {
  timestamp: string;
  keystrokes: number;
  mouse_clicks: number;
  mouse_distance_px: number;
  active_app: string;
  active_window: string;
  idle_seconds: number;
  in_call: boolean;
}

export interface NetworkConnection {
  timestamp: string;
  process_name: string;
  remote_host: string;
  remote_ip: string;
  remote_port: number;
  local_port: number;
}

export interface TodayStats {
  session_count: number;
  total_work_seconds: number;
  break_count: number;
  total_break_seconds: number;
  total_net_loss_seconds: number;
  /** Scheduled work seconds for today (clock_in_time → clock_out_time); 0 for external staff. */
  required_seconds: number;
  /** Backend-calculated remaining required work for today. */
  time_loss_seconds: number;
}

/** Payload of the "time-loss-prompt" event emitted at scheduled clock-out
 *  when the user still has a work-hour deficit. */
export interface TimeLossPrompt {
  deficit_seconds: number;
}

export interface TodaySessionBreakdown {
  session_id: string;
  clock_in: string;
  clock_out: string | null;
  gross_seconds: number;
  break_seconds: number;
  net_seconds: number;
  net_loss_seconds: number;
  break_count: number;
}

export interface TodayBreakdown {
  session_count: number;
  total_work_seconds: number;
  break_count: number;
  total_break_seconds: number;
  total_net_loss_seconds: number;
  sessions: TodaySessionBreakdown[];
}

export interface TeamMember {
  session_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  status: SessionStatus;
  clock_in: string;
  total_break_seconds: number;
  break_count: number;
  active_app: string;
  active_window_title: string;
  today_total_work_seconds: number;
  today_total_break_seconds: number;
  today_time_loss_seconds: number;
  is_external_staff: boolean;
  in_call: boolean;
  current_task_name: string | null;
}

export type Role = "admin" | "manager" | "user";

export interface AppSettings {
  pb_url: string;
  pb_email: string;
  pb_password: string;
  role: Role;
  clock_in_time: string;
  clock_out_time: string;
  auto_clock_out_enabled: boolean;
  /** Runtime-only; always resets to false when the app restarts. */
  diagnostics_enabled: boolean;
  pm_enabled: boolean;
  pm_workspace_slug: string;
  pm_base_url: string;
}

export interface PlaneProject {
  id: string;
  name: string;
  identifier: string;
  is_member: boolean;
}

export interface PlaneIssue {
  id: string;
  name: string;
  project: string;
  state: string;
  created_at: string;
  updated_at: string;
  sequence_id: number | null;
  assignees: string[];
  created_by: string | null;
  parent: string | null;
  priority: PlanePriority | null;
  labels: string[];
  start_date: string | null;
  target_date: string | null;
  description_stripped: string | null;
}

export type PlanePriority = "urgent" | "high" | "medium" | "low" | "none";

export interface PlaneModule {
  id: string;
  name: string;
  project: string;
  status: string | null;
  start_date: string | null;
  target_date: string | null;
}

export interface PlaneCycle {
  id: string;
  name: string;
  project: string;
  start_date: string | null;
  end_date: string | null;
}

export interface PlaneLabel {
  id: string;
  name: string;
  color: string | null;
}

export interface PlaneUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  display_name: string | null;
}

export interface PlaneMember {
  id: string;
  display_name: string;
  email: string;
}

export interface PlaneState {
  id: string;
  name: string;
  group: string;
}

export type TaskStatus = "active" | "completed" | "stopped";

export interface TaskRecord {
  id: string;
  name: string;
  session_id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  status: TaskStatus;
  plane_project_id: string | null;
  plane_issue_id: string | null;
}

export interface BreakConfig {
  id: string;
  name: string;
  type_key: string;
  duration_minutes: number;
  sort_order: number;
  auto_start_enabled: boolean;
  auto_start_time: string | null;
  auto_end_time: string | null;
}

export interface LiveCounters {
  keystrokes: number;
  mouse_clicks: number;
  mouse_distance_px: number;
  idle_seconds: number;
  active_app: string;
  active_window: string;
  input_monitoring_active: boolean;
  in_call: boolean;
}

export interface AppNotification {
  title: string;
  body: string;
  kind: string;
}

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  is_admin: boolean;
  is_external_staff: boolean;
}

export interface SessionRecord {
  session_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  clock_in: string;
  clock_out: string | null;
  status: string;
  gross_seconds: number;
  break_seconds: number;
  net_seconds: number;
  net_loss_seconds: number;
  break_count: number;
  early_clockout_reason: string;
}

export interface UserSummary {
  user_id: string;
  user_name: string;
  user_email: string;
  session_count: number;
  days_present: number;
  total_work_seconds: number;
  total_break_seconds: number;
  total_gross_seconds: number;
  total_net_loss_seconds: number;
  /** Sum over days present of max(0, required − day net work); 0 for external staff. */
  total_time_loss_seconds: number;
}

export interface NetworkStat {
  name: string;
  count: number;
}

export interface NetworkRecord {
  timestamp: string;
  user_id: string;
  user_name: string;
  user_email: string;
  session_id: string;
  process_name: string;
  remote_host: string;
  remote_ip: string;
  remote_port: number;
  local_port: number;
}

export interface NetworkReport {
  records: NetworkRecord[];
  top_hosts: NetworkStat[];
  top_processes: NetworkStat[];
}

export interface AppUsage {
  app: string;
  seconds: number;
  pct: number;
}

export interface ActivityReport {
  total_keystrokes: number;
  total_clicks: number;
  idle_pct: number;
  call_pct: number;
  top_apps: AppUsage[];
  /** Same shape as top_apps but keyed by window title. */
  top_windows: AppUsage[];
  session_count: number;
  total_snapshot_count: number;
}

export interface TimeSpan {
  start: string;
  end: string | null;
}

export interface ActivityTimeline {
  sessions: TimeSpan[];
  breaks: TimeSpan[];
  snapshots: ActivitySnapshot[];
}

export interface TimeLog {
  tasks: TaskRecord[];
  breaks: (TimeSpan & { kind: string })[];
}
