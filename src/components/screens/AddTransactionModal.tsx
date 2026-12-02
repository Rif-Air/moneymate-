import React, { useState, useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { TransactionType, PaymentMethod } from '../../db/db';
import { CategoryIcon } from '../ui/CategoryIcon';
import { ArrowDownLeft, ArrowUpRight, Repeat, Calendar, FileText, CheckCircle2, Wallet, Plus } from 'lucide-react';
import { CURRENCY_SYMBOLS } from '../../utils/formatters';

export const AddTransactionModal: React.FC = () => {
  const {
    isAddTransactionOpen,
    setIsAddTransactionOpen,
    addTransactionInitialType,
    categories,
    accounts,
    user,
    addTransaction,
    setIsAddAccountOpen,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<TransactionType>(addTransactionInitialType);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Debit Card');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setActiveTab(addTransactionInitialType);
  }, [addTransactionInitialType]);

  useEffect(() => {
    if (isAddTransactionOpen) {
      if (accounts.length > 0) {
        if (!accountId || !accounts.some(a => a.id === accountId)) {
          setAccountId(accounts[0].id);
        }
        if (accounts.length > 1 && (!toAccountId || toAccountId === accounts[0].id)) {
          setToAccountId(accounts[1].id);
        }
      }

      const filteredCats = categories.filter(c => c.type === (activeTab === 'income' ? 'income' : 'expense'));
      if (filteredCats.length > 0 && !category) {
        setCategory(filteredCats[0].name);
      }
      setIsSuccess(false);
      setErrors({});
    }
  }, [isAddTransactionOpen, activeTab, accounts, categories, accountId, toAccountId, category]);

  const filteredCategories = categories.filter(c =>
    activeTab === 'income' ? c.type === 'income' : c.type === 'expense'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const newErrors: Record<string, string> = {};

    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      newErrors.amount = 'Please enter a valid amount greater than 0';
    }

    if (!accountId) {
      newErrors.account = 'Please select an account';
    }

    if (activeTab === 'transfer') {
      if (!toAccountId) {
        newErrors.toAccount = 'Please select destination account';
      } else if (toAccountId === accountId) {
        newErrors.toAccount = 'Cannot transfer to the same account';
      }
      const sourceAcc = accounts.find(a => a.id === accountId);
      if (sourceAcc && sourceAcc.balance < numAmount) {
        newErrors.amount = `Insufficient balance in ${sourceAcc.name} (Current: ${sourceAcc.balance})`;
      }
    } else {
      if (!category) {
        newErrors.category = 'Please choose a category';
      }
      if (!description.trim()) {
        newErrors.description = 'Description is required';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await addTransaction({
        accountId,
        toAccountId: activeTab === 'transfer' ? toAccountId : undefined,
        type: activeTab,
        amount: numAmount,
        category: activeTab === 'transfer' ? 'Account Transfer' : category,
        description:
          activeTab === 'transfer'
            ? `Transfer to ${accounts.find(a => a.id === toAccountId)?.name}`
            : description.trim(),
        date,
        paymentMethod,
        notes: notes.trim() || undefined,
      });

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setIsAddTransactionOpen(false);
        setAmount('');
        setDescription('');
        setNotes('');
      }, 500);
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentOptions: { value: PaymentMethod; label: string }[] = [
    { value: 'Debit Card', label: 'Debit Card' },
    { value: 'Bank Transfer', label: 'Bank Transfer' },
    { value: 'Cash', label: 'Cash' },
    { value: 'Credit Card', label: 'Credit Card' },
    { value: 'Digital Wallet', label: 'Digital Wallet' },
    { value: 'Other', label: 'Other' },
  ];

  // If user has zero accounts yet, guide them cleanly!
  if (accounts.length === 0 && isAddTransactionOpen) {
    return (
      <Modal
        isOpen={isAddTransactionOpen}
        onClose={() => setIsAddTransactionOpen(false)}
        title="Create an Account First"
        subtitle="You need at least one account to record transactions"
        maxWidth="sm"
      >
        <div className="text-center py-6 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto">
            <Wallet size={28} />
          </div>
          <div>
            <h3 className="text-base font-bold text-brand-dark">No Accounts Found</h3>
            <p className="text-xs text-brand-muted mt-1 max-w-xs mx-auto">
              MoneyMate tracks your wealth across your real bank accounts, wallets, or cash pockets. Add one now to start tracking!
            </p>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              setIsAddTransactionOpen(false);
              setIsAddAccountOpen(true);
            }}
            leftIcon={<Plus size={16} />}
          >
            Create My First Account
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isAddTransactionOpen}
      onClose={() => setIsAddTransactionOpen(false)}
      title="Record Transaction"
      subtitle="Track your cashflow accurately"
      maxWidth="md"
    >
      {/* Tab Switcher */}
      <div className="flex p-1 bg-gray-100 rounded-2xl mb-5">
        <button
          type="button"
          onClick={() => {
            setActiveTab('expense');
            setErrors({});
          }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'expense'
              ? 'bg-white text-financial-negative shadow-sm'
              : 'text-brand-muted hover:text-brand-dark'
          }`}
        >
          <ArrowUpRight size={15} />
          <span>Expense</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('income');
            setErrors({});
          }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'income'
              ? 'bg-white text-financial-positive shadow-sm'
              : 'text-brand-muted hover:text-brand-dark'
          }`}
        >
          <ArrowDownLeft size={15} />
          <span>Income</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('transfer');
            setErrors({});
          }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'transfer'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-brand-muted hover:text-brand-dark'
          }`}
        >
          <Repeat size={15} />
          <span>Transfer</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Large Amount Field */}
        <div className="p-4 rounded-2xl bg-brand-bg border border-brand-border/80 text-center">
          <label className="text-[11px] font-bold uppercase tracking-wider text-brand-muted block mb-1">
            {activeTab === 'expense' ? 'Expense Amount' : activeTab === 'income' ? 'Income Amount' : 'Transfer Amount'}
          </label>
          <div className="flex items-center justify-center">
            <span className="text-2xl font-bold text-brand-muted mr-1.5">
              {CURRENCY_SYMBOLS[user.currency] || 'Rs.'}
            </span>
            <input
              type="number"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="text-3xl font-black text-brand-dark bg-transparent border-none outline-none text-center max-w-[200px] placeholder:text-gray-300"
              autoFocus
            />
          </div>
          {errors.amount && <p className="text-xs text-financial-negative mt-1 font-semibold">{errors.amount}</p>}
        </div>

        {/* Transfer Source & Destination Accounts */}
        {activeTab === 'transfer' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="From Account"
              value={accountId}
              onChange={e => setAccountId(e.target.value)}
              options={accounts.map(a => ({ value: a.id, label: `${a.name} (${a.currency} ${a.balance})` }))}
              error={errors.account}
            />

            <Select
              label="To Destination Account"
              value={toAccountId}
              onChange={e => setToAccountId(e.target.value)}
              options={accounts.map(a => ({ value: a.id, label: `${a.name} (${a.currency} ${a.balance})` }))}
              error={errors.toAccount}
            />
          </div>
        ) : (
          <>
            <Input
              label="Description / Payee"
              placeholder={activeTab === 'expense' ? 'e.g. Groceries, Coffee, Electric bill' : 'e.g. Salary, Client payment'}
              value={description}
              onChange={e => setDescription(e.target.value)}
              error={errors.description}
            />

            {/* Category Selector Grid */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-muted mb-2">
                Select Category
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-1">
                {filteredCategories.map(cat => {
                  const isSelected = category === cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.name)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center ${
                        isSelected
                          ? 'border-brand-primary bg-brand-mint text-brand-primary ring-2 ring-brand-primary/20 shadow-xs'
                          : 'border-brand-border bg-white text-brand-muted hover:border-gray-300'
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: isSelected ? '#FFFFFF' : cat.bgLight, color: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} size={15} />
                      </div>
                      <span className="text-[11px] font-bold truncate w-full">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
              {errors.category && <p className="text-xs text-financial-negative mt-1">{errors.category}</p>}
            </div>

            {/* Account & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Account"
                value={accountId}
                onChange={e => setAccountId(e.target.value)}
                options={accounts.map(a => ({ value: a.id, label: `${a.name} (${a.balance})` }))}
                error={errors.account}
              />

              <Select
                label="Payment Method"
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                options={paymentOptions}
              />
            </div>
          </>
        )}

        {/* Date & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Transaction Date"
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            leftIcon={<Calendar size={15} />}
          />

          <Input
            label="Notes (Optional)"
            placeholder="e.g. Receipt ref, tax note"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            leftIcon={<FileText size={15} />}
          />
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          {isSuccess ? (
            <div className="w-full py-3 bg-brand-primary text-white rounded-xl flex items-center justify-center gap-2 font-bold text-sm">
              <CheckCircle2 size={18} />
              <span>Transaction Recorded!</span>
            </div>
          ) : (
            <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isSubmitting}>
              {activeTab === 'expense' ? 'Save Expense' : activeTab === 'income' ? 'Save Income' : 'Confirm Transfer'}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
};
