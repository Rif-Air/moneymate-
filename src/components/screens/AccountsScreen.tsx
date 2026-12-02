import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { formatCurrency } from '../../utils/formatters';
import {
  Wallet,
  Plus,
  ArrowLeftRight,
  Trash2,
  Edit2,
  Building2,
  CreditCard,
  Banknote,
  Repeat,
} from 'lucide-react';
import { AccountType, DBAccount } from '../../db/db';

export const AccountsScreen: React.FC = () => {
  const {
    accounts,
    user,
    totalBalance,
    showBalance,
    deleteAccount,
    editAccount,
    setIsAddAccountOpen,
    transferFunds,
  } = useFinance();

  const [editingAccount, setEditingAccount] = useState<DBAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editBalance, setEditBalance] = useState('');
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferFrom, setTransferFrom] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferError, setTransferError] = useState('');

  const handleOpenEdit = (acc: DBAccount) => {
    setEditingAccount(acc);
    setEditName(acc.name);
    setEditBalance(acc.balance.toString());
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !editName.trim()) return;

    await editAccount(editingAccount.id, {
      name: editName.trim(),
      balance: parseFloat(editBalance) || 0,
    });
    setEditingAccount(null);
  };

  const handleOpenTransfer = (defaultFromId?: string) => {
    if (accounts.length < 2) return;
    setTransferFrom(defaultFromId || accounts[0].id);
    const to = accounts.find(a => a.id !== (defaultFromId || accounts[0].id));
    setTransferTo(to ? to.id : accounts[1].id);
    setTransferAmount('');
    setTransferNotes('');
    setTransferError('');
    setIsTransferModalOpen(true);
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError('');
    const amt = parseFloat(transferAmount);

    if (isNaN(amt) || amt <= 0) {
      setTransferError('Please enter a valid amount');
      return;
    }
    if (transferFrom === transferTo) {
      setTransferError('Cannot transfer to the same account');
      return;
    }

    const fromAcc = accounts.find(a => a.id === transferFrom);
    if (fromAcc && fromAcc.balance < amt) {
      setTransferError(`Insufficient funds in ${fromAcc.name} (Current: ${fromAcc.balance})`);
      return;
    }

    await transferFunds(transferFrom, transferTo, amt, transferNotes || undefined);
    setIsTransferModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0F6B4F] to-[#168564] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-200">
            Total Net Worth
          </span>
          <h2 className="text-3xl md:text-4xl font-black mt-1">
            {showBalance ? formatCurrency(totalBalance, user.currency) : '••••••••'}
          </h2>
          <p className="text-xs text-emerald-100 mt-1">
            Across {accounts.length} active financial accounts & wallets
          </p>
        </div>

        <div className="flex items-center gap-2">
          {accounts.length >= 2 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleOpenTransfer()}
              leftIcon={<Repeat size={15} />}
            >
              Transfer Funds
            </Button>
          )}
          <Button
            variant="mint"
            size="sm"
            onClick={() => setIsAddAccountOpen(true)}
            leftIcon={<Plus size={15} />}
          >
            Add Account
          </Button>
        </div>
      </div>

      {/* Accounts Grid */}
      {accounts.length === 0 ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <Wallet size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Accounts Created Yet</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            You start with zero accounts. Create your checking account, savings wallet, or cash pocket to begin managing your money.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddAccountOpen(true)}
            className="mt-5"
            leftIcon={<Plus size={16} />}
          >
            Create First Account
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map(acc => (
            <Card
              key={acc.id}
              className="p-5 flex flex-col justify-between hover:shadow-card transition-all relative overflow-hidden group"
            >
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: acc.color || '#0F6B4F' }}
              />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: acc.color || '#0F6B4F' }}
                  >
                    <Wallet size={19} />
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-brand-muted uppercase">
                    {acc.type}
                  </span>
                </div>

                <h4 className="text-base font-bold text-brand-dark truncate">{acc.name}</h4>
                <p className="text-xs text-brand-muted">
                  {acc.institution || 'Personal Account'} {acc.account_number ? `(•• ${acc.account_number})` : ''}
                </p>

                <div className="mt-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted block">
                    Available Balance
                  </span>
                  <span className="text-2xl font-black text-brand-dark block mt-0.5">
                    {showBalance ? formatCurrency(acc.balance, acc.currency) : '••••••'}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-4 mt-4 border-t border-brand-border/60 flex items-center justify-between">
                <button
                  onClick={() => handleOpenTransfer(acc.id)}
                  disabled={accounts.length < 2}
                  className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1 disabled:opacity-30"
                >
                  <ArrowLeftRight size={13} />
                  <span>Transfer</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(acc)}
                    className="p-1.5 rounded-lg text-brand-muted hover:text-brand-dark hover:bg-gray-100"
                    title="Edit Account"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete account "${acc.name}"?`)) {
                        deleteAccount(acc.id);
                      }
                    }}
                    className="p-1.5 rounded-lg text-brand-muted hover:text-financial-negative hover:bg-red-50"
                    title="Delete Account"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Account Modal */}
      {editingAccount && (
        <Modal
          isOpen={!!editingAccount}
          onClose={() => setEditingAccount(null)}
          title="Edit Account"
          maxWidth="sm"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Account Name"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              required
            />
            <Input
              label="Adjust Current Balance"
              type="number"
              step="any"
              value={editBalance}
              onChange={e => setEditBalance(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="lg" className="w-full">
              Save Changes
            </Button>
          </form>
        </Modal>
      )}

      {/* Transfer Funds Modal */}
      {isTransferModalOpen && (
        <Modal
          isOpen={isTransferModalOpen}
          onClose={() => setIsTransferModalOpen(false)}
          title="Transfer Between Accounts"
          subtitle="Direct transfer with automatic double-entry update"
          maxWidth="sm"
        >
          <form onSubmit={handleConfirmTransfer} className="space-y-4">
            <Select
              label="From Account"
              value={transferFrom}
              onChange={e => setTransferFrom(e.target.value)}
              options={accounts.map(a => ({ value: a.id, label: `${a.name} (${formatCurrency(a.balance, a.currency)})` }))}
            />

            <Select
              label="To Destination Account"
              value={transferTo}
              onChange={e => setTransferTo(e.target.value)}
              options={accounts.map(a => ({ value: a.id, label: `${a.name} (${formatCurrency(a.balance, a.currency)})` }))}
            />

            <Input
              label="Transfer Amount"
              type="number"
              step="any"
              placeholder="0.00"
              value={transferAmount}
              onChange={e => setTransferAmount(e.target.value)}
              error={transferError}
              required
            />

            <Input
              label="Note (Optional)"
              placeholder="e.g. Savings deposit, monthly top-up"
              value={transferNotes}
              onChange={e => setTransferNotes(e.target.value)}
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Confirm Transfer
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
};
