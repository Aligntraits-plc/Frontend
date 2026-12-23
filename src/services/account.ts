import { useEffect, useState } from "react";
import api from "../api/axios";

/* Deleting an account, and Team activity (22 Dec 2026). */

export type PendingDeletion = {
  requestedAt: string;
  scheduledFor: string;
  /** "Friday 25 December at 6:11 a.m." */
  when: string;
  /** "25 Dec" */
  day: string;
  requestedBy: "student" | "admin";
} | null;

const data = async <T,>(p: Promise<{ data: { data: T } }>) => (await p).data.data;

/* ----------------------------- the student ----------------------------- */

// One shared value, so the banner on every page and the Settings card agree.
let current: PendingDeletion = null;
let loaded = false;
const listeners = new Set<(p: PendingDeletion) => void>();
const publish = (p: PendingDeletion) => {
  current = p;
  loaded = true;
  listeners.forEach((l) => l(p));
};

export async function loadMyDeletion() {
  try {
    const r = await data<{ pending: PendingDeletion }>(api.get("/account/deletion"));
    publish(r.pending);
  } catch {
    /* the banner is a nicety: no error on the page */
  }
  return current;
}

export async function requestDeletion(secret: string) {
  const r = await api.post("/account/deletion", { password: secret, confirm: secret });
  publish(r.data.data.pending);
  return r.data as { message: string; data: { pending: PendingDeletion } };
}

export async function keepMyAccount() {
  const r = await api.delete("/account/deletion");
  publish(null);
  return r.data as { message: string };
}

/** The pending deletion, if any. Loads once per page load. */
export function useMyDeletion() {
  const [p, setP] = useState<PendingDeletion>(current);
  useEffect(() => {
    listeners.add(setP);
    if (!loaded) loadMyDeletion();
    else setP(current);
    return () => {
      listeners.delete(setP);
    };
  }, []);
  return p;
}

/* ----------------------------- admins ----------------------------- */

export type StudentAccount = {
  id: string;
  joined: string;
  plan: string | null;
  planLabel: string | null;
  planUntil: string | null;
  payments: number;
  school: string | null;
  deletion: PendingDeletion;
  alsoStaff: boolean;
  onTeam: boolean;
  canDelete: boolean;
  canCancel: boolean;
};

export const DELETE_REASONS = ["Asked by the student", "Asked by a parent", "Duplicate account", "Test account", "Broke the Community rules", "Other"];

export const getStudentAccount = (id: string) => data<StudentAccount>(api.get(`/admin/students/${id}/account`));
export const cancelStudentDeletion = (id: string) => api.post(`/admin/students/${id}/deletion/cancel`).then((r) => r.data as { message: string });
/** Takes down a photo that breaks the Community rules (23 Dec 2026). */
export const removeStudentPhoto = (id: string) => api.delete(`/admin/students/${id}/photo`).then((r) => r.data as { message: string });
export const deleteStudentNow = (id: string, reason: string, email: string) =>
  api.post(`/admin/students/${id}/delete`, { reason, email }).then((r) => r.data as { message: string });

/* ----------------------------- Team activity ----------------------------- */

export type ActivityEntry = {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  roleLabel: string;
  area: string;
  summary: string;
  link: string | null;
  createdAt: string;
};
export type ActivityPerson = {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  role: string;
  roleLabel: string;
  alsoStudent: boolean;
  lastActive: string | null;
  week: number;
};
export type ActivityFilters = { person?: string; area?: string; when?: string; search?: string };

export const ACTIVITY_AREAS = ["Students", "Courses", "Review queue", "Community", "Team", "Automate", "Sign in", "Partners", "Content", "Website", "Requests", "Finance"];
export const ACTIVITY_WHEN = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 3 months" },
  { value: "12m", label: "Last 12 months" },
];

const clean = (f: ActivityFilters) => Object.fromEntries(Object.entries(f).filter(([, v]) => v && v !== "all"));

export const listActivity = (f: ActivityFilters, before?: string | null) =>
  data<{ entries: ActivityEntry[]; more: boolean; next: string | null }>(api.get("/admin/team/activity", { params: { ...clean(f), ...(before ? { before } : {}) } }));
export const activityPeople = () => data<ActivityPerson[]>(api.get("/admin/team/activity/people"));

export async function downloadActivityCsv(f: ActivityFilters) {
  const r = await api.get("/admin/team/activity.csv", { params: clean(f), responseType: "blob" });
  const url = URL.createObjectURL(r.data as Blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `team-activity-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** "5 min ago", "1 hour ago", "yesterday", "3 days ago". */
export function agoText(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "not yet";
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 90) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "yesterday";
  if (d < 31) return `${d} days ago`;
  const at = new Date(iso);
  return `${at.getDate()} ${at.toLocaleDateString("en-US", { month: "short" })} ${at.getFullYear()}`;
}
