import { useEffect, useState } from "react";
import { markFeedbackShown } from "../../../services/careerReport";

/*
  When to open the feedback pop-up (agreed 1 December 2026):
    - 45 seconds after the careers come into view on the report;
    - only while the report still wants feedback (the server stops after an answer or 3 visits);
    - at most once per visit. A visit is one browser session, kept in sessionStorage, so
      going to a career and back doesn't open it twice, but the next visit does.
  If the student taps a career first, the page unmounts and the timer is dropped; it starts
  again when they come back to the report in the same visit.
*/

const DELAY_MS = 45_000;
const sessionKey = (reportId: string) => `at-feedback-shown:${reportId}`;

const shownThisVisit = (reportId: string) => {
  try {
    return sessionStorage.getItem(sessionKey(reportId)) === "1";
  } catch {
    return false;
  }
};
const rememberShown = (reportId: string) => {
  try {
    sessionStorage.setItem(sessionKey(reportId), "1");
  } catch {
    /* private mode: the server's 3 visit limit still applies */
  }
};

/**
 * @param reportId  the current report, or null when the page shows something else
 * @param due       whether the server still wants feedback on this report
 * @param targetSelector  the element that must come into view to start the timer
 */
export function useFeedbackPrompt(reportId: string | null, due: boolean, targetSelector: string) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!reportId || !due || open || shownThisVisit(reportId)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      timer = setTimeout(() => {
        rememberShown(reportId);
        markFeedbackShown().catch(() => undefined); // counts this visit on the server
        setOpen(true);
      }, DELAY_MS);
    };
    const target = document.querySelector(targetSelector);
    if (!target || typeof IntersectionObserver === "undefined") {
      start();
      return () => clearTimeout(timer);
    }
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      start();
    });
    io.observe(target);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [reportId, due, open, targetSelector]);

  return { open, close: () => setOpen(false) };
}
