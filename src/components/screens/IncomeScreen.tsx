import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  TrendingUp,
  Plus,
  ArrowDownLeft,
  Search,
  Inbox,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export const IncomeScreen: React.FC = () => {
  const {
    transactions,
    categories,
    user,
    totalIncome,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
    setSelectedTransaction,
  } = useFinance();

  const [search, setSearch] = useState('');

  const incomeTransactions = useMemo(() => {
    return transactions.filter(t => t.type === 'income');
  }, [transactions]);

  const incomeSources = useMemo(() => {
    const map = new Map<string, number>();
    incomeTransactions.forEach(t => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });

    const total = Array.from(map.values()).reduce((s, v) => s + v, 0) || 1;

    return Array.from(map.entries()).map(([catName, amount]) => {
      const cat = categories.find(c => c.name === catName);
      return {
        id: catName,
        name: catName,
        amount,
        percentage: ((amount / total) * 100).toFixed(1),
        color: cat?.color || '#0F6B4F',
        icon: cat?.icon || 'Briefcase',
      };
    });
  }, [incomeTransactions, categories]);

  // Real-time monthly income trend
  const incomeTrend = useMemo(() => {
    if (incomeTransactions.length === 0) return [];
    const map = new Map<string, number>();
    incomeTransactions.forEach(t => {
      const d = new Date(t.date);
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      map.set(label, (map.get(label) || 0) + t.amount);
    });
    return Array.from(map.entries()).map(([month, income]) => ({ month, income }));
  }, [incomeTransactions]);

  const filteredIncomes = incomeTransactions.filter(t =>
    t.description.toLowerCase().includes(search.toLowerCase()) ||
    t.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-200">
            Total Income Inflow
          </span>
          <h2 className="text-3xl md:text-4xl font-black mt-1">
            {formatCurrency(totalIncome, user.currency)}
          </h2>
          <p className="text-xs text-emerald-100 mt-1 flex items-center gap-1 font-semibold">
            <TrendingUp size={14} /> Across {incomeTransactions.length} recorded income deposits
          </p>
        </div>

        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            setAddTransactionInitialType('income');
            setIsAddTransactionOpen(true);
          }}
          leftIcon={<Plus size={16} />}
        >
          Add New Income
        </Button>
      </div>

      {incomeTransactions.length === 0 ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <Inbox size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Income Recorded</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            You currently have zero income records. Record your salary, freelance payments, or other revenue to start seeing income analytics.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setAddTransactionInitialType('income');
              setIsAddTransactionOpen(true);
            }}
            className="mt-5"
            leftIcon={<Plus size={16} />}
          >
            Add First Income
          </Button>
        </Card>
      ) : (
        <>
          {/* Income Sources & Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6">
              <Card className="p-5 md:p-6 h-full flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-brand-dark mb-1">Income Sources</h3>
                  <p className="text-xs text-brand-muted mb-4">Revenue streams & deposits</p>

                  <div className="space-y-3 max-h-72 overflow-y-auto">
                    {incomeSources.map(source => (
                      <div key={source.id} className="p-3.5 rounded-2xl border border-brand-border/60 bg-gray-50/50">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                              style={{ backgroundColor: source.color }}
                            >
                              <CategoryIcon name={source.icon} size={15} />
                            </div>
                            <span className="font-bold text-brand-dark">{source.name}</span>
                          </div>
                          <span className="font-black text-brand-primary">
                            {formatCurrency(source.amount, user.currency)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${source.percentage}%`, backgroundColor: source.color }}
                          />
                        </div>
                        <span className="text-[10px] text-brand-muted block text-right mt-1 font-semibold">
                          {source.percentage}% of total income
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            <div className="lg:col-span-6">
              <Card className="p-5 md:p-6">
                <h3 className="text-base font-bold text-brand-dark mb-1">Income Progression</h3>
                <p className="text-xs text-brand-muted mb-4">Monthly income timeline</p>

                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={incomeTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="incGradReal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0F6B4F" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#0F6B4F" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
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
                              <div className="bg-white p-2.5 rounded-xl shadow-card border border-brand-border text-xs">
                                <span className="font-bold text-brand-dark block">{payload[0].payload.month}</span>
                                <span className="text-brand-primary font-bold">
                                  {formatCurrency(payload[0].value as number, user.currency)}
                                </span>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Area type="monotone" dataKey="income" stroke="#0F6B4F" strokeWidth={2.5} fill="url(#incGradReal)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          </div>

          {/* Income History List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-brand-dark">Income Records</h3>
              <div className="relative w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
                <input
                  type="text"
                  placeholder="Search income..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-brand-border rounded-xl focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <Card className="p-2 divide-y divide-brand-border/50">
              {filteredIncomes.map(tx => (
                <div
                  key={tx.id}
                  onClick={() => setSelectedTransaction(tx)}
                  className="p-3.5 rounded-xl hover:bg-gray-50/80 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-financial-positive flex items-center justify-center">
                      <ArrowDownLeft size={20} />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-brand-dark">{tx.description}</h4>
                      <span className="text-[11px] text-brand-muted">
                        {formatDate(tx.date)} • {tx.payment_method}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs sm:text-sm font-black text-financial-positive block">
                      +{formatCurrency(tx.amount, user.currency)}
                    </span>
                    <span className="text-[10px] text-brand-muted font-semibold">{tx.category}</span>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
