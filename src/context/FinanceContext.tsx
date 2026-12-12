import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  DBAccount,
  DBTransaction,
  DBBudget,
  DBSavingsGoal,
  DBRecurringTransaction,
  DBUser,
  TransactionType,
  PaymentMethod,
  AccountType,
} from '../db/db';
import { Category, DEFAULT_CATEGORIES } from '../types';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { App as CapApp } from '@capacitor/app';
import { getSupabaseClient, getSupabaseConfig } from '../lib/supabase';
import { syncAllUserData, getPendingSyncCount, recordUserLoginActivity } from '../services/syncService';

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

export type AppSyncState = 'synced' | 'syncing' | 'pending' | 'offline' | 'local-only' | 'error';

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

  // Auth & Cloud Sync State
  activeUserId: string;
  isCloudAccount: boolean;
  isCloudConfigured: boolean;
  isOnline: boolean;
  syncState: AppSyncState;
  pendingSyncCount: number;
  lastSyncedAt: string | null;
  signInWithCloud: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithCloud: (name: string, email: string, password: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  changeCloudCredentials: (updates: {
    newEmail?: string;
    newPassword?: string;
  }) => Promise<{ error?: string; emailConfirmationPending?: boolean; message?: string }>;
  resendVerificationEmail: (email: string) => Promise<{ error?: string }>;
  continueOfflineLocal: (name?: string) => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;

  // Real IndexedDB Data (Isolated per activeUserId, zero mock data)
  user: DBUser;
  updateUser: (updates: Partial<DBUser>) => Promise<void>;
  accounts: DBAccount[];
  transactions: DBTransaction[];
  categories: Category[];
  budgets: DBBudget[];
  goals: DBSavingsGoal[];
  recurring: DBRecurringTransaction[];
  isLoading: boolean;

  // Computed Financial Totals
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

const ACTIVE_USER_KEY = 'mm_active_user_id';
const AUTH_FLAG_KEY = 'mm_is_authenticated';
const LAST_SYNC_KEY = 'mm_last_synced_at';

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    return localStorage.getItem(ACTIVE_USER_KEY) || '';
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(AUTH_FLAG_KEY) === 'true' && !!localStorage.getItem(ACTIVE_USER_KEY);
  });
  const [currentScreen, setCurrentScreen] = useState<ScreenType>(() => {
    const auth = localStorage.getItem(AUTH_FLAG_KEY) === 'true' && !!localStorage.getItem(ACTIVE_USER_KEY);
    return auth ? 'dashboard' : 'auth';
  });

  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [addTransactionInitialType, setAddTransactionInitialType] = useState<TransactionType>('expense');
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<DBTransaction | null>(null);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => localStorage.getItem(LAST_SYNC_KEY));

  const isCloudConfigured = !!getSupabaseConfig();
  const isCloudAccount = !!activeUserId && activeUserId !== 'usr_local';
  const syncTimerRef = useRef<number | null>(null);

  const clearToast = useCallback(() => setToast(null), []);

  const showToast = useCallback(
    (message: string, undoAction?: () => void, type: 'success' | 'info' | 'error' = 'success') => {
      setToast({
        id: `toast_${Date.now()}`,
        message,
        type,
        undoAction,
      });
      setTimeout(() => {
        setToast(prev => (prev?.message === message ? null : prev));
      }, 5000);
    },
    []
  );

  // Persist auth metadata
  useEffect(() => {
    if (activeUserId) {
      localStorage.setItem(ACTIVE_USER_KEY, activeUserId);
    } else {
      localStorage.removeItem(ACTIVE_USER_KEY);
    }
    localStorage.setItem(AUTH_FLAG_KEY, isAuthenticated ? 'true' : 'false');
  }, [activeUserId, isAuthenticated]);

  // Monitor online / offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Refresh pending sync counter
  const refreshPendingCount = useCallback(async () => {
    if (!activeUserId || activeUserId === 'usr_local') {
      setPendingSyncCount(0);
      return;
    }
    const cnt = await getPendingSyncCount(activeUserId);
    setPendingSyncCount(cnt);
  }, [activeUserId]);

  // Core Sync Runner
  const syncNow = useCallback(async () => {
    if (!activeUserId || activeUserId === 'usr_local' || !getSupabaseConfig()) return;
    if (!navigator.onLine) {
      await refreshPendingCount();
      return;
    }

    setIsSyncing(true);
    setSyncError(false);
    const result = await syncAllUserData(activeUserId);
    setIsSyncing(false);

    if (result.success) {
      const ts = new Date().toISOString();
      setLastSyncedAt(ts);
      localStorage.setItem(LAST_SYNC_KEY, ts);
      await refreshPendingCount();
    } else {
      setSyncError(true);
      await refreshPendingCount();
    }
  }, [activeUserId, refreshPendingCount]);

  // Schedule auto-sync shortly after any local write
  const queueAutoSync = useCallback(() => {
    refreshPendingCount();
    if (!isCloudAccount || !navigator.onLine) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      syncNow();
    }, 800);
  }, [isCloudAccount, refreshPendingCount, syncNow]);

  const activateCloudUser = useCallback(async (sessionUser: any, preferredName?: string) => {
    const uid = sessionUser.id as string;
    const resolvedName =
      preferredName?.trim() ||
      (sessionUser.user_metadata?.full_name as string) ||
      (sessionUser.user_metadata?.name as string) ||
      sessionUser.email?.split('@')[0] ||
      'User';
    const resolvedEmail = (sessionUser.email as string) || '';
    const avatarUrl = (sessionUser.user_metadata?.avatar_url as string) || undefined;

    const existing = await db.users.get(uid);
    if (!existing) {
      await db.users.put({
        id: uid,
        name: resolvedName,
        email: resolvedEmail,
        profile_image: avatarUrl,
        currency: 'LKR',
        language: 'en',
        theme: 'light',
        created_at: new Date().toISOString(),
        updated_at: '1970-01-01T00:00:00.000Z',
        sync_status: 'synced',
      });
    } else if (resolvedEmail && existing.email !== resolvedEmail) {
      await db.users.update(uid, { email: resolvedEmail, sync_status: 'pending' });
    }

    setActiveUserId(uid);
    setIsAuthenticated(true);
    setCurrentScreen(prev =>
      prev === 'splash' || prev === 'onboarding' || prev === 'auth' ? 'dashboard' : prev
    );
    return uid;
  }, []);

  // Track logged session IDs so we record login activity once per sign-in event
  const lastRecordedSessionRef = useRef<string | null>(null);

  // Check existing Supabase session & listen for Google OAuth / email confirmation logins (Web + Android APK)
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const handleIncomingOAuthUrl = async (incomingUrl: string) => {
      try {
        const parsed = new URL(incomingUrl);
        const queryParams = parsed.searchParams;
        const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));

        const oauthError =
          queryParams.get('error_description') ||
          hashParams.get('error_description') ||
          queryParams.get('error') ||
          hashParams.get('error');

        if (oauthError) {
          showToast(decodeURIComponent(oauthError.replace(/\+/g, ' ')), undefined, 'error');
          return;
        }

        const code = queryParams.get('code');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            showToast(`Google sign-in error: ${error.message}`, undefined, 'error');
          } else if (data.session?.user) {
            await activateCloudUser(data.session.user);
            recordUserLoginActivity(data.session.user);
            showToast('Signed in with Google!');
          }
          if (!Capacitor.isNativePlatform() && window.history?.replaceState) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } else if (accessToken && refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) {
            showToast(`Google sign-in error: ${error.message}`, undefined, 'error');
          } else if (data.session?.user) {
            await activateCloudUser(data.session.user);
            recordUserLoginActivity(data.session.user);
            showToast('Signed in with Google!');
          }
          if (!Capacitor.isNativePlatform() && window.history?.replaceState) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
      } catch {
        // Ignore malformed deep link URLs
      }
    };

    // 1. Check browser URL on initial load (web PKCE / hash return)
    if (typeof window !== 'undefined' && (window.location.search.includes('code=') || window.location.search.includes('error') || window.location.hash.includes('access_token='))) {
      handleIncomingOAuthUrl(window.location.href);
    }

    // 2. Restore existing Supabase session
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        activateCloudUser(data.session.user);
      }
    });

    // 3. Listen for auth changes
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED')) {
        activateCloudUser(session.user);
        if (event === 'SIGNED_IN' && lastRecordedSessionRef.current !== session.access_token) {
          lastRecordedSessionRef.current = session.access_token;
          recordUserLoginActivity(session.user);
        }
      }
    });

    // 4. Listen for Android APK Chrome Custom Tab deep-link callback (io.moneymate.app://auth-callback)
    let appUrlHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appUrlOpen', async ({ url }) => {
        if (url && url.startsWith('io.moneymate.app://')) {
          await Browser.close().catch(() => {});
          await handleIncomingOAuthUrl(url);
        }
      }).then(handle => {
        appUrlHandle = handle;
      });
    }

    return () => {
      listener.subscription.unsubscribe();
      appUrlHandle?.remove().catch(() => {});
    };
  }, [activateCloudUser]);

  // Auto-sync on coming online or logging into cloud account
  useEffect(() => {
    if (isOnline && isAuthenticated && isCloudAccount) {
      syncNow();
    } else {
      refreshPendingCount();
    }
  }, [isOnline, isAuthenticated, isCloudAccount, syncNow, refreshPendingCount]);

  // Derive Sync Badge State
  const syncState: AppSyncState = useMemo(() => {
    if (!isCloudAccount) return 'local-only';
    if (isSyncing) return 'syncing';
    if (!isOnline) return pendingSyncCount > 0 ? 'pending' : 'offline';
    if (syncError) return 'error';
    if (pendingSyncCount > 0) return 'pending';
    return 'synced';
  }, [isCloudAccount, isSyncing, isOnline, pendingSyncCount, syncError]);

  // Authentication Actions
  const signInWithCloud = async (email: string, password: string): Promise<{ error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Cloud Sync is not configured yet.' };
    if (!navigator.onLine) return { error: 'Internet connection is required for first-time sign in.' };

    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) {
      return { error: error?.message || 'Sign in failed' };
    }

    const uid = await activateCloudUser(data.user);
    setCurrentScreen('dashboard');
    await syncAllUserData(uid);
    showToast('Signed in & synced your personal data');
    return {};
  };

  const getEmailRedirectUrl = () => {
    if (
      typeof window !== 'undefined' &&
      window.location.origin.startsWith('http') &&
      !window.location.hostname.includes('localhost') &&
      window.location.hostname !== '127.0.0.1'
    ) {
      return `${window.location.origin}${window.location.pathname}`;
    }
    return 'https://rif-air.github.io/moneymate-/';
  };

  const signUpWithCloud = async (
    name: string,
    email: string,
    password: string
  ): Promise<{ error?: string; needsConfirmation?: boolean }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Cloud Sync is not configured yet.' };
    if (!navigator.onLine) return { error: 'Internet connection is required to create a cloud account.' };

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getEmailRedirectUrl(),
        data: { name: name.trim() },
      },
    });

    if (error) {
      return { error: error.message };
    }

    // Supabase returns empty identities if this email is already registered with confirmation enabled
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'An account with this email already exists. Please Sign In instead.' };
    }

    if (data.user && !data.session) {
      return { needsConfirmation: true };
    }

    if (data.user) {
      const uid = data.user.id;
      await db.users.put({
        id: uid,
        name: name.trim() || email.split('@')[0],
        email: data.user.email || email,
        currency: 'LKR',
        language: 'en',
        theme: 'light',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        sync_status: 'pending',
      });
      setActiveUserId(uid);
      setIsAuthenticated(true);
      setCurrentScreen('dashboard');
      await syncAllUserData(uid);
      showToast('Account created! Welcome to MoneyMate');
    }

    return {};
  };

  const resendVerificationEmail = async (email: string): Promise<{ error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Cloud Sync is not configured yet.' };
    if (!navigator.onLine) return { error: 'Internet connection is required to resend verification email.' };

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: getEmailRedirectUrl(),
      },
    });

    if (error) return { error: error.message };
    return {};
  };

  const signInWithGoogle = async (): Promise<{ error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Cloud Sync is not configured yet.' };
    if (!navigator.onLine) return { error: 'Internet connection is required for Google Sign-In.' };

    // On Native Android APK (Capacitor), Google blocks OAuth inside embedded WebViews (403 disallowed_useragent).
    // Open Chrome Custom Tabs via @capacitor/browser and return to io.moneymate.app://auth-callback.
    if (Capacitor.isNativePlatform()) {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'io.moneymate.app://auth-callback',
          skipBrowserRedirect: true,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) return { error: error.message };
      if (!data?.url) return { error: 'Could not start Google Sign-In flow.' };

      await Browser.open({ url: data.url, presentationStyle: 'popover' });
      return {};
    }

    // Standard Web / Mobile Browser OAuth with account selector
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getEmailRedirectUrl(),
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) return { error: error.message };
    return {};
  };

  const changeCloudCredentials = async (updates: {
    newEmail?: string;
    newPassword?: string;
  }): Promise<{ error?: string; emailConfirmationPending?: boolean; message?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !isCloudAccount) {
      return { error: 'Sign in with a Cloud account to change login email or password.' };
    }
    if (!navigator.onLine) {
      return { error: 'Internet connection is required to update login credentials.' };
    }

    const payload: { email?: string; password?: string } = {};
    if (updates.newEmail?.trim()) payload.email = updates.newEmail.trim();
    if (updates.newPassword) payload.password = updates.newPassword;

    if (!payload.email && !payload.password) {
      return { error: 'Enter a new email or password first.' };
    }

    const { data, error } = await supabase.auth.updateUser(payload);
    if (error) {
      return { error: error.message };
    }

    if (payload.email) {
      const updatedImmediately = data.user?.email?.toLowerCase() === payload.email.toLowerCase();
      if (updatedImmediately) {
        await db.users.update(activeUserId, {
          email: payload.email,
          updated_at: new Date().toISOString(),
          sync_status: 'pending',
        });
        syncNow();
        return {
          message: payload.password
            ? 'Login email & password updated! Use them on any device.'
            : 'Login email updated! Use your new email on any device.',
        };
      }
      return {
        emailConfirmationPending: true,
        message: 'Check your new email inbox to confirm the email address change.',
      };
    }

    showToast('Password updated across all devices!');
    return { message: 'Password updated! Use your new password when signing in on any device.' };
  };

  const continueOfflineLocal = async (name?: string) => {
    const uid = 'usr_local';
    const existing = await db.users.get(uid);
    if (!existing) {
      await db.users.put({
        id: uid,
        name: name?.trim() || 'My Account',
        email: 'offline@moneymate.local',
        currency: 'LKR',
        language: 'en',
        theme: 'light',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    setActiveUserId(uid);
    setIsAuthenticated(true);
    setCurrentScreen('dashboard');
  };

  const signOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase && isCloudAccount) {
      await supabase.auth.signOut().catch(() => {});
    }
    setIsAuthenticated(false);
    setActiveUserId('');
    setCurrentScreen('auth');
    showToast('Signed out safely');
  };

  // User Query (strictly scoped to activeUserId)
  const liveUser = useLiveQuery(
    () => (activeUserId ? db.users.get(activeUserId) : undefined),
    [activeUserId]
  );

  const user: DBUser = liveUser || {
    id: activeUserId || 'usr_local',
    name: 'My Account',
    email: 'user@moneymate.app',
    currency: 'LKR',
    language: 'en',
    theme: 'light',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Live Queries strictly isolated per activeUserId and excluding deleted tombstones
  const accounts =
    useLiveQuery(
      () =>
        activeUserId
          ? db.accounts.where('user_id').equals(activeUserId).filter(a => !a.deleted_at).toArray()
          : ([] as DBAccount[]),
      [activeUserId]
    ) ?? [];

  const transactions =
    useLiveQuery(
      () =>
        activeUserId
          ? db.transactions
              .where('user_id')
              .equals(activeUserId)
              .filter(t => !t.deleted_at)
              .toArray()
              .then(list => list.sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)))
          : ([] as DBTransaction[]),
      [activeUserId]
    ) ?? [];

  const budgets =
    useLiveQuery(
      () =>
        activeUserId
          ? db.budgets.where('user_id').equals(activeUserId).filter(b => !b.deleted_at).toArray()
          : ([] as DBBudget[]),
      [activeUserId]
    ) ?? [];

  const goals =
    useLiveQuery(
      () =>
        activeUserId
          ? db.savingsGoals.where('user_id').equals(activeUserId).filter(g => !g.deleted_at).toArray()
          : ([] as DBSavingsGoal[]),
      [activeUserId]
    ) ?? [];

  const recurring =
    useLiveQuery(
      () =>
        activeUserId
          ? db.recurringTransactions.where('user_id').equals(activeUserId).filter(r => !r.deleted_at).toArray()
          : ([] as DBRecurringTransaction[]),
      [activeUserId]
    ) ?? [];

  const categories = DEFAULT_CATEGORIES;
  const isLoading = false;

  // COMPUTED TOTALS - Zero on clean state
  const totalBalance = useMemo(() => {
    return accounts.reduce((sum, acc) => sum + (acc.is_archived ? 0 : acc.balance), 0);
  }, [accounts]);

  const totalIncome = useMemo(() => {
    return transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalExpenses = useMemo(() => {
    return transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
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
    if (!activeUserId) return;
    const updated: DBUser = {
      ...user,
      ...updates,
      id: activeUserId,
      updated_at: new Date().toISOString(),
      sync_status: 'pending',
    };
    await db.users.put(updated);
    queueAutoSync();
  };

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
    if (!activeUserId) return;
    const id = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    await db.transaction('rw', [db.accounts, db.transactions, db.transfers], async () => {
      if (data.type === 'expense') {
        const acc = await db.accounts.get(data.accountId);
        if (acc) {
          await db.accounts.update(data.accountId, {
            balance: acc.balance - data.amount,
            updated_at: now,
            sync_status: 'pending',
          });
        }
      } else if (data.type === 'income') {
        const acc = await db.accounts.get(data.accountId);
        if (acc) {
          await db.accounts.update(data.accountId, {
            balance: acc.balance + data.amount,
            updated_at: now,
            sync_status: 'pending',
          });
        }
      } else if (data.type === 'transfer' && data.toAccountId) {
        const fromAcc = await db.accounts.get(data.accountId);
        const toAcc = await db.accounts.get(data.toAccountId);
        if (fromAcc && toAcc) {
          await db.accounts.update(data.accountId, {
            balance: fromAcc.balance - data.amount,
            updated_at: now,
            sync_status: 'pending',
          });
          await db.accounts.update(data.toAccountId, {
            balance: toAcc.balance + data.amount,
            updated_at: now,
            sync_status: 'pending',
          });
          await db.transfers.put({
            id: `tr_${Date.now()}`,
            user_id: activeUserId,
            from_account_id: data.accountId,
            to_account_id: data.toAccountId,
            amount: data.amount,
            date: data.date,
            notes: data.notes || null,
            created_at: now,
            updated_at: now,
            deleted_at: null,
            sync_status: 'pending',
          });
        }
      }

      await db.transactions.put({
        id,
        user_id: activeUserId,
        account_id: data.accountId,
        to_account_id: data.toAccountId || null,
        type: data.type,
        amount: data.amount,
        category: data.category,
        description: data.description,
        date: data.date,
        payment_method: data.paymentMethod,
        notes: data.notes || null,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        sync_status: 'pending',
      });
    });

    showToast('Transaction saved');
    queueAutoSync();
  };

  const editTransaction = async (id: string, updates: Partial<DBTransaction>) => {
    const oldTx = await db.transactions.get(id);
    if (!oldTx) return;
    const now = new Date().toISOString();

    await db.transaction('rw', [db.accounts, db.transactions], async () => {
      if (oldTx.type === 'expense') {
        const acc = await db.accounts.get(oldTx.account_id);
        if (acc) await db.accounts.update(oldTx.account_id, { balance: acc.balance + oldTx.amount, updated_at: now, sync_status: 'pending' });
      } else if (oldTx.type === 'income') {
        const acc = await db.accounts.get(oldTx.account_id);
        if (acc) await db.accounts.update(oldTx.account_id, { balance: acc.balance - oldTx.amount, updated_at: now, sync_status: 'pending' });
      } else if (oldTx.type === 'transfer' && oldTx.to_account_id) {
        const fromAcc = await db.accounts.get(oldTx.account_id);
        const toAcc = await db.accounts.get(oldTx.to_account_id);
        if (fromAcc) await db.accounts.update(oldTx.account_id, { balance: fromAcc.balance + oldTx.amount, updated_at: now, sync_status: 'pending' });
        if (toAcc) await db.accounts.update(oldTx.to_account_id, { balance: toAcc.balance - oldTx.amount, updated_at: now, sync_status: 'pending' });
      }

      const newType = updates.type || oldTx.type;
      const newAmount = updates.amount !== undefined ? updates.amount : oldTx.amount;
      const newAccId = updates.account_id || oldTx.account_id;
      const newToAccId = updates.to_account_id || oldTx.to_account_id;

      if (newType === 'expense') {
        const acc = await db.accounts.get(newAccId);
        if (acc) await db.accounts.update(newAccId, { balance: acc.balance - newAmount, updated_at: now, sync_status: 'pending' });
      } else if (newType === 'income') {
        const acc = await db.accounts.get(newAccId);
        if (acc) await db.accounts.update(newAccId, { balance: acc.balance + newAmount, updated_at: now, sync_status: 'pending' });
      } else if (newType === 'transfer' && newToAccId) {
        const fromAcc = await db.accounts.get(newAccId);
        const toAcc = await db.accounts.get(newToAccId);
        if (fromAcc) await db.accounts.update(newAccId, { balance: fromAcc.balance - newAmount, updated_at: now, sync_status: 'pending' });
        if (toAcc) await db.accounts.update(newToAccId, { balance: toAcc.balance + newAmount, updated_at: now, sync_status: 'pending' });
      }

      await db.transactions.update(id, {
        ...updates,
        updated_at: now,
        sync_status: 'pending',
      });
    });

    showToast('Transaction updated');
    queueAutoSync();
  };

  const deleteTransaction = async (id: string) => {
    const tx = await db.transactions.get(id);
    if (!tx) return;
    const now = new Date().toISOString();

    await db.transaction('rw', [db.accounts, db.transactions], async () => {
      if (tx.type === 'expense') {
        const acc = await db.accounts.get(tx.account_id);
        if (acc) await db.accounts.update(tx.account_id, { balance: acc.balance + tx.amount, updated_at: now, sync_status: 'pending' });
      } else if (tx.type === 'income') {
        const acc = await db.accounts.get(tx.account_id);
        if (acc) await db.accounts.update(tx.account_id, { balance: acc.balance - tx.amount, updated_at: now, sync_status: 'pending' });
      } else if (tx.type === 'transfer' && tx.to_account_id) {
        const fromAcc = await db.accounts.get(tx.account_id);
        const toAcc = await db.accounts.get(tx.to_account_id);
        if (fromAcc) await db.accounts.update(tx.account_id, { balance: fromAcc.balance + tx.amount, updated_at: now, sync_status: 'pending' });
        if (toAcc) await db.accounts.update(tx.to_account_id, { balance: toAcc.balance - tx.amount, updated_at: now, sync_status: 'pending' });
      }

      // Tombstone soft delete for cloud sync consistency
      await db.transactions.update(id, {
        deleted_at: now,
        updated_at: now,
        sync_status: 'pending',
      });
    });

    queueAutoSync();
    showToast('Transaction deleted', async () => {
      await addTransaction({
        accountId: tx.account_id,
        toAccountId: tx.to_account_id || undefined,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        description: tx.description,
        date: tx.date,
        paymentMethod: tx.payment_method,
        notes: tx.notes || undefined,
      });
    });
  };

  const duplicateTransaction = async (id: string) => {
    const tx = await db.transactions.get(id);
    if (!tx) return;

    await addTransaction({
      accountId: tx.account_id,
      toAccountId: tx.to_account_id || undefined,
      type: tx.type,
      amount: tx.amount,
      category: tx.category,
      description: `${tx.description} (Copy)`,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: tx.payment_method,
      notes: tx.notes || undefined,
    });
  };

  const addAccount = async (data: {
    name: string;
    type: AccountType;
    balance: number;
    currency: string;
    color?: string;
    institution?: string;
    accountNumber?: string;
  }) => {
    if (!activeUserId) return;
    const id = `acc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    await db.accounts.put({
      id,
      user_id: activeUserId,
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
      deleted_at: null,
      sync_status: 'pending',
    });

    showToast(`Account "${data.name}" created`);
    queueAutoSync();
  };

  const editAccount = async (id: string, updates: Partial<DBAccount>) => {
    await db.accounts.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
      sync_status: 'pending',
    });
    showToast('Account updated');
    queueAutoSync();
  };

  const deleteAccount = async (id: string) => {
    const acc = await db.accounts.get(id);
    if (!acc) return;
    const now = new Date().toISOString();
    await db.accounts.update(id, {
      deleted_at: now,
      updated_at: now,
      sync_status: 'pending',
    });
    showToast(`Account "${acc.name}" deleted`);
    queueAutoSync();
  };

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

  const addBudget = async (data: { category: string; amount: number; period: 'monthly' | 'yearly' }) => {
    if (!activeUserId) return;
    const id = `bud_${Date.now()}`;
    const now = new Date().toISOString();
    await db.budgets.put({
      id,
      user_id: activeUserId,
      category: data.category,
      amount: data.amount,
      period: data.period,
      start_date: new Date().toISOString().split('T')[0],
      created_at: now,
      updated_at: now,
      deleted_at: null,
      sync_status: 'pending',
    });
    showToast(`Budget for ${data.category} created`);
    queueAutoSync();
  };

  const editBudget = async (id: string, updates: Partial<DBBudget>) => {
    await db.budgets.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
      sync_status: 'pending',
    });
    showToast('Budget updated');
    queueAutoSync();
  };

  const deleteBudget = async (id: string) => {
    const now = new Date().toISOString();
    await db.budgets.update(id, {
      deleted_at: now,
      updated_at: now,
      sync_status: 'pending',
    });
    showToast('Budget deleted');
    queueAutoSync();
  };

  const addSavingsGoal = async (data: {
    name: string;
    targetAmount: number;
    currentAmount?: number;
    targetDate: string;
    description?: string;
  }) => {
    if (!activeUserId) return;
    const id = `goal_${Date.now()}`;
    const now = new Date().toISOString();
    await db.savingsGoals.put({
      id,
      user_id: activeUserId,
      name: data.name,
      target_amount: data.targetAmount,
      current_amount: data.currentAmount || 0,
      target_date: data.targetDate,
      description: data.description || null,
      color: '#0F6B4F',
      created_at: now,
      updated_at: now,
      deleted_at: null,
      sync_status: 'pending',
    });
    showToast(`Savings goal "${data.name}" created`);
    queueAutoSync();
  };

  const editSavingsGoal = async (id: string, updates: Partial<DBSavingsGoal>) => {
    await db.savingsGoals.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
      sync_status: 'pending',
    });
    showToast('Savings goal updated');
    queueAutoSync();
  };

  const deleteSavingsGoal = async (id: string) => {
    const now = new Date().toISOString();
    await db.savingsGoals.update(id, {
      deleted_at: now,
      updated_at: now,
      sync_status: 'pending',
    });
    showToast('Savings goal deleted');
    queueAutoSync();
  };

  const contributeToGoal = async (goalId: string, accountId: string, amount: number) => {
    if (!activeUserId) return;
    const goal = await db.savingsGoals.get(goalId);
    const acc = await db.accounts.get(accountId);
    if (!goal || !acc || amount <= 0 || acc.balance < amount) return;

    const now = new Date().toISOString();
    await db.transaction('rw', [db.accounts, db.savingsGoals, db.transactions], async () => {
      await db.accounts.update(accountId, { balance: acc.balance - amount, updated_at: now, sync_status: 'pending' });
      await db.savingsGoals.update(goalId, { current_amount: goal.current_amount + amount, updated_at: now, sync_status: 'pending' });
      await db.transactions.put({
        id: `tx_${Date.now()}`,
        user_id: activeUserId,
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
        deleted_at: null,
        sync_status: 'pending',
      });
    });

    showToast(`Deposited ${amount} to "${goal.name}"`);
    queueAutoSync();
  };

  const addRecurring = async (data: {
    name: string;
    type: 'income' | 'expense';
    amount: number;
    category: string;
    accountId: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    startDate: string;
  }) => {
    if (!activeUserId) return;
    const id = `rec_${Date.now()}`;
    const now = new Date().toISOString();
    await db.recurringTransactions.put({
      id,
      user_id: activeUserId,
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
      deleted_at: null,
      sync_status: 'pending',
    });
    showToast(`Recurring ${data.name} scheduled`);
    queueAutoSync();
  };

  const editRecurring = async (id: string, updates: Partial<DBRecurringTransaction>) => {
    await db.recurringTransactions.update(id, {
      ...updates,
      updated_at: new Date().toISOString(),
      sync_status: 'pending',
    });
    showToast('Recurring item updated');
    queueAutoSync();
  };

  const deleteRecurring = async (id: string) => {
    const now = new Date().toISOString();
    await db.recurringTransactions.update(id, {
      deleted_at: now,
      updated_at: now,
      sync_status: 'pending',
    });
    showToast('Recurring item removed');
    queueAutoSync();
  };

  const toggleRecurring = async (id: string) => {
    const item = await db.recurringTransactions.get(id);
    if (!item) return;
    await db.recurringTransactions.update(id, {
      active: !item.active,
      updated_at: new Date().toISOString(),
      sync_status: 'pending',
    });
    showToast(`Recurring item ${!item.active ? 'resumed' : 'paused'}`);
    queueAutoSync();
  };

  // EXPORT BACKUP
  const exportBackup = async () => {
    const backupData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      user,
      accounts,
      transactions,
      transfers: await db.transfers.where('user_id').equals(activeUserId).filter(x => !x.deleted_at).toArray(),
      budgets,
      savingsGoals: goals,
      recurringTransactions: recurring,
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

  // IMPORT BACKUP (Re-maps imported records strictly to current activeUserId)
  const importBackup = async (jsonData: string, mode: 'replace' | 'merge') => {
    if (!activeUserId) return;
    try {
      const data = JSON.parse(jsonData);
      if (!data.accounts || !data.transactions) {
        throw new Error('Invalid backup file format');
      }

      const now = new Date().toISOString();
      const mapRecord = <T extends Record<string, any>>(rows: T[] = []) =>
        rows.map(r => ({
          ...r,
          user_id: activeUserId,
          updated_at: now,
          deleted_at: null,
          sync_status: 'pending' as const,
        }));

      await db.transaction(
        'rw',
        [db.accounts, db.transactions, db.transfers, db.budgets, db.savingsGoals, db.recurringTransactions],
        async () => {
          if (mode === 'replace') {
            await db.accounts.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
            await db.transactions.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
            await db.transfers.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
            await db.budgets.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
            await db.savingsGoals.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
            await db.recurringTransactions.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
          }

          if (data.accounts?.length) await db.accounts.bulkPut(mapRecord(data.accounts));
          if (data.transactions?.length) await db.transactions.bulkPut(mapRecord(data.transactions));
          if (data.transfers?.length) await db.transfers.bulkPut(mapRecord(data.transfers));
          if (data.budgets?.length) await db.budgets.bulkPut(mapRecord(data.budgets));
          if (data.savingsGoals?.length) await db.savingsGoals.bulkPut(mapRecord(data.savingsGoals));
          if (data.recurringTransactions?.length) await db.recurringTransactions.bulkPut(mapRecord(data.recurringTransactions));
        }
      );

      queueAutoSync();
      showToast(`Data restored successfully (${mode === 'replace' ? 'Replaced' : 'Merged'})`);
    } catch (err: any) {
      showToast(err.message || 'Failed to import backup', undefined, 'error');
      throw err;
    }
  };

  // RESET ALL DATA FOR ACTIVE USER
  const resetAllData = async () => {
    if (!activeUserId) return;
    const now = new Date().toISOString();

    await db.transaction(
      'rw',
      [db.accounts, db.transactions, db.transfers, db.budgets, db.savingsGoals, db.recurringTransactions, db.aiMessages],
      async () => {
        if (isCloudAccount) {
          await db.accounts.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
          await db.transactions.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
          await db.transfers.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
          await db.budgets.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
          await db.savingsGoals.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
          await db.recurringTransactions.where('user_id').equals(activeUserId).modify({ deleted_at: now, updated_at: now, sync_status: 'pending' });
        } else {
          await db.accounts.where('user_id').equals(activeUserId).delete();
          await db.transactions.where('user_id').equals(activeUserId).delete();
          await db.transfers.where('user_id').equals(activeUserId).delete();
          await db.budgets.where('user_id').equals(activeUserId).delete();
          await db.savingsGoals.where('user_id').equals(activeUserId).delete();
          await db.recurringTransactions.where('user_id').equals(activeUserId).delete();
        }
        await db.aiMessages.clear();
      }
    );

    queueAutoSync();
    showToast('All financial data reset to zero.');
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
        activeUserId,
        isCloudAccount,
        isCloudConfigured,
        isOnline,
        syncState,
        pendingSyncCount,
        lastSyncedAt,
        signInWithCloud,
        signUpWithCloud,
        signInWithGoogle,
        changeCloudCredentials,
        resendVerificationEmail,
        continueOfflineLocal,
        signOut,
        syncNow,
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
