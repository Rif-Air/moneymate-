import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  CalendarClock,
  Plus,
  Trash2,
  Pause,
  Play,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { DBRecurringTransaction } from '../../db/db';

export const RecurringScreen: React.FC = () => {
  const {
    recurring,
    categories,
    accounts,
    user,
    addRecurring,
    deleteRecurring,
    toggleRecurring,
  } = useFinance();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'Bills & Utilities');
  const [accountId, setAccountId] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!name.trim() || isNaN(amt) || amt <= 0 || !accountId) return;

    await addRecurring({
      name: name.trim(),
      type,
      amount: amt,
      category,
      accountId,
      frequency,
      startDate,
    });

    setName('');
    setAmount('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-200">
            Subscriptions & Standing Orders
          </span>
          <h2 className="text-2xl md:text-3xl font-black mt-1">Recurring Bills & Salary</h2>
          <p className="text-xs text-emerald-100 mt-1">
            Track automated payments, rent, broadband, and salaries without surprises.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            if (accounts.length > 0) setAccountId(accounts[0].id);
            setIsAddModalOpen(true);
          }}
          leftIcon={<Plus size={15} />}
        >
          Add Recurring
        </Button>
      </div>

      {/* Recurring List */}
      {recurring.length === 0 ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <CalendarClock size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Recurring Transactions Set</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            Schedule recurring subscriptions (Netflix, Spotify), utility bills, rent, or expected monthly salary credits.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              if (accounts.length > 0) setAccountId(accounts[0].id);
              setIsAddModalOpen(true);
            }}
            className="mt-5"
            leftIcon={<Plus size={16} />}
          >
            Schedule Recurring Bill
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recurring.map(r => {
            const isIncome = r.type === 'income';
            const acc = accounts.find(a => a.id === r.account_id);
            const cat = categories.find(c => c.name === r.category);

            return (
              <Card key={r.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-2xl flex items-center justify-center"
                        style={{ backgroundColor: cat?.bgLight || '#F3F4F6', color: cat?.color || '#0F6B4F' }}
                      >
                        <CategoryIcon name={cat?.icon || 'CircleDollarSign'} size={20} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-brand-dark">{r.name}</h4>
                        <span className="text-[10px] text-brand-muted capitalize font-bold">
                          {r.frequency} • {r.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleRecurring(r.id)}
                        className="p-1.5 text-brand-muted hover:text-brand-dark hover:bg-gray-100 rounded-lg"
                        title={r.active ? 'Pause' : 'Resume'}
                      >
                        {r.active ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Remove recurring transaction "${r.name}"?`)) {
                            deleteRecurring(r.id);
                          }
                        }}
                        className="p-1.5 text-brand-muted hover:text-financial-negative hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-brand-muted uppercase font-bold block">Amount</span>
                      <span
                        className={`text-xl font-black ${
                          isIncome ? 'text-financial-positive' : 'text-brand-dark'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(r.amount, user.currency)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-brand-muted uppercase font-bold block">Account</span>
                      <span className="text-xs font-bold text-brand-dark">{acc?.name || 'Main Account'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-brand-border/60 flex items-center justify-between text-xs">
                  <span className="text-brand-muted flex items-center gap-1">
                    <Clock size={12} /> Starts: {formatDate(r.start_date)}
                  </span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                      r.active ? 'bg-emerald-100 text-brand-primary' : 'bg-gray-100 text-brand-muted'
                    }`}
                  >
                    {r.active ? 'Active' : 'Paused'}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Recurring Modal */}
      {isAddModalOpen && (
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          title="Schedule Recurring Item"
          maxWidth="sm"
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <Input
              label="Item Name / Merchant"
              placeholder="e.g. Netflix, Apartment Rent, Monthly Salary"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              autoFocus
            />

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Type"
                value={type}
                onChange={e => setType(e.target.value as any)}
                options={[
                  { value: 'expense', label: 'Expense Bill' },
                  { value: 'income', label: 'Income Credit' },
                ]}
              />

              <Input
                label="Amount"
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={category}
                onChange={e => setCategory(e.target.value)}
                options={categories.map(c => ({ value: c.name, label: c.name }))}
              />

              <Select
                label="Frequency"
                value={frequency}
                onChange={e => setFrequency(e.target.value as any)}
                options={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'daily', label: 'Daily' },
                  { value: 'yearly', label: 'Yearly' },
                ]}
              />
            </div>

            <Select
              label="Assigned Account"
              value={accountId}
              onChange={e => setAccountId(e.target.value)}
              options={accounts.map(a => ({ value: a.id, label: `${a.name} (${a.currency} ${a.balance})` }))}
              required
            />

            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Save Recurring Item
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
};
