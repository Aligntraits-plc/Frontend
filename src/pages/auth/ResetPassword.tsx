import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import resetIcon from "../../assets/resetRediret.svg"
import Header from '../../components/Header';

import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { useAuth } from "../../contexts/useAuth";
import { BeatLoader } from "react-spinners";
// import { verifyEmail } from "../../services/auth.service";
import PasswordChecker from "../../components/PasswordChecker"

interface ResetPasswordProps {
  title: string
}
  const ResetPassword = ({title}: ResetPasswordProps) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<boolean>(false);
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const {error, isLoading, verifyEmailToken, setError} = useAuth()
  const [token, setToken]  = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [showPasswordRules, setShowPasswordRules] = useState(false)

  const [passwordError, setPasswordError] = useState("")
  const [confirmPasswordError, setConfirmPasswordError] = useState("")

      const [rules, setRules] = useState({
      length: false,
      lower: false,
      upper: false,
      number: false,
      special: false,
    })
  
    useEffect(() => {
      setRules({
        length: password.length >= 8,
        lower: /[a-z]/.test(password),
        upper: /[A-Z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
      })
    }, [password])

    const validCount = [rules.lower, rules.upper, rules.number, rules.special].filter(Boolean).length

      const isFormValid = (): boolean => {
    return validCount >= 3 && rules.length && password === confirmPassword && password !== '' 
    && confirmPassword !== ''

  }

useEffect(()=> {
  const token  = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  if(!token || !email) {
    navigate('/login')
  } 
  setToken(token)
  setEmail(email)
    
}, [searchParams, navigate])

  function isValidPassword(password: string): boolean {
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?#&^])[A-Za-z\d@$!%*?#&^]{8,}$/;
    return passwordRegex.test(password);
  }

   

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidPassword(password)) {
      setPasswordError("Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.");
      return;
    }

    try {
      const response = await verifyEmailToken(
        token,
        email,
        password
      );
      if(response.status === 200) {
        setStatus(true)
        // Staff and counsellors go back to their own sign in page.
        const next = searchParams.get("next")
        const after = next === "/admin/login" || next === "/school-portal/login" ? next : '/login'
        setTimeout(() => navigate(after), 5000)
      }
    } catch(err) {
        console.log(err)
    }
  };


  const resetInput = () => {
    setError("")
    setConfirmPasswordError("")
    setPasswordError("")
  } 


  // bg-gradient-to-br from-[#F1F5FF] via-white to-[#FFF7E6]

  // bg-gradient-to-br from-[#F1F5FF] via-white to-[#FFF7E6]

  // bg-gradient-to-br from-blue-50 via-blue-25 to-amber-50

  // bg-gradient-to-br from-blue-50 to-gray-100

  // bg-gradient-to-br from-[#CCE0F5] via-[#e9eff7] to-white


   

  return (
<div className="relative min-h-screen w-full bg-gradient-to-br from-[#CCE0F5] via-[#e9eff7] to-white">
      <Header />
      {
        status ? (
          <div className='flex flex-col items-center p-[20px] md:p-[20px] p-[10px] gap-y-[20px] mt-10'>
            <div className=''>
              <img src={resetIcon} />
            </div>
            <p className='text-[#4C4E53] text-center max-w-[450px] px-4'>
              Your password has been reset successfully, <span className="text-[#004085]">you will be redirected in few seconds...</span>
            </p>
          </div>
        ) : (
          <div className="mx-auto mt-[40px] md:mt-[80px] w-full max-w-[600px] px-4 md:px-0">
            <div className="space-y-5 p-6 md:p-10 md:bg-white rounded-lg md:shadow-lg md:border-[#ccc] md:border-[1px]">
              <div className="mx-auto space-y-2 mb-10 md:mb-0">
                <h2 className="text-xl md:text-2xl text-[#101828] text-center md:text-left font-semibold">
                  {title}
                </h2>
              </div>
              <form
                onSubmit={(e) => handleSubmit(e)}
                className="space-y-8 flex flex-col"
              >
                {error && (
                  <div className="bg-red-50 text-red-500 p-3 rounded text-sm">{error}</div>
                )}
                {status && (
                  <div className="bg-green-50 text-green-500 p-3 rounded text-sm">
                    Password reset successful. Redirecting...
                  </div>
                )}
                <div>
                  <label htmlFor="password" className="block text-[14px] md:text-[16px] font-[600] text-[#101828]">
                    Enter New password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      className="mt-1 w-full h-12 px-4 py-3 border-[1px] border-[#ccc] rounded-xl bg-white shadow-md focus:outline-none text-sm md:text-base"
                      placeholder="Enter your new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => {
                        resetInput()
                        setShowPasswordRules(true)
                      }}
                      onBlur={() => setShowPasswordRules(false)}
                    />
                    {passwordError && <p className="mt-1 text-[#E33629] font-normal italic text-[10px]">{passwordError}</p>}
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#004085] "
                    >
                      {showPassword ? (
                        <AiOutlineEyeInvisible size={20} />
                      ) : (
                        <AiOutlineEye size={20} />
                      )}
                    </button>
                  </div>
                   { showPasswordRules && <PasswordChecker password={password} /> }
                </div>
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-[14px] md:text-[16px] font-[600] text-[#101828]"
                  >
                    Confirm new password
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      className="mt-1 w-full h-12 px-4 py-3 border-[1px] border-[#ccc] rounded-xl bg-white shadow-md focus:outline-none text-sm md:text-base"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      onFocus={() => {
                        resetInput()
                      }}
                    />
                    {confirmPasswordError && <p className="mt-1 text-[#E33629] font-normal italic text-[10px]">{confirmPasswordError}</p>}
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#004085] "
                    >
                      {showConfirmPassword ? (
                        <AiOutlineEyeInvisible size={20} />
                      ) : (
                        <AiOutlineEye size={20} />
                      )}
                    </button>
                  </div>
                
                </div>

                <button
                  type="submit"
                   disabled={isLoading || !isFormValid()}
                  className="w-full h-12 mx-auto py-2 px-4 bg-[#004085] hover:bg-blue-700 text-white rounded-xl disabled:opacity-50"
                >
                  {isLoading ? <BeatLoader /> : "Update Password"}
                </button>
              </form>
            </div>
          </div>
        )
      }
    </div>
  );
};

export default ResetPassword;
