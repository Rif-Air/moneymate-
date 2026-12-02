import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency } from '../../utils/formatters';
import {
  PiggyBank,
  Plus,
  Trash2,
  Edit2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { DBBudget } from '../../db/db';

export const BudgetsScreen: React.FC = () => {
  const {
    budgets,
    transactions,
    categories,
    user,
    addBudget,
    editBudget,
    deleteBudget,
  } = useFinance();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.name || 'Food & Dining');
  const [limitAmount, setLimitAmount] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');

  const [editingBudget, setEditingBudget] = useState<DBBudget | null>(null);
  const [editLimit, setEditLimit] = useState('');

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(limitAmount);
    if (!amt || amt <= 0) return;

    await addBudget({
      category: selectedCategory,
      amount: amt,
      period,
    });

    setLimitAmount('');
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBudget) return;
    const amt = parseFloat(editLimit);
    if (!amt || amt <= 0) return;

    await editBudget(editingBudget.id, { amount: amt });
    setEditingBudget(null);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-emerald-200">
            Smart Spending Limits
          </span>
          <h2 className="text-2xl md:text-3xl font-black mt-1">Monthly Budgets</h2>
          <p className="text-xs text-emerald-100 mt-1">
            Real-time tracking computed from your actual recorded expenses.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<Plus size={15} />}
        >
          Create Budget
        </Button>
      </div>

      {/* Budgets List */}
      {budgets.length === 0 ? (
        <Card className="p-12 text-center bg-white/80">
          <div className="w-16 h-16 rounded-3xl bg-brand-mint text-brand-primary flex items-center justify-center mx-auto mb-4">
            <PiggyBank size={32} />
          </div>
          <h3 className="text-base font-extrabold text-brand-dark">No Budgets Created</h3>
          <p className="text-xs text-brand-muted mt-1.5 max-w-sm mx-auto">
            Set budget caps on categories like Food & Dining, Shopping, or Transport to stay in control of your outflows.
          </p>
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-5"
            leftIcon={<Plus size={16} />}
          >
            Create First Budget
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map(b => {
            // Calculate actual spent in this category
            const spent = transactions
              .filter(t => t.type === 'expense' && t.category === b.category)
              .reduce((sum, t) => sum + t.amount, 0);

            const remaining = Math.max(0, b.amount - spent);
            const percentage = Math.min(100, Number(((spent / b.amount) * 100).toFixed(0)));
            const isExceeded = spent > b.amount;
            const isWarning = percentage >= 80 && !isExceeded;
            const cat = categories.find(c => c.name === b.category);

            return (
              <Card key={b.id} className="p-5 flex flex-col justify-between">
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
                        <h4 className="text-sm font-bold text-brand-dark">{b.category}</h4>
                        <span className="text-[10px] text-brand-muted uppercase font-bold">
                          {b.period} limit
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingBudget(b);
                          setEditLimit(b.amount.toString());
                        }}
                        className="p-1.5 text-brand-muted hover:text-brand-dark hover:bg-gray-100 rounded-lg"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete budget for ${b.category}?`)) {
                            deleteBudget(b.id);
                          }
                        }}
                        className="p-1.5 text-brand-muted hover:text-financial-negative hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5 mt-4">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-brand-muted">
                        Spent: {formatCurrency(spent, user.currency)}
                      </span>
                      <span className={isExceeded ? 'text-financial-negative' : 'text-brand-dark'}>
                        {percentage}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isExceeded
                            ? 'bg-financial-negative'
                            : isWarning
                            ? 'bg-financial-warning'
                            : 'bg-brand-primary'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-brand-muted">
                        Limit: {formatCurrency(b.amount, user.currency)}
                      </span>
                      <span
                        className={`font-bold ${
                          isExceeded ? 'text-financial-negative' : 'text-financial-positive'
                        }`}
                      >
                        {isExceeded
                          ? `Exceeded by ${formatCurrency(spent - b.amount, user.currency)}`
                          : `Remaining: ${formatCurrency(remaining, user.currency)}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Notice */}
                <div className="mt-4 pt-3 border-t border-brand-border/60">
                  {isExceeded ? (
                    <div className="flex items-center gap-1.5 text-xs text-financial-negative font-bold">
                      <AlertTriangle size={14} />
                      <span>Budget limit exceeded!</span>
                    </div>
                  ) : isWarning ? (
                    <div className="flex items-center gap-1.5 text-xs text-financial-warning font-bold">
                      <AlertTriangle size={14} />
                      <span>Warning: over 80% used</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-financial-positive font-semibold">
                      <CheckCircle2 size={14} />
                      <span>On track</span>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Budget Modal */}
      {isAddModalOpen && (
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          title="Create Category Budget"
          maxWidth="sm"
        >
          <form onSubmit={handleCreateBudget} className="space-y-4">
            <Select
              label="Select Expense Category"
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              options={categories
                .filter(c => c.type === 'expense')
                .map(c => ({ value: c.name, label: c.name }))}
            />

            <Input
              label="Monthly Spending Limit"
              type="number"
              step="any"
              placeholder="e.g. 20000"
              value={limitAmount}
              onChange={e => setLimitAmount(e.target.value)}
              required
              autoFocus
            />

            <Select
              label="Cycle Period"
              value={period}
              onChange={e => setPeriod(e.target.value as any)}
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'yearly', label: 'Yearly' },
              ]}
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Save Budget
            </Button>
          </form>
        </Modal>
      )}

      {/* Edit Budget Modal */}
      {editingBudget && (
        <Modal
          isOpen={!!editingBudget}
          onClose={() => setEditingBudget(null)}
          title={`Edit ${editingBudget.category} Budget`}
          maxWidth="sm"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Spending Limit"
              type="number"
              step="any"
              value={editLimit}
              onChange={e => setEditLimit(e.target.value)}
              required
              autoFocus
            />

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Update Budget
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
};
