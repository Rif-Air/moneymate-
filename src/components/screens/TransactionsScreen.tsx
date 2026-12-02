import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  Search,
  Filter,
  Download,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Repeat,
  X,
  Inbox,
} from 'lucide-react';
import { TransactionType } from '../../db/db';

export const TransactionsScreen: React.FC = () => {
  const {
    transactions,
    categories,
    accounts,
    user,
    setSelectedTransaction,
    setIsAddTransactionOpen,
    setAddTransactionInitialType,
  } = useFinance();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (accountFilter !== 'all' && t.account_id !== accountFilter && t.to_account_id !== accountFilter) {
        return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchDesc = t.description.toLowerCase().includes(q);
        const matchCat = t.category.toLowerCase().includes(q);
        const matchNote = (t.notes || '').toLowerCase().includes(q);
        const matchAmount = t.amount.toString().includes(q);
        if (!matchDesc && !matchCat && !matchNote && !matchAmount) return false;
      }

      return true;
    });
  }, [transactions, typeFilter, categoryFilter, accountFilter, search]);

  const handleExportCSV = () => {
    const headers = ['ID', 'Date', 'Type', 'Category', 'Description', 'Amount', 'Currency', 'Account', 'Payment Method'];
    const rows = filteredTransactions.map(t => [
      t.id,
      t.date,
      t.type,
      `"${t.category}"`,
      `"${t.description.replace(/"/g, '""')}"`,
      t.amount,
      user.currency,
      `"${accounts.find(a => a.id === t.account_id)?.name || ''}"`,
      t.payment_method,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `MoneyMate_Transactions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-12">
      {/* Top Search & Filter Bar */}
      <Card className="p-4 md:p-5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted" />
            <input
              type="text"
              placeholder="Search by description, category, or amount..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs md:text-sm bg-gray-50 border border-brand-border rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl shrink-0 overflow-x-auto scrollbar-none">
            {(['all', 'income', 'expense', 'transfer'] as const).map(type => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg capitalize transition-all whitespace-nowrap ${
                  typeFilter === type
                    ? 'bg-white text-brand-primary shadow-xs'
                    : 'text-brand-muted hover:text-brand-dark'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              leftIcon={<Filter size={14} />}
            >
              Filter
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              leftIcon={<Download size={14} />}
              disabled={filteredTransactions.length === 0}
              title="Export CSV"
            >
              CSV
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setAddTransactionInitialType('expense');
                setIsAddTransactionOpen(true);
              }}
              leftIcon={<Plus size={15} />}
            >
              Add
            </Button>
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="mt-4 pt-4 border-t border-brand-border/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in">
            <Select
              label="Category"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Categories' },
                ...categories.map(c => ({ value: c.name, label: c.name })),
              ]}
            />

            <Select
              label="Account"
              value={accountFilter}
              onChange={e => setAccountFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Accounts' },
                ...accounts.map(a => ({ value: a.id, label: a.name })),
              ]}
            />

            <div className="flex items-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCategoryFilter('all');
                  setAccountFilter('all');
                  setTypeFilter('all');
                  setSearch('');
                }}
                className="w-full text-xs text-brand-muted hover:text-brand-dark"
              >
                Reset All Filters
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Transaction List */}
      <Card className="p-2 sm:p-3 divide-y divide-brand-border/50">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-16 text-brand-muted space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto text-brand-muted">
              <Inbox size={24} />
            </div>
            <div>
              <p className="text-sm font-bold text-brand-dark">No transactions found</p>
              <p className="text-xs text-brand-muted mt-0.5">
                {transactions.length === 0
                  ? 'Your transaction register is currently empty. Add your first record!'
                  : 'Try adjusting your search query or filters.'}
              </p>
            </div>
            {transactions.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setCategoryFilter('all');
                  setAccountFilter('all');
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          filteredTransactions.map(tx => {
            const cat = categories.find(c => c.name === tx.category);
            const acc = accounts.find(a => a.id === tx.account_id);
            const isIncome = tx.type === 'income';
            const isTransfer = tx.type === 'transfer';

            return (
              <div
                key={tx.id}
                onClick={() => setSelectedTransaction(tx)}
                className="p-3 sm:p-4 rounded-xl hover:bg-gray-50/80 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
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
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-brand-muted font-medium">
                        {tx.category}
                      </span>
                      <span className="text-gray-300">•</span>
                      <span className="text-[10px] text-brand-muted">{formatDate(tx.date)}</span>
                      {acc && (
                        <>
                          <span className="text-gray-300">•</span>
                          <span className="text-[10px] text-brand-muted">{acc.name}</span>
                        </>
                      )}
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
          })
        )}
      </Card>
    </div>
  );
};
