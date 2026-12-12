import Dexie, { Table } from 'dexie';

export type TransactionType = 'income' | 'expense' | 'transfer';
export type AccountType = 'Bank' | 'Cash' | 'Savings' | 'Card' | 'Wallet' | 'Other';
export type PaymentMethod = 'Bank Transfer' | 'Debit Card' | 'Credit Card' | 'Cash' | 'Digital Wallet' | 'Other';
export type SyncStatus = 'synced' | 'pending';

export interface DBUser {
  id: string;
  name: string;
  email: string;
  profile_image?: string | null;
  currency: string;
  language: 'en' | 'si';
  theme: 'light' | 'dark' | 'system';
  auth_provider?: string | null;
  last_login_at?: string | null;
  device_platform?: string | null;
  app_version?: string | null;
  created_at: string;
  updated_at: string;
  sync_status?: SyncStatus;
}

export interface DBAccount {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  icon?: string;
  color?: string;
  institution?: string;
  account_number?: string;
  is_archived?: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: SyncStatus;
}

export interface DBTransaction {
  id: string;
  user_id: string;
  account_id: string;
  to_account_id?: string | null;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  payment_method: PaymentMethod;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: SyncStatus;
}

export interface DBTransfer {
  id: string;
  user_id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  date: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: SyncStatus;
}

export interface DBBudget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  period: 'monthly' | 'yearly';
  start_date: string;
  end_date?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: SyncStatus;
}

export interface DBSavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string;
  description?: string | null;
  icon?: string | null;
  color?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: SyncStatus;
}

export interface DBRecurringTransaction {
  id: string;
  user_id: string;
  name?: string | null;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  account_id: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  start_date: string;
  end_date?: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: SyncStatus;
}

export interface DBAIMessage {
  id: string;
  user_id?: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  referenced_chart?: string;
  metrics?: { label: string; value: string; change?: string }[];
  category_data?: { name: string; amount: number; percentage: number; color?: string }[];
}

export class MoneyMateDatabase extends Dexie {
  users!: Table<DBUser, string>;
  accounts!: Table<DBAccount, string>;
  transactions!: Table<DBTransaction, string>;
  transfers!: Table<DBTransfer, string>;
  budgets!: Table<DBBudget, string>;
  savingsGoals!: Table<DBSavingsGoal, string>;
  recurringTransactions!: Table<DBRecurringTransaction, string>;
  aiMessages!: Table<DBAIMessage, string>;

  constructor() {
    super('MoneyMateCleanDB');
    this.version(2).stores({
      users: 'id, email',
      accounts: 'id, user_id, type, balance, sync_status, deleted_at',
      transactions: 'id, user_id, account_id, to_account_id, type, category, date, created_at, sync_status, deleted_at',
      transfers: 'id, user_id, from_account_id, to_account_id, date, sync_status, deleted_at',
      budgets: 'id, user_id, category, period, sync_status, deleted_at',
      savingsGoals: 'id, user_id, target_date, sync_status, deleted_at',
      recurringTransactions: 'id, user_id, type, account_id, frequency, active, sync_status, deleted_at',
      aiMessages: 'id, user_id, timestamp',
    });
  }
}

export const db = new MoneyMateDatabase();
