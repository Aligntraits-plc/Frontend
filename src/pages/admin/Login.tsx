import React, { useState } from "react";
// import AdminAuth from "../../assets/admin/adminAuth.png";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { LoginCredentials, AuthResponse } from "../../types/auth.types";
import { adminLogin, setToken, getAdminDetails } from "../../services/auth.service";
import BeatLoader from "react-spinners/BeatLoader";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";
import AuthShell, { authButton, authInput, authLabel, authLead, authTitle } from "../../components/auth/AuthShell";
import { toast } from "react-toastify";


export default function Login() {
  const navigate = useNavigate();
  const [credentials, setCredentials] = React.useState<LoginCredentials>({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = React.useState(false);
  // const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const [adminError, setAdminError] = useState("")
  const [passwordError, setPasswordError] = useState("")
const { token, setToken: setSessionToken } = useAuth()
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      const response = (await adminLogin(
        credentials.email,
        credentials.password
      )) as AuthResponse;

      if (response.status !== null && response.status === 200) {
        try {
          const admin =  await getAdminDetails(response.token)

          // Counsellors sign in on the school portal's own page, not here.
          if (admin && (admin.data?.role === "COUNSELLOR" || admin.data?.role === "UNIVERSITY")) {
            setPasswordError("Incorrect email or password")
            return
          }
          if (admin) {
            setToken(response.token);
            // Also tell the app it is signed in now, so the panel opens without a page refresh.
            setSessionToken(response.token);
            localStorage.setItem('admin', JSON.stringify(admin.data))
            // School counsellors use the school portal; everyone else the admin panel.
            const role = admin.data?.role
            navigate(role === "CONTENT_MANAGER" || role === "ANALYST" ? "/admin/schools" : "/admin")
          }
        } catch (e:any) {
          toast.error(e.message)
          setAdminError(e.message)
          console.log("e: ", e.message)
        }
  
      }
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.errors) {
        // const errors = err.response.data.errors;

        // console.log("test error: ", err)

        if (err.response.data.code === "TOO_MANY_ATTEMPTS") {
          navigate(`/admin/forgot-password?reason=locked&email=${encodeURIComponent(String(credentials.email || "").trim())}`)
          return
        }
        // One message for a wrong email or password, so the page never says who has an account.
        setPasswordError(err.response.data.errors?.[0]?.message || "Incorrect email or password")

        // errors.forEach((error: { message: string }) => {
        //   if (error.message) {
        //     setError(error.message);
        //   }
        // });
      }

      // if (
      //   err.response &&
      //   err.response.data.message &&
      //   !err.response.data.errors
      // ) {
      //   setError(err.response.data.message);
      // }

      setTimeout(() => {
        setAdminError("")
        setPasswordError("")
      }, 3000);
    } finally {
      setIsLoading(false);
      
    }
  };

  const isFormValid = () => {
    return (
      credentials.email.trim() !== "" && credentials.password.trim() !== ""
    );
  };

  // Show the sign-in form unless an admin panel account is already signed in. A counsellor's
  // session stays on this page rather than being sent to the school portal.
  const signedInRole = (() => {
    try {
      return JSON.parse(localStorage.getItem("admin") || "null")?.role as string | undefined;
    } catch {
      return undefined;
    }
  })();

  if (token == undefined || signedInRole === "COUNSELLOR" || signedInRole === "UNIVERSITY") {
    // Layout and words agreed 20 December 2026: the same split layout as the portal sign in pages.
    return (
      <AuthShell
        eyebrow="ALIGNTRAITS TEAM"
        headline="Keep the data families rely on accurate"
        sub="Schools, courses, requirements and partners. Access is restricted to authorised staff."
        points={["Confidential: student data stays inside the admin panel", "Changes are recorded and traceable"]}
        foot="Restricted area"
      >
        <div className="flex flex-col gap-1.5">
          <h2 className={authTitle}>Team sign in</h2>
          <p className={authLead}>For AlignTraits staff only. Every change is recorded with your name.</p>
        </div>
        <form className="flex flex-col gap-[18px]" onSubmit={(e) => handleSubmit(e)} noValidate>
          <label className={authLabel}>
            Work email
            <input
              id="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              required
              aria-invalid={adminError ? true : undefined}
              className={`${authInput} ${adminError ? "border-[#FDA29B]" : ""}`}
              placeholder="name@aligntraits.com"
              value={credentials.email}
              onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
            />
          </label>
          {adminError && (
            <p role="alert" className="m-0 -mt-2 text-sm text-[#B42318]">
              {adminError}
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <label className={authLabel}>
              Password
              <span className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  aria-invalid={passwordError ? true : undefined}
                  className={`${authInput} pr-12 ${passwordError ? "border-[#FDA29B]" : ""}`}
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
            {passwordError && (
              <p role="alert" className="m-0 text-sm text-[#B42318]">
                {passwordError}
              </p>
            )}
            <Link to="/admin/forgot-password" className="self-end text-sm font-semibold text-[#0071ED] no-underline hover:underline">
              Forgot password?
            </Link>
          </div>
          <button type="submit" disabled={isLoading || !isFormValid()} className={authButton}>
            {isLoading ? <BeatLoader size={8} color="#ffffff" /> : "Sign in"}
          </button>
        </form>
        <p className="m-0 text-[13px] leading-normal text-center text-[#33669D]">
          Not staff?{" "}
          <Link to="/login" className="text-[#0071ED] underline">
            Student sign in
          </Link>
        </p>
      </AuthShell>
    );
  } else {
    return <Navigate to="/admin" />;
  }
}
