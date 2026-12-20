import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import * as authService from '../../services/auth.service'
import resetIcon from "../../assets/imgTwo.svg"
import { AxiosError } from 'axios'
import BeatLoader from "react-spinners/BeatLoader";
import AuthShell, { authButton, authInput, authLabel, authLead, authLink, authTitle } from "../../components/auth/AuthShell";

interface ForgotPasswordProps {
  fromAdmin?: boolean
  /** Where "back to sign in" goes. */
  loginPath?: string
}

export default function ForgotPassword({fromAdmin = false, loginPath = "/login"}: ForgotPasswordProps) {
  const [params] = useSearchParams()
  // A locked sign in sends people here with their email filled in.
  const [email, setEmail] = useState(params.get('email') || '')
  const lockedOut = params.get('reason') === 'locked'
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const value = email.trim()
    if (!value) {
      setError("Enter the email you signed up with.")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("That email address does not look right. Check it and try again.")
      return
    }
    setIsLoading(true)

    try {
      fromAdmin ? await authService.adminForgotPasswordRequest(email) :
      await authService.forgotPasswordRequest(email);
      
      setSuccess(true);
    } catch (err: unknown) {
      const message = err instanceof AxiosError ? err.response?.data?.message : null;
      setError(typeof message === "string" && message ? message : "We could not send the link. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  // Layout and words agreed 20 December 2026: the same split layout as the portal sign in pages.
  return (
    <AuthShell
      eyebrow="ACCOUNT HELP"
      headline="Locked out? We will get you back in"
      sub="A reset link goes to your email. Your matches and saved courses stay safe."
      points={["The link only works once", "We never ask for your password by phone or WhatsApp"]}
      foot="For students, parents, counsellors and staff"
    >
      {success ? (
        <>
          <img src={resetIcon} alt="" className="h-28 w-auto self-start" />
          <div className="flex flex-col gap-1.5">
            <h2 className={authTitle}>Check your email</h2>
            <p className={authLead}>
              We've sent an email to <span className="font-semibold text-[#002650]">{email}</span> with a link to get back into your account.
            </p>
          </div>
          <p className="m-0 text-[13px] leading-normal text-[#33669D]">No email after a few minutes? Check spam and promotions, or ask your school counsellor for help.</p>
          <p className="m-0 text-[15px]">
            <Link to={loginPath} className={authLink}>
              Back to sign in
            </Link>
          </p>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <h2 className={authTitle}>Reset your password</h2>
            <p className={authLead}>Enter the email you signed up with. We will send a link to choose a new password. It works for 7 minutes.</p>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
            {lockedOut && (
              <p role="status" className="m-0 rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-[14px] text-[#93370D]">
                Too many wrong passwords. Sign in is paused for up to an hour. Set a new password below to sign in now.
              </p>
            )}
            <label className={authLabel}>
              Email
              <input
                id="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                placeholder="you@example.com"
                required
                className={authInput}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setError(null)}
              />
            </label>
            {error && (
              <p role="alert" className="m-0 text-sm text-[#B42318]">
                {error}
              </p>
            )}
            <button type="submit" disabled={isLoading} className={authButton}>
              {isLoading ? <BeatLoader size={8} color="#ffffff" /> : "Send me a link"}
            </button>
          </form>
          <p className="m-0 text-[15px] text-center">
            Remembered it?{" "}
            <Link to={loginPath} className={authLink}>
              Back to sign in
            </Link>
          </p>
          <p className="m-0 text-[13px] leading-normal text-center text-[#33669D]">No email after a few minutes? Check spam and promotions, or ask your school counsellor for help.</p>
        </>
      )}
    </AuthShell>
  );
} 