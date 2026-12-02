import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  Target,
  Plus,
  Trash2,
  Edit2,
  Sparkles,
  ArrowUpRight,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { DBSavingsGoal } from '../../db/db';

export const GoalsScreen: React.FC = () => {
  const {
    goals,
    accounts,
    user,
    addSavingsGoal,
    editSavingsGoal,
    deleteSavingsGoal,
    contributeToGoal,
  } = useFinance();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [description, setDescription] = useState('');

  const [depositGoal, setDepositGoal] = useState<DBSavingsGoal | null>(null);
  const [depositAccount, setDepositAccount] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositError, setDepositError] = useState('');

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const tAmt = parseFloat(targetAmount);
    if (!name.trim() || isNaN(tAmt) || tAmt <= 0) return;

    await addSavingsGoal({
      name: name.trim(),
      targetAmount: tAmt,
      currentAmount: parseFloat(currentAmount) || 0,
      targetDate: targetDate || new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      description: description.trim() || undefined,
    });

    setName('');
    setTargetAmount('');
    setCurrentAmount('');
    setDescription('');
    setIsAddModalOpen(false);
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDepositError('');
    if (!depositGoal || !depositAccount) return;

    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      setDepositError('Please enter a valid amount');
      return;
    }

    const acc = accounts.find(a => a.id === depositAccount);
    if (acc && acc.balance < amt) {
      setDepositError(`Insufficient balance in ${acc.name} (Current: ${acc.balance})`);
      return;
    }

    await contributeToGoal(depositGoal.id, depositAccount, amt);

    if (depositGoal.current_amount + amt >= depositGoal.target_amount) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    }

    setDepositGoal(null);
    setDepositAmount('');
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-200">
            Wealth Milestones
          </span>
          <h2 className="text-2xl md:text-3xl font-black mt-1">Savings Goals</h2>
          <p className="text-xs text-emerald-100 mt-1">
            Set ambitious targets and track your progress to financial freedom.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<Plus size={15} />}
        >
          Create Goal
        </Button>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <Target size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Savings Goals Yet</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            Whether it's an Emergency Fund, a New Laptop, or a Dream Vacation, define your goal and allocate funds directly.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-5"
            leftIcon={<Plus size={16} />}
          >
            Create First Goal
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map(g => {
            const pct = Math.min(100, Number(((g.current_amount / g.target_amount) * 100).toFixed(0)));
            const isCompleted = g.current_amount >= g.target_amount;

            return (
              <Card key={g.id} className="p-5 flex flex-col justify-between hover:shadow-card transition-all">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-2xl bg-brand-mint text-brand-primary flex items-center justify-center">
                      <Target size={20} />
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          if (confirm(`Delete savings goal "${g.name}"?`)) {
                            deleteSavingsGoal(g.id);
                          }
                        }}
                        className="p-1.5 text-brand-muted hover:text-financial-negative hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <h4 className="text-base font-bold text-brand-dark truncate">{g.name}</h4>
                  {g.description && <p className="text-xs text-brand-muted mt-0.5 line-clamp-2">{g.description}</p>}

                  {/* Visual Progress */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-brand-dark">
                        {formatCurrency(g.current_amount, user.currency)}
                      </span>
                      <span className="text-brand-primary">{pct}%</span>
                    </div>

                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-primary rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-brand-muted">
                      <span>Target: {formatCurrency(g.target_amount, user.currency)}</span>
                      <span>Target: {formatDate(g.target_date)}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action */}
                <div className="mt-5 pt-3 border-t border-brand-border/60">
                  {isCompleted ? (
                    <div className="flex items-center justify-center gap-1.5 py-1 text-xs text-financial-positive font-bold">
                      <CheckCircle2 size={16} />
                      <span>Target Achieved! 🎯</span>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setDepositGoal(g);
                        setDepositAccount(accounts[0]?.id || '');
                        setDepositAmount('');
                        setDepositError('');
                      }}
                      disabled={accounts.length === 0}
                      leftIcon={<Plus size={14} />}
                    >
                      Deposit Money
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Goal Modal */}
      {isAddModalOpen && (
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          title="Create Savings Goal"
          maxWidth="sm"
        >
          <form onSubmit={handleCreateGoal} className="space-y-4">
            <Input
              label="Goal Name"
              placeholder="e.g. MacBook Pro, Emergency Fund"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              autoFocus
            />

            <Input
              label="Target Amount"
              type="number"
              step="any"
              placeholder="e.g. 250000"
              value={targetAmount}
              onChange={e => setTargetAmount(e.target.value)}
              required
            />

            <Input
              label="Initial Stored Amount (Optional)"
              type="number"
              step="any"
              placeholder="0.00"
              value={currentAmount}
              onChange={e => setCurrentAmount(e.target.value)}
            />

            <Input
              label="Target Completion Date"
              type="date"
              value={targetDate}
              onChange={e => setTargetDate(e.target.value)}
            />

            <Input
              label="Short Note (Optional)"
              placeholder="e.g. For work upgrade"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Save Goal
            </Button>
          </form>
        </Modal>
      )}

      {/* Deposit Modal */}
      {depositGoal && (
        <Modal
          isOpen={!!depositGoal}
          onClose={() => setDepositGoal(null)}
          title={`Deposit into ${depositGoal.name}`}
          maxWidth="sm"
        >
          <form onSubmit={handleDeposit} className="space-y-4">
            <Select
              label="Source Account"
              value={depositAccount}
              onChange={e => setDepositAccount(e.target.value)}
              options={accounts.map(a => ({ value: a.id, label: `${a.name} (${formatCurrency(a.balance, a.currency)})` }))}
            />

            <Input
              label="Deposit Amount"
              type="number"
              step="any"
              placeholder="0.00"
              value={depositAmount}
              onChange={e => setDepositAmount(e.target.value)}
              error={depositError}
              required
              autoFocus
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Confirm Deposit
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
};
