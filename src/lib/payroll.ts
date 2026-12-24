// Payroll client: types for /api/leave/payroll/* and the printable payslip
// and leave-payout documents. All calculation happens server-side
// (pb_hooks/payroll.js); these only display frozen or live results.

export interface PayrollRules {
  workedHours: number;
  overtimeMultiplier: number;
  tdsPercent: number;
  tardinessGraceHours: number;
  paidHoursPerDay: number;
}

export interface PayrollEmployee {
  id: string;
  name: string;
  legal_name: string;
  designation: string;
  department: string;
  personal_email: string;
  join_date: string;
  terminated_date: string;
  employment_type: string;
  status: string;
  basic_salary: number;
  rate: number;
  rate_basis: "hour" | "day";
  pan: string;
  bank_name: string;
  bank_account: string;
  bank_branch: string;
}

export type AttendanceKey = "present" | "paid" | "unpaid" | "overtimeHours" | "tardinessHours";

export interface PayrollCalc {
  month: string;
  freelancer: boolean;
  daysInMonth: number;
  employedDays: number;
  workingDays: number;
  prevMonth: number;
  carriedFrom: string | null;
  adjustmentDays: number;
  adjustmentAmount: number;
  allowance: number;
  bonus: number;
  incentives: number;
  advance: number;
  remarks: string;
  units?: number;
  rate?: number;
  rateBasis?: "hour" | "day";
  system: Record<AttendanceKey, number>;
  used: Record<AttendanceKey, number>;
  pending?: number;
  off?: number;
  notEmployed?: number;
  check: boolean;
  checkTotal?: number;
  salary: number;
  dailyRate: number;
  hourlyRate: number;
  overtimeAmount: number;
  unpaidAmount: number;
  tardinessAmount: number;
  totalEarnings: number;
  totalDeductions: number;
  netPay: number;
  tds: number;
  grossPayment: number;
  grossPayWords: string;
  notes: string[];
}

export interface PayrollInputs {
  allowance: number;
  bonus: number;
  incentives: number;
  advance: number;
  units: number;
  remarks: string;
  overrides: Partial<Record<AttendanceKey, number>>;
}

export interface PayrollPayment {
  id: string;
  n: number;
  amount: number;
  paid_on: string;
  number: string;
  sent_at: string;
}

export interface PayrollEntry {
  user: string;
  month: string;
  month_label: string;
  next_month_label: string;
  employee: PayrollEmployee;
  inputs: PayrollInputs;
  calc: PayrollCalc;
  payments: PayrollPayment[];
  paid: number;
  balance: number;
  status: string;
  frozen: boolean;
  frozen_at: string;
  carried_into: boolean;
  can_pay: boolean;
}

export interface LeavePayout {
  id?: string;
  user: string;
  name: string;
  kind: "year_end" | "final";
  year: number;
  due_date: string;
  general: number;
  sick: number;
  days: number;
  number: string;
  daily_rate: number;
  amount: number;
  tds: number;
  gross: number;
  words: string;
  frozen: boolean;
  payable?: boolean;
  paid_on?: string;
  sent_at?: string;
  employee?: PayrollEmployee | null;
}

export interface PayrollMonth {
  month: string;
  today: string;
  rows: {
    user: string;
    name: string;
    employment_type: string;
    status: string;
    gross: number;
    paid: number;
    balance: number;
    unsent: number;
    frozen: boolean;
  }[];
  payouts: LeavePayout[];
  totals: { gross: number; paid: number; balance: number; payouts: number; combined: number };
  missing_profiles: number;
  rules: PayrollRules;
}

export interface PayslipData {
  id: string;
  number: string;
  n: number;
  amount: number;
  paid_on: string;
  sent_at: string;
  month: string;
  month_label: string;
  next_month_label: string;
  employee: PayrollEmployee;
  calc: PayrollCalc;
  multiple: boolean;
  before: number;
  after: number;
}

/** Indian digit grouping: Rs. 1,23,456.50 */
export function rupees(n: number): string {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const [int, frac] = Math.abs(v).toFixed(2).split(".");
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
  return `Rs. ${v < 0 ? "-" : ""}${grouped}.${frac}`;
}

export function payrollStatusTone(status: string) {
  if (status === "Paid") return "success" as const;
  if (status === "Ready") return "info" as const;
  if (status === "Partly paid") return "warning" as const;
  if (status === "Check failed") return "danger" as const;
  return "neutral" as const;
}

// ── printable documents ────────────────────────────────────────────────────
// Print CSS, not app tokens: a payslip must look the same on paper in any theme.

const DOCUMENT_STYLE = `
  @page { size: A4; margin: 18mm; }
  * { box-sizing: border-box; }
  body { font-family: "Helvetica Neue", Arial, sans-serif; color: #111; font-size: 11pt; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 8pt; margin-bottom: 12pt; }
  h1 { font-size: 20pt; margin: 0; } h2 { font-size: 11pt; margin: 14pt 0 6pt; text-transform: uppercase; letter-spacing: .04em; }
  .muted { color: #555; font-size: 9.5pt; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4pt 18pt; }
  .grid div { display: flex; justify-content: space-between; border-bottom: 1px solid #ddd; padding: 3pt 0; }
  .grid span { color: #555; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18pt; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 4pt 0; border-bottom: 1px solid #ddd; } .num { text-align: right; font-variant-numeric: tabular-nums; }
  .total td { font-weight: 700; border-top: 1.5px solid #111; border-bottom: 0; }
  .pay { margin-top: 14pt; padding: 8pt 10pt; border: 1.5px solid #111; } .pay td { border-bottom: 0; padding: 2pt 0; }
  .words { margin-top: 4pt; font-style: italic; }
`;

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const docDate = (key: string) => {
  if (!key) return "";
  const [y, m, d] = key.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};
