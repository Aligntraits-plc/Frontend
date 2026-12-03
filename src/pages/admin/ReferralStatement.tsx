import { Link, useParams } from "react-router-dom";
import { Page } from "../../components/Admin/kit";
import PartnerStatement from "../../components/referral/PartnerStatement";

/* Admin: a referral partner's monthly payout statement (PDF and CSV). */
export default function ReferralStatement() {
  const { id = "" } = useParams();
  return (
    <Page>
      <Link to={`/admin/referral-partners/${id}`} className="text-[14px] font-semibold text-[#0071ED] print:hidden">
        Back to the partner
      </Link>
      <PartnerStatement partnerId={id} />
    </Page>
  );
}
