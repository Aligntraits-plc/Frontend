import { useEffect, useState } from "react";
import { getMyPartner } from "../../services/growth";

/* Whether the signed-in account is a referral partner (shows the Referral tab), checked
   once per page load. */
let cached: boolean | null = null;
let pending: Promise<boolean> | null = null;

export function useIsPartner() {
  const [value, setValue] = useState<boolean>(cached ?? false);
  useEffect(() => {
    if (cached !== null) return;
    pending ||= getMyPartner()
      .then(() => true)
      .catch(() => false)
      .then((v) => (cached = v));
    pending.then(setValue);
  }, []);
  return value;
}
