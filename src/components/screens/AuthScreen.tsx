import React, { useState, useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import {
  Lock,
  Mail,
  User,
  ShieldCheck,
  Cloud,
  WifiOff,
  CheckCircle2,
  Settings2,
  Eye,
  EyeOff,
  MailCheck,
  Sparkles,
  RefreshCw,
  ArrowLeft,
  Inbox,
  MousePointerClick,
  KeyRound,
} from 'lucide-react';
import { getSupabaseConfig, saveSupabaseConfig } from '../../lib/supabase';
import { BrandLogo } from '../ui/BrandLogo';

export const AuthScreen: React.FC = () => {
  const {
    signInWithCloud,
    signUpWithCloud,
    signInWithGoogle,
    sendEmailOtp,
    verifyEmailOtp,
    resendVerificationEmail,
    continueOfflineLocal,
    isCloudConfigured,
    isOnline,
  } = useFinance();

  const [mode, setMode] = useState<'signin' | 'otp' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  // Email OTP Sign-In State
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Animated Email Verification View State
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSuccess, setResendSuccess] = useState('');
  const [verifyNotice, setVerifyNotice] = useState('');
  const [rateLimitNotice, setRateLimitNotice] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setTimeout(() => setOtpCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  // Optional inline Cloud Sync config if env vars weren't baked into build
  const [showCloudSetup, setShowCloudSetup] = useState(false);
  const [cloudUrl, setCloudUrl] = useState(() => getSupabaseConfig()?.url || '');
  const [cloudKey, setCloudKey] = useState(() => getSupabaseConfig()?.anonKey || '');
  const [cloudSaved, setCloudSaved] = useState(false);

  const handleSaveCloudConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUrl.trim().startsWith('https://') || !cloudKey.trim()) {
      setErrors({ cloud: 'Please enter a valid Supabase Project URL (https://...) and Anon Key.' });
      return;
    }
    saveSupabaseConfig(cloudUrl, cloudKey);
    setCloudSaved(true);
    setErrors({});
    setTimeout(() => {
      setCloudSaved(false);
      setShowCloudSetup(false);
      window.location.reload();
    }, 500);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setInfoMessage('');

    if (!email.trim()) {
      setErrors({ email: 'Email address is required' });
      return;
    }
    if (!password) {
      setErrors({ password: 'Password is required' });
      return;
    }

    setIsLoading(true);
    const res = await signInWithCloud(email, password);
    setIsLoading(false);

    if (res.error) {
      if (/not confirmed|confirm/i.test(res.error)) {
        setPendingVerificationEmail(email.trim());
        setVerifyNotice('Your email is not verified yet. Please click the confirmation link in your email inbox first.');
      } else {
        setErrors({ form: res.error });
      }
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrors({});
    setInfoMessage('');
    setRateLimitNotice(false);
    const newErrors: Record<string, string> = {};

    if (!fullName.trim()) newErrors.name = 'Full name is required';
    if (!email.trim()) newErrors.email = 'Email address is required';
    if (!password || password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    const res = await signUpWithCloud(fullName, email, password);
    setIsLoading(false);

    if (res.error) {
      if (/rate\s*limit|too\s*many|429/i.test(res.error)) {
        setRateLimitNotice(true);
      } else {
        setErrors({ form: res.error });
      }
    } else if (res.needsConfirmation) {
      setPendingVerificationEmail(email.trim());
      setVerifyNotice('');
      setResendSuccess('');
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrors({});
    setInfoMessage('');
    setRateLimitNotice(false);

    if (!email.trim()) {
      setErrors({ email: 'Email address is required' });
      return;
    }

    setIsLoading(true);
    const res = await sendEmailOtp(email);
    setIsLoading(false);

    if (res.error) {
      if (/rate\s*limit|too\s*many|429/i.test(res.error)) {
        setRateLimitNotice(true);
      } else {
        setErrors({ form: res.error });
      }
    } else {
      setOtpSent(true);
      setOtpCooldown(60);
      setInfoMessage(`We sent a 6-digit login code to ${email.trim()}. Check your Inbox or Spam folder.`);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrors({});

    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setErrors({ otp: 'Please enter the 6-digit code sent to your email' });
      return;
    }

    setIsLoading(true);
    const res = await verifyEmailOtp(email, otpCode);
    setIsLoading(false);

    if (res.error) {
      setErrors({ form: res.error });
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleLoading) return;
    setErrors({});
    setRateLimitNotice(false);
    setGoogleLoading(true);
    const res = await signInWithGoogle();
    if (res.error) {
      setGoogleLoading(false);
      if (/not enabled|unsupported provider/i.test(res.error)) {
        setErrors({
          form: 'Google Sign-In is not enabled in your Supabase Auth Providers yet. Enable "Google" under Supabase Authentication -> Providers.',
        });
      } else {
        setErrors({ form: res.error });
      }
    }
  };

  const handleConfirmedCheckSignIn = async () => {
    if (!pendingVerificationEmail) return;
    setVerifyNotice('');
    if (password) {
      setIsLoading(true);
      const res = await signInWithCloud(pendingVerificationEmail, password);
      setIsLoading(false);
      if (res.error) {
        if (/not confirmed|confirm/i.test(res.error)) {
          setVerifyNotice('Still waiting for email confirmation — please tap the link inside your email inbox (or Spam folder) first.');
        } else {
          setPendingVerificationEmail(null);
          setMode('signin');
          setErrors({ form: res.error });
        }
      }
    } else {
      setPendingVerificationEmail(null);
      setMode('signin');
      setInfoMessage('Great! Enter your password below to sign in.');
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail || resendCooldown > 0) return;
    setResendingEmail(true);
    setResendSuccess('');
    setVerifyNotice('');
    const res = await resendVerificationEmail(pendingVerificationEmail);
    setResendingEmail(false);
    if (res.error) {
      if (/rate\s*limit|too\s*many|429/i.test(res.error)) {
        setVerifyNotice('Hourly email quota reached on free server (2 emails/hr). Please wait a little while or enable Custom SMTP in Supabase.');
        setResendCooldown(60);
      } else {
        setVerifyNotice(res.error);
      }
    } else {
      setResendSuccess('A new confirmation email has been sent! Check your Inbox & Spam folder.');
      setResendCooldown(60);
    }
  };

  if (pendingVerificationEmail) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 md:p-8 select-none">
        <div className="w-full max-w-md bg-white rounded-3xl border border-brand-border/80 shadow-modal p-6 md:p-8 animate-page-enter relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-44 h-44 bg-brand-mint/70 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-44 h-44 bg-emerald-100/60 rounded-full blur-3xl pointer-events-none" />

          {/* Animated Envelope Illustration */}
          <div className="relative flex flex-col items-center text-center pt-2">
            <div className="relative mb-5">
              <div className="absolute inset-0 rounded-full bg-brand-primary/20 animate-ping" />
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500 to-brand-primary text-white flex items-center justify-center shadow-lg shadow-brand-primary/30 animate-float-slow">
                <MailCheck size={36} />
              </div>
              <div className="absolute -top-1.5 -right-1.5 w-7 h-7 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center shadow-md border-2 border-white animate-bounce">
                <Sparkles size={14} />
              </div>
            </div>

            <span className="text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-brand-mint text-brand-primary mb-2">
              One Final Step
            </span>

            <h2 className="text-2xl font-black text-brand-dark tracking-tight">
              Confirm Your Email
            </h2>
            <p className="text-xs text-brand-muted mt-1.5 leading-relaxed max-w-xs">
              We sent a verification link to your email address. Please confirm it to activate your private cloud sync:
            </p>

            <div className="mt-3 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs font-bold text-brand-primary break-all max-w-full">
              {pendingVerificationEmail}
            </div>
          </div>

          {/* Animated 3-Step Visual Guide */}
          <div className="mt-6 space-y-2.5">
            <div
              className="flex items-start gap-3 p-3 rounded-2xl bg-gray-50 border border-brand-border/70 animate-card-enter"
              style={{ animationDelay: '60ms' }}
            >
              <div className="w-7 h-7 rounded-xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0 mt-0.5">
                <Inbox size={15} />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-brand-dark">1. Open Your Email Inbox</p>
                <p className="text-[11px] text-brand-muted">
                  Open Gmail or your mail app (check <strong>Spam</strong> or <strong>Promotions</strong> if not seen).
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-3 p-3 rounded-2xl bg-gray-50 border border-brand-border/70 animate-card-enter"
              style={{ animationDelay: '140ms' }}
            >
              <div className="w-7 h-7 rounded-xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0 mt-0.5">
                <MousePointerClick size={15} />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-brand-dark">2. Tap "Confirm Your Mail"</p>
                <p className="text-[11px] text-brand-muted">
                  Click the verification link inside the MoneyMate confirmation message.
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-3 p-3 rounded-2xl bg-gray-50 border border-brand-border/70 animate-card-enter"
              style={{ animationDelay: '220ms' }}
            >
              <div className="w-7 h-7 rounded-xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 size={15} />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-brand-dark">3. Come Back &amp; Sign In</p>
                <p className="text-[11px] text-brand-muted">
                  Tap the button below once confirmed to unlock Phone ↔ Laptop cloud sync.
                </p>
              </div>
            </div>
          </div>

          {verifyNotice && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
              {verifyNotice}
            </div>
          )}

          {resendSuccess && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2">
              <CheckCircle2 size={15} className="text-financial-positive shrink-0" />
              <span>{resendSuccess}</span>
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 space-y-2.5 relative z-10">
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleConfirmedCheckSignIn}
              isLoading={isLoading}
              leftIcon={<CheckCircle2 size={17} />}
            >
              I&apos;ve Confirmed — Sign In Now
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResendVerification}
                isLoading={resendingEmail}
                disabled={resendCooldown > 0 || !isOnline}
                leftIcon={<RefreshCw size={13} />}
              >
                {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend Email'}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPendingVerificationEmail(null);
                  setVerifyNotice('');
                  setResendSuccess('');
                  setMode('signin');
                }}
                leftIcon={<ArrowLeft size={13} />}
              >
                Back to Sign In
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 md:p-8 select-none">
      <div className="w-full max-w-md bg-white rounded-3xl border border-brand-border/80 shadow-modal p-6 md:p-8">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <BrandLogo className="w-16 h-16 mx-auto shadow-md shadow-brand-primary/20 mb-3 animate-float-slow" />
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">
            {mode === 'signin'
              ? 'Sign In to MoneyMate'
              : mode === 'otp'
              ? 'Email OTP Login'
              : 'Create Your Account'}
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Private personal finance — works offline & syncs across Phone & Laptop
          </p>
        </div>

        {/* Cloud Sync Ready or Setup Banner */}
        {isCloudConfigured ? (
          <div className="mb-5 p-3 rounded-2xl bg-brand-mint/60 border border-brand-mintDark/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-brand-primary font-bold">
              <Cloud size={16} />
              <span>Cloud Sync Enabled (Phone ↔ Laptop)</span>
            </div>
            <button
              type="button"
              onClick={() => setShowCloudSetup(!showCloudSetup)}
              className="text-[11px] font-bold text-brand-muted hover:text-brand-dark underline"
            >
              Config
            </button>
          </div>
        ) : (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 flex items-center gap-1.5">
                <Cloud size={15} className="text-amber-700" />
                Cloud Sync Not Connected Yet
              </span>
              <button
                type="button"
                onClick={() => setShowCloudSetup(!showCloudSetup)}
                className="font-bold text-brand-primary hover:underline flex items-center gap-1"
              >
                <Settings2 size={13} />
                {showCloudSetup ? 'Hide' : 'Connect Free Cloud'}
              </button>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              You can use MoneyMate 100% offline on this device immediately, or connect a free Supabase account to sync between your Phone and Laptop.
            </p>
          </div>
        )}

        {/* Inline Cloud Config Form */}
        {showCloudSetup && (
          <form onSubmit={handleSaveCloudConfig} className="mb-5 p-4 rounded-2xl bg-gray-50 border border-brand-border space-y-3">
            <h4 className="text-xs font-bold text-brand-dark">Connect Free Supabase Cloud</h4>
            <Input
              label="Supabase Project URL"
              placeholder="https://xyzproject.supabase.co"
              value={cloudUrl}
              onChange={e => setCloudUrl(e.target.value)}
            />
            <Input
              label="Supabase Public Anon Key"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              value={cloudKey}
              onChange={e => setCloudKey(e.target.value)}
            />
            {errors.cloud && <p className="text-xs text-financial-negative font-semibold">{errors.cloud}</p>}
            <Button type="submit" variant="secondary" size="sm" className="w-full">
              {cloudSaved ? 'Saved! Reloading...' : 'Save & Enable Cloud Login'}
            </Button>
          </form>
        )}

        {/* Cloud Auth Form (when configured) */}
        {isCloudConfigured && (
          <>
            <div className="flex p-1 bg-gray-100 rounded-xl mb-5 gap-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrors({});
                  setRateLimitNotice(false);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${mode === 'signin' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
                  }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('otp');
                  setErrors({});
                  setRateLimitNotice(false);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${mode === 'otp' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
                  }`}
              >
                Email OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrors({});
                  setRateLimitNotice(false);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${mode === 'signup' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
                  }`}
              >
                Create Account
              </button>
            </div>

            {infoMessage && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2">
                <CheckCircle2 size={16} className="text-financial-positive shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}

            {rateLimitNotice && (
              <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2 animate-page-enter">
                <p className="font-extrabold text-amber-900">
                  Hourly Verification Email Limit Reached
                </p>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Supabase&apos;s default mail server allows <strong>2 verification emails per hour</strong>. To remove this limit permanently, connect Custom SMTP (e.g. free Gmail/Brevo) or turn off &ldquo;Confirm email&rdquo; in Supabase Authentication settings.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRateLimitNotice(false);
                      setMode('signin');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition-colors"
                  >
                    Already Verified? Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => continueOfflineLocal(fullName || undefined)}
                    className="px-2.5 py-1 rounded-lg bg-brand-primary text-white text-[11px] font-bold hover:bg-brand-hover transition-colors"
                  >
                    Use Offline Now
                  </button>
                </div>
              </div>
            )}

            {errors.form && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-financial-negative font-semibold">
                {errors.form}
              </div>
            )}

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  leftIcon={<Mail size={16} />}
                  error={errors.email}
                />

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  leftIcon={<Lock size={16} />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="text-brand-muted hover:text-brand-dark p-0.5"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                  error={errors.password}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isLoading}
                  disabled={!isOnline}
                >
                  {isOnline ? 'Sign In & Sync' : 'Internet Required for First Sign In'}
                </Button>
              </form>
            ) : mode === 'otp' ? (
              !otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div className="p-3 rounded-2xl bg-brand-mint/40 border border-brand-mintDark/60 text-[11px] text-brand-dark leading-relaxed">
                    Enter your email address to receive a <strong>6-digit one-time passcode (OTP)</strong> — log in or create an account across Phone &amp; Laptop with zero password needed.
                  </div>

                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    leftIcon={<Mail size={16} />}
                    error={errors.email}
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    isLoading={isLoading}
                    disabled={!isOnline}
                    leftIcon={<KeyRound size={16} />}
                  >
                    {isOnline ? 'Send 6-Digit OTP to Email' : 'Internet Required'}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4 animate-page-enter">
                  <Input
                    label="6-Digit OTP Code"
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="123456"
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value.replace(/\s+/g, ''))}
                    leftIcon={<KeyRound size={16} />}
                    error={errors.otp}
                    className="tracking-[0.3em] font-mono font-bold text-center text-base"
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    isLoading={isLoading}
                    disabled={!isOnline}
                  >
                    Verify OTP &amp; Sign In
                  </Button>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={otpCooldown > 0 || isLoading}
                      onClick={() => handleSendOtp({ preventDefault: () => {} } as React.FormEvent)}
                      leftIcon={<RefreshCw size={13} />}
                    >
                      {otpCooldown > 0 ? `Resend (${otpCooldown}s)` : 'Resend OTP'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode('');
                        setInfoMessage('');
                      }}
                      leftIcon={<ArrowLeft size={13} />}
                    >
                      Change Email
                    </Button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <Input
                  label="Full Name"
                  placeholder="Your Name"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  leftIcon={<User size={16} />}
                  error={errors.name}
                />

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  leftIcon={<Mail size={16} />}
                  error={errors.email}
                />

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  leftIcon={<Lock size={16} />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="text-brand-muted hover:text-brand-dark p-0.5"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                  error={errors.password}
                />

                <Input
                  label="Confirm Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  leftIcon={<Lock size={16} />}
                  error={errors.confirmPassword}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isLoading}
                  disabled={!isOnline}
                >
                  Create Private Account
                </Button>
              </form>
            )}

            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-brand-border" />
              </div>
              <span className="relative bg-white px-3 text-[11px] uppercase font-bold text-brand-muted">
                Or
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={!isOnline || googleLoading}
              className="w-full mb-3 flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-brand-border text-brand-dark text-sm font-bold hover:bg-gray-50 shadow-xs transition-all active:scale-[0.99] disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z" />
                <path fill="#34A853" d="M3.5 7.4l3.2 2.3C7.6 7.5 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4c-3.7 0-6.9 2.1-8.5 5z" />
                <path fill="#FBBC05" d="M12 21.6c2.5 0 4.6-.8 6.1-2.2l-2.9-2.3c-.8.5-1.8.9-3.2.9-2.5 0-4.6-1.7-5.4-4l-3.2 2.5c1.6 3 4.8 5.1 8.6 5.1z" />
                <path fill="#4285F4" d="M21.5 13H12v3.9h5.4c-.3 1.2-1 2.2-2.2 2.9l2.9 2.3c1.7-1.6 3.5-4.1 3.5-7.8 0-.5-.1-.9-.1-1.3z" />
              </svg>
              <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>
          </>
        )}

        {/* Offline Local-Only Option */}
        <Button
          type="button"
          variant={isCloudConfigured ? 'outline' : 'primary'}
          size="lg"
          className="w-full"
          onClick={() => continueOfflineLocal()}
          leftIcon={<WifiOff size={16} />}
        >
          Use Offline on This Device Only
        </Button>

        {/* Security Notice */}
        <p className="text-[11px] text-center text-brand-muted/80 mt-5 flex items-center justify-center gap-1.5">
          <ShieldCheck size={14} className="text-brand-primary shrink-0" />
          <span>Strict per-user isolation • Works offline after sign-in</span>
        </p>
      </div>
    </div>
  );
};
