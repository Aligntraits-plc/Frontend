import api from "../api/axios";

/* Finance, super admins only (23 Dec 2026). Rules: backend src/services/finance/financeService.ts. */

const data = async <T,>(p: Promise<{ data: { data: T } }>) => (await p).data.data;
const message = async (p: Promise<{ data: { message: string } }>) => (await p).data.message;
const F = "/admin/finance";
const at = (reference: string) => `${F}/payments/${encodeURIComponent(reference)}`;

export const PERIODS = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_30", label: "Last 30 days" },
  { value: "last_90", label: "Last 90 days" },
  { value: "this_year", label: "This year" },
  { value: "all", label: "All time" },
] as const;
export type Period = (typeof PERIODS)[number]["value"];

export type PayState = "paid" | "part_refunded" | "refunded" | "stuck" | "waiting" | "failed" | "left" | "unmatched";
export type PayRow = {
  reference: string;
  kind: "student" | "school" | "university" | "unknown";
  who: string;
  sub: string | null;
  forLabel: string;
  channel: string | null;
  amount: number;
  currency: string;
  state: PayState;
  at: string;
};
export type Sync = { at: string | null; reading: boolean; failed: boolean };
type Sum = { amount: number; count: number };

export type Overview = {
  period: { key: Period; label: string };
  sync: Sync;
  tiles: {
    moneyIn: number;
    change: { label: string; before: number } | null;
    fees: number;
    feesMissing: number;
    refunds: number;
    refundCount: number;
    partners: number;
    costs: number;
    moneyOut: number;
    leftOver: number;
  };
  needs: {
    stuck: PayRow[];
    unmatched: PayRow[];
    refundedPlanOn: PayRow[];
    waiting: number;
    universities: { id: string; name: string; plan: string; amount: number }[];
    partnersOwed: Sum;
  };
  months: { month: string; label: string; students: number; schools: number; universities: number }[];
  sources: { yearly: Sum; quarterly: Sum; older: Sum; seats: { amount: number; seats: number; schools: number }; universities: Sum; total: number };
  checkout: { opened: number; paid: number; waiting: number; failed: number; left: number };
  plans: { running: number; paid: number; school: number; ending: number; ended: number; again: number };
  bank: { date: string; amount: number; state: "in" | "coming" }[] | null;
};
export const getOverview = (period: Period) => data<Overview>(api.get(`${F}/overview`, { params: { period } }));

export type EndingRow = { id: string; name: string; email: string; plan: string; endsAt: string };
export const getEnding = () => data<EndingRow[]>(api.get(`${F}/ending`));

export type PayFilters = { period: Period; type: string; status: string; channel: string; search: string };
export type PayList = { rows: PayRow[]; total: number; page: number; pageSize: number; period: { label: string }; sync: Sync };
export const getPayments = (f: PayFilters, page: number) => data<PayList>(api.get(`${F}/payments`, { params: { ...f, page } }));

export type PayDetail = PayRow & {
  email: string | null;
  personId: string | null;
  paidBy: "student" | "parent";
  card: string | null;
  last4: string | null;
  fees: number | null;
  refunded: number;
  refundedAt: string | null;
  startedAt: string;
  paidAt: string | null;
  foundAt: string | null;
  planEndedAt: string | null;
  transferReference: string | null;
  partner: { id: string; name: string; share: number; status: "owed" | "paid out" | null } | null;
  planStillOn: boolean;
  canReceipt: boolean;
};
export const getPayment = (reference: string) => data<PayDetail>(api.get(at(reference)));
export const checkPayment = (reference: string) => message(api.post(`${at(reference)}/check`));
export const checkWaiting = () => message(api.post(`${F}/payments/check-waiting`));
export const switchOnPlan = (reference: string) => message(api.post(`${at(reference)}/switch-on`));
export const sendReceipt = (reference: string) => message(api.post(`${at(reference)}/receipt`));
export const endPlan = (reference: string) => message(api.post(`${at(reference)}/end-plan`));

export const COST_TYPES = ["Hosting", "Email", "Marketing", "People", "Legal and fees", "Other"];
export type Cost = { id: string; what: string; type: string; amount: number; paidOn: string; repeats: boolean };
export type MoneyOut = {
  period: { key: Period; label: string };
  total: number;
  payouts: Sum;
  owed: Sum;
  partners: { id: string; name: string; active: boolean; earned: number; paidOut: number; owed: number }[];
  partnerCount: number;
  costs: Cost[];
  costTotal: number;
  ally: { spent: number; budget: number } | null;
};
export const getMoneyOut = (period: Period) => data<MoneyOut>(api.get(`${F}/money-out`, { params: { period } }));
export type CostForm = { what: string; amount: string; paidOn: string; type: string; repeats: boolean };
export const saveCost = (form: CostForm, id?: string) => message(id ? api.patch(`${F}/costs/${id}`, form) : api.post(`${F}/costs`, form));
export const deleteCost = (id: string) => message(api.delete(`${F}/costs/${id}`));

export type StatementMonth = { month: string; label: string; finished: boolean };
export const getStatementMonths = () => data<StatementMonth[]>(api.get(`${F}/statements`));
export type StatementLine = { label: string; amount: number; minus?: boolean };
export type Statement = {
  month: string;
  title: string;
  range: string;
  finished: boolean;
  printed: string;
  in: StatementLine[];
  totalIn: number;
  back: StatementLine[];
  out: StatementLine[];
  leftOver: number;
  feesMissing: number;
};
export const getStatement = (month: string) => data<Statement>(api.get(`${F}/statements/${month}`));

function saveFile({ csv, filename }: { csv: string; filename: string }) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const downloadPayments = async (f: PayFilters) => saveFile(await data<{ csv: string; filename: string }>(api.get(`${F}/export`, { params: f })));
export const downloadStatement = async (month: string) => saveFile(await data<{ csv: string; filename: string }>(api.get(`${F}/statements/${month}/export`)));
