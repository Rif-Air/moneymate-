import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency } from '../../utils/formatters';
import {
  BarChart3,
  Bot,
  PieChart as PieIcon,
  TrendingUp,
  Inbox,
  Plus,
} from 'lucide-react';

export const AnalyticsScreen: React.FC = () => {
  const {
    transactions,
    categories,
    accounts,
    user,
    totalIncome,
    totalExpenses,
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    setCurrentScreen,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
  } = useFinance();

  const [spendingTimeframe, setSpendingTimeframe] = useState<'7D' | '30D' | '3M' | '6M' | '1Y'>('30D');

  const hasTransactions = transactions.length > 0;
  const hasExpenses = transactions.some(t => t.type === 'expense');
  const hasIncome = transactions.some(t => t.type === 'income');

  // 1. Dynamic Monthly Income vs Expense from actual transactions
  const monthlyComparisonData = useMemo(() => {
    if (!hasTransactions) return [];

    const monthMap = new Map<string, { month: string; income: number; expenses: number; savings: number }>();

    transactions.forEach(t => {
      const d = new Date(t.date);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });

      const entry = monthMap.get(key) || { month: monthName, income: 0, expenses: 0, savings: 0 };
      if (t.type === 'income') entry.income += t.amount;
      if (t.type === 'expense') entry.expenses += t.amount;
      entry.savings = Math.max(0, entry.income - entry.expenses);
      monthMap.set(key, entry);
    });

    return Array.from(monthMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([_, val]) => val);
  }, [transactions, hasTransactions]);

  // 2. Expense By Category Donut Data from actual stored records
  const categorySpending = useMemo(() => {
    const expenseTxs = transactions.filter(t => t.type === 'expense');
    if (expenseTxs.length === 0) return [];

    const map = new Map<string, number>();
    expenseTxs.forEach(t => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });

    const totalExp = Array.from(map.values()).reduce((sum, v) => sum + v, 0) || 1;

    return Array.from(map.entries()).map(([catName, amount]) => {
      const cat = categories.find(c => c.name === catName);
      return {
        name: catName,
        amount,
        percentage: Number(((amount / totalExp) * 100).toFixed(1)),
        color: cat?.color || '#0F6B4F',
        icon: cat?.icon || 'CircleDollarSign',
      };
    }).sort((a, b) => b.amount - a.amount);
  }, [transactions, categories]);

  // 3. Dynamic Spending Trend based on chosen timeframe
  const spendingTrendData = useMemo(() => {
    const expenseTxs = transactions.filter(t => t.type === 'expense');
    if (expenseTxs.length === 0) return [];

    const daysCount = spendingTimeframe === '7D' ? 7 : spendingTimeframe === '30D' ? 30 : 90;
    const now = new Date();
    const result: { label: string; spent: number }[] = [];

    if (spendingTimeframe === '7D') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString('en-US', { weekday: 'short' });
        const spent = expenseTxs.filter(t => t.date === dateStr).reduce((s, t) => s + t.amount, 0);
        result.push({ label, spent });
      }
    } else {
      // Group by weeks or months
      const map = new Map<string, number>();
      expenseTxs.forEach(t => {
        const d = new Date(t.date);
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        map.set(label, (map.get(label) || 0) + t.amount);
      });
      map.forEach((spent, label) => result.push({ label, spent }));
    }

    return result;
  }, [transactions, spendingTimeframe]);

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Top Banner */}
      <div className="p-5 md:p-6 rounded-3xl bg-gradient-to-r from-brand-primary to-emerald-800 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-white/10">
              <BarChart3 size={20} className="text-emerald-200" />
            </span>
            <h2 className="text-lg md:text-xl font-black">Financial Analytics Center</h2>
          </div>
          <p className="text-xs text-emerald-100 mt-1 max-w-xl">
            {hasTransactions
              ? 'Calculated dynamically from your actual stored transactions & accounts.'
              : 'Add income or expense transactions to view real-time visual insights.'}
          </p>
        </div>

        <button
          onClick={() => setCurrentScreen('ai-assistant')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-brand-primary text-xs font-bold shadow-soft hover:bg-emerald-50 transition-all shrink-0"
        >
          <Bot size={16} />
          <span>Ask AI Advisor</span>
        </button>
      </div>

      {/* When no transactions exist yet, show clean guidance */}
      {!hasTransactions ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <BarChart3 size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Financial Data Recorded Yet</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            Analytics and charts generate purely from your real stored transactions. Add your first income or expense to see your charts come alive!
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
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
      ) : (
        <>
          {/* Charts Row 1: Income vs Expense & Donut Category */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 1. Income vs Expense Chart */}
            <div className="lg:col-span-7">
              <Card className="p-5 md:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm md:text-base font-bold text-brand-dark">1. Income vs Expense</h3>
                    <p className="text-xs text-brand-muted">Monthly comparative balance analysis</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-brand-primary">
                      <span className="w-2.5 h-2.5 rounded-sm bg-brand-primary" /> Income
                    </span>
                    <span className="flex items-center gap-1.5 text-financial-negative">
                      <span className="w-2.5 h-2.5 rounded-sm bg-financial-negative" /> Expense
                    </span>
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyComparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#66756F' }} />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: '#66756F' }}
                        tickFormatter={val => `Rs. ${(val / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-white p-3 rounded-xl shadow-card border border-brand-border text-xs space-y-1">
                                <span className="font-bold text-brand-dark block">{payload[0].payload.month}</span>
                                <div className="text-brand-primary font-bold">
                                  Income: {formatCurrency(payload[0].value as number, user.currency)}
                                </div>
                                <div className="text-financial-negative font-bold">
                                  Expense: {formatCurrency(payload[1].value as number, user.currency)}
                                </div>
                                <div className="text-blue-600 font-bold border-t pt-1">
                                  Savings: {formatCurrency(payload[0].payload.savings, user.currency)}
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="income" fill="#0F6B4F" radius={[5, 5, 0, 0]} maxBarSize={28} />
                      <Bar dataKey="expenses" fill="#D94B4B" radius={[5, 5, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            {/* 2. Expense By Category Donut */}
            <div className="lg:col-span-5">
              <Card className="p-5 md:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-brand-dark">2. Expense by Category</h3>
                      <p className="text-xs text-brand-muted">Proportional breakdown of spend</p>
                    </div>
                    <span className="text-xs font-black text-brand-primary">
                      {formatCurrency(totalExpenses, user.currency)}
                    </span>
                  </div>

                  {hasExpenses ? (
                    <>
                      <div className="h-52 w-full relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={categorySpending}
                              cx="50%"
                              cy="50%"
                              innerRadius={55}
                              outerRadius={80}
                              paddingAngle={3}
                              dataKey="amount"
                            >
                              {categorySpending.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                    <div className="bg-white p-2.5 rounded-xl shadow-card border border-brand-border text-xs">
                                      <span className="font-bold text-brand-dark block">{data.name}</span>
                                      <span className="text-financial-negative font-bold">
                                        {formatCurrency(data.amount, user.currency)} ({data.percentage}%)
                                      </span>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>

                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-[10px] uppercase font-bold text-brand-muted">Top Spend</span>
                          <span className="text-xs font-black text-brand-dark">
                            {categorySpending[0]?.name || 'N/A'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 mt-2 max-h-36 overflow-y-auto">
                        {categorySpending.slice(0, 4).map(item => (
                          <div key={item.name} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                              <span className="text-brand-dark font-medium truncate max-w-[120px]">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-brand-muted">{item.percentage}%</span>
                              <span className="font-bold text-brand-dark">{formatCurrency(item.amount, user.currency)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="py-12 text-center text-brand-muted">
                      <PieIcon size={28} className="mx-auto mb-1.5 opacity-40" />
                      <p className="text-xs font-semibold">No expenses recorded yet</p>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>

          {/* Charts Row 2: Spending Trend & Top Ranked Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 3. Spending Trend */}
            <div className="lg:col-span-7">
              <Card className="p-5 md:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-sm md:text-base font-bold text-brand-dark">3. Spending Trend</h3>
                    <p className="text-xs text-brand-muted">Outflow velocity over chosen period</p>
                  </div>
                  <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
                    {(['7D', '30D', '3M'] as const).map(tf => (
                      <button
                        key={tf}
                        onClick={() => setSpendingTimeframe(tf)}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                          spendingTimeframe === tf
                            ? 'bg-white text-brand-primary shadow-xs'
                            : 'text-brand-muted hover:text-brand-dark'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>

                {hasExpenses ? (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={spendingTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="spendingGradReal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D94B4B" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#D94B4B" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#66756F' }} />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: '#66756F' }}
                          tickFormatter={val => `Rs. ${(val / 1000).toFixed(0)}k`}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-white p-2.5 rounded-xl shadow-card border border-brand-border text-xs">
                                  <span className="font-bold text-brand-dark block">{payload[0].payload.label}</span>
                                  <span className="text-financial-negative font-bold">
                                    Expenses: {formatCurrency(payload[0].value as number, user.currency)}
                                  </span>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Area type="monotone" dataKey="spent" stroke="#D94B4B" strokeWidth={2.5} fill="url(#spendingGradReal)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="py-16 text-center text-brand-muted">
                    <p className="text-xs">No expenses to display</p>
                  </div>
                )}
              </Card>
            </div>

            {/* 6. Top Spending Ranked */}
            <div className="lg:col-span-5">
              <Card className="p-5 md:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm md:text-base font-bold text-brand-dark">6. Top Spending Ranked</h3>
                    <p className="text-xs text-brand-muted">Largest expense categories</p>
                  </div>
                </div>

                {hasExpenses ? (
                  <div className="space-y-3.5">
                    {categorySpending.map((cat, index) => (
                      <div key={cat.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-muted w-4">#{index + 1}</span>
                            <span className="font-bold text-brand-dark">{cat.name}</span>
                          </div>
                          <div className="flex items-center gap-2 font-bold">
                            <span className="text-brand-dark">{formatCurrency(cat.amount, user.currency)}</span>
                            <span className="text-brand-muted">({cat.percentage}%)</span>
                          </div>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${cat.percentage}%`,
                              backgroundColor: cat.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-brand-muted">
                    <p className="text-xs">No category rankings yet</p>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
