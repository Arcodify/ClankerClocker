import { leaveGet, type LeaveMe } from "./leave";
import { leaveBadge } from "./stores";

/** The signed-in user's leave data; also refreshes the "needs you" badge. */
export async function fetchMe(month = ""): Promise<LeaveMe> {
  const me = await leaveGet<LeaveMe>(`/api/leave/me${month ? `?month=${month}` : ""}`);
  const action = me.requests.filter(
    (r) => r.status === "pending" && (r.evidence_requested || (r.document_required && !r.document_url)),
  ).length;
  leaveBadge.update((b) => ({ ...b, action }));
  return me;
}
