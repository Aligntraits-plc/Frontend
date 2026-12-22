import api from "../api/axios";

/* Automate with Claude (21 Dec 2026): the Automate page and the Review queue in Admin, Website. */

export type FeatureKey =
  | "dataCheck"
  | "keyDates"
  | "news"
  | "digest"
  | "unanswered"
  | "scholarships"
  | "allyChannels"
  | "parentWeekly"
  | "practiceCheck"
  | "allyTeam"
  | "allyReports";

export type AutomationFeature = {
  key: FeatureKey;
  label: string;
  cron: string;
  when: string;
  what: string;
  whenOff: string;
  drafts: boolean;
  /** Runs when something happens (a student's message), not on a schedule: no Run now. */
  event?: boolean;
  hasDefault: boolean;
  on: boolean;
  auto: boolean;
  month: { runs: number; cost: number; items: number; drafts: number; approved: number; answered?: number; handedOver?: number };
  lastRun: { at: string; status: "running" | "done" | "failed" | "stopped"; error: string | null; mode: "claude" | "default"; items?: number; note?: string | null } | null;
  waiting: number;
  /** Data check: this round's progress (22 Dec 2026). */
  round?: {
    window: { id: string; kind: "round" | "catchup"; round: number } | null;
    round: { id: string; number: number; checked: number; total: number; completedAt: string | null };
    changes: { found: number; approved: number; waiting: number };
    newCourses: { found: number; schools: number; waiting: number };
    newSchools: { found: number; waiting: number };
    rankings: { found: number; live: boolean };
    costThisRound: number;
    perRunNow: number;
    nextRunAt: string;
  };
  /** Ally on reports: the three switches and this month's counts. */
  parts?: { report: boolean; careers: boolean; courses: boolean };
  reports?: { month: { asked: number; fromRules: number; cost: number } };
};

export type Automation = {
  settings: {
    enabled: boolean;
    enabledBy: string | null;
    enabledAt: string | null;
    budgetUsd: number;
    creditAddedUsd: number;
    creditAddedAt: string | null;
    stoppedReason: "credit" | "budget" | "key" | null;
    stoppedAt: string | null;
  };
  hasKey: boolean;
  model: string;
  credit: { spentThisMonth: number; budget: number; creditLeft: number | null; creditAddedUsd: number; creditAddedAt: string | null; resetsOn: string };
  analytics: {
    runs: number;
    drafts: number;
    approved: number;
    rejected: number;
    waiting: number;
    oldestWaiting: string | null;
    parentEmails: number;
    approvalRate: number | null;
    costPerDraft: number | null;
  };
  features: AutomationFeature[];
};

export type Draft = {
  id: string;
  feature: FeatureKey;
  featureLabel: string;
  editable: string[];
  title: string;
  detail: string;
  payload: Record<string, any>;
  sourceUrl: string | null;
  sourceQuote: string | null;
  status: "pending" | "approved" | "auto" | "rejected" | "undone";
  decidedByName: string | null;
  decidedAt: string | null;
  createdAt: string;
};
export type DataKind = "change" | "newCourse" | "newSchool" | "ranking";
export type DraftList = {
  view: "pending" | "auto";
  drafts: Draft[];
  counts: Partial<Record<FeatureKey, number>>;
  /** Data check drafts waiting, by kind (22 Dec 2026). */
  kinds?: Partial<Record<DataKind, number>>;
  total: number;
  autoCount: number;
};

export const getAutomation = async (): Promise<Automation> => (await api.get("/admin/automation")).data.data;
export const saveAutomation = async (body: {
  enabled?: boolean;
  budgetUsd?: number;
  creditAddedUsd?: number;
  features?: Partial<Record<FeatureKey, { on?: boolean; auto?: boolean; parts?: Partial<Record<"report" | "careers" | "courses", boolean>> }>>;
}): Promise<Automation> => (await api.put("/admin/automation", body)).data.data;
export const runFeatureNow = async (key: FeatureKey): Promise<string> => (await api.post(`/admin/automation/run/${key}`)).data.message;

export const getDrafts = async (view: "pending" | "auto", feature?: FeatureKey, kind?: DataKind): Promise<DraftList> =>
  (await api.get("/admin/automation/drafts", { params: { view, ...(feature ? { feature } : {}), ...(kind ? { kind } : {}) } })).data.data;
export const approveDraft = async (id: string, edits?: Record<string, unknown>) => (await api.post(`/admin/automation/drafts/${id}/approve`, edits ? { edits } : {})).data;
export const rejectDraft = async (id: string) => (await api.post(`/admin/automation/drafts/${id}/reject`)).data;
export const undoDraft = async (id: string) => (await api.post(`/admin/automation/drafts/${id}/undo`)).data;

export const usd = (n: number) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;

/** The next time a simple "m h * * d" schedule runs, in West Africa Time (UTC+1). */
export function nextRun(cron: string, from = new Date()): Date | null {
  const [m, h, , , dow] = cron.split(" ");
  const minute = Number(m), hour = Number(h);
  if (!Number.isFinite(minute) || !Number.isFinite(hour)) return null;
  for (let i = 0; i < 8; i++) {
    const lagos = new Date(from.getTime() + 3600000);
    const d = new Date(Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), lagos.getUTCDate() + i, hour - 1, minute));
    const day = new Date(d.getTime() + 3600000).getUTCDay();
    if (dow !== "*" && Number(dow) !== day) continue;
    if (d > from) return d;
  }
  return null;
}
