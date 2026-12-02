import React, { useState } from 'react';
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
} from 'lucide-react';
import { getSupabaseConfig, saveSupabaseConfig } from '../../lib/supabase';

export const AuthScreen: React.FC = () => {
  const {
    signInWithCloud,
    signUpWithCloud,
    continueOfflineLocal,
    isCloudConfigured,
    isOnline,
  } = useFinance();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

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
      setErrors({ form: res.error });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setInfoMessage('');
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
      setErrors({ form: res.error });
    } else if (res.needsConfirmation) {
      setInfoMessage('Check your email inbox to confirm your account, then sign in.');
      setMode('signin');
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 md:p-8 select-none">
      <div className="w-full max-w-md bg-white rounded-3xl border border-brand-border/80 shadow-modal p-6 md:p-8">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-brand-primary mx-auto flex items-center justify-center text-white shadow-md shadow-brand-primary/20 mb-3">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">
            {mode === 'signin' ? 'Sign In to MoneyMate' : 'Create Your Account'}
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
            <div className="flex p-1 bg-gray-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrors({});
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                  mode === 'signin' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrors({});
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                  mode === 'signup' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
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
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  leftIcon={<Lock size={16} />}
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
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  leftIcon={<Lock size={16} />}
                  error={errors.password}
                />

                <Input
                  label="Confirm Password"
                  type="password"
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
