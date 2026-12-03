import { Navigate, useParams } from "react-router-dom";
import { rememberPartner } from "../services/pendingJoin";

/* aligntraits.com/p/<SLUG>: a referral partner's link. Remembers the partner (the first
   link a visitor uses wins) and opens the home page. The student is tied to the partner
   when they create their account; students never see this. Remembered during render
   because <Navigate> leaves straight away. */
export default function PartnerLink() {
  const { slug = "" } = useParams();
  rememberPartner(slug);
  return <Navigate to="/" replace />;
}
