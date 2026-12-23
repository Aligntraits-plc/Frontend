import { useEffect, useState } from "react";
import api from "../api/axios";

/*
  What really happened to a payment (23 Dec 2026). Paystack adds the reference to the address it
  sends people back to; our server asks Paystack and switches the plan on when it was paid.

    paid      the plan is on
    waiting   not confirmed yet, or we could not ask. Checked again until it is
    failed    not paid
    unknown   not one of our plan payments (an old link, or no reference)
*/
export type PaymentState = "paid" | "waiting" | "failed" | "unknown";

export const paymentReference = (search: string) => {
  const q = new URLSearchParams(search);
  return q.get("reference") || q.get("trxref") || "";
};

export function usePaymentCheck(reference: string): PaymentState {
  const [state, setState] = useState<PaymentState>(reference.startsWith("acc_") ? "waiting" : "unknown");
  useEffect(() => {
    if (!reference.startsWith("acc_")) {
      setState("unknown");
      return;
    }
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;
    const look = async () => {
      let next: PaymentState = "waiting";
      try {
        const r = await api.post("/monthly/payment/check", { reference });
        next = r.data?.data?.state === "paid" ? "paid" : r.data?.data?.state === "failed" ? "failed" : "waiting";
      } catch (e: any) {
        if (e?.response?.status === 404) next = "unknown";
      }
      if (!alive) return;
      setState(next);
      if (next !== "waiting") return;
      tries += 1;
      // Every 4 seconds for 2 minutes, then every 15 seconds for as long as the page is open.
      timer = setTimeout(look, tries < 30 ? 4000 : 15000);
    };
    look();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [reference]);
  return state;
}
