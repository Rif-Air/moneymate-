import React from 'react';
import {
  Eye,
  EyeOff,
  Sparkles,
  Plus,
  Cloud,
  CloudOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Button } from '../ui/Button';

export const Header: React.FC = () => {
  const {
    user,
    showBalance,
    setShowBalance,
    setCurrentScreen,
    currentScreen,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
    syncState,
    pendingSyncCount,
    syncNow,
    isCloudAccount,
  } = useFinance();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'dashboard':
        return `${getGreeting()}, ${user.name.split(' ')[0]}`;
      case 'transactions':
        return 'Transaction History';
      case 'income':
        return 'Income Management';
      case 'expenses':
        return 'Expense Breakdown';
      case 'accounts':
        return 'Accounts & Wallets';
      case 'analytics':
        return 'Financial Analytics';
      case 'budgets':
        return 'Monthly Budgets';
      case 'goals':
        return 'Savings Goals';
      case 'recurring':
        return 'Recurring & Bills';
      case 'reports':
        return 'Financial Reports';
      case 'ai-assistant':
        return 'AI Financial Advisor';
      case 'settings':
        return 'Preferences & Settings';
      case 'profile':
        return 'User Profile';
      default:
        return 'MoneyMate';
    }
  };

  const renderSyncBadge = () => {
    if (!isCloudAccount) {
      return (
        <button
          onClick={() => setCurrentScreen('settings')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-brand-muted text-[11px] font-bold hover:bg-gray-200/70 transition-colors"
          title="Using local offline storage only"
        >
          <CloudOff size={12} />
          <span className="hidden sm:inline">Local Offline</span>
        </button>
      );
    }

    if (syncState === 'syncing') {
      return (
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
          <RefreshCw size={12} className="animate-spin" />
          <span className="hidden sm:inline">Syncing...</span>
        </span>
      );
    }

    if (syncState === 'offline' || syncState === 'pending') {
      return (
        <button
          onClick={syncNow}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] font-bold"
          title="Saved offline — will sync automatically when online"
        >
          <CloudOff size={12} />
          <span>
            {pendingSyncCount > 0 ? `Offline (${pendingSyncCount} pending)` : 'Offline'}
          </span>
        </button>
      );
    }

    if (syncState === 'error') {
      return (
        <button
          onClick={syncNow}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-financial-negative text-[11px] font-bold"
          title="Tap to retry sync"
        >
          <AlertCircle size={12} />
          <span>Retry Sync</span>
        </button>
      );
    }

    return (
      <button
        onClick={syncNow}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-financial-positive border border-emerald-200/60 text-[11px] font-bold hover:bg-emerald-100 transition-colors"
        title="All data synced across Phone & Laptop. Tap to refresh."
      >
        <CheckCircle2 size={12} />
        <span className="hidden sm:inline">Synced</span>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 bg-brand-bg/90 backdrop-blur-md border-b border-brand-border/60 px-4 md:px-8 py-3.5 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        {/* Left: Greeting / Screen title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-xl font-extrabold text-brand-dark tracking-tight truncate">
                {getScreenTitle()}
              </h1>
              {currentScreen === 'dashboard' && (
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-1 rounded-full text-brand-muted hover:text-brand-dark hover:bg-gray-100 transition-colors shrink-0"
                  title={showBalance ? 'Hide balances' : 'Show balances'}
                >
                  {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              )}
            </div>
            <p className="text-xs text-brand-muted hidden sm:block">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        {/* Right: Sync Badge + Actions */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {renderSyncBadge()}

          {currentScreen !== 'ai-assistant' && (
            <button
              onClick={() => setCurrentScreen('ai-assistant')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-mint text-brand-primary text-xs font-semibold hover:bg-brand-mintDark transition-colors shadow-xs"
            >
              <Sparkles size={14} className="text-brand-secondary animate-pulse" />
              <span>Ask AI</span>
            </button>
          )}

          <div className="hidden lg:flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setAddTransactionInitialType('expense');
                setIsAddTransactionOpen(true);
              }}
              leftIcon={<Plus size={16} />}
            >
              New Transaction
            </Button>
          </div>

          {/* User Profile Avatar */}
          <button
            onClick={() => setCurrentScreen('profile')}
            className="flex items-center gap-2 p-1 rounded-xl hover:bg-white hover:shadow-soft border border-transparent hover:border-brand-border transition-all"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-brand-mintDark bg-brand-primary text-white flex items-center justify-center font-bold text-xs">
              {user.profile_image ? (
                <img src={user.profile_image} alt={user.name} className="w-full h-full object-cover" />
              ) : user.name ? (
                user.name.charAt(0).toUpperCase()
              ) : (
                'U'
              )}
            </div>
            <div className="text-left hidden xl:block">
              <span className="text-xs font-bold text-brand-dark block leading-none">{user.name}</span>
              <span className="text-[10px] text-brand-muted">{user.currency}</span>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
