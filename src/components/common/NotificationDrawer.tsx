import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  ArrowDownLeft,
  Calendar,
  Target,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const NotificationDrawer: React.FC = () => {
  const {
    isNotificationDrawerOpen,
    setIsNotificationDrawerOpen,
    budgets,
    transactions,
    accounts,
    goals,
    user,
    setCurrentScreen,
  } = useFinance();

  if (!isNotificationDrawerOpen) return null;

  // Real dynamic notifications calculated from stored user data
  const dynamicAlerts: {
    id: string;
    title: string;
    message: string;
    type: 'budget_warning' | 'info' | 'goal';
    actionScreen?: string;
  }[] = [];

  // 1. Budget alerts
  budgets.forEach(b => {
    const spent = transactions
      .filter(t => t.type === 'expense' && t.category === b.category)
      .reduce((s, t) => s + t.amount, 0);

    const ratio = spent / b.amount;
    if (ratio >= 0.8) {
      dynamicAlerts.push({
        id: `alert_bud_${b.id}`,
        title: `Budget Alert: ${b.category}`,
        message: `You have utilized ${(ratio * 100).toFixed(0)}% of your ${formatCurrency(b.amount, user.currency)} limit (${formatCurrency(spent, user.currency)} spent).`,
        type: 'budget_warning',
        actionScreen: 'budgets',
      });
    }
  });

  // 2. Goal completion alerts
  goals.forEach(g => {
    if (g.current_amount >= g.target_amount) {
      dynamicAlerts.push({
        id: `alert_goal_${g.id}`,
        title: `Goal Achieved: ${g.name}`,
        message: `Congratulations! You reached 100% of your savings target of ${formatCurrency(g.target_amount, user.currency)}!`,
        type: 'goal',
        actionScreen: 'goals',
      });
    }
  });

  // 3. Welcome / Status notice
  if (accounts.length === 0) {
    dynamicAlerts.push({
      id: 'alert_welcome',
      title: 'Get Started with MoneyMate',
      message: 'Create your first account to record income, expenses, and track your cashflow.',
      type: 'info',
      actionScreen: 'accounts',
    });
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-brand-dark/40 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={() => setIsNotificationDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="p-5 border-b border-brand-border/70 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-brand-dark">Notifications & Alerts</h2>
              <p className="text-xs text-brand-muted mt-0.5">Real-time alerts derived from your finances</p>
            </div>
            <button
              onClick={() => setIsNotificationDrawerOpen(false)}
              className="p-1.5 rounded-full text-brand-muted hover:text-brand-dark hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {dynamicAlerts.length === 0 ? (
              <div className="text-center py-12 text-brand-muted">
                <ShieldCheck size={32} className="mx-auto mb-2 text-brand-primary" />
                <p className="text-sm font-semibold text-brand-dark">All clear!</p>
                <p className="text-xs">No pending budget warnings or alerts.</p>
              </div>
            ) : (
              dynamicAlerts.map(item => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.actionScreen) {
                      setCurrentScreen(item.actionScreen as any);
                      setIsNotificationDrawerOpen(false);
                    }
                  }}
                  className="p-3.5 rounded-2xl border bg-brand-mint/40 border-brand-mintDark/80 text-brand-dark shadow-xs cursor-pointer hover:bg-brand-mint/60 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 p-2 rounded-xl bg-white shadow-soft shrink-0">
                      {item.type === 'budget_warning' ? (
                        <AlertTriangle size={16} className="text-financial-warning" />
                      ) : item.type === 'goal' ? (
                        <Target size={16} className="text-brand-primary" />
                      ) : (
                        <Info size={16} className="text-brand-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-brand-dark">{item.title}</h4>
                      <p className="text-xs mt-1 text-brand-muted leading-relaxed">{item.message}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
