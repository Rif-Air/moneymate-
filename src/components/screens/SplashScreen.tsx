import React, { useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';

export const SplashScreen: React.FC = () => {
  const { setCurrentScreen, isAuthenticated } = useFinance();

  useEffect(() => {
    // Elegant transition after 1.8 seconds
    const timer = setTimeout(() => {
      localStorage.setItem('mm_has_seen_splash', 'true');
      if (isAuthenticated) {
        setCurrentScreen('dashboard');
      } else {
        setCurrentScreen('onboarding');
      }
    }, 1800);

    return () => clearTimeout(timer);
  }, [isAuthenticated, setCurrentScreen]);

  return (
    <div
      onClick={() => {
        localStorage.setItem('mm_has_seen_splash', 'true');
        setCurrentScreen(isAuthenticated ? 'dashboard' : 'onboarding');
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-gradient-to-b from-brand-bg via-white to-brand-mint/40 cursor-pointer select-none"
    >
      <div className="w-full" />

      {/* Brand Icon & Name */}
      <div className="flex flex-col items-center text-center animate-in zoom-in-95 duration-500">
        <div className="w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-brand-primary flex items-center justify-center text-white shadow-premium mb-6 ring-8 ring-brand-mint">
          <svg
            className="w-10 h-10 md:w-12 md:h-12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        </div>

        <h1 className="text-3xl md:text-4xl font-black text-brand-dark tracking-tight">
          Money<span className="text-brand-primary">Mate</span>
        </h1>
        <p className="text-xs md:text-sm font-bold tracking-widest uppercase text-brand-muted mt-2">
          Track • Plan • Grow
        </p>

        {/* Minimal loading bar */}
        <div className="mt-10 w-36 h-1 bg-brand-mint rounded-full overflow-hidden">
          <div className="h-full bg-brand-primary rounded-full animate-[shimmer_1.5s_infinite] w-full origin-left" />
        </div>
      </div>

      {/* Footer hint */}
      <div className="text-center">
        <p className="text-[11px] text-brand-muted/70 font-medium">
          Premium Personal Finance Experience
        </p>
      </div>
    </div>
  );
};
