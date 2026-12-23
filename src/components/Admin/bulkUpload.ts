import { toast } from "react-toastify";

/*
  Shared by the five CSV upload boxes (24 December 2026).
  Each box used to say "Schools Uploaded Successfully" whatever happened. Now it shows what the
  server really did: how many rows were added, updated, already there, or failed.
*/

type Counts = { added: number; updated: number; skipped: number; failed: number };

/** Green when nothing failed, amber when some rows failed, red when every row failed. */
export function showUploadResult(reply: { message?: string; counts?: Counts } | undefined) {
  const c = reply?.counts;
  const text = reply?.message || "Upload finished. Open Bulk center to see the result.";
  const done = c ? c.added + c.updated + c.skipped : 0;
  if (!c || c.failed === 0) return toast.success(text, { autoClose: 8000 });
  return done > 0 ? toast.warning(text, { autoClose: 12000 }) : toast.error(text, { autoClose: 12000 });
}

/** The server's own words when it refuses a file, for example a course file on the school upload. */
export function showUploadError(error: unknown) {
  const e = error as { response?: { data?: { message?: string; error?: string } } };
  const text = e?.response?.data?.message || e?.response?.data?.error;
  toast.error(typeof text === "string" && text ? text : "Error uploading file", { autoClose: 12000 });
}

/** One CSV cell. A comma in a school's name used to push every later column one place to the right. */
const cell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
export const toCsv = (rows: unknown[][]) => rows.map((row) => row.map(cell).join(",")).join("\n");
