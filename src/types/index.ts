export type TransactionType = 'income' | 'expense' | 'transfer';
export type AccountType = 'Bank' | 'Cash' | 'Savings' | 'Card' | 'Wallet' | 'Other';
export type PaymentMethod = 'Bank Transfer' | 'Debit Card' | 'Credit Card' | 'Cash' | 'Digital Wallet' | 'Other';

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  bgLight: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  profile_image?: string;
  currency: string;
  language: 'en' | 'si';
  theme: 'light' | 'dark' | 'system';
  created_at: string;
  updated_at: string;
}

export interface AIMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  referencedChart?: string;
  metrics?: { label: string; value: string; change?: string }[];
  categoryData?: { name: string; amount: number; percentage: number; color?: string }[];
}

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense Categories
  { id: 'cat_food', name: 'Food & Dining', type: 'expense', icon: 'Utensils', color: '#E0652B', bgLight: '#FEF3EE' },
  { id: 'cat_transport', name: 'Transport', type: 'expense', icon: 'Car', color: '#2563EB', bgLight: '#EFF6FF' },
  { id: 'cat_bills', name: 'Bills & Utilities', type: 'expense', icon: 'Zap', color: '#D97706', bgLight: '#FEF3C7' },
  { id: 'cat_shopping', name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#7C3AED', bgLight: '#F5F3FF' },
  { id: 'cat_subs', name: 'Subscriptions', type: 'expense', icon: 'Tv', color: '#DB2777', bgLight: '#FDF2F8' },
  { id: 'cat_ent', name: 'Entertainment', type: 'expense', icon: 'Film', color: '#059669', bgLight: '#ECFDF5' },
  { id: 'cat_health', name: 'Health & Wellness', type: 'expense', icon: 'HeartPulse', color: '#DC2626', bgLight: '#FEF2F2' },
  { id: 'cat_edu', name: 'Education', type: 'expense', icon: 'GraduationCap', color: '#0D9488', bgLight: '#F0FDFA' },
  { id: 'cat_other_exp', name: 'Other Expenses', type: 'expense', icon: 'MoreHorizontal', color: '#6B7280', bgLight: '#F3F4F6' },
  
  // Income Categories
  { id: 'cat_salary', name: 'Salary', type: 'income', icon: 'Briefcase', color: '#0F6B4F', bgLight: '#E8F6EF' },
  { id: 'cat_freelance', name: 'Freelance & Projects', type: 'income', icon: 'Laptop', color: '#2E8B68', bgLight: '#E8F6EF' },
  { id: 'cat_business', name: 'Business', type: 'income', icon: 'TrendingUp', color: '#16A34A', bgLight: '#F0FDF4' },
  { id: 'cat_investment', name: 'Investments', type: 'income', icon: 'PieChart', color: '#0891B2', bgLight: '#ECFEFF' },
  { id: 'cat_other_inc', name: 'Other Income', type: 'income', icon: 'PlusCircle', color: '#64748B', bgLight: '#F8FAFC' },
];
