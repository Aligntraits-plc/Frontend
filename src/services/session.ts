/*
  Is this person really signed out, or could we just not reach AlignTraits? (23 Dec 2026)

  The dashboard used to sign students out whenever their account could not be loaded, also when the
  phone lost its connection or the server was restarting. Now only the server's clear answers that
  the sign in is over count: no token (401), a token it does not accept (400 "Invalid token") or an
  account that no longer exists (404 "User not found").
*/
const textOf = (data: unknown) => (typeof data === "string" ? data : typeof (data as any)?.message === "string" ? (data as any).message : "");

export function isSignedOut(err: unknown): boolean {
  const r = (err as any)?.response;
  if (!r) return false;
  const said = textOf(r.data);
  return r.status === 401 || (r.status === 400 && /invalid token/i.test(said)) || (r.status === 404 && /user not found/i.test(said));
}

export type Trouble = "offline" | "server";
/** No answer at all means the connection; any other answer means something is wrong on our side. */
export const troubleOf = (err: unknown): Trouble => ((err as any)?.response ? "server" : "offline");

/** For staff areas: the server knows this person and says no, or the sign in is over. */
export const isRefused = (err: unknown) => isSignedOut(err) || (err as any)?.response?.status === 403;