const line = (label: string, value: number) => `<tr><td>${esc(label)}</td><td class="num">${rupees(value)}</td></tr>`;
const info = (label: string, value: string) => `<div><span>${esc(label)}</span><b>${esc(value || "—")}</b></div>`;

function employeeGrid(e: PayrollEmployee, extra = "") {
  return `<div class="grid">${[
    info("Employee name", e.legal_name || e.name),
    info("Employee ID", e.id),
    info("PAN", e.pan),
    info("Designation", e.designation),
    info("Department", e.department),
    info("Employment type", e.employment_type),
    info("Joining date", docDate(e.join_date)),
  ].join("")}${extra}</div>`;
}

export function payslipDocument(p: PayslipData): string {
  const c = p.calc;
  const e = p.employee;
  const earnings = [
    line("Salary", c.salary),
    c.prevMonth ? line("Prev Month", c.prevMonth) : "",
    line("Allowance", c.allowance),
    c.freelancer ? "" : line("Overtime", c.overtimeAmount),
    line("Bonus", c.bonus),
    line("Incentives", c.incentives),
  ].join("");
  const deductions = [
    c.freelancer ? "" : line("Unpaid leaves", c.unpaidAmount),
    c.adjustmentAmount ? line("Leave adjustment", c.adjustmentAmount) : "",
    c.freelancer ? "" : line("Tardiness", c.tardinessAmount),
    line("Advance", c.advance),
  ].join("");
  const attendance = c.freelancer
    ? [info(c.rateBasis === "day" ? "Days worked" : "Hours worked", String(c.units ?? 0)), info("Rate", `${rupees(c.rate ?? 0)} per ${c.rateBasis}`)]
    : [
        info("Working days", String(c.workingDays)),
        info("Present days", String(c.used.present)),
        info("Paid leaves", String(c.used.paid)),
        info("Unpaid leaves", String(c.used.unpaid)),
        info("Tardiness (hrs)", String(c.used.tardinessHours)),
        info("Overtime (hrs)", String(c.used.overtimeHours)),
      ];
  const balance = p.multiple
    ? `<div class="pay"><table>${p.before ? line("Paid on earlier payslips", p.before) : ""}${line("Paid with this payslip", p.amount)}${line(
        p.after > 0 ? `Balance, carried to ${p.next_month_label}` : "Balance",
        p.after,
      )}</table></div>`
    : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(p.number)}</title><style>${DOCUMENT_STYLE}</style></head><body>
    <header><div><h1>Payslip</h1><div class="muted">${esc(p.number)}</div></div><div style="text-align:right"><b>${esc(p.month_label)}</b><div class="muted">Paid ${docDate(p.paid_on)}</div></div></header>
    ${employeeGrid(e)}
    <h2>Attendance</h2><div class="grid">${attendance.join("")}</div>
    <div class="cols"><div><h2>Earnings</h2><table>${earnings}<tr class="total"><td>Total earnings</td><td class="num">${rupees(c.totalEarnings)}</td></tr></table></div>
    <div><h2>Deductions</h2><table>${deductions}<tr class="total"><td>Total deductions</td><td class="num">${rupees(c.totalDeductions)}</td></tr></table></div></div>
    <div class="pay"><table>${line("NET PAY", c.netPay)}${line("TDS", c.tds)}<tr class="total"><td>Gross pay</td><td class="num">${rupees(c.grossPayment)}</td></tr></table><div class="words">${esc(c.grossPayWords)}</div></div>
    ${balance}
    ${c.remarks ? `<h2>Remarks</h2><p>${esc(c.remarks)}</p>` : ""}
  </body></html>`;
}

export function payoutDocument(item: LeavePayout): string {
  const e = item.employee!;
  const final = item.kind === "final";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(item.number)}</title><style>${DOCUMENT_STYLE}</style></head><body>
    <header><div><h1>Leave payout</h1><div class="muted">${esc(item.number)}</div></div><div style="text-align:right"><b>${final ? "Final settlement" : `Year end ${item.year}`}</b><div class="muted">Paid ${docDate(item.paid_on ?? "")}</div></div></header>
    ${employeeGrid(e, final ? info("Last day", docDate(item.due_date)) : "")}
    <p class="muted">${
      final
        ? "Accumulated General (home) and Sick Leave paid out on separation"
        : `Accumulated General (home) and Sick Leave above the caps on ${docDate(item.due_date)}, paid out`
    } at basic remuneration under Sec. 49 of the Labour Act, 2074.</p>
    <h2>Leave days paid out</h2><table><tr><td>General Leave</td><td class="num">${item.general} days</td></tr><tr><td>Sick Leave</td><td class="num">${item.sick} days</td></tr><tr class="total"><td>Total</td><td class="num">${item.days} days</td></tr></table>
    <div class="pay"><table>${line("Amount", item.amount)}${line("TDS", item.tds)}<tr class="total"><td>Gross pay</td><td class="num">${rupees(item.gross)}</td></tr></table><div class="words">${esc(item.words)}</div></div>
  </body></html>`;
}

/** Prints a standalone HTML document from a hidden frame ("Save as PDF" in the dialog). */
export function printDocument(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  frame.srcdoc = html;
  frame.addEventListener("load", () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  });
  document.body.appendChild(frame);
}
