import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  Inbox,
} from 'lucide-react';

export const ReportsScreen: React.FC = () => {
  const {
    transactions,
    accounts,
    budgets,
    goals,
    user,
    totalBalance,
    totalIncome,
    totalExpenses,
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    monthlySavingsRate,
  } = useFinance();

  const hasTransactions = transactions.length > 0;

  // Category breakdown for the report
  const categorySummary = React.useMemo(() => {
    const map = new Map<string, number>();
    transactions.filter(t => t.type === 'expense').forEach(t => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });

    const total = Array.from(map.values()).reduce((s, v) => s + v, 0) || 1;
    return Array.from(map.entries())
      .map(([cat, amt]) => ({
        category: cat,
        amount: amt,
        percentage: ((amt / total) * 100).toFixed(1),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = ['Report Metric', 'Value', 'Currency'];
    const rows = [
      ['Total Stored Balance', totalBalance, user.currency],
      ['Total Income Recorded', totalIncome, user.currency],
      ['Total Expenses Recorded', totalExpenses, user.currency],
      ['Net Savings', monthlySavings, user.currency],
      ['Savings Rate', `${monthlySavingsRate}%`, ''],
      ['Active Accounts Count', accounts.length, ''],
      ['Transactions Count', transactions.length, ''],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encoded = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute('download', `MoneyMate-Financial-Report-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12 print:p-0 print:space-y-4">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card print:hidden">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-200">
            Statement & Executive Summary
          </span>
          <h2 className="text-2xl md:text-3xl font-black mt-1">Financial Statement Report</h2>
          <p className="text-xs text-emerald-100 mt-1">
            Generated directly from your local IndexedDB financial records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download size={14} />}
          >
            Export CSV
          </Button>
          <Button
            variant="mint"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer size={14} />}
          >
            Print / PDF
          </Button>
        </div>
      </div>

      {!hasTransactions ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <FileSpreadsheet size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Data for Report Generation</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            Once you record income and expenses, this section generates executive monthly balance sheets and audit trails.
          </p>
        </Card>
      ) : (
        <div className="space-y-6 bg-white p-6 sm:p-8 rounded-3xl border border-brand-border/80 shadow-soft">
          {/* Report Header for printing */}
          <div className="border-b border-brand-border pb-6 flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <h3 className="text-2xl font-black text-brand-dark">MoneyMate Financial Statement</h3>
              <p className="text-xs text-brand-muted mt-1">
                Generated for: <strong className="text-brand-dark">{user.name}</strong> • Currency: {user.currency}
              </p>
              <p className="text-xs text-brand-muted">
                Audit Date: {new Date().toLocaleDateString('en-US', { dateStyle: 'full' })}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs uppercase tracking-wider font-bold text-brand-muted block">Total Balance</span>
              <span className="text-2xl font-black text-brand-primary">{formatCurrency(totalBalance, user.currency)}</span>
            </div>
          </div>

          {/* Key Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
              <span className="text-xs font-bold text-emerald-800 uppercase block">Total Income</span>
              <span className="text-xl font-black text-financial-positive block mt-1">
                +{formatCurrency(totalIncome, user.currency)}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-red-50/60 border border-red-100">
              <span className="text-xs font-bold text-red-800 uppercase block">Total Outflow</span>
              <span className="text-xl font-black text-financial-negative block mt-1">
                -{formatCurrency(totalExpenses, user.currency)}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-brand-mint/60 border border-brand-mintDark/60">
              <span className="text-xs font-bold text-brand-primary uppercase block">Net Savings</span>
              <span className="text-xl font-black text-brand-primary block mt-1">
                {formatCurrency(monthlySavings, user.currency)} ({monthlySavingsRate}%)
              </span>
            </div>
          </div>

          {/* Category Breakdown Table */}
          <div>
            <h4 className="text-sm font-bold text-brand-dark mb-3">Expenses by Category</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-brand-muted uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-3 rounded-l-xl">Category</th>
                    <th className="p-3 text-right">Outflow Amount</th>
                    <th className="p-3 rounded-r-xl text-right">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60">
                  {categorySummary.map(row => (
                    <tr key={row.category} className="hover:bg-gray-50/50">
                      <td className="p-3 font-semibold text-brand-dark">{row.category}</td>
                      <td className="p-3 text-right font-bold text-financial-negative">
                        {formatCurrency(row.amount, user.currency)}
                      </td>
                      <td className="p-3 text-right font-bold text-brand-muted">{row.percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Account Balances Table */}
          <div>
            <h4 className="text-sm font-bold text-brand-dark mb-3">Account Positions</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-brand-muted uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-3 rounded-l-xl">Account</th>
                    <th className="p-3">Type</th>
                    <th className="p-3 rounded-r-xl text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60">
                  {accounts.map(acc => (
                    <tr key={acc.id} className="hover:bg-gray-50/50">
                      <td className="p-3 font-semibold text-brand-dark">{acc.name}</td>
                      <td className="p-3 text-brand-muted">{acc.type}</td>
                      <td className="p-3 text-right font-black text-brand-dark">
                        {formatCurrency(acc.balance, acc.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
