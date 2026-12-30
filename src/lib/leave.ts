import { invoke } from "@tauri-apps/api/core";
import type { Tone } from "../components/globals/index.ts";

// Leave module client. All rules run server-side (pb_hooks/leave_engine.js);
// these are thin wrappers over the leave_* Tauri commands.

export type LeaveType = "general" | "sick" | "mourning" | "substitute";
export type LeaveStatus = "pending" | "approved" | "rejected";
export type Half = "" | "first" | "second";

export type CellTone = "success" | "warning" | "danger" | "info" | "muted" | "holiday" | "";

export interface AllocationDay {
  date: string;
  amount: number;
  paid: boolean;
  reason: string;
}

export interface LeaveRequest {
  id: string;
  user: string;
  user_name?: string;
  type: LeaveType;
  label: string;
  kind: "right" | "facility";
  dates: string[];
  skipped: string[];
  from: string;
  to: string;
  days: number;
  half: Half;
  status: LeaveStatus;
  reason: string;
  appointment: string;
  document_required: boolean;
  document_url: string;
  evidence_requested: boolean;
  extends: string;
  relation: string;
  relation_label: string;
  religious: boolean;
  basis: string;
  entitlement: string;
  not_accepted: string[];
  admin_note: string;
  decided_at: string;
  created: string;
  can_extend: boolean;
  allocation?: AllocationDay[];
  balance?: Balance;
  worked_date?: string;
}

export interface WorkedDate {
  id: string;
  user: string;
  user_name?: string;
  worked_date: string;
  note: string;
  status: "pending" | "approved" | "rejected" | "revoked" | "expired";
  admin_note: string;
  deadline: string;
  used: number;
  remaining: number;
  usable: boolean;
  revocable: boolean;
  day_off?: string;
  /** Net tracked seconds on the worked date (admin views only). */
  tracked_seconds?: number;
}

export interface Balance {
  general: number;
  sick: number;
  substitute?: number;
}

export interface HolidayLabel {
  name: string;
  kind: "public" | "closure";
  women_only: boolean;
}

export interface CalendarDay {
  date: string;
  off: string;
  holiday: HolidayLabel | null;
  leaves: { id: string; type: LeaveType; label: string; status: LeaveStatus; half: Half }[];
  work_seconds: number;
}

export interface LeaveRules {
  general: { presentDaysPerDay: number; cap: number; noticeDays: number };
  sick: {
    joinCutoffDay: number;
    cap: number;
    backDays: number;
    aheadDays: number;
    appointmentAfterDays: number;
    plannedMaxDays: number;
    noteRunDays: number;
  };
  mourning: { statutoryDays: number; otherPaidDays: number; otherMaxDays: number; backDays: number };
  substitute: { windowDays: number; maxConsecutive: number };
  public: { baseline: number; baselineWomen: number };
  year: { endMonth: number; endDay: number };
}

export interface LeaveMe {
  today: string;
  month: string;
  profile: { name: string; gender: string; married: boolean; has_profile: boolean; join_date: string };
  balance: Balance;
  requests: LeaveRequest[];
  worked: WorkedDate[];
  calendar: CalendarDay[];
  rules: LeaveRules;
  relations: Record<string, string>;
}

export interface Preview {
  dates: string[];
  document_required: boolean;
  basis: string;
}

export interface AdminCalendarDay {
  date: string;
  holiday: HolidayLabel | null;
  saturday: boolean;
  items: { id: string; user_name: string; type: LeaveType; label: string; status: LeaveStatus; half: Half; paid: boolean }[];
}

export interface AdminOverview {
  today: string;
  month: string;
  pending: LeaveRequest[];
  worked: WorkedDate[];
  calendar: AdminCalendarDay[];
  requests: LeaveRequest[];
}

export interface Holiday {
  id: string;
  start: string;
  days: number;
  name: string;
  kind: "public" | "closure";
  recurring: boolean;
  women_only: boolean;
  statutory: boolean;
  dates: string[];
}

export interface HolidayYear {
  year: number;
  items: Holiday[];
  public_days: number;
  women_days: number;
  baseline: number;
  baseline_women: number;
}

export interface EmployeeRow {
  user_id: string;
  name: string;
  email: string;
  has_profile: boolean;
  join_date: string;
  terminated_date: string;
  balance: Balance;
  pending: number;
  status?: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
  primary: boolean;
}

