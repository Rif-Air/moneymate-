import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { CategoryIcon } from '../ui/CategoryIcon';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  Trash2,
  Copy,
  Calendar,
  CreditCard,
  FileText,
  Clock,
  Repeat,
  CheckCircle2,
} from 'lucide-react';

export const TransactionDetailModal: React.FC = () => {
  const {
    selectedTransaction,
    setSelectedTransaction,
    deleteTransaction,
    duplicateTransaction,
    accounts,
    categories,
    user,
  } = useFinance();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!selectedTransaction) return null;

  const cat = categories.find(c => c.name === selectedTransaction.category);
  const acc = accounts.find(a => a.id === selectedTransaction.account_id);
  const toAcc = selectedTransaction.to_account_id
    ? accounts.find(a => a.id === selectedTransaction.to_account_id)
    : null;

  const isIncome = selectedTransaction.type === 'income';
  const isTransfer = selectedTransaction.type === 'transfer';

  const handleDelete = async () => {
    await deleteTransaction(selectedTransaction.id);
    setSelectedTransaction(null);
  };

  const handleDuplicate = async () => {
    await duplicateTransaction(selectedTransaction.id);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setSelectedTransaction(null);
    }, 500);
  };

  return (
    <Modal
      isOpen={!!selectedTransaction}
      onClose={() => setSelectedTransaction(null)}
      title="Transaction Details"
      maxWidth="sm"
    >
      <div className="space-y-5">
        {/* Top Header Card */}
        <div className="p-5 rounded-2xl bg-brand-bg border border-brand-border/80 text-center">
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white mb-3 shadow-sm"
            style={{ backgroundColor: cat?.color || '#0F6B4F' }}
          >
            <CategoryIcon name={cat?.icon || 'CircleDollarSign'} size={24} />
          </div>

          <h3 className="text-xs font-bold text-brand-muted uppercase tracking-wider">
            {selectedTransaction.category}
          </h3>
          <h2
            className={`text-2xl sm:text-3xl font-black mt-1 ${
              isIncome
                ? 'text-financial-positive'
                : isTransfer
                ? 'text-blue-600'
                : 'text-brand-dark'
            }`}
          >
            {isIncome ? '+' : isTransfer ? '' : '-'}
            {formatCurrency(selectedTransaction.amount, user.currency)}
          </h2>
          <p className="text-xs font-semibold text-brand-dark mt-1">
            {selectedTransaction.description}
          </p>
        </div>

        {/* Detailed Metadata */}
        <div className="space-y-3 text-xs divide-y divide-brand-border/50">
          <div className="flex items-center justify-between pt-2">
            <span className="text-brand-muted flex items-center gap-1.5 font-medium">
              <Calendar size={14} /> Date
            </span>
            <span className="font-bold text-brand-dark">{formatDate(selectedTransaction.date)}</span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-brand-muted flex items-center gap-1.5 font-medium">
              <CreditCard size={14} /> Payment Method
            </span>
            <span className="font-bold text-brand-dark">{selectedTransaction.payment_method}</span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-brand-muted flex items-center gap-1.5 font-medium">
              <Repeat size={14} /> Account
            </span>
            <span className="font-bold text-brand-dark">
              {acc?.name || 'Account'}
              {toAcc && ` → ${toAcc.name}`}
            </span>
          </div>

          {selectedTransaction.notes && (
            <div className="pt-2">
              <span className="text-brand-muted flex items-center gap-1.5 font-medium mb-1">
                <FileText size={14} /> Notes
              </span>
              <p className="p-2.5 rounded-xl bg-gray-50 border border-brand-border text-brand-dark font-medium leading-relaxed">
                {selectedTransaction.notes}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-[11px] text-brand-muted">
            <span className="flex items-center gap-1">
              <Clock size={12} /> ID
            </span>
            <span className="font-mono">{selectedTransaction.id}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center gap-2">
          {confirmDelete ? (
            <div className="w-full flex items-center gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                className="flex-1"
              >
                Confirm Delete
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <>
              <Button
                variant="outline"
                size="md"
                onClick={handleDuplicate}
                className="flex-1"
                leftIcon={copied ? <CheckCircle2 size={16} className="text-brand-primary" /> : <Copy size={16} />}
              >
                {copied ? 'Duplicated!' : 'Duplicate'}
              </Button>

              <Button
                variant="outline"
                size="md"
                onClick={() => setConfirmDelete(true)}
                className="text-financial-negative hover:bg-red-50 border-red-200"
                leftIcon={<Trash2 size={16} />}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};
