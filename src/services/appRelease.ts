import { useSyncExternalStore } from "react";
import api from "../api/axios";

/* The Android app on the website (26 Dec 2026). Backend: src/routes/appReleaseRoutes.ts. */
export type LatestApp = { offered: boolean; hasApp: boolean; versionName?: string; build?: number; size?: number; minSdk?: number; notes?: string };
export type AppVersion = { id: string; versionName: string; build: number; size: number; notes: string; mustUpdate: boolean; downloads: number; by: string | null; createdAt: string; liveAt: string | null };
export type AdminApp = {
  bucket: boolean;
  offer: boolean;
  live: (AppVersion & { students: number; studentsOlder: number }) | null;
  waiting: AppVersion | null;
  older: AppVersion[];
};
export type AppCheck = {
  accepted: boolean;
  id?: string;
  versionName: string;
  build: number;
  size: number;
  packageName: string;
  liveBuild: number | null;
  liveName: string | null;
  keyProblem: "broken" | "test" | "other" | null;
  checks: { app: boolean; newer: boolean; key: boolean };
};

export const getLatestApp = async (): Promise<LatestApp> => (await api.get("/app/latest")).data.data;
export const appDownloadUrl = () => `${String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")}/app/download`;

export const getAdminApp = async (): Promise<AdminApp> => (await api.get("/admin/app")).data.data;
export const uploadApp = async (file: File, onProgress: (part: number) => void): Promise<AppCheck> =>
  (
    await api.post("/admin/app/upload", file, {
      headers: { "Content-Type": "application/octet-stream" },
      timeout: 0,
      onUploadProgress: (e) => onProgress(e.total ? e.loaded / e.total : 0),
    })
  ).data.data;
export const putAppLive = async (id: string, body: { notes: string; mustUpdate: boolean }): Promise<string> => (await api.post(`/admin/app/${id}/live`, body)).data.message;
export const cancelApp = async (id: string) => api.delete(`/admin/app/${id}`);
export const setAppOffer = async (on: boolean): Promise<string> => (await api.put("/admin/app/offer", { on })).data.message;

export const mb = (bytes = 0) => `${Math.max(1, Math.round(bytes / (1024 * 1024)))} MB`;

/* Android's names for the lowest version an app runs on. */
const ANDROID: Record<number, string> = { 21: "5", 22: "5.1", 23: "6", 24: "7", 25: "7.1", 26: "8", 27: "8.1", 28: "9", 29: "10", 30: "11", 31: "12", 32: "12", 33: "13", 34: "14", 35: "15", 36: "16" };
export const androidName = (sdk = 0) => (ANDROID[sdk] ? `Android ${ANDROID[sdk]} or newer` : "For Android");

/** iPhones and iPads: there is no app for them yet, so they are not asked. */
export const isApple = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/* The message right after a new student finishes signing up. The onboarding page leaves this note. */
const OFFER_KEY = "at.app.offer";
export const askAboutAppNext = () => {
  try {
    localStorage.setItem(OFFER_KEY, String(Date.now()));
  } catch {
    /* storage may be blocked */
  }
};
const offerNoted = () => {
  try {
    return Date.now() - Number(localStorage.getItem(OFFER_KEY) || 0) < 24 * 3600 * 1000;
  } catch {
    return false;
  }
};
/** True once, for a student who finished signing up in the last day. */
export const takeAppOffer = () => {
  const noted = offerNoted();
  try {
    localStorage.removeItem(OFFER_KEY);
  } catch {
    /* storage may be blocked */
  }
  return noted;
};

/* One message at a time: while the app message is coming or has shown, the dashboard's
   "Welcome to AlignTraits" message waits for the next visit. */
let offer: "coming" | "shown" | "none" | null = null;
const listeners = new Set<() => void>();
export const setAppOfferState = (to: "shown" | "none") => {
  offer = to;
  listeners.forEach((l) => l());
};
export const useAppOfferFirst = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      if (offer === null) offer = !isApple() && offerNoted() ? "coming" : "none";
      return offer !== "none";
    },
  );
