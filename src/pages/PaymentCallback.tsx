import { useEffect } from "react"
import Header from "../components/Header";
import { toast } from "react-toastify";
import { Link, useLocation, useNavigate } from "react-router-dom";
import resetIcon from "../assets/resetRediret.svg"
import { getToken } from "../services/auth.service";
import StatusCard, { mainButton, otherButton, Said } from "../components/StatusCard";
import { paymentReference, usePaymentCheck } from "../hooks/usePaymentCheck";

const readJSON = (key: string) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

// Paystack sends people back here after paying.
// Our server asks Paystack what happened (23 Dec 2026): paid, still waiting (a bank transfer can
// take a while) or not paid. The page used to say "Payment successful" every time.
// The paid check only runs for a logged in student (the server checks the plan
// on the logged in account), so this page sends each person to the right next
// step. The dashboard then finishes the check that was waiting.
const PaymentCallback = () => {
  const navigate = useNavigate()
  const { search } = useLocation()
  const reference = paymentReference(search)
  const state = usePaymentCheck(reference)
  const done = state === "paid" || state === "unknown" // unknown: an older kind of payment, as before

  const pending = readJSON("eligibilityPayload")
  const account = readJSON("userData") // { ok: true } when the email already had an account
  const email: string = typeof pending?.email === "string" ? pending.email.trim() : ""
  let next = "/login"
  let message = "Payment received. Please log in to see your results."
  if (getToken()) {
    next = "/dashboard"
    message = "Payment received. Preparing your results…"
  } else if (email && !account?.ok) {
    // A new account with no password yet: set one with the emailed code.
    next = `/setup-password?email=${encodeURIComponent(email)}`
    message = "Payment received. Set a password to see your results."
  }

  useEffect(() => {
    if (!done) return
    toast.success(message)
    const timer = setTimeout(() => navigate(next, { replace: true }), 2500)
    return () => clearTimeout(timer)
    // Once, when the payment is confirmed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, navigate])

  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-[#CCE0F5] via-[#e9eff7] to-white">
      <Header />
      {done ? (
        <div className='flex flex-col items-center p-[20px] md:p-[20px] p-[10px] gap-y-[20px] mt-10'>
          <div className=''>
            <img src={resetIcon} alt="" />
          </div>
          <p className='text-[#4C4E53] text-center max-w-[450px] px-4'>
            Payment successful, <span className="text-[#004085]">you will be redirected in a few seconds...</span>
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center px-5 py-10" style={{ fontFamily: "Inter, sans-serif" }}>
          {state === "waiting" ? (
            <StatusCard icon="waiting" title="Confirming your payment">
              <Said>This usually takes less than a minute. A bank transfer can take a little longer.</Said>
              <Said>You can leave this page. Your plan switches on by itself.</Said>
              <Link to={next} className={otherButton}>
                Go to my dashboard
              </Link>
            </StatusCard>
          ) : (
            <StatusCard icon="failed" title="Your payment did not go through">
              <Said>Your plan has not started. You can try again with a card or bank transfer.</Said>
              <Link to="/select-payment" className={mainButton} style={{ color: "#FFFFFF" }}>
                Try again
              </Link>
              <Link to={next} className={otherButton}>
                Go to my dashboard
              </Link>
              <p className="m-0 break-words text-[13px] leading-[1.55] text-[#667085] [overflow-wrap:anywhere]">
                Did money leave your account? Email{" "}
                <a href="mailto:support@aligntraits.com" className="font-bold text-[#002650]">
                  support@aligntraits.com
                </a>{" "}
                with this reference: {reference}
              </p>
            </StatusCard>
          )}
        </div>
      )}
    </div>
  )
}

export default PaymentCallback
