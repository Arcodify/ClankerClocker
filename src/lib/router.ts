import { derived, writable } from "svelte/store";
import type { LeaveRequest, LeaveType, WorkedDate } from "./leave";

export type Report = "leaves" | "attendance" | "summary" | "activity" | "network";
export type UserTab = "leaves" | "profile" | "activity";

export type Route =
  | { name: "login" | "dashboard" | "about" | "settings" | "apiKeys" }
  | { name: "holidays" | "leaveRules" | "payrollRules" }
  | { name: "leave"; month?: string }
  | { name: "leaveRequest" | "substituteClaim" }
  | { name: "leaveForm"; type: LeaveType; extendsReq?: LeaveRequest; entitlement?: WorkedDate }
  | { name: "leaveDetail"; id: string }
  | { name: "allLeaves"; scope: "mine" | "team" | { user: string }; from?: string; to?: string; user?: string; status?: string }
  | { name: "teamLeave"; month?: string }
  | { name: "substituteReview"; user?: string }
  | { name: "payroll"; month?: string }
  | { name: "payslip"; user: string; month: string; today: string }
  | { name: "team"; query?: string }
  | { name: "teamReport"; report: Report; from?: string; to?: string }
  | { name: "user"; user: string; tab: UserTab; report?: Report; month?: string; from?: string; to?: string }
  | { name: "editProfile"; user: string }
  | { name: "newUser" }
  | { name: "myProfile" };

export type RouteName = Route["name"];

export const ADMIN_ROUTES: ReadonlySet<RouteName> = new Set([
  "holidays", "leaveRules", "payrollRules", "payroll", "payslip", "editProfile", "newUser",
]);
/** Open to admins and managers. */
export const STAFF_ROUTES: ReadonlySet<RouteName> = new Set([
  "teamLeave", "substituteReview", "team", "teamReport", "user",
]);

const stack = writable<Route[]>([{ name: "login" }]);
export const route = derived(stack, (s) => s[s.length - 1]);

export const go = (next: Route) => stack.update((s) => [...s, next]);
export const back = () => stack.update((s) => (s.length > 1 ? s.slice(0, -1) : [{ name: "dashboard" }]));
/** Drops the history, so Back can't return across a sign in or out. */
export const reset = (next: Route) => stack.set([next]);
/** Returns to the nearest earlier screen of this kind, or opens it. */
export const backTo = (next: Route) =>
  stack.update((s) => {
    const i = s.map((r) => r.name).lastIndexOf(next.name);
    return i >= 0 ? s.slice(0, i + 1) : [...s, next];
  });

/** Remembers screen state (month, filters, tab) on a route without
 *  remounting, so Back restores it. */
export function keep<T extends Route>(target: T, patch: Partial<T>) {
  Object.assign(target, patch);
}

/** Swaps the current screen, e.g. one team report for another. */
export const replace = (next: Route) => stack.update((s) => [...s.slice(0, -1), next]);
