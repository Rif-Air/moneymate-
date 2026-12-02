import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { AccountType } from '../../db/db';
import { Building2, Wallet, CreditCard, Banknote, Landmark, ShieldCheck } from 'lucide-react';

export const AddAccountModal: React.FC = () => {
  const { isAddAccountOpen, setIsAddAccountOpen, addAccount, user } = useFinance();
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('Bank');
  const [balance, setBalance] = useState('');
  const [institution, setInstitution] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [color, setColor] = useState('#0F6B4F');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const colors = ['#0F6B4F', '#2563EB', '#7C3AED', '#D97706', '#DB2777', '#059669', '#374151'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please provide an account name (e.g. Commercial Bank, Cash Wallet)');
      return;
    }

    const initBalance = parseFloat(balance) || 0;
    setIsSubmitting(true);

    try {
      await addAccount({
        name: name.trim(),
        type,
        balance: initBalance,
        currency: user.currency,
        color,
        institution: institution.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
      });

      setName('');
      setBalance('');
      setInstitution('');
      setAccountNumber('');
      setIsAddAccountOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isAddAccountOpen}
      onClose={() => setIsAddAccountOpen(false)}
      title="Create New Account"
      subtitle="Link a bank, savings wallet, card, or cash pocket"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Account Name"
          placeholder="e.g. Main Checking, Savings, Pocket Cash"
          value={name}
          onChange={e => setName(e.target.value)}
          error={error}
          autoFocus
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Account Type"
            value={type}
            onChange={e => setType(e.target.value as AccountType)}
            options={[
              { value: 'Bank', label: 'Bank Account' },
              { value: 'Savings', label: 'Savings Account' },
              { value: 'Cash', label: 'Cash Pocket' },
              { value: 'Card', label: 'Credit / Debit Card' },
              { value: 'Wallet', label: 'Digital Wallet' },
              { value: 'Other', label: 'Other Account' },
            ]}
          />

          <Input
            label="Initial Balance"
            type="number"
            step="any"
            placeholder="0.00"
            value={balance}
            onChange={e => setBalance(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Bank / Institution (Optional)"
            placeholder="e.g. Chase, HNB, Sampath"
            value={institution}
            onChange={e => setInstitution(e.target.value)}
          />

          <Input
            label="Account / Card Number (Optional)"
            placeholder="e.g. •••• 4829"
            value={accountNumber}
            onChange={e => setAccountNumber(e.target.value)}
          />
        </div>

        {/* Color picker */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-brand-muted mb-2">
            Card Accent Color
          </label>
          <div className="flex items-center gap-2">
            {colors.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full transition-transform ${
                  color === c ? 'scale-125 ring-2 ring-offset-2 ring-brand-primary' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isSubmitting}>
            Save Account
          </Button>
        </div>
      </form>
    </Modal>
  );
};
