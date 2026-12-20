import { useEffect, useState } from "react";
import { rememberJoinParams } from "../../services/pendingJoin";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";
import { LoginCredentials } from "../../types/auth.types";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { FcGoogle } from "react-icons/fc";
import BeatLoader from "react-spinners/BeatLoader";
import { GOOGLE_AUTH_URL } from "../../constants/auth.constant";
import { removeToken } from "../../services/auth.service";
import AuthShell, { authButton, authGoogle, authInput, authLabel, authLead, authLink, authTitle, OrLine } from "../../components/auth/AuthShell";

/* Student sign in (layout and words agreed 20 December 2026). */
export default function Login() {
  useEffect(() => {
    rememberJoinParams(window.location.search);
  }, []);
  const { login, isLoading, error } = useAuth();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState<LoginCredentials>({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const status = await login(credentials.email, credentials.password);
      if (status === 200) navigate("/dashboard");
      else if (status === 800) navigate("/onboarding-form");
      else console.error("Unexpected status:", status);
    } catch (err: any) {
      if (err?.response?.data?.code === "TOO_MANY_ATTEMPTS") {
        navigate(`/forgot-password?reason=locked&email=${encodeURIComponent(credentials.email.trim())}`);
        return;
      }
      // Email not verified yet: a new code was sent; open the code screen on the sign up page.
      if (err?.response?.data?.code === "EMAIL_NOT_VERIFIED") {
        navigate(`/signup?verify=${encodeURIComponent(credentials.email.trim())}`);
        return;
      }
      // Accounts made by the quiz, a check or a payment have no password yet.
      if (err?.response?.data?.code === "PASSWORD_NOT_SET") {
        navigate(`/setup-password?email=${encodeURIComponent(credentials.email.trim())}`);
        return;
      }
      console.error("Login failed:", err);
    }
  };

  const isFormValid = () => credentials.email.trim() !== "" && credentials.password.trim() !== "";

  useEffect(() => {
    removeToken();
  }, []);

  return (
    <AuthShell
      eyebrow="FOR STUDENTS"
      headline="Pick up where you left off"
      sub="Your chances, saved courses and practice exams are waiting."
      points={["Chances explained, never guaranteed", "Built for JAMB candidates and SS2 to SS3 students", "Share your report with your parents in one tap"]}
      foot="For students and school leavers in Nigeria"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className={authTitle}>Sign in</h2>
        <p className={authLead}>Welcome back. Your matches, saved courses and practice scores are where you left them.</p>
      </div>
      <button type="button" onClick={() => (window.location.href = GOOGLE_AUTH_URL)} className={authGoogle}>
        <FcGoogle size={22} aria-hidden="true" /> Continue with Google
      </button>
      <OrLine />
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
        <label className={authLabel}>
          Email
          <input
            id="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            className={authInput}
            placeholder="you@example.com"
            value={credentials.email}
            onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
          />
        </label>
        <div className="flex flex-col gap-1.5">
          <label className={authLabel}>
            Password
            <span className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                className={`${authInput} pr-12`}
                placeholder="Your password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#33669D]"
              >
                {showPassword ? <AiOutlineEyeInvisible size={20} /> : <AiOutlineEye size={20} />}
              </button>
            </span>
          </label>
          <Link to="/forgot-password" className="self-end text-sm font-semibold text-[#0071ED] no-underline hover:underline">
            Forgot password?
          </Link>
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm text-[#B42318]">
            {error}
          </p>
        )}
        <button type="submit" disabled={isLoading || !isFormValid()} className={authButton}>
          {isLoading ? <BeatLoader size={8} color="#FFFFFF" /> : "Sign in"}
        </button>
      </form>
      <p className="m-0 text-[15px] text-center">
        New to AlignTraits?{" "}
        <Link to="/signup" className={authLink}>
          Create a free account
        </Link>
      </p>
      <p className="m-0 pt-3.5 border-t border-[#EEF2F7] text-[13px] leading-relaxed text-center text-[#33669D]">
        Counsellor? <Link to="/school-portal/login" className="text-[#0071ED] underline">School portal</Link> · University staff?{" "}
        <Link to="/university/login" className="text-[#0071ED] underline">University portal</Link>
      </p>
    </AuthShell>
  );
}
