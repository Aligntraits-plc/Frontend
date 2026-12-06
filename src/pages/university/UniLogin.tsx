import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import LogoReversed from "../../assets/brand/aligntraits-logo-reversed.svg";
import { adminLogin, getAdminDetails, setToken } from "../../services/auth.service";
import { useAuth } from "../../contexts/useAuth";

/* The university portal's own sign in page, at /university/login (5 December 2026).
   It only lets partner university staff in. Anyone else gets the same "Incorrect email or
   password" message, so the page never says which accounts exist or where else to sign in. */
export default function UniLogin() {
  const navigate = useNavigate();
  const { token, setToken: setSessionToken } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signedInRole = (() => {
    try {
      return JSON.parse(localStorage.getItem("admin") || "null")?.role as string | undefined;
    } catch {
      return undefined;
    }
  })();
  if (token && signedInRole === "UNIVERSITY") return <Navigate to="/university" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      const res = await adminLogin(email.trim(), password);
      if (res.status !== 200 || !res.token) throw new Error("Incorrect email or password");
      const details = await getAdminDetails(res.token);
      if (details?.data?.role !== "UNIVERSITY") {
        setError("Incorrect email or password");
        return;
      }
      setToken(res.token);
      setSessionToken(res.token);
      localStorage.setItem("admin", JSON.stringify(details.data));
      navigate("/university", { replace: true });
    } catch (err) {
      const data = (err as { response?: { data?: { code?: string; errors?: { message?: string }[] } } })?.response?.data;
      if (data?.code === "TOO_MANY_ATTEMPTS") {
        navigate(`/university/forgot-password?reason=locked&email=${encodeURIComponent(email.trim())}`);
        return;
      }
      setError(data?.errors?.[0]?.message || "Incorrect email or password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-wrap bg-white text-[#002650] font-[Inter,sans-serif]">
      <aside className="flex-[1_1_480px] bg-[#004085] text-white px-6 py-10 md:p-14 flex flex-col justify-between gap-10">
        <img src={LogoReversed} alt="AlignTraits" className="h-7 w-auto self-start" />
        <div className="flex flex-col gap-4 max-w-[460px]">
          <p className="m-0 text-sm font-semibold text-[#F6C648]">UNIVERSITY PORTAL</p>
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-3xl md:text-[40px] leading-tight font-bold">
            Reach the students who fit your courses
          </h1>
          <p className="m-0 text-[17px] leading-relaxed text-[#CCD9E7]">
            List your courses, see the students they were recommended to and reply to the students who apply with Easy apply.
          </p>
        </div>
        <p className="m-0 text-[13px] text-[#99B3CE]">For admissions teams at AlignTraits partner universities</p>
      </aside>
      <main className="flex-[1_1_480px] flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} noValidate className="w-full max-w-[400px] flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[28px] font-bold">Sign in to your university portal</h2>
            <p className="m-0 text-[15px] text-[#33669D]">Use the email your invitation was sent to.</p>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@youruniversity.edu.ng"
              className="h-[50px] border border-[#DBE4EE] rounded-[10px] px-3.5 text-[15px] font-normal outline-none focus:border-[#004085]"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Password
            <span className="relative">
              <input
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-[50px] border border-[#DBE4EE] rounded-[10px] pl-3.5 pr-12 text-[15px] font-normal outline-none focus:border-[#004085]"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#33669D]"
              >
                {show ? <AiOutlineEyeInvisible size={20} /> : <AiOutlineEye size={20} />}
              </button>
            </span>
          </label>
          {error ? (
            <p role="alert" className="m-0 text-sm text-[#C23B3B]">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => navigate("/university/forgot-password")}
            className="self-end text-sm font-semibold text-[#0071ED] hover:underline"
          >
            Forgot password?
          </button>
          <button
            type="submit"
            disabled={busy}
            className="h-[52px] rounded-xl bg-[#004085] text-white text-base font-bold disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </main>
    </div>
  );
}
