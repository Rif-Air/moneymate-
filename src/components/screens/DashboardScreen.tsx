import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Repeat,
  BarChart3,
  TrendingUp,
  Plus,
  ChevronRight,
  Eye,
  EyeOff,
  Sparkles,
  Wallet,
  Inbox,
  Bot,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/formatters';

/**
 * Smooth animated count-up hook for financial KPIs
 */
function useAnimatedNumber(target: number, duration = 550): number {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    let frameId: number;
    const startValue = display;
    const diff = target - startValue;
    if (Math.abs(diff) < 0.01) {
      setDisplay(target);
      return;
    }

    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // cubic ease-out
      setDisplay(startValue + diff * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target]);

  return display;
}

export const DashboardScreen: React.FC = () => {
  const {
    user,
    totalBalance,
    totalIncome,
    totalExpenses,
    monthlySavings,
    monthlySavingsRate,
    transactions,
    accounts,
    categories,
    showBalance,
    setShowBalance,
    setCurrentScreen,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
    setIsAddAccountOpen,
    setSelectedTransaction,
  } = useFinance();

  const hasTransactions = transactions.length > 0;
  const hasAccounts = accounts.length > 0;

  const animatedBalance = useAnimatedNumber(totalBalance);
  const animatedIncome = useAnimatedNumber(totalIncome);
  const animatedExpenses = useAnimatedNumber(totalExpenses);
  const animatedSavings = useAnimatedNumber(monthlySavings);

  // Real balance trajectory curve inside the Hero Balance Card
  const balanceTrendData = useMemo(() => {
    if (!hasTransactions) {
      if (totalBalance > 0) {
        return [
          { label: 'Start', balance: totalBalance * 0.92 },
          { label: 'Now', balance: totalBalance },
        ];
      }
      // Clean flat zero-state baseline curve
      return [
        { label: 'Day 1', balance: 0 },
        { label: 'Day 2', balance: 0 },
        { label: 'Day 3', balance: 0 },
        { label: 'Day 4', balance: 0 },
        { label: 'Today', balance: 0 },
      ];
    }

    // Reconstruct historical balance steps backwards from current totalBalance
    const chronological = [...transactions].slice(0, 8);
    let running = totalBalance;
    const points: { label: string; balance: number }[] = [
      { label: 'Now', balance: running },
    ];

    for (const tx of chronological) {
      if (tx.type === 'income') {
        running -= tx.amount;
      } else if (tx.type === 'expense') {
        running += tx.amount;
      }
      points.unshift({
        label: formatDate(tx.date),
        balance: Math.max(0, running),
      });
    }

    return points;
  }, [hasTransactions, transactions, totalBalance]);

  // Calculate last 7 days from actual transactions
  const spendingOverviewData = useMemo(() => {
    const days: { day: string; spending: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });

      const spentOnDay = transactions
        .filter(t => t.type === 'expense' && t.date === dateStr)
        .reduce((sum, t) => sum + t.amount, 0);

      days.push({ day: dayName, spending: spentOnDay });
    }
    return days;
  }, [transactions]);

  const recentTransactions = transactions.slice(0, 5);

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Zero Accounts Callout if no accounts yet */}
      {!hasAccounts && (
        <div className="p-5 rounded-3xl bg-brand-mint border border-brand-mintDark flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-card-enter shadow-soft">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-sm">
              <Wallet size={24} />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-extrabold text-brand-dark">
                Welcome to MoneyMate!
              </h3>
              <p className="text-xs text-brand-muted mt-0.5">
                Start completely clean: create your first bank, savings, or cash account to begin tracking.
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddAccountOpen(true)}
            leftIcon={<Plus size={16} />}
            className="shrink-0"
          >
            Create First Account
          </Button>
        </div>
      )}

      {/* Hero Section: Balance Card & Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Balance Card with Animated Trend Sparkline */}
        <div className="lg:col-span-6 xl:col-span-5 animate-card-enter" style={{ animationDelay: '40ms' }}>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B5740] via-[#0F6B4F] to-[#168564] text-white p-6 md:p-7 shadow-premium flex flex-col justify-between min-h-[240px] hero-shine transition-transform duration-300 hover:-translate-y-0.5">
            <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute right-0 bottom-0 w-32 h-32 rounded-full bg-brand-mint/10 blur-xl pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-white/80 uppercase">
                  Total Stored Balance
                </span>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/90 transition-colors"
                  aria-label="Toggle balance visibility"
                >
                  {showBalance ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
              </div>

              {/* Dynamic Animated Balance Amount */}
              <div className="mt-2.5">
                <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight tabular-nums">
                  {showBalance ? formatCurrency(animatedBalance, user.currency) : '••••••••••'}
                </h2>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs font-semibold text-emerald-200">
                    {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'} active
                  </span>
                  {totalIncome > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200">
                      <TrendingUp size={11} /> {monthlySavingsRate}% saved
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Live Animated Wealth Sparkline Graph inside Card (Matching Image 1) */}
            <div className="relative z-10 h-16 w-full mt-3 -mx-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={balanceTrendData} margin={{ top: 6, right: 6, left: 6, bottom: 2 }}>
                  <defs>
                    <linearGradient id="heroBalanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6EE7B7" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="#6EE7B7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.35)', strokeWidth: 1, strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-brand-dark/95 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-lg border border-white/15">
                            <span className="text-emerald-300 block">{payload[0].payload.label}</span>
                            <span>{formatCurrency(payload[0].value as number, user.currency)}</span>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="#A7F3D0"
                    strokeWidth={2.5}
                    fill="url(#heroBalanceGrad)"
                    animationDuration={900}
                    dot={hasTransactions ? { r: 2.5, fill: '#ECFDF5', strokeWidth: 0 } : false}
                    activeDot={{ r: 4.5, fill: '#FFFFFF', stroke: '#0F6B4F', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Footer bar */}
            <div className="relative z-10 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-white/85">
              <span>{hasTransactions ? `${transactions.length} recorded transactions` : 'Zero transactions recorded'}</span>
              <button
                onClick={() => setCurrentScreen('accounts')}
                className="font-bold text-emerald-200 hover:text-white flex items-center gap-1 transition-colors"
              >
                <span>Accounts</span>
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* 3 Summary Cards */}
        <div className="lg:col-span-6 xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {/* Income Card */}
          <Card
            variant="default"
            hoverEffect
            className="flex flex-col justify-between p-5 animate-card-enter"
            style={{ animationDelay: '90ms' }}
            onClick={() => setCurrentScreen('income')}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                Total Income
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-financial-positive flex items-center justify-center">
                <ArrowDownLeft size={17} />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-xl md:text-2xl font-black text-brand-dark block tabular-nums">
                {showBalance ? formatCurrency(animatedIncome, user.currency, false) : '••••••'}
              </span>
              <span className="text-[11px] text-brand-muted font-medium mt-1 block">
                {hasTransactions ? 'All time deposits' : 'No income added yet'}
              </span>
            </div>
          </Card>

          {/* Expenses Card */}
          <Card
            variant="default"
            hoverEffect
            className="flex flex-col justify-between p-5 animate-card-enter"
            style={{ animationDelay: '140ms' }}
            onClick={() => setCurrentScreen('expenses')}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                Total Expenses
              </span>
              <div className="w-8 h-8 rounded-xl bg-red-50 text-financial-negative flex items-center justify-center">
                <ArrowUpRight size={17} />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-xl md:text-2xl font-black text-brand-dark block tabular-nums">
                {showBalance ? formatCurrency(animatedExpenses, user.currency, false) : '••••••'}
              </span>
              <span className="text-[11px] text-brand-muted font-medium mt-1 block">
                {hasTransactions ? 'All time outflow' : 'No expenses added yet'}
              </span>
            </div>
          </Card>

          {/* Savings Card */}
          <Card
            variant="default"
            hoverEffect
            className="flex flex-col justify-between p-5 animate-card-enter"
            style={{ animationDelay: '190ms' }}
            onClick={() => setCurrentScreen('analytics')}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                Net Savings
              </span>
              <div className="w-8 h-8 rounded-xl bg-brand-mint text-brand-primary flex items-center justify-center">
                <Sparkles size={17} />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-xl md:text-2xl font-black text-brand-primary block tabular-nums">
                {showBalance ? formatCurrency(animatedSavings, user.currency, false) : '••••••'}
              </span>
              <span className="text-[11px] text-brand-primary font-bold mt-1 block">
                {monthlySavingsRate}% savings rate
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 animate-card-enter" style={{ animationDelay: '220ms' }}>
        <button
          onClick={() => {
            setAddTransactionInitialType('income');
            setIsAddTransactionOpen(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-primary/40 shadow-soft hover:shadow-card hover:-translate-y-0.5 active:scale-[0.98] transition-all text-center group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-financial-positive flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <ArrowDownLeft size={20} />
          </div>
          <span className="text-xs font-bold text-brand-dark">Add Income</span>
        </button>

        <button
          onClick={() => {
            setAddTransactionInitialType('expense');
            setIsAddTransactionOpen(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-primary/40 shadow-soft hover:shadow-card hover:-translate-y-0.5 active:scale-[0.98] transition-all text-center group"
        >
          <div className="w-10 h-10 rounded-xl bg-red-50 text-financial-negative flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <ArrowUpRight size={20} />
          </div>
          <span className="text-xs font-bold text-brand-dark">Add Expense</span>
        </button>

        <button
          onClick={() => {
            setAddTransactionInitialType('transfer');
            setIsAddTransactionOpen(true);
          }}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-primary/40 shadow-soft hover:shadow-card hover:-translate-y-0.5 active:scale-[0.98] transition-all text-center group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <Repeat size={20} />
          </div>
          <span className="text-xs font-bold text-brand-dark">Transfer</span>
        </button>

        <button
          onClick={() => setIsAddAccountOpen(true)}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-primary/40 shadow-soft hover:shadow-card hover:-translate-y-0.5 active:scale-[0.98] transition-all text-center group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <Wallet size={20} />
          </div>
          <span className="text-xs font-bold text-brand-dark">Add Account</span>
        </button>

        <button
          onClick={() => setCurrentScreen('analytics')}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-primary/40 shadow-soft hover:shadow-card hover:-translate-y-0.5 active:scale-[0.98] transition-all text-center group"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-mint text-brand-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <BarChart3 size={20} />
          </div>
          <span className="text-xs font-bold text-brand-dark">Analytics</span>
        </button>

        <button
          onClick={() => setCurrentScreen('ai-assistant')}
          className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-white border border-brand-border/70 hover:border-brand-primary/40 shadow-soft hover:shadow-card hover:-translate-y-0.5 active:scale-[0.98] transition-all text-center group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-brand-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
            <Bot size={20} />
          </div>
          <span className="text-xs font-bold text-brand-dark">AI Assistant</span>
        </button>
      </div>

      {/* Spending Overview & Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-card-enter" style={{ animationDelay: '260ms' }}>
        <div className="lg:col-span-7">
          <Card className="p-5 md:p-6 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm md:text-base font-bold text-brand-dark">Spending Overview</h3>
                <p className="text-xs text-brand-muted">Last 7 days outflow</p>
              </div>
              {hasTransactions && (
                <button
                  onClick={() => setCurrentScreen('analytics')}
                  className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1"
                >
                  <span>Full Analytics</span>
                  <ChevronRight size={14} />
                </button>
              )}
            </div>

            {hasTransactions && totalExpenses > 0 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={spendingOverviewData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#66756F' }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#66756F' }}
                      tickFormatter={val => `Rs. ${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(15, 107, 79, 0.04)' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white p-2.5 rounded-xl shadow-card border border-brand-border text-xs">
                              <span className="font-bold text-brand-dark block">{payload[0].payload.day}</span>
                              <span className="text-financial-negative font-semibold">
                                Spent: {formatCurrency(payload[0].value as number, user.currency)}
                              </span>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="spending" fill="#0F6B4F" radius={[6, 6, 0, 0]} maxBarSize={32} animationDuration={700} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-56 flex flex-col items-center justify-center text-center p-6 bg-gray-50/50 rounded-2xl border border-dashed border-brand-border">
                <BarChart3 size={32} className="text-brand-muted/50 mb-2" />
                <h4 className="text-xs font-bold text-brand-dark">No Expense Activity Yet</h4>
                <p className="text-[11px] text-brand-muted mt-1 max-w-xs">
                  Your daily spending chart will generate dynamically as you record transactions.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAddTransactionInitialType('expense');
                    setIsAddTransactionOpen(true);
                  }}
                  className="mt-3"
                  leftIcon={<Plus size={14} />}
                >
                  Record an Expense
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Accounts / Wallets */}
        <div className="lg:col-span-5">
          <Card className="p-5 md:p-6 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-brand-dark">My Accounts</h3>
                  <p className="text-xs text-brand-muted">{accounts.length} active wallets</p>
                </div>
                <button
                  onClick={() => setCurrentScreen('accounts')}
                  className="text-xs font-bold text-brand-primary hover:underline"
                >
                  Manage →
                </button>
              </div>

              {hasAccounts ? (
                <div className="space-y-2.5">
                  {accounts.map(acc => (
                    <div
                      key={acc.id}
                      onClick={() => setCurrentScreen('accounts')}
                      className="p-3 rounded-2xl border border-brand-border/60 hover:border-brand-primary/40 bg-gray-50/50 hover:bg-white transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: acc.color || '#0F6B4F' }}
                        >
                          <Wallet size={17} />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-brand-dark block truncate max-w-[130px] sm:max-w-[180px]">
                            {acc.name}
                          </span>
                          <span className="text-[10px] text-brand-muted">
                            {acc.type} {acc.account_number ? `• ${acc.account_number}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-brand-dark">
                        {showBalance ? formatCurrency(acc.balance, acc.currency) : '••••••'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-gray-50/50 rounded-2xl border border-dashed border-brand-border p-4">
                  <Wallet size={28} className="text-brand-muted/50 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-brand-dark">No Accounts Created</p>
                  <p className="text-[11px] text-brand-muted mt-0.5 mb-3">
                    Add a bank or cash wallet to begin tracking.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsAddAccountOpen(true)}
                    leftIcon={<Plus size={14} />}
                  >
                    Add Account
                  </Button>
                </div>
              )}
            </div>

            {hasAccounts && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsAddAccountOpen(true)}
                className="w-full mt-4"
                leftIcon={<Plus size={14} />}
              >
                Add Another Account
              </Button>
            )}
          </Card>
        </div>
      </div>

      {/* Recent Transactions Section */}
      <div className="animate-card-enter" style={{ animationDelay: '300ms' }}>
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="text-base md:text-lg font-bold text-brand-dark">Recent Transactions</h3>
            <p className="text-xs text-brand-muted">Latest financial movements</p>
          </div>
          {hasTransactions && (
            <button
              onClick={() => setCurrentScreen('transactions')}
              className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1"
            >
              <span>See All ({transactions.length})</span>
              <ChevronRight size={14} />
            </button>
          )}
        </div>

        {hasTransactions ? (
          <Card className="p-2 sm:p-3 divide-y divide-brand-border/50">
            {recentTransactions.map(tx => {
              const cat = categories.find(c => c.name === tx.category);
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';

              return (
                <div
                  key={tx.id}
                  onClick={() => setSelectedTransaction(tx)}
                  className="p-3 sm:p-3.5 rounded-xl hover:bg-gray-50/80 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                      style={{
                        backgroundColor: cat?.bgLight || '#F3F4F6',
                        color: cat?.color || '#0F6B4F',
                      }}
                    >
                      <CategoryIcon name={cat?.icon || 'CircleDollarSign'} size={19} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-brand-dark truncate">
                        {tx.description}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-brand-muted font-medium">
                          {tx.category}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span className="text-[10px] text-brand-muted">
                          {formatDate(tx.date)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-black block ${
                        isIncome
                          ? 'text-financial-positive'
                          : isTransfer
                          ? 'text-blue-600'
                          : 'text-brand-dark'
                      }`}
                    >
                      {isIncome ? '+' : isTransfer ? '' : '-'}
                      {formatCurrency(tx.amount, user.currency)}
                    </span>
                    <span className="text-[10px] text-brand-muted uppercase font-semibold">
                      {tx.payment_method}
                    </span>
                  </div>
                </div>
              );
            })}
          </Card>
        ) : (
          <Card className="p-8 text-center bg-white/70">
            <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto text-brand-muted mb-3">
              <Inbox size={28} />
            </div>
            <h4 className="text-sm font-bold text-brand-dark">No transactions yet</h4>
            <p className="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
              Add your first income or expense to start tracking your financial journey.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setAddTransactionInitialType('income');
                  setIsAddTransactionOpen(true);
                }}
                leftIcon={<Plus size={14} />}
              >
                Add Income
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAddTransactionInitialType('expense');
                  setIsAddTransactionOpen(true);
                }}
                leftIcon={<Plus size={14} />}
              >
                Add Expense
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
