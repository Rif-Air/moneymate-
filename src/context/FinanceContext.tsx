import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  DBAccount,
  DBTransaction,
  DBTransfer,
  DBBudget,
  DBSavingsGoal,
  DBRecurringTransaction,
  DBUser,
  TransactionType,
  PaymentMethod,
  AccountType,
} from '../db/db';
import { Category, DEFAULT_CATEGORIES } from '../types';

export type ScreenType =
  | 'splash'
  | 'onboarding'
  | 'auth'
  | 'dashboard'
  | 'transactions'
  | 'income'
  | 'expenses'
  | 'accounts'
  | 'transfers'
  | 'analytics'
  | 'budgets'
  | 'goals'
  | 'recurring'
  | 'reports'
  | 'ai-assistant'
  | 'notifications'
  | 'profile'
  | 'settings';

interface ToastMessage {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'error';
  undoAction?: () => void;
}

interface FinanceContextType {
  // Navigation
  currentScreen: ScreenType;
  setCurrentScreen: (screen: ScreenType) => void;
  isAddTransactionOpen: boolean;
  setIsAddTransactionOpen: (open: boolean) => void;
  addTransactionInitialType: TransactionType;
  setAddTransactionInitialType: (type: TransactionType) => void;
  isAddAccountOpen: boolean;
  setIsAddAccountOpen: (open: boolean) => void;
  selectedTransaction: DBTransaction | null;
  setSelectedTransaction: (tx: DBTransaction | null) => void;
  isNotificationDrawerOpen: boolean;
  setIsNotificationDrawerOpen: (open: boolean) => void;
  showBalance: boolean;
  setShowBalance: (show: boolean) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (auth: boolean) => void;

  // Real IndexedDB Data (Starts with ZERO mock data)
  user: DBUser;
  updateUser: (updates: Partial<DBUser>) => Promise<void>;
  accounts: DBAccount[];
  transactions: DBTransaction[];
  categories: Category[];
  budgets: DBBudget[];
  goals: DBSavingsGoal[];
  recurring: DBRecurringTransaction[];
  isLoading: boolean;

  // Computed Financial Totals (Dynamically calculated from real data, zero on clean state)
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlySavings: number;
  monthlySavingsRate: number;

