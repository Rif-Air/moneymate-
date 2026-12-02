import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Lock, Mail, User, Phone, CheckCircle2, ShieldCheck, Fingerprint } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const { setIsAuthenticated, setCurrentScreen, user, updateUser } = useFinance();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [emailOrPhone, setEmailOrPhone] = useState('kasun.r@moneymate.io');
  const [password, setPassword] = useState('••••••••••••');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrors({});

    if (!emailOrPhone.trim()) {
      setErrors({ email: 'Please enter your email or phone number' });
      return;
    }
    if (!password) {
      setErrors({ password: 'Password is required' });
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsAuthenticated(true);
      setCurrentScreen('dashboard');
    }, 600);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const newErrors: Record<string, string> = {};

    if (!fullName.trim()) newErrors.name = 'Full name is required';
    if (!emailOrPhone.trim()) newErrors.email = 'Email address is required';
    if (!password) newErrors.password = 'Password is required';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      updateUser({
        name: fullName || 'User',
        email: emailOrPhone,
      });
      setIsAuthenticated(true);
      setCurrentScreen('dashboard');
    }, 700);
  };

  const handleDemoLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsAuthenticated(true);
      setCurrentScreen('dashboard');
    }, 400);
  };

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 md:p-8 select-none">
      <div className="w-full max-w-md bg-white rounded-3xl border border-brand-border/80 shadow-modal p-6 md:p-8">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-brand-primary mx-auto flex items-center justify-center text-white shadow-md shadow-brand-primary/20 mb-3">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <h2 className="text-2xl font-black text-brand-dark tracking-tight">
            {mode === 'signin' ? 'Welcome to MoneyMate' : 'Create your Account'}
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            {mode === 'signin'
              ? 'Secure digital banking & personal wealth tracking'
              : 'Start your journey to financial freedom today'}
          </p>
        </div>

        {/* 1-Click Demo Login Banner for instant testing */}
        <div className="mb-6 p-3.5 rounded-2xl bg-brand-mint/60 border border-brand-mintDark/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="text-brand-primary shrink-0" />
            <div className="text-left">
              <span className="text-xs font-bold text-brand-dark block">Demo Mode Active</span>
              <span className="text-[11px] text-brand-muted">Instant access with live mock data</span>
            </div>
          </div>
          <Button size="sm" variant="primary" onClick={handleDemoLogin} isLoading={isLoading}>
            Instant Demo
          </Button>
        </div>

        {/* Mode Tabs */}
        <div className="flex p-1 bg-gray-100 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              mode === 'signin' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              mode === 'signup' ? 'bg-white text-brand-dark shadow-xs' : 'text-brand-muted hover:text-brand-dark'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        {mode === 'signin' ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <Input
              label="Email or Phone Number"
              placeholder="e.g. kasun@moneymate.io"
              value={emailOrPhone}
              onChange={e => setEmailOrPhone(e.target.value)}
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

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-brand-muted">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="rounded text-brand-primary focus:ring-brand-primary"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => alert('Password reset link will be sent to your registered email.')}
                className="font-semibold text-brand-primary hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full mt-4" isLoading={isLoading}>
              Sign In
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <Input
              label="Full Name"
              placeholder="e.g. Kasun Rathnayake"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              leftIcon={<User size={16} />}
              error={errors.name}
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="e.g. kasun@example.com"
              value={emailOrPhone}
              onChange={e => setEmailOrPhone(e.target.value)}
              leftIcon={<Mail size={16} />}
              error={errors.email}
            />

            <Input
              label="Phone Number"
              placeholder="+94 77 123 4567"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              leftIcon={<Phone size={16} />}
            />

            <Input
              label="Password"
              type="password"
              placeholder="Create a strong password"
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

            <Button type="submit" variant="primary" size="lg" className="w-full mt-4" isLoading={isLoading}>
              Create Account
            </Button>
          </form>
        )}

        {/* Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-brand-border" />
          </div>
          <span className="relative bg-white px-3 text-[11px] uppercase font-bold text-brand-muted">
            Or continue with
          </span>
        </div>

        {/* Social / Biometrics buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDemoLogin}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-brand-border text-xs font-bold text-brand-dark hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={handleDemoLogin}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-brand-border text-xs font-bold text-brand-dark hover:bg-gray-50 transition-colors"
          >
            <Fingerprint size={16} className="text-brand-primary" />
            <span>Biometric</span>
          </button>
        </div>

        {/* Security Notice */}
        <p className="text-[11px] text-center text-brand-muted/80 mt-6">
          Protected by 256-bit bank grade encryption & zero-knowledge security.
        </p>
      </div>
    </div>
  );
};
