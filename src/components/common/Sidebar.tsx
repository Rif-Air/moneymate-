import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Target,
  BarChart3,
  CalendarClock,
  FileSpreadsheet,
  Bot,
  Settings,
  User,
  PlusCircle,
  LogOut,
} from 'lucide-react';
import { ScreenType, useFinance } from '../../context/FinanceContext';
import { cn } from '../../utils/formatters';

interface NavItem {
  id: ScreenType;
  label: string;
  icon: any;
  badge?: string;
}

export const Sidebar: React.FC = () => {
  const {
    currentScreen,
    setCurrentScreen,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
    setIsAuthenticated,
  } = useFinance();

  const mainNavItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'income', label: 'Income', icon: TrendingUp },
    { id: 'expenses', label: 'Expenses', icon: TrendingDown },
    { id: 'accounts', label: 'Accounts & Cards', icon: Wallet },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'budgets', label: 'Budgets', icon: PiggyBank },
    { id: 'goals', label: 'Savings Goals', icon: Target },
    { id: 'recurring', label: 'Recurring Bills', icon: CalendarClock },
    { id: 'reports', label: 'Financial Reports', icon: FileSpreadsheet },
    { id: 'ai-assistant', label: 'AI Advisor', icon: Bot, badge: 'AI' },
  ];

  const secondaryNavItems: NavItem[] = [
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-brand-border/70 h-screen sticky top-0 shrink-0 select-none">
      {/* Brand Logo Header */}
      <div className="p-6 pb-5 border-b border-brand-border/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-primary flex items-center justify-center text-white shadow-md shadow-brand-primary/20">
            <svg
              className="w-6 h-6"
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
          <div>
            <span className="text-xl font-black text-brand-dark tracking-tight block leading-tight">
              Money<span className="text-brand-primary">Mate</span>
            </span>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-brand-muted block">
              Track • Plan • Grow
            </span>
          </div>
        </div>
      </div>

      {/* Quick Action Button */}
      <div className="px-5 py-4">
        <button
          onClick={() => {
            setAddTransactionInitialType('expense');
            setIsAddTransactionOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-primary text-white text-sm font-semibold rounded-xl hover:bg-brand-hover shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
        >
          <PlusCircle size={18} />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Main Navigation Items */}
      <div className="flex-1 overflow-y-auto px-3.5 py-2 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-brand-muted/70 px-3 py-1.5">
          Finance Management
        </div>
        {mainNavItems.map(item => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentScreen(item.id)}
              className={cn(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150',
                isActive
                  ? 'bg-brand-mint text-brand-primary shadow-xs font-bold'
                  : 'text-brand-muted hover:text-brand-dark hover:bg-gray-100/70'
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={19}
                  className={cn(
                    'transition-colors',
                    isActive ? 'text-brand-primary' : 'text-brand-muted'
                  )}
                />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-brand-primary text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 text-[11px] font-bold uppercase tracking-wider text-brand-muted/70 px-3 py-1.5">
          Preferences
        </div>
        {secondaryNavItems.map(item => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentScreen(item.id)}
              className={cn(
                'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150',
                isActive
                  ? 'bg-brand-mint text-brand-primary shadow-xs font-bold'
                  : 'text-brand-muted hover:text-brand-dark hover:bg-gray-100/70'
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={19}
                  className={cn(
                    'transition-colors',
                    isActive ? 'text-brand-primary' : 'text-brand-muted'
                  )}
                />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom User & Sign Out */}
      <div className="p-4 border-t border-brand-border/60">
        <button
          onClick={() => {
            setIsAuthenticated(false);
            setCurrentScreen('auth');
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-financial-negative hover:bg-red-50 transition-colors"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
