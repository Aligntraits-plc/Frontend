/* "Check my courses with 285" from a practice exam result: the score is kept for this
   browser tab only, and the Courses screen uses it until the student switches back. */
export const PRACTICE_SCORE_KEY = "at_practice_score";

export function readPracticeScore(): number | null {
  try {
    const v = Number(sessionStorage.getItem(PRACTICE_SCORE_KEY));
    return Number.isFinite(v) && v > 0 && v <= 400 ? Math.round(v) : null;
  } catch {
    return null;
  }
}

export function clearPracticeScore() {
  try {
    sessionStorage.removeItem(PRACTICE_SCORE_KEY);
  } catch {
    /* ignore */
  }
}
