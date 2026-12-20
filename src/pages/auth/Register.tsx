import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";
import { SignUpCredentials } from "../../types/auth.types";
import { AiOutlineEye, AiOutlineEyeInvisible, } from "react-icons/ai";
import { FcGoogle, } from "react-icons/fc";
// import { FiMail, FiArrowLeft } from "react-icons/fi";
// import Done from '../../assets/Done 1.png';
import BeatLoader from "react-spinners/BeatLoader";
import { GOOGLE_AUTH_URL } from '../../constants/auth.constant'
import { removeToken, resendEmailCode, setToken, verifyEmailCode } from "../../services/auth.service";
import CodeBoxes from "../../components/CodeBoxes";
import { toast } from "react-toastify";
import PasswordChecker from '../../components/PasswordChecker'
import { rememberJoinParams } from "../../services/pendingJoin";
import AuthShell, { authButton, authGoogle, authInput, authLabel, authLead, authLink, authTitle, OrLine } from "../../components/auth/AuthShell";

type ApiError = { response?: { data?: { code?: string; message?: string; errors?: { message?: string }[] } } };

export default function Register() {
  // Remember an ambassador's or a school's link until the student is signed in.
  useEffect(() => {
    rememberJoinParams(window.location.search);
  }, []);
  const { register, isLoading, error } = useAuth();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState<SignUpCredentials>({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);

  const [counter, setCounter] = useState(119); // 1:59 = 119 seconds
  const [disabled, setDisabled] = useState(false);
  const [showPasswordRules, setShowPasswordRules] = useState(false)

  const [rules, setRules] = useState({
    length: false,
    lower: false,
    upper: false,
    number: false,
    special: false,
  })

  useEffect(() => {
    setRules({
      length: credentials.password.length >= 8,
      lower: /[a-z]/.test(credentials.password),
      upper: /[A-Z]/.test(credentials.password),
      number: /[0-9]/.test(credentials.password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(credentials.password),
    })
  }, [credentials.password])

  const validCount = [rules.lower, rules.upper, rules.number, rules.special].filter(Boolean).length


  // const openMail = ()=> {
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (disabled && counter > 0) {
      timer = setInterval(() => {
        setCounter((prev) => prev - 1);
      }, 1000);
    } else if (counter === 0) {
      setDisabled(false);
    }
    return () => clearInterval(timer);
  }, [counter, disabled]);

  const shortTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Email code (8 Dec 2026): the student types the 6 digit code from the email here.
  // A right code signs them in; the dashboard then opens the bio data form.
  const [params] = useSearchParams();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [verifying, setVerifying] = useState(false);

  // From Log in with an unverified email (/signup?verify=<email>): open this screen straight away.
  useEffect(() => {
    const pending = params.get("verify");
    if (pending) {
      setCredentials((c) => ({ ...c, email: pending }));
      setSuccess(true);
      setDisabled(true);
    }
  }, [params]);

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code)) return;
    setVerifying(true);
    setCodeError("");
    try {
      const token = await verifyEmailCode(credentials.email.trim(), code);
      setToken(token);
      // Through the dashboard, as after log in: it saves the student's details, claims any
      // referral link, then opens the bio data form for a new student (9 Dec 2026 fix).
      window.location.href = "/dashboard";
    } catch (err) {
      const data = (err as ApiError)?.response?.data;
      if (data?.code === "ALREADY_VERIFIED") {
        toast.info(data.message);
        navigate("/login");
        return;
      }
      setCodeError(data?.errors?.[0]?.message || data?.message || "We could not check the code. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setCodeError("");
    try {
      await resendEmailCode(credentials.email.trim());
      toast.success("We have sent a new code.");
      setCode("");
      setCounter(119);
      setDisabled(true);
    } catch (err) {
      const data = (err as ApiError)?.response?.data;
      setCodeError(data?.errors?.[0]?.message || data?.message || "We could not send a new code. Please try again.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(
        credentials.firstname,
        credentials.lastname,
        credentials.email,
        credentials.password
      );
      setSuccess(true); // Update success state
      setDisabled(true);
      // navigate("/dashboard"); // Redirect to dashboard
    } catch (err) {
      console.error("Registration failed:", err);
      setSuccess(false); // Ensure success state is reset
    }
  };

  const isFormValid = () => {
    return (
      credentials.email.trim() !== "" &&
      credentials.password.trim() !== "" &&
      agreed &&
      validCount >= 3 && rules.length
    );
  };

  useEffect(() => {
removeToken()
  }, [])


  const resendLine = (
    <p className="m-0 flex flex-wrap items-center justify-center gap-x-[2px] text-[14px] text-[#33669D]">
      Didn&apos;t get the code?
      <button
        type="button"
        disabled={disabled}
        onClick={handleResend}
        className={`px-1 py-3 bg-transparent text-[14px] font-semibold ${
          disabled ? "text-[#667085] cursor-not-allowed" : "text-[#004085] underline underline-offset-[3px] hover:text-[#002650]"
        }`}
      >
        {disabled ? `Resend OTP in ${shortTime(counter)}` : "Resend OTP"}
      </button>
    </p>
  );

  // Layout and words agreed 20 December 2026: the same split layout as the portal sign in pages.
  return (
    <AuthShell
      eyebrow="FREE TO START"
      headline="See where you can realistically get in"
      sub="Tell us your course, JAMB score and budget. We show the universities that fit, with your chances explained."
      points={["Free admission snapshot", "Affordability first: year one cost on every course", "Your data is never sold"]}
      foot="By AlignTraits, Lagos"
    >
      {success ? (
        <>
          <div className="flex flex-col gap-1.5">
            <h2 className={authTitle}>Verify your email address</h2>
            <p className={authLead}>
              A 6 digit code has been sent to <span className="font-semibold text-[#002650]">{credentials.email}</span>. Please enter the code below to verify your account.
            </p>
          </div>
          <CodeBoxes value={code} onChange={(c) => { setCode(c); setCodeError(""); }} invalid={!!codeError} disabled={verifying} />
          {codeError && (
            <p role="alert" className="m-0 text-[14px] text-[#B42318]">
              {codeError}
            </p>
          )}
          <button type="button" onClick={handleVerify} disabled={!/^\d{6}$/.test(code) || verifying} className={authButton}>
            {verifying ? <BeatLoader size={8} color="#ffffff" /> : "Verify"}
          </button>
          {resendLine}
        </>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <h2 className={authTitle}>Create your free account</h2>
            <p className={authLead}>Takes about two minutes. Then tell us your course, JAMB score and budget.</p>
          </div>
          <button type="button" onClick={() => (window.location.href = GOOGLE_AUTH_URL)} className={authGoogle}>
            <FcGoogle size={22} aria-hidden="true" /> Sign up with Google
          </button>
          <OrLine />
          {error && (
            <p role="alert" className="m-0 text-sm text-[#B42318]">
              {error}
            </p>
          )}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
            <label className={authLabel}>
              Email
              <input
                id="email"
                type="email"
                autoComplete="email"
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
                    autoComplete="new-password"
                    required
                    className={`${authInput} pr-12`}
                    placeholder="At least 8 characters"
                    value={credentials.password}
                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                    onFocus={() => setShowPasswordRules(true)}
                    onBlur={() => setShowPasswordRules(false)}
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
              {showPasswordRules ? (
                <PasswordChecker password={credentials.password} />
              ) : (
                <p className="m-0 text-[13px] leading-snug text-[#33669D]">8 or more characters with a capital letter, a number and a symbol.</p>
              )}
            </div>
            <label className="flex items-start gap-2.5 text-sm leading-normal cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={() => setAgreed(!agreed)} className="mt-0.5 h-5 w-5 flex-none rounded border-[#004085] accent-[#004085]" />
              <span>
                I agree to the{" "}
                <Link to="/terms-and-conditions" className="text-[#0071ED] underline">
                  Terms of Use
                </Link>{" "}
                and the{" "}
                <Link to="/privacy-policy" className="text-[#0071ED] underline">
                  Privacy Policy
                </Link>
              </span>
            </label>
            {/* Keep focus in the password box on press: otherwise the password rules close,
                the button jumps and the tap misses it (8 Dec 2026). */}
            <button type="submit" onMouseDown={(e) => e.preventDefault()} disabled={isLoading || !isFormValid()} className={authButton}>
              {isLoading ? <BeatLoader size={8} color="#ffffff" /> : "Create my account"}
            </button>
          </form>
          <p className="m-0 text-[15px] text-center">
            Already have an account?{" "}
            <Link to="/login" className={authLink}>
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