/** A bank account other than the salary one (bank_* on the profile). */
export interface OtherAccount {
  type: "Personal" | "Office";
  bank_name: string;
  bank_account: string;
  bank_branch: string;
}

/** Pay, bank and personal fields are left out of what a manager receives. */
export interface EmployeeProfile {
  join_date: string;
  terminated_date: string;
  gender?: string;
  married?: boolean;
  opening_date: string;
  general_opening: number;
  sick_opening: number;
  // Payroll details (admin only)
  legal_name?: string;
  designation?: string;
  department?: string;
  company_email?: string;
  personal_email?: string;
  phone?: string;
  notice_date?: string;
  employment_type?: string;
  status?: string;
  basic_salary?: number;
  rate?: number;
  rate_basis?: string;
  pan?: string;
  bank_name?: string;
  bank_account?: string;
  bank_branch?: string;
  emergency_contacts?: EmergencyContact[];
  other_accounts?: OtherAccount[];
}

export interface EmployeeDetail extends EmployeeRow {
  profile: EmployeeProfile;
  settlements: { year: number; date: string; general: number; sick: number }[];
  final_payout: { general: number; sick: number };
  is_external_staff?: boolean;
  role?: import("./types").Role;
  worked: WorkedDate[];
  requests: LeaveRequest[];
  slips?: {
    payslips: { id: string; number: string; month: string; month_label: string; amount: number; paid_on: string; sent_at: string }[];
    payouts: { id: string; kind: string; year: number; gross: number; paid_on?: string; sent_at?: string }[];
  };
}

export interface LeaveNotificationItem {
  id: string;
  kind: "leave_approved" | "leave_rejected" | "leave_evidence" | "worked_decided" | "leave_new" | "worked_new";
  title: string;
  body: string;
}

export interface LeaveNotifications {
  now: string;
  items: LeaveNotificationItem[];
  badge: { action: number; review: number };
}

export const leaveGet = <T>(path: string) => invoke<T>("leave_get", { path });

export const leaveSend = <T = unknown>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown) =>
  invoke<T>("leave_send", { method, path, body: body ?? null });

export async function leaveUpload<T = unknown>(path: string, file: File, body?: unknown) {
  const fileBytes = Array.from(new Uint8Array(await file.arrayBuffer()));
  return invoke<T>("leave_upload", { path, body: body ?? null, fileName: file.name, fileBytes });
}

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

// ── formatting ─────────────────────────────────────────────────────────────

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parts(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d, date: new Date(Date.UTC(y, m - 1, d)) };
}

export function formatDate(key: string, withYear = false): string {
  if (!key) return "—";
  const { y, m, d } = parts(key);
  return withYear ? `${d} ${MONTHS[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]}`;
}

export function formatWeekday(key: string): string {
  return `${WEEKDAYS[parts(key).date.getUTCDay()]} ${formatDate(key)}`;
}

export function formatMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function addDays(key: string, n: number): string {
  const d = parts(key).date;
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function formatRange(req: { from: string; to: string; half: Half }): string {
  if (!req.from) return "—";
  const half = req.half === "first" ? " (first half)" : req.half === "second" ? " (second half)" : "";
  if (req.from === req.to) return `${formatDate(req.from)}${half}`;
  return `${formatDate(req.from)} – ${formatDate(req.to)}`;
}

export function formatDays(days: number, unit = "day"): string {
  if (days === 0.5) return `Half ${unit}`;
  const n = Math.round(days * 10) / 10;
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

export function formatBalance(days: number | undefined): string {
  const n = Math.round((days ?? 0) * 10) / 10;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function formatHours(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function statusTone(status: string): Tone {
  if (status === "approved") return "success";
  if (status === "pending") return "warning";
  if (status === "rejected" || status === "expired" || status === "revoked") return "danger";
  return "neutral";
}

export function statusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

const NPT_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

/** YYYY-MM-DD in Nepal time, the zone attendance is recorded in. */
export const nptDate = (at: number | string = Date.now()) =>
  new Date(new Date(at).getTime() + NPT_OFFSET_MS).toISOString().slice(0, 10);

/** HH:MM in Nepal time. */
export const nptTime = (iso: string) =>
  new Date(new Date(iso).getTime() + NPT_OFFSET_MS).toISOString().slice(11, 16);

export function errorText(err: unknown): string {
  return String(err).replace(/^Error:\s*/, "");
}
