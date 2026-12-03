import { claimReferral } from "./roles";
import { claimPartner } from "./growth";

/* Links from ambassadors (?ref=CODE) and schools (?school=ID) are remembered on the
   sign-up and login pages, then used once the student is signed in. */
const REF = "at_ref";
const SCHOOL = "at_join_school";
const PARTNER = "at_partner"; // referral partner link (aligntraits.com/p/SLUG)

export function rememberJoinParams(search: string) {
  try {
    const p = new URLSearchParams(search);
    const ref = (p.get("ref") || "").trim().toUpperCase();
    const school = (p.get("school") || "").trim();
    if (/^[A-Z0-9]{6,12}$/.test(ref)) localStorage.setItem(REF, ref);
    if (/^[0-9a-f-]{36}$/i.test(school)) localStorage.setItem(SCHOOL, school);
  } catch {
    /* storage can be unavailable */
  }
}

/** Credits the ambassador who referred this new account (once). */
export async function claimPendingReferral() {
  let code: string | null = null;
  try {
    code = localStorage.getItem(REF);
  } catch {
    return;
  }
  if (!code) return;
  try {
    await claimReferral(code);
  } catch {
    /* not important enough to bother the student */
  } finally {
    try {
      localStorage.removeItem(REF);
    } catch {
      /* ignore */
    }
  }
}

export const pendingSchoolId = () => {
  try {
    return localStorage.getItem(SCHOOL);
  } catch {
    return null;
  }
};

/* Referral partners. The first partner link a visitor opens wins: a later link never
   replaces it. Claimed once the new account is signed in; the backend only credits accounts
   made in the last 14 days and never changes a student's partner. */
export function rememberPartner(slug: string) {
  const clean = (slug || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(clean)) return;
  try {
    if (!localStorage.getItem(PARTNER)) localStorage.setItem(PARTNER, clean);
  } catch {
    /* storage can be unavailable */
  }
}

export async function claimPendingPartner() {
  let slug: string | null = null;
  try {
    slug = localStorage.getItem(PARTNER);
  } catch {
    return;
  }
  if (!slug) return;
  try {
    await claimPartner(slug);
    localStorage.removeItem(PARTNER);
  } catch {
    /* tried again on the next visit */
  }
}
