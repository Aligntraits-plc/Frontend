import api from "../api/axios";

/* Website switches (20 Dec 2026). Today: the Finances section of the public website. */
export type SiteSettings = { financesEnabled: boolean };
export type SiteSettingsAdmin = {
  settings: SiteSettings;
  changes: Record<keyof SiteSettings, { by: string | null; at: string } | null>;
};

export const getSiteSettings = async (): Promise<SiteSettings> => (await api.get("/site-settings")).data.data;
export const adminGetSiteSettings = async (): Promise<SiteSettingsAdmin> => (await api.get("/admin/site-settings")).data.data;
export const adminSetSiteSettings = async (body: Partial<SiteSettings>): Promise<SiteSettingsAdmin> =>
  (await api.put("/admin/site-settings", body)).data.data;
