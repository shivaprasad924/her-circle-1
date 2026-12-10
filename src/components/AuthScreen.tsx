import React, { useMemo, useState } from 'react';
import type { ConfirmationResult } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { calculateAge } from '../types.ts';

type ScreenMode = 'login' | 'register' | 'forgot';
type LoginMethod = 'email' | 'phone';

export function AuthScreen() {
  const {
    user,
    needsOnboarding,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    startPhoneOtp,
    completeOnboarding,
    enterDemoMode,
    signOut,
  } = useAuth();

  const [screen, setScreen] = useState<ScreenMode>('login');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('email');

  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP states
  const [phone, setPhone] = useState('+91');
  const [otpCode, setOtpCode] = useState('');
  const [otpConfirmation, setOtpConfirmation] = useState<ConfirmationResult | null>(null);

  // Registration / Onboarding states
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [regEmail, setRegEmail] = useState(user?.email || '');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dob, setDob] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const computedAge = useMemo(() => (dob ? calculateAge(dob) : null), [dob]);
  const isMinor = computedAge !== null && computedAge < 18;

  const formatAuthError = (err: unknown) => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'This sign-in provider is not yet enabled in Firebase Console. Enable Email/Password or Phone under Authentication -> Sign-in method, or use Google Sign-In / Demo Mode right now.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Incorrect email or password. Please check your credentials or use Forgot Password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Google sign-in popup was closed before finishing.';
    }
    return raw;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!phone.trim().startsWith('+') || phone.trim().length < 10) {
      setErrorMsg('Enter a valid phone number including country code (e.g. +919876543210).');
      return;
    }
    setBusy(true);
    try {
      const conf = await startPhoneOtp(phone.trim(), 'recaptcha-container');
      setOtpConfirmation(conf);
      setInfoMsg('Verification code sent via SMS. Enter the 6-digit OTP below.');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpConfirmation) return;
    setErrorMsg('');
    setBusy(true);
    try {
      await otpConfirmation.confirm(otpCode.trim());
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) {
      setErrorMsg('Enter the email address linked to your account.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email.trim());
      setInfoMsg('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!regEmail.trim()) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!dob) {
      setErrorMsg('Please select your date of birth.');
      return;
    }
    if (isMinor && (!guardianName.trim() || !guardianEmail.trim() || !guardianConsentVerified)) {
      setErrorMsg(
        'For members under 18, parent/guardian details and verified consent confirmation are required.'
      );
      return;
    }
    if (!privacyAccepted || !termsAccepted) {
      setErrorMsg('Please accept both the Privacy Policy and Terms & Conditions.');
      return;
    }

    setBusy(true);
    try {
      await registerWithEmail({
        fullName: fullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        dateOfBirth: dob,
        privacyAccepted,
        termsAccepted,
        guardianName: guardianName.trim(),
        guardianEmail: guardianEmail.trim(),
        guardianConsentVerified,
      });
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!fullName.trim() || !dob) {
      setErrorMsg('Please enter your full name and date of birth.');
      return;
    }
    if (isMinor && (!guardianName.trim() || !guardianEmail.trim() || !guardianConsentVerified)) {
      setErrorMsg(
        'For members under 18, parent/guardian verification is required to protect sensitive features.'
      );
      return;
    }
    if (!privacyAccepted || !termsAccepted) {
      setErrorMsg('Please accept the Privacy Policy and Terms & Conditions to continue.');
      return;
    }
    setBusy(true);
    try {
      await completeOnboarding({
        fullName: fullName.trim(),
        dateOfBirth: dob,
        privacyAccepted,
        termsAccepted,
        guardianName: guardianName.trim(),
        guardianEmail: guardianEmail.trim(),
        guardianConsentVerified,
      });
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF8FA] flex flex-col lg:flex-row">
      {/* Left Brand Editorial Panel */}
      <div className="lg:w-5/12 bg-[#F6ECF2] border-b lg:border-b-0 lg:border-r border-[#EADCE4] p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-full bg-[#4A1D42] text-white flex items-center justify-center font-display text-lg font-semibold">
              HC
            </div>
            <span className="font-display text-xl font-semibold text-[#4A1D42] tracking-tight">
              HER CIRCLE
            </span>
          </div>

          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#2A1829] leading-tight mb-4">
            One Platform. Every Phase of Her Wellness.
          </h1>
          <p className="text-[#5E4B5C] text-base leading-relaxed max-w-md mb-8">
            Track your natural cycle rhythm, record symptoms with clarity, speak with HERA AI in
            English or Telugu, shop discreetly, and connect with qualified specialists—all inside one
            private sanctuary.
          </p>

          <div className="rounded-2xl overflow-hidden border border-[#E5D4DE] bg-white mb-8">
            <img
              src="/src/assets/images/hero_her_circle_1796893307567.jpg"
              alt="HER CIRCLE calming botanical wellness ritual"
              referrerPolicy="no-referrer"
              className="w-full h-56 object-cover"
            />
          </div>
        </div>

        <div className="space-y-3 text-xs text-[#5E4B5C]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#5E7C68] shrink-0" />
            <span>Private user-scoped health records with strict consent controls</span>
          </div>
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-[#5E7C68] shrink-0" />
            <span>Automatic age detection with guardian protection for members under 18</span>
          </div>
        </div>
      </div>

      {/* Right Auth / Registration Form */}
      <div className="lg:w-7/12 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-lg bg-white border border-[#EADCE4] rounded-2xl p-6 sm:p-8">
          <div id="recaptcha-container" />

          {needsOnboarding && user ? (
            <form onSubmit={handleCompleteOnboarding} className="space-y-5">
              <div>
                <p className="text-xs font-medium text-[#5E7C68] mb-1">Complete Your Health Profile</p>
                <h2 className="font-display text-2xl font-semibold text-[#2A1829]">
                  Welcome to HER CIRCLE
                </h2>
                <p className="text-sm text-[#5E4B5C] mt-1">
                  Confirm your name, date of birth, and privacy preferences before entering.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C2B2B]">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm tabular-nums focus:outline-none focus:border-[#4A1D42]"
                />
                {computedAge !== null && (
                  <p className="text-xs text-[#5E4B5C] mt-1.5 tabular-nums">
                    Detected Age: <span className="font-semibold text-[#4A1D42]">{computedAge} years</span>{' '}
                    · {isMinor ? 'Teen & Guardian-Protected Experience' : 'Independent Adult Account'}
                  </p>
                )}
              </div>

              {isMinor && (
                <div className="p-4 rounded-xl bg-[#F4F0FA] border border-[#DDD4EE] space-y-3">
                  <p className="text-xs font-semibold text-[#4A1D42]">
                    Parent / Guardian Consent Required (Under 18)
                  </p>
                  <p className="text-xs text-[#5E4B5C]">
                    HER CIRCLE provides age-appropriate educational wellness content and adds extra
                    privacy locks for members under 18.
                  </p>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Parent or Guardian Full Name"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CCE8] text-sm"
                  />
                  <input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder="Parent or Guardian Email"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CCE8] text-sm"
                  />
                  <label className="flex items-start gap-2.5 text-xs text-[#2A1829] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianConsentVerified}
                      onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                      className="mt-0.5 accent-[#4A1D42]"
                    />
                    <span>
                      I confirm my parent/guardian has reviewed and approved creating this account.
                    </span>
                  </label>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <label className="flex items-start gap-2.5 text-xs text-[#5E4B5C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    className="mt-0.5 accent-[#4A1D42]"
                  />
                  <span>I accept the HER CIRCLE Privacy Policy and user-controlled data storage terms.</span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-[#5E4B5C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 accent-[#4A1D42]"
                  />
                  <span>I accept the Terms and Conditions and understand HER CIRCLE is not a diagnostic medical service.</span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 transition-colors"
                >
                  {busy ? 'Saving Profile...' : 'Save & Continue'}
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="py-2.5 px-4 rounded-xl border border-[#DFCED8] text-sm text-[#5E4B5C] hover:bg-[#FDF8FA]"
                >
                  Sign Out
                </button>
              </div>
            </form>
          ) : screen === 'register' ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setScreen('login');
                    setErrorMsg('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E4B5C] hover:text-[#4A1D42]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </button>
                <span className="text-xs text-[#5E4B5C]">New Member Registration</span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2A1829]">
                  Create Your Account
                </h2>
                <p className="text-sm text-[#5E4B5C] mt-1">
                  Separate private health profile with automatic age protection.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C2B2B]">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Priya Narayanan"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">Email</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                    Date of Birth
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      max={new Date().toISOString().slice(0, 10)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm tabular-nums focus:outline-none focus:border-[#4A1D42]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">Password</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                  />
                </div>
              </div>

              {computedAge !== null && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#F8F3FA] border border-[#E5DDF0] flex items-center justify-between text-xs">
                  <span className="text-[#5E4B5C]">
                    Calculated Age: <strong className="text-[#4A1D42] tabular-nums">{computedAge} years</strong>
                  </span>
                  <span className="font-medium text-[#5E7C68]">
                    {isMinor ? 'Guardian Verification Required' : 'Independent Registration'}
                  </span>
                </div>
              )}

              {isMinor && (
                <div className="p-4 rounded-xl bg-[#F4F0FA] border border-[#DDD4EE] space-y-2.5">
                  <p className="text-xs font-semibold text-[#4A1D42]">
                    Parent / Guardian Consent Workflow (Under 18)
                  </p>
                  <p className="text-xs text-[#5E4B5C]">
                    Independent registration is enabled at 18+. For ages under 18, parent/guardian
                    confirmation enables age-appropriate wellness and extra privacy safeguards.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Guardian Full Name"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CCE8] text-xs"
                    />
                    <input
                      type="email"
                      value={guardianEmail}
                      onChange={(e) => setGuardianEmail(e.target.value)}
                      placeholder="Guardian Email Address"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CCE8] text-xs"
                    />
                  </div>
                  <label className="flex items-start gap-2 text-xs text-[#2A1829] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={guardianConsentVerified}
                      onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                      className="mt-0.5 accent-[#4A1D42]"
                    />
                    <span>Parent/guardian has reviewed and approved this registration.</span>
                  </label>
                </div>
              )}

              <div className="space-y-2">
                <label className="flex items-start gap-2.5 text-xs text-[#5E4B5C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    className="mt-0.5 accent-[#4A1D42]"
                  />
                  <span>I accept the HER CIRCLE Privacy Policy.</span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-[#5E4B5C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 accent-[#4A1D42]"
                  />
                  <span>I accept the Terms and Conditions.</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 transition-colors"
              >
                {busy ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          ) : screen === 'forgot' ? (
            <form onSubmit={handleForgotPassword} className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setScreen('login');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E4B5C] hover:text-[#4A1D42]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>

              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2A1829]">
                  Reset Password
                </h2>
                <p className="text-sm text-[#5E4B5C] mt-1">
                  Enter your email to receive a Firebase password reset link.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C2B2B]">
                  {errorMsg}
                </div>
              )}
              {infoMsg && (
                <div className="p-3.5 rounded-xl bg-[#EBF2ED] border border-[#C6DBC9] text-xs text-[#2B5937]">
                  {infoMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A1D42] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 transition-colors"
              >
                {busy ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2A1829]">
                  Welcome Back
                </h2>
                <p className="text-sm text-[#5E4B5C] mt-1">
                  Sign in securely to access your private health sanctuary.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F2C6C6] text-xs text-[#8C2B2B] leading-relaxed">
                  {errorMsg}
                </div>
              )}
              {infoMsg && (
                <div className="p-3.5 rounded-xl bg-[#EBF2ED] border border-[#C6DBC9] text-xs text-[#2B5937]">
                  {infoMsg}
                </div>
              )}

              {/* Segmented Login Method */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5EDF2] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email');
                    setErrorMsg('');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    loginMethod === 'email'
                      ? 'bg-white text-[#4A1D42] shadow-xs'
                      : 'text-[#5E4B5C] hover:text-[#2A1829]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email & Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('phone');
                    setErrorMsg('');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    loginMethod === 'phone'
                      ? 'bg-white text-[#4A1D42] shadow-xs'
                      : 'text-[#5E4B5C] hover:text-[#2A1829]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  Phone OTP
                </button>
              </div>

              {loginMethod === 'email' ? (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-[#4A1D42]">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setScreen('forgot');
                          setErrorMsg('');
                        }}
                        className="text-xs text-[#4A1D42] hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DFCED8] text-sm focus:outline-none focus:border-[#4A1D42]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5E4B5C]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 transition-colors"
                  >
                    {busy ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <form onSubmit={handleSendOtp} className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#4A1D42] mb-1">
                        Mobile Number (with country code)
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+919876543210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm tabular-nums focus:outline-none focus:border-[#4A1D42]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] disabled:opacity-50 transition-colors"
                    >
                      {busy ? 'Sending OTP...' : 'Send Phone OTP'}
                    </button>
                  </form>

                  {otpConfirmation && (
                    <form onSubmit={handleVerifyOtp} className="space-y-3 pt-2 border-t border-[#F0E5EC]">
                      <label className="block text-xs font-medium text-[#4A1D42]">
                        Enter 6-Digit Verification Code
                      </label>
                      <input
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFCED8] text-sm tabular-nums tracking-widest"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#5E7C68] text-white text-sm font-medium hover:bg-[#4D6856]"
                      >
                        Verify & Sign In
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[#EADCE4]" />
                <span className="shrink mx-3 text-xs text-[#7D687A]">or continue with</span>
                <div className="flex-grow border-t border-[#EADCE4]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={busy}
                  className="py-2.5 px-4 rounded-xl border border-[#DFCED8] bg-white hover:bg-[#FDF8FA] text-sm font-medium text-[#2A1829] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#4A1D42]" />
                  Google Sign-In
                </button>
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="py-2.5 px-4 rounded-xl border border-[#D4DFD7] bg-[#F2F7F4] hover:bg-[#E7F0EA] text-sm font-medium text-[#3A5442] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Try Demo Account
                </button>
              </div>

              <div className="pt-2 border-t border-[#F0E5EC] flex items-center justify-between text-xs">
                <span className="text-[#5E4B5C]">New to HER CIRCLE?</span>
                <button
                  type="button"
                  onClick={() => {
                    setScreen('register');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="font-semibold text-[#4A1D42] hover:underline"
                >
                  Create Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
