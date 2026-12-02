import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  TrendingDown,
  Plus,
  ArrowUpRight,
  Search,
  PieChart as PieIcon,
  Inbox,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';

export const ExpensesScreen: React.FC = () => {
  const {
    transactions,
    categories,
    user,
    totalExpenses,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
    setSelectedTransaction,
  } = useFinance();

  const [search, setSearch] = useState('');

  const expenseTransactions = useMemo(() => {
    return transactions.filter(t => t.type === 'expense');
  }, [transactions]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    expenseTransactions.forEach(t => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });

    const total = Array.from(map.values()).reduce((s, v) => s + v, 0) || 1;

    return Array.from(map.entries()).map(([catName, amount]) => {
      const cat = categories.find(c => c.name === catName);
      return {
        name: catName,
        amount,
        percentage: Number(((amount / total) * 100).toFixed(1)),
        color: cat?.color || '#0F6B4F',
        icon: cat?.icon || 'CircleDollarSign',
      };
    }).sort((a, b) => b.amount - a.amount);
  }, [expenseTransactions, categories]);

  const filteredExpenses = expenseTransactions.filter(t =>
    t.description.toLowerCase().includes(search.toLowerCase()) ||
    t.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-red-800 to-rose-700 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-rose-200">
            Total Expense Outflow
          </span>
          <h2 className="text-3xl md:text-4xl font-black mt-1">
            {formatCurrency(totalExpenses, user.currency)}
          </h2>
          <p className="text-xs text-rose-100 mt-1 flex items-center gap-1 font-semibold">
            <TrendingDown size={14} /> Across {expenseTransactions.length} recorded expense transactions
          </p>
        </div>

        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            setAddTransactionInitialType('expense');
            setIsAddTransactionOpen(true);
          }}
          leftIcon={<Plus size={16} />}
        >
          Add New Expense
        </Button>
      </div>

      {expenseTransactions.length === 0 ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-red-50 text-financial-negative flex items-center justify-center mx-auto mb-4">
            <Inbox size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Expenses Recorded</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            You currently have zero expense transactions. Add an expense to start tracking categories and spending habits.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setAddTransactionInitialType('expense');
              setIsAddTransactionOpen(true);
            }}
            className="mt-5"
            leftIcon={<Plus size={16} />}
          >
            Add First Expense
          </Button>
        </Card>
      ) : (
        <>
          {/* Category Breakdown & Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <Card className="p-5 md:p-6">
                <h3 className="text-base font-bold text-brand-dark mb-1">Expenses by Category</h3>
                <p className="text-xs text-brand-muted mb-4">Ranked breakdown of outflows</p>

                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {categoryBreakdown.map(item => (
                    <div key={item.name} className="p-3 rounded-2xl border border-brand-border/60 bg-gray-50/50">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="font-bold text-brand-dark">{item.name}</span>
                        </div>
                        <span className="font-black text-brand-dark">{formatCurrency(item.amount, user.currency)}</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${item.percentage}%`, backgroundColor: item.color }} />
                      </div>
                      <span className="text-[10px] text-brand-muted block text-right mt-1 font-semibold">{item.percentage}% of total</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="lg:col-span-5">
              <Card className="p-5 md:p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-brand-dark mb-1">Visual Distribution</h3>
                  <p className="text-xs text-brand-muted mb-2">Category proportions</p>

                  <div className="h-56 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="amount"
                        >
                          {categoryBreakdown.map((entry, index) => (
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
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Expenses List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-brand-dark">Expense History</h3>
              <div className="relative w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
                <input
                  type="text"
                  placeholder="Search expense..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-brand-border rounded-xl focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <Card className="p-2 divide-y divide-brand-border/50">
              {filteredExpenses.map(tx => (
                <div
                  key={tx.id}
                  onClick={() => setSelectedTransaction(tx)}
                  className="p-3.5 rounded-xl hover:bg-gray-50/80 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-red-50 text-financial-negative flex items-center justify-center">
                      <ArrowUpRight size={20} />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-brand-dark">{tx.description}</h4>
                      <span className="text-[11px] text-brand-muted">
                        {formatDate(tx.date)} • {tx.payment_method}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs sm:text-sm font-black text-financial-negative block">
                      -{formatCurrency(tx.amount, user.currency)}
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
