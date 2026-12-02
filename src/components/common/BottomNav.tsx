import React, { useState } from 'react';
import {
  Home,
  ArrowLeftRight,
  Plus,
  BarChart3,
  User,
  ArrowDownLeft,
  ArrowUpRight,
  Repeat,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { cn } from '../../utils/formatters';

export const BottomNav: React.FC = () => {
  const {
    currentScreen,
    setCurrentScreen,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
  } = useFinance();

  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);

  const handleOpenAdd = (type: 'expense' | 'income' | 'transfer') => {
    setIsQuickMenuOpen(false);
    setAddTransactionInitialType(type);
    setIsAddTransactionOpen(true);
  };

  return (
    <>
      {/* Quick Action Floating Menu Backdrop */}
      {isQuickMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-brand-dark/40 backdrop-blur-xs transition-opacity animate-in fade-in"
          onClick={() => setIsQuickMenuOpen(false)}
        />
      )}

      {/* Floating Action Menu popup */}
      {isQuickMenuOpen && (
        <div className="lg:hidden fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 animate-in slide-in-from-bottom-6 duration-200">
          <button
            onClick={() => handleOpenAdd('income')}
            className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white shadow-modal border border-brand-border text-brand-dark font-bold text-xs hover:bg-gray-50 active:scale-95 transition-all"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-100 text-brand-primary flex items-center justify-center">
              <ArrowDownLeft size={16} />
            </div>
            <span>Add Income</span>
          </button>

          <button
            onClick={() => handleOpenAdd('expense')}
            className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white shadow-modal border border-brand-border text-brand-dark font-bold text-xs hover:bg-gray-50 active:scale-95 transition-all"
          >
            <div className="w-7 h-7 rounded-full bg-red-100 text-financial-negative flex items-center justify-center">
              <ArrowUpRight size={16} />
            </div>
            <span>Add Expense</span>
          </button>

          <button
            onClick={() => handleOpenAdd('transfer')}
            className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white shadow-modal border border-brand-border text-brand-dark font-bold text-xs hover:bg-gray-50 active:scale-95 transition-all"
          >
            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <Repeat size={16} />
            </div>
            <span>Transfer Funds</span>
          </button>
        </div>
      )}

      {/* Bottom Nav Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-brand-border/70 py-1.5 px-3 select-none pb-safe">
        <div className="max-w-md mx-auto flex items-center justify-between relative">
          {/* Home */}
          <button
            onClick={() => {
              setIsQuickMenuOpen(false);
              setCurrentScreen('dashboard');
            }}
            className={cn(
              'flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-colors',
              currentScreen === 'dashboard' ? 'text-brand-primary' : 'text-brand-muted hover:text-brand-dark'
            )}
          >
            <Home size={22} strokeWidth={currentScreen === 'dashboard' ? 2.5 : 1.8} />
            <span className="text-[10px] font-bold mt-1">Home</span>
          </button>

          {/* Transactions */}
          <button
            onClick={() => {
              setIsQuickMenuOpen(false);
              setCurrentScreen('transactions');
            }}
            className={cn(
              'flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-colors',
              currentScreen === 'transactions' ? 'text-brand-primary' : 'text-brand-muted hover:text-brand-dark'
            )}
          >
            <ArrowLeftRight size={22} strokeWidth={currentScreen === 'transactions' ? 2.5 : 1.8} />
            <span className="text-[10px] font-bold mt-1">Transactions</span>
          </button>

          {/* Center Floating Plus Button */}
          <div className="relative -top-4">
            <button
              onClick={() => setIsQuickMenuOpen(!isQuickMenuOpen)}
              className={cn(
                'w-12 h-12 rounded-full bg-brand-primary text-white flex items-center justify-center shadow-lg shadow-brand-primary/35 active:scale-95 transition-transform duration-200 ring-4 ring-white',
                isQuickMenuOpen && 'rotate-45 bg-brand-dark'
              )}
              aria-label="Add Transaction"
            >
              <Plus size={24} strokeWidth={2.5} />
            </button>
          </div>

          {/* Analytics */}
          <button
            onClick={() => {
              setIsQuickMenuOpen(false);
              setCurrentScreen('analytics');
            }}
            className={cn(
              'flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-colors',
              currentScreen === 'analytics' ? 'text-brand-primary' : 'text-brand-muted hover:text-brand-dark'
            )}
          >
            <BarChart3 size={22} strokeWidth={currentScreen === 'analytics' ? 2.5 : 1.8} />
            <span className="text-[10px] font-bold mt-1">Analytics</span>
          </button>

          {/* Profile */}
          <button
            onClick={() => {
              setIsQuickMenuOpen(false);
              setCurrentScreen('profile');
            }}
            className={cn(
              'flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-colors',
              currentScreen === 'profile' ? 'text-brand-primary' : 'text-brand-muted hover:text-brand-dark'
            )}
          >
            <User size={22} strokeWidth={currentScreen === 'profile' ? 2.5 : 1.8} />
            <span className="text-[10px] font-bold mt-1">Profile</span>
          </button>
        </div>
      </nav>
    </>
  );
};
