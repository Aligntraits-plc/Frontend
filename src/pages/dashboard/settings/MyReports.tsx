import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FileText } from "lucide-react";
import { useAuth } from "../../../contexts/useAuth";
import { Loading, Section, SettingsPage } from "../../../components/profile-settings/parts";
import { PastReportList } from "../../../components/careerReport/PastReports";
import { usePastReports } from "../../../components/careerReport/usePastReports";

/* Profile and settings, My reports: every career report, newest first.
   Opening one shows it on the Career path page. */
export default function MyReports() {
  const { setPageDesc } = useAuth();
  const navigate = useNavigate();
  const { list, error } = usePastReports();
  useEffect(() => {
    setPageDesc({ title: "Profile and settings", desc: "" });
  }, [setPageDesc]);

  return (
    <SettingsPage icon={<FileText size={20} aria-hidden="true" />} title="My reports" sub="Every career report you have taken. You can retake the survey once every 7 days.">
      <Section title="Career reports">
        {error ? (
          <p className="m-0 text-sm text-[#B42318]">{error}</p>
        ) : !list ? (
          <Loading />
        ) : (
          <PastReportList list={list} onOpen={(r) => navigate(r.current ? "/dashboard/career-pathway" : `/dashboard/career-pathway?report=${encodeURIComponent(r.id)}`)} />
        )}
      </Section>
    </SettingsPage>
  );
}