  // Transaction CRUD
  addTransaction: (data: {
    accountId: string;
    toAccountId?: string;
    type: TransactionType;
    amount: number;
    category: string;
    description: string;
    date: string;
    paymentMethod: PaymentMethod;
    notes?: string;
  }) => Promise<void>;
  editTransaction: (id: string, updates: Partial<DBTransaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  duplicateTransaction: (id: string) => Promise<void>;

  // Account CRUD
  addAccount: (data: {
    name: string;
    type: AccountType;
    balance: number;
    currency: string;
    color?: string;
    institution?: string;
    accountNumber?: string;
  }) => Promise<void>;
  editAccount: (id: string, updates: Partial<DBAccount>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;

  // Transfers
  transferFunds: (fromAccountId: string, toAccountId: string, amount: number, notes?: string) => Promise<void>;

  // Budgets CRUD
  addBudget: (data: { category: string; amount: number; period: 'monthly' | 'yearly' }) => Promise<void>;
  editBudget: (id: string, updates: Partial<DBBudget>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;

  // Savings Goals CRUD
  addSavingsGoal: (data: {
    name: string;
    targetAmount: number;
    currentAmount?: number;
    targetDate: string;
    description?: string;
  }) => Promise<void>;
  editSavingsGoal: (id: string, updates: Partial<DBSavingsGoal>) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  contributeToGoal: (goalId: string, accountId: string, amount: number) => Promise<void>;

  // Recurring CRUD
  addRecurring: (data: {
    name: string;
    type: 'income' | 'expense';
    amount: number;
    category: string;
    accountId: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    startDate: string;
  }) => Promise<void>;
  editRecurring: (id: string, updates: Partial<DBRecurringTransaction>) => Promise<void>;
  deleteRecurring: (id: string) => Promise<void>;
  toggleRecurring: (id: string) => Promise<void>;

  // Backup & Reset
  exportBackup: () => Promise<void>;
  importBackup: (jsonData: string, mode: 'replace' | 'merge') => Promise<void>;
  resetAllData: () => Promise<void>;

  // Toast / Notifications
  toast: ToastMessage | null;
  clearToast: () => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation states
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('dashboard');

  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [addTransactionInitialType, setAddTransactionInitialType] = useState<TransactionType>('expense');
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<DBTransaction | null>(null);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Sync auth state
  useEffect(() => {
    localStorage.setItem('mm_is_authenticated', isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  // Read user from Dexie safely without modifying inside liveQuery
  const liveUser = useLiveQuery(() => db.users.toCollection().first());

  // One-time safe initialization if DB is brand new
  useEffect(() => {
    db.users.toCollection().first().then(existing => {
      if (!existing) {
        db.users.put({
          id: 'usr_me',
          name: 'My Account',
          email: 'user@moneymate.app',
          currency: 'LKR',
          language: 'en',
          theme: 'light',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  const user: DBUser = liveUser || {
    id: 'usr_me',
    name: 'My Account',
    email: 'user@moneymate.app',
    currency: 'LKR',
    language: 'en',
    theme: 'light',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Live Queries directly from IndexedDB (Returns empty arrays [] if no user data exists)
  const accounts = useLiveQuery(() => db.accounts.toArray()) ?? [];
  const transactions = useLiveQuery(() => db.transactions.orderBy('date').reverse().toArray()) ?? [];
  const budgets = useLiveQuery(() => db.budgets.toArray()) ?? [];
  const goals = useLiveQuery(() => db.savingsGoals.toArray()) ?? [];
  const recurring = useLiveQuery(() => db.recurringTransactions.toArray()) ?? [];
  const categories = DEFAULT_CATEGORIES;

  const isLoading = accounts === undefined || transactions === undefined;

  // Clear Toast helper
  const clearToast = useCallback(() => setToast(null), []);

  const showToast = useCallback((message: string, undoAction?: () => void, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({
      id: `toast_${Date.now()}`,
      message,
      type,
      undoAction,
    });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 5000);
  }, []);

  // COMPUTED TOTALS - Starts at zero if no data
  const totalBalance = useMemo(() => {
    return accounts.reduce((sum, acc) => sum + (acc.is_archived ? 0 : acc.balance), 0);
  }, [accounts]);

  const totalIncome = useMemo(() => {
    return transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalExpenses = useMemo(() => {
    return transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const { monthlyIncome, monthlyExpenses, monthlySavings, monthlySavingsRate } = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let inc = 0;
    let exp = 0;

    transactions.forEach(t => {
      if (t.date.startsWith(currentMonthPrefix)) {
        if (t.type === 'income') inc += t.amount;
        if (t.type === 'expense') exp += t.amount;
      }
    });

    const savings = Math.max(0, inc - exp);
    const rate = inc > 0 ? (savings / inc) * 100 : 0;

    return {
      monthlyIncome: inc,
      monthlyExpenses: exp,
      monthlySavings: savings,
      monthlySavingsRate: Number(rate.toFixed(1)),
    };
  }, [transactions]);

  // ACTIONS

  const updateUser = async (updates: Partial<DBUser>) => {
    const updated: DBUser = {
      ...user,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    await db.users.put(updated);
  };

  // Add Transaction
  const addTransaction = async (data: {
    accountId: string;
    toAccountId?: string;
    type: TransactionType;
    amount: number;
    category: string;
    description: string;
    date: string;
    paymentMethod: PaymentMethod;
    notes?: string;
  }) => {
    const id = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    await db.transaction('rw', db.accounts, db.transactions, db.transfers, async () => {
      // 1. Update Account balance(s)
      if (data.type === 'expense') {
        const acc = await db.accounts.get(data.accountId);
        if (acc) {
          await db.accounts.update(data.accountId, {
            balance: acc.balance - data.amount,
            updated_at: now,
          });
        }
      } else if (data.type === 'income') {
        const acc = await db.accounts.get(data.accountId);
        if (acc) {
          await db.accounts.update(data.accountId, {
            balance: acc.balance + data.amount,
            updated_at: now,
          });
        }
      } else if (data.type === 'transfer' && data.toAccountId) {
        const fromAcc = await db.accounts.get(data.accountId);
        const toAcc = await db.accounts.get(data.toAccountId);
        if (fromAcc && toAcc) {
          await db.accounts.update(data.accountId, {
            balance: fromAcc.balance - data.amount,
            updated_at: now,
          });
          await db.accounts.update(data.toAccountId, {
            balance: toAcc.balance + data.amount,
            updated_at: now,
          });
          await db.transfers.put({
            id: `tr_${Date.now()}`,
            user_id: user.id,
            from_account_id: data.accountId,
            to_account_id: data.toAccountId,
            amount: data.amount,
            date: data.date,
            notes: data.notes,
            created_at: now,
            updated_at: now,
          });
        }
      }

      // 2. Put Transaction record
      await db.transactions.put({
        id,
        user_id: user.id,
        account_id: data.accountId,
        to_account_id: data.toAccountId,
        type: data.type,
        amount: data.amount,
        category: data.category,
        description: data.description,
        date: data.date,
        payment_method: data.paymentMethod,
        notes: data.notes,
        created_at: now,
        updated_at: now,
      });
    });

    showToast('Transaction saved successfully');
  };

  // Edit Transaction
  const editTransaction = async (id: string, updates: Partial<DBTransaction>) => {
    const oldTx = await db.transactions.get(id);
    if (!oldTx) return;

    const now = new Date().toISOString();

    await db.transaction('rw', db.accounts, db.transactions, async () => {
      // 1. Revert old balance
      if (oldTx.type === 'expense') {
        const acc = await db.accounts.get(oldTx.account_id);
        if (acc) await db.accounts.update(oldTx.account_id, { balance: acc.balance + oldTx.amount });
      } else if (oldTx.type === 'income') {
        const acc = await db.accounts.get(oldTx.account_id);
        if (acc) await db.accounts.update(oldTx.account_id, { balance: acc.balance - oldTx.amount });
      } else if (oldTx.type === 'transfer' && oldTx.to_account_id) {
        const fromAcc = await db.accounts.get(oldTx.account_id);
        const toAcc = await db.accounts.get(oldTx.to_account_id);
        if (fromAcc) await db.accounts.update(oldTx.account_id, { balance: fromAcc.balance + oldTx.amount });
        if (toAcc) await db.accounts.update(oldTx.to_account_id, { balance: toAcc.balance - oldTx.amount });
      }

      // 2. Apply new balance
      const newType = updates.type || oldTx.type;
      const newAmount = updates.amount !== undefined ? updates.amount : oldTx.amount;
      const newAccId = updates.account_id || oldTx.account_id;
      const newToAccId = updates.to_account_id || oldTx.to_account_id;

      if (newType === 'expense') {
        const acc = await db.accounts.get(newAccId);
        if (acc) await db.accounts.update(newAccId, { balance: acc.balance - newAmount });
      } else if (newType === 'income') {
        const acc = await db.accounts.get(newAccId);
        if (acc) await db.accounts.update(newAccId, { balance: acc.balance + newAmount });
      } else if (newType === 'transfer' && newToAccId) {
        const fromAcc = await db.accounts.get(newAccId);
        const toAcc = await db.accounts.get(newToAccId);
        if (fromAcc) await db.accounts.update(newAccId, { balance: fromAcc.balance - newAmount });
        if (toAcc) await db.accounts.update(newToAccId, { balance: toAcc.balance + newAmount });
      }

      // 3. Update record
      await db.transactions.update(id, {
        ...updates,
        updated_at: now,
      });
    });

    showToast('Transaction updated');
  };

  // Delete Transaction with Safety & Undo
  const deleteTransaction = async (id: string) => {
    const tx = await db.transactions.get(id);
    if (!tx) return;

    await db.transaction('rw', db.accounts, db.transactions, async () => {
      // Revert account balance
      if (tx.type === 'expense') {
        const acc = await db.accounts.get(tx.account_id);
        if (acc) await db.accounts.update(tx.account_id, { balance: acc.balance + tx.amount });
      } else if (tx.type === 'income') {
        const acc = await db.accounts.get(tx.account_id);
        if (acc) await db.accounts.update(tx.account_id, { balance: acc.balance - tx.amount });
      } else if (tx.type === 'transfer' && tx.to_account_id) {
        const fromAcc = await db.accounts.get(tx.account_id);
        const toAcc = await db.accounts.get(tx.to_account_id);
        if (fromAcc) await db.accounts.update(tx.account_id, { balance: fromAcc.balance + tx.amount });
        if (toAcc) await db.accounts.update(tx.to_account_id, { balance: toAcc.balance - tx.amount });
      }

      await db.transactions.delete(id);
    });

    showToast('Transaction deleted', async () => {
      // Undo function
      await addTransaction({
        accountId: tx.account_id,
        toAccountId: tx.to_account_id,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        description: tx.description,
        date: tx.date,
        paymentMethod: tx.payment_method,
        notes: tx.notes,
      });
    });
  };

  // Duplicate Transaction
  const duplicateTransaction = async (id: string) => {
    const tx = await db.transactions.get(id);
    if (!tx) return;

    await addTransaction({
      accountId: tx.account_id,
      toAccountId: tx.to_account_id,
      type: tx.type,
      amount: tx.amount,
      category: tx.category,
      description: `${tx.description} (Copy)`,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: tx.payment_method,
      notes: tx.notes,
    });
  };

  // Add Account
  const addAccount = async (data: {
    name: string;
    type: AccountType;
    balance: number;
    currency: string;
    color?: string;
    institution?: string;
    accountNumber?: string;
  }) => {
    const id = `acc_${Date.now()}`;
    const now = new Date().toISOString();

    await db.accounts.put({
      id,
      user_id: user.id,
      name: data.name,
      type: data.type,
      balance: data.balance || 0,
      currency: data.currency || user.currency,
      color: data.color || '#0F6B4F',
      institution: data.institution,
      account_number: data.accountNumber,
      is_archived: false,
      created_at: now,
      updated_at: now,
    });

    showToast(`Account "${data.name}" created`);
  };

  // Edit Account
  const editAccount = async (id: string, updates: Partial<DBAccount>) => {
    await db.accounts.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
    });
    showToast('Account updated');
  };

  // Delete Account
  const deleteAccount = async (id: string) => {
    const acc = await db.accounts.get(id);
    if (!acc) return;
    await db.accounts.delete(id);
    showToast(`Account "${acc.name}" deleted`);
  };

  // Transfer funds
  const transferFunds = async (fromAccountId: string, toAccountId: string, amount: number, notes?: string) => {
    const fromAcc = accounts.find(a => a.id === fromAccountId);
    const toAcc = accounts.find(a => a.id === toAccountId);
    if (!fromAcc || !toAcc || amount <= 0) return;

    await addTransaction({
      accountId: fromAccountId,
      toAccountId,
      type: 'transfer',
      amount,
      category: 'Account Transfer',
      description: `Transfer to ${toAcc.name}`,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Bank Transfer',
      notes,
    });
  };

  // Budgets CRUD
  const addBudget = async (data: { category: string; amount: number; period: 'monthly' | 'yearly' }) => {
    const id = `bud_${Date.now()}`;
    const now = new Date().toISOString();
    await db.budgets.put({
      id,
      user_id: user.id,
      category: data.category,
      amount: data.amount,
      period: data.period,
      start_date: new Date().toISOString().split('T')[0],
      created_at: now,
      updated_at: now,
    });
    showToast(`Budget for ${data.category} created`);
  };

  const editBudget = async (id: string, updates: Partial<DBBudget>) => {
    await db.budgets.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
    });
    showToast('Budget updated');
  };

  const deleteBudget = async (id: string) => {
    await db.budgets.delete(id);
    showToast('Budget deleted');
  };

  // Savings Goals CRUD
  const addSavingsGoal = async (data: {
    name: string;
    targetAmount: number;
    currentAmount?: number;
    targetDate: string;
    description?: string;
  }) => {
    const id = `goal_${Date.now()}`;
    const now = new Date().toISOString();
    await db.savingsGoals.put({
      id,
      user_id: user.id,
      name: data.name,
      target_amount: data.targetAmount,
      current_amount: data.currentAmount || 0,
      target_date: data.targetDate,
      description: data.description,
      color: '#0F6B4F',
      created_at: now,
      updated_at: now,
    });
    showToast(`Savings goal "${data.name}" created`);
  };

  const editSavingsGoal = async (id: string, updates: Partial<DBSavingsGoal>) => {
    await db.savingsGoals.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
    });
    showToast('Savings goal updated');
  };

  const deleteSavingsGoal = async (id: string) => {
    await db.savingsGoals.delete(id);
    showToast('Savings goal deleted');
  };

  const contributeToGoal = async (goalId: string, accountId: string, amount: number) => {
    const goal = await db.savingsGoals.get(goalId);
    const acc = await db.accounts.get(accountId);
    if (!goal || !acc || amount <= 0 || acc.balance < amount) return;

    const now = new Date().toISOString();
    await db.transaction('rw', db.accounts, db.savingsGoals, db.transactions, async () => {
      await db.accounts.update(accountId, { balance: acc.balance - amount, updated_at: now });
      await db.savingsGoals.update(goalId, { current_amount: goal.current_amount + amount, updated_at: now });
      await db.transactions.put({
        id: `tx_${Date.now()}`,
        user_id: user.id,
        account_id: accountId,
        type: 'transfer',
        amount,
        category: 'Savings Goal',
        description: `Deposit to ${goal.name}`,
        date: new Date().toISOString().split('T')[0],
        payment_method: 'Bank Transfer',
        notes: `Dedicated contribution toward ${goal.name}`,
        created_at: now,
        updated_at: now,
      });
    });

    showToast(`Deposited ${amount} to "${goal.name}"`);
  };

  // Recurring Transactions CRUD
  const addRecurring = async (data: {
    name: string;
    type: 'income' | 'expense';
    amount: number;
    category: string;
    accountId: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    startDate: string;
  }) => {
    const id = `rec_${Date.now()}`;
    const now = new Date().toISOString();
    await db.recurringTransactions.put({
      id,
      user_id: user.id,
      name: data.name,
      type: data.type,
      amount: data.amount,
      category: data.category,
      account_id: data.accountId,
      frequency: data.frequency,
      start_date: data.startDate,
      active: true,
      created_at: now,
      updated_at: now,
    });
    showToast(`Recurring ${data.name} scheduled`);
  };

  const editRecurring = async (id: string, updates: Partial<DBRecurringTransaction>) => {
    await db.recurringTransactions.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
    });
    showToast('Recurring item updated');
  };

  const deleteRecurring = async (id: string) => {
    await db.recurringTransactions.delete(id);
    showToast('Recurring item removed');
  };

  const toggleRecurring = async (id: string) => {
    const item = await db.recurringTransactions.get(id);
    if (!item) return;
    await db.recurringTransactions.update(id, { active: !item.active });
    showToast(`Recurring item ${!item.active ? 'resumed' : 'paused'}`);
  };

  // EXPORT BACKUP (Section 28)
  const exportBackup = async () => {
    const allAccounts = await db.accounts.toArray();
    const allTransactions = await db.transactions.toArray();
    const allTransfers = await db.transfers.toArray();
    const allBudgets = await db.budgets.toArray();
    const allGoals = await db.savingsGoals.toArray();
    const allRecurring = await db.recurringTransactions.toArray();
    const allUser = await db.users.toArray();

    const backupData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      user: allUser[0] || user,
      accounts: allAccounts,
      transactions: allTransactions,
      transfers: allTransfers,
      budgets: allBudgets,
      savingsGoals: allGoals,
      recurringTransactions: allRecurring,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MoneyMate-Backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup downloaded successfully');
  };

  // IMPORT BACKUP (Section 28)
  const importBackup = async (jsonData: string, mode: 'replace' | 'merge') => {
    try {
      const data = JSON.parse(jsonData);
      if (!data.accounts || !data.transactions) {
        throw new Error('Invalid backup file format');
      }

      await db.transaction(
        'rw',
        [
          db.users,
          db.accounts,
          db.transactions,
          db.transfers,
          db.budgets,
          db.savingsGoals,
          db.recurringTransactions,
        ],
        async () => {
          if (mode === 'replace') {
            await db.accounts.clear();
            await db.transactions.clear();
            await db.transfers.clear();
            await db.budgets.clear();
            await db.savingsGoals.clear();
            await db.recurringTransactions.clear();
          }

          if (data.user) await db.users.put(data.user);
          if (data.accounts?.length) await db.accounts.bulkPut(data.accounts);
          if (data.transactions?.length) await db.transactions.bulkPut(data.transactions);
          if (data.transfers?.length) await db.transfers.bulkPut(data.transfers);
          if (data.budgets?.length) await db.budgets.bulkPut(data.budgets);
          if (data.savingsGoals?.length) await db.savingsGoals.bulkPut(data.savingsGoals);
          if (data.recurringTransactions?.length) await db.recurringTransactions.bulkPut(data.recurringTransactions);
        }
      );

      showToast(`Data restored successfully (${mode === 'replace' ? 'Replaced' : 'Merged'})`);
    } catch (err: any) {
      showToast(err.message || 'Failed to import backup', undefined, 'error');
      throw err;
    }
  };

  // RESET ALL DATA (Section 29)
  const resetAllData = async () => {
    await db.transaction(
      'rw',
      [
        db.accounts,
        db.transactions,
        db.transfers,
        db.budgets,
        db.savingsGoals,
        db.recurringTransactions,
        db.aiMessages,
      ],
      async () => {
        await db.accounts.clear();
        await db.transactions.clear();
        await db.transfers.clear();
        await db.budgets.clear();
        await db.savingsGoals.clear();
        await db.recurringTransactions.clear();
        await db.aiMessages.clear();
      }
    );
    showToast('All financial data permanently reset to zero.');
  };

  return (
    <FinanceContext.Provider
      value={{
        currentScreen,
        setCurrentScreen,
        isAddTransactionOpen,
        setIsAddTransactionOpen,
        addTransactionInitialType,
        setAddTransactionInitialType,
        isAddAccountOpen,
        setIsAddAccountOpen,
        selectedTransaction,
        setSelectedTransaction,
        isNotificationDrawerOpen,
        setIsNotificationDrawerOpen,
        showBalance,
        setShowBalance,
        isAuthenticated,
        setIsAuthenticated,
        user,
        updateUser,
        accounts,
        transactions,
        categories,
        budgets,
        goals,
        recurring,
        isLoading,
        totalBalance,
        totalIncome,
        totalExpenses,
        monthlyIncome,
        monthlyExpenses,
        monthlySavings,
        monthlySavingsRate,
        addTransaction,
        editTransaction,
        deleteTransaction,
        duplicateTransaction,
        addAccount,
        editAccount,
        deleteAccount,
        transferFunds,
        addBudget,
        editBudget,
        deleteBudget,
        addSavingsGoal,
        editSavingsGoal,
        deleteSavingsGoal,
        contributeToGoal,
        addRecurring,
        editRecurring,
        deleteRecurring,
        toggleRecurring,
        exportBackup,
        importBackup,
        resetAllData,
        toast,
        clearToast,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
