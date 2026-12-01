import { useEffect, useState } from "react";
import { getMyReports, type PastReport } from "../../services/careerReport";

/** The student's reports, newest first, for the Past reports pop-over and My reports. */
export function usePastReports() {
  const [list, setList] = useState<PastReport[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getMyReports()
      .then(setList)
      .catch(() => setError("We could not load your past reports."));
  }, []);
  return { list, error };
}
