import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Apple, Globe2, Lock, Mail, UserCircle2, X } from "lucide-react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../firebaseConfig";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthModal({ theme = "light", onClose, onAuthSuccess }) {
  const isDark = theme === "dark";
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");
  const [isSuccessMessage, setIsSuccessMessage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setError("");
    setIsSuccessMessage(false);
    setEmail("");
    setOtp("");
    setGeneratedOtp("");
    setOtpSent(false);
  };

  const handleOtpDigitChange = (index, value) => {
    if (!/^[0-9]?$/.test(value)) return;
    const digits = otp.split("").slice(0, 6);
    digits[index] = value;
    setOtp(digits.join(""));
  };

  const otpDigits = Array.from({ length: 6 }, (_, index) => otp[index] || "");

  const signInWithGoogle = async () => {
    setError("");
    const signedUp = !isLogin;

    if (isFirebaseConfigured) {
      const provider = new GoogleAuthProvider();
      try {
        await signInWithPopup(auth, provider);
        onAuthSuccess(signedUp);
        return;
      } catch (err) {
        setError(err?.message || "Google sign-in failed.");
        return;
      }
    }

    if (auth.setCurrentUser) {
      const mockUser = {
        uid: `mock-google-${Date.now()}`,
        email: "google-user@example.com",
        displayName: "Google User",
      };
      auth.setCurrentUser(mockUser);
      const userProfile = {
        name: mockUser.displayName,
        email: mockUser.email,
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem("userProfile", JSON.stringify(userProfile));
      onAuthSuccess(signedUp);
      return;
    }

    setError("Google sign-in is unavailable.");
  };

  const sendOtp = () => {
    setError("");
    setIsSuccessMessage(false);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpSent(true);
    setIsSuccessMessage(true);
    setError(`OTP sent to ${trimmedEmail}. (Mock code: ${code})`);
  };

  const completeAuth = () => {
    const trimmedEmail = email.trim().toLowerCase();
    const userProfile = {
      email: trimmedEmail,
      createdAt: new Date().toISOString(),
      otpVerified: true,
    };

    if (auth.setCurrentUser) {
      auth.setCurrentUser({
        uid: `mock-${Date.now()}`,
        email: trimmedEmail,
      });
    }

    localStorage.setItem("userProfile", JSON.stringify(userProfile));
    onAuthSuccess(!isLogin);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSuccessMessage(false);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!otpSent) {
      setError("Please request an OTP before continuing.");
      return;
    }

    if (!otp.trim()) {
      setError("Please enter the OTP.");
      return;
    }

    if (otp.trim() !== generatedOtp) {
      setError("The OTP does not match. Please try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      completeAuth();
      if (!isLogin) {
        setIsSuccessMessage(true);
        setError("Account created successfully.");
      }
    } catch (authError) {
      setError(authError?.message || "Authentication failed.");
      setIsSuccessMessage(false);
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(false);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/70 px-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ type: "spring", stiffness: 140, damping: 18 }}
          className={`w-full max-w-sm rounded-[32px] border p-5 shadow-2xl backdrop-blur-xl ${isDark ? "border-slate-700 bg-slate-950 text-slate-100" : "border border-slate-200 bg-white text-slate-800"}`}
        >
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-cyan-700">Secure Access</p>
              <h2 className="text-2xl font-black text-slate-900">
                {isLogin ? "Welcome Back" : "Create Account"}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-200 transition hover:bg-white/10"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className={`mb-5 grid grid-cols-2 gap-2 rounded-3xl border p-1 ${isDark ? "border-slate-700 bg-slate-900" : "border border-slate-200 bg-slate-100"}`}>
            <button
              onClick={() => {
                setIsLogin(true);
                resetForm();
              }}
              className={`rounded-2xl py-2 text-sm font-semibold transition ${isLogin ? "bg-cyan-600 text-white shadow" : "text-slate-600 hover:bg-white"}`} 
            >
              Login
            </button>
            <button
              onClick={() => {
                setIsLogin(false);
                resetForm();
              }}
              className={`rounded-2xl py-2 text-sm font-semibold transition ${!isLogin ? "bg-cyan-600 text-white shadow" : "text-slate-600 hover:bg-white"}`} 
            >
              Sign-up
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                <Mail className="h-3.5 w-3.5 text-cyan-500" />
                Email Address
              </span>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full rounded-2xl border px-3 py-3 pr-28 text-sm outline-none transition ${isDark ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:bg-slate-950" : "border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-cyan-400"}`}
                  placeholder="you@example.com"
                />
                <button
                  type="button"
                  onClick={sendOtp}
                  className={`absolute right-1 top-1/2 -translate-y-1/2 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-wide shadow-sm transition ${isDark ? "bg-slate-800 text-slate-100 hover:bg-slate-700" : "bg-slate-900 text-white hover:bg-slate-800"}`}
                >
                  Send OTP
                </button>
              </div>
            </label>

            <label className="block">
              <span className={`mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                <Lock className="h-3.5 w-3.5 text-cyan-500" />
                Enter OTP
              </span>
              <div className="grid gap-3">
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                      className={`h-11 w-full rounded-2xl border text-center text-lg font-semibold outline-none transition ${isDark ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:bg-slate-950" : "border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-cyan-400"}`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{otpSent ? "OTP sent to your email" : "Request OTP to continue"}</span>
                  <button
                    type="button"
                    onClick={sendOtp}
                    className="text-[11px] font-semibold text-cyan-600 transition hover:text-cyan-500"
                  >
                    {otpSent ? "Resend OTP" : "Send OTP"}
                  </button>
                </div>
              </div>
            </label>

            {error && (
              <p className={`rounded-lg px-3 py-2 text-sm ${isSuccessMessage ? "border border-emerald-400/30 bg-emerald-500/10 text-emerald-900" : isDark ? "border border-red-500/30 bg-red-500/10 text-red-100" : "border border-red-400/30 bg-red-500/10 text-red-900"}`}>
                {error}
              </p>
            )}

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50"
                >
                  <Globe2 className="h-4 w-4 text-slate-600" />
                  Google
                </button>

                <button
                  type="button"
                  onClick={() => alert('Apple sign-in is not implemented yet')}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50"
                >
                  <Apple className="h-4 w-4 text-slate-600" />
                  Apple
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-400 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-200/30 transition hover:from-cyan-600 hover:to-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Please wait..." : isLogin ? "Login" : "Create Account"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
