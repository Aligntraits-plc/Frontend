import api from "../api/axios";

/* System, super admins only (23 Dec 2026). Rules: backend src/services/systemHealth.ts. */

const data = async <T,>(p: Promise<{ data: { data: T } }>) => (await p).data.data;

export type SystemCheck = { key: string; label: string; state: "ok" | "bad" | "off"; text: string };
export type SystemProblem = { id: string; started: string; what: string; people: number | null; fixed: boolean };
export type SystemState = { checks: SystemCheck[]; problems: SystemProblem[]; alerts: boolean };

export const getSystem = () => data<SystemState>(api.get("/admin/system"));
export const setSystemAlerts = async (on: boolean) => (await api.put("/admin/system/alerts", { on })).data as { message: string; data: { alerts: boolean } };
export const getSystemNotice = () => data<{ title: string; text: string } | null>(api.get("/admin/system/notice"));
