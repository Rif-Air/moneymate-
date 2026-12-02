import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Button } from '../ui/Button';
import { ArrowRight, ChevronRight, PieChart, ShieldCheck, TrendingUp } from 'lucide-react';

export const OnboardingScreen: React.FC = () => {
  const { setCurrentScreen } = useFinance();
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      headline: 'Manage your money smarter.',
      description: 'Track your income, expenses and savings in one simple place.',
      icon: TrendingUp,
      color: 'bg-emerald-500',
      badge: 'Smart Tracking',
      stat: 'Rs. 185,000 Total Managed',
    },
    {
      headline: 'Understand where your money goes.',
      description: 'Turn your transactions into clear visual insights.',
      icon: PieChart,
      color: 'bg-brand-primary',
      badge: 'Visual Analytics',
      stat: '7+ Dynamic Interactive Charts',
    },
    {
      headline: 'Build better financial habits.',
      description: 'Set budgets, create savings goals and stay in control.',
      icon: ShieldCheck,
      color: 'bg-blue-600',
      badge: 'Habits & Goals',
      stat: 'Auto Budget Warnings & Forecasts',
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setCurrentScreen('auth');
    }
  };

  const handleSkip = () => {
    setCurrentScreen('auth');
  };

  const activeStepData = steps[currentStep];
  const StepIcon = activeStepData.icon;

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-between p-6 md:p-12 max-w-lg mx-auto select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-primary flex items-center justify-center text-white">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <span className="font-extrabold text-brand-dark tracking-tight">MoneyMate</span>
        </div>
        <button
          onClick={handleSkip}
          className="text-xs font-bold text-brand-muted hover:text-brand-dark px-3 py-1.5 rounded-lg transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Main Illustration Graphic */}
      <div className="my-auto py-8 text-center flex flex-col items-center">
        <div className="relative mb-8">
          {/* Subtle Glow */}
          <div className="w-44 h-44 rounded-full bg-brand-mint/80 absolute inset-0 -m-3 blur-xl opacity-70 animate-pulse" />
          
          <div className="relative w-36 h-36 rounded-3xl bg-white border border-brand-border/80 shadow-card flex items-center justify-center text-brand-primary p-6">
            <div className={`w-20 h-20 rounded-2xl ${activeStepData.color} text-white flex items-center justify-center shadow-md`}>
              <StepIcon size={40} />
            </div>
          </div>

          {/* Floating Pill */}
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white px-3 py-1 rounded-full border border-brand-border shadow-soft text-[11px] font-bold text-brand-primary whitespace-nowrap">
            {activeStepData.badge}
          </div>
        </div>

        <h2 className="text-2xl md:text-3xl font-extrabold text-brand-dark tracking-tight leading-tight max-w-xs">
          {activeStepData.headline}
        </h2>
        <p className="text-sm text-brand-muted mt-3 max-w-sm leading-relaxed">
          {activeStepData.description}
        </p>

        {/* Feature Stat Pill */}
        <div className="mt-5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-mint/60 border border-brand-mintDark/60 text-xs font-semibold text-brand-primary">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-ping" />
          <span>{activeStepData.stat}</span>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="space-y-6">
        {/* Step indicator dots */}
        <div className="flex items-center justify-center gap-2">
          {steps.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentStep(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                currentStep === index ? 'w-8 bg-brand-primary' : 'w-2 bg-gray-300 hover:bg-gray-400'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          {currentStep === steps.length - 1 ? (
            <Button
              size="lg"
              variant="primary"
              onClick={() => setCurrentScreen('auth')}
              className="w-full text-base"
              rightIcon={<ArrowRight size={18} />}
            >
              Get Started
            </Button>
          ) : (
            <Button
              size="lg"
              variant="primary"
              onClick={handleNext}
              className="w-full text-base"
              rightIcon={<ChevronRight size={18} />}
            >
              Continue
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
