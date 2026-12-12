import { Capacitor } from '@capacitor/core';
import { Table } from 'dexie';
import { db, DBUser } from '../db/db';
import { getSupabaseClient } from '../lib/supabase';
import { APP_VERSION } from '../version';

export function detectDevicePlatform(): string {
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() === 'ios' ? 'iOS App' : 'Android APK';
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/Android/i.test(ua)) return 'Android Browser';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Safari/Web';
  if (/Windows/i.test(ua)) return 'Windows Web';
  if (/Mac/i.test(ua)) return 'macOS Web';
  return 'Web Browser';
}

export async function recordUserLoginActivity(sessionUser: {
  id: string;
  email?: string;
  app_metadata?: { provider?: string };
  user_metadata?: { full_name?: string; name?: string; avatar_url?: string };
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase || !navigator.onLine) return;

  const provider = sessionUser.app_metadata?.provider || 'email';
  const platform = detectDevicePlatform();
  const now = new Date().toISOString();
  const displayName =
    sessionUser.user_metadata?.full_name ||
    sessionUser.user_metadata?.name ||
    sessionUser.email?.split('@')[0] ||
    'User';
  const avatarUrl = sessionUser.user_metadata?.avatar_url || null;
  const email = sessionUser.email || '';

  try {
    // 1. Upsert user profile with fresh login metadata
    const { data: existing } = await supabase
      .from('user_profiles')
      .select('id, login_count')
      .eq('id', sessionUser.id)
      .maybeSingle();

    const nextCount = (existing?.login_count ?? 0) + 1;

    await supabase.from('user_profiles').upsert(
      {
        id: sessionUser.id,
        name: displayName,
        email,
        profile_image: avatarUrl,
        auth_provider: provider,
        last_login_at: now,
        login_count: nextCount,
        device_platform: platform,
        app_version: APP_VERSION,
        updated_at: now,
      },
      { onConflict: 'id' }
    );

    // 2. Append to login audit trail
    await supabase.from('user_login_logs').insert({
      user_id: sessionUser.id,
      email,
      name: displayName,
      avatar_url: avatarUrl,
      auth_provider: provider,
      device_platform: platform,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 240) : null,
      app_version: APP_VERSION,
      logged_in_at: now,
    });
  } catch {
    // Non-blocking: older DB schemas without login_logs still work seamlessly
  }
}

export interface SyncResult {
  success: boolean;
  pushed: number;
  pulled: number;
  error?: string;
}

interface SyncableRecord {
  id: string;
  user_id: string;
  updated_at: string;
  deleted_at?: string | null;
  sync_status?: 'synced' | 'pending';
}

async function syncTable<T extends SyncableRecord>(
  dexieTable: Table<T, string>,
  supabaseTableName: string,
  userId: string
): Promise<{ pushed: number; pulled: number }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Cloud sync is not configured');

  let pushed = 0;
  let pulled = 0;

  // 1. Push all local pending items belonging strictly to this user
  const pendingItems = await dexieTable
    .where('user_id')
    .equals(userId)
    .filter(item => item.sync_status === 'pending')
    .toArray();

  if (pendingItems.length > 0) {
    const payload = pendingItems.map(item => {
      const { sync_status: _ignored, ...cleanRow } = item;
      return cleanRow;
    });

    const { error: upsertError } = await supabase
      .from(supabaseTableName)
      .upsert(payload as any[], { onConflict: 'id' });

    if (upsertError) {
      throw new Error(`Upload error (${supabaseTableName}): ${upsertError.message}`);
    }

    // Mark local items as synced
    await Promise.all(
      pendingItems.map(item =>
        dexieTable.update(item.id, { sync_status: 'synced' } as any)
      )
    );
    pushed = pendingItems.length;
  }

  // 2. Pull remote items belonging strictly to this user
  const { data: remoteRows, error: fetchError } = await supabase
    .from(supabaseTableName)
    .select('*')
    .eq('user_id', userId);

  if (fetchError) {
    throw new Error(`Download error (${supabaseTableName}): ${fetchError.message}`);
  }

  if (remoteRows && remoteRows.length > 0) {
    const localRows = await dexieTable.where('user_id').equals(userId).toArray();
    const localMap = new Map(localRows.map(r => [r.id, r]));

    const toPut: T[] = [];
    for (const remote of remoteRows) {
      const local = localMap.get(remote.id);
      if (!local) {
        toPut.push({ ...(remote as T), sync_status: 'synced' });
      } else {
        const remoteTime = new Date(remote.updated_at).getTime();
        const localTime = new Date(local.updated_at).getTime();
        if (remoteTime > localTime && local.sync_status !== 'pending') {
          toPut.push({ ...(remote as T), sync_status: 'synced' });
        }
      }
    }

    if (toPut.length > 0) {
      await dexieTable.bulkPut(toPut);
      pulled = toPut.length;
    }
  }

  return { pushed, pulled };
}

export async function syncUserProfile(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const localUser = await db.users.get(userId);
  const { data: remoteProfile, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) return;

  const stripSync = (u: DBUser) => {
    const { sync_status: _ignored, ...clean } = u;
    return clean;
  };

  if (!remoteProfile && localUser) {
    const { error: upErr } = await supabase.from('user_profiles').upsert(stripSync(localUser), { onConflict: 'id' });
    if (!upErr) {
      await db.users.update(userId, { sync_status: 'synced' });
    }
  } else if (remoteProfile) {
    const remoteTime = new Date(remoteProfile.updated_at).getTime();
    const localTime = localUser ? new Date(localUser.updated_at).getTime() : 0;

    if (localUser && localUser.sync_status === 'pending' && localTime >= remoteTime) {
      const { error: upErr } = await supabase.from('user_profiles').upsert(stripSync(localUser), { onConflict: 'id' });
      if (!upErr) {
        await db.users.update(userId, { sync_status: 'synced' });
      }
    } else if (!localUser || remoteTime > localTime || (!localUser.profile_image && remoteProfile.profile_image)) {
      await db.users.put({ ...(remoteProfile as DBUser), sync_status: 'synced' });
    }
  }
}

export async function syncAllUserData(userId: string): Promise<SyncResult> {
  if (!navigator.onLine) {
    return { success: false, pushed: 0, pulled: 0, error: 'Device is offline' };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, pushed: 0, pulled: 0, error: 'Cloud sync not configured' };
  }

  try {
    // Verify active session matches requested userId
    const { data: sessionData } = await supabase.auth.getSession();
    const sessionUserId = sessionData.session?.user?.id;
    if (!sessionUserId || sessionUserId !== userId) {
      return { success: false, pushed: 0, pulled: 0, error: 'Not signed into cloud account' };
    }

    await syncUserProfile(userId);

    const results = await Promise.all([
      syncTable(db.accounts, 'accounts', userId),
      syncTable(db.transactions, 'transactions', userId),
      syncTable(db.transfers, 'transfers', userId),
      syncTable(db.budgets, 'budgets', userId),
      syncTable(db.savingsGoals, 'savings_goals', userId),
      syncTable(db.recurringTransactions, 'recurring_transactions', userId),
    ]);

    const totalPushed = results.reduce((s, r) => s + r.pushed, 0);
    const totalPulled = results.reduce((s, r) => s + r.pulled, 0);

    return { success: true, pushed: totalPushed, pulled: totalPulled };
  } catch (err: any) {
    return {
      success: false,
      pushed: 0,
      pulled: 0,
      error: err?.message || 'Sync failed',
    };
  }
}

export async function getPendingSyncCount(userId: string): Promise<number> {
  const counts = await Promise.all([
    db.accounts.where('user_id').equals(userId).filter(x => x.sync_status === 'pending').count(),
    db.transactions.where('user_id').equals(userId).filter(x => x.sync_status === 'pending').count(),
    db.transfers.where('user_id').equals(userId).filter(x => x.sync_status === 'pending').count(),
    db.budgets.where('user_id').equals(userId).filter(x => x.sync_status === 'pending').count(),
    db.savingsGoals.where('user_id').equals(userId).filter(x => x.sync_status === 'pending').count(),
    db.recurringTransactions.where('user_id').equals(userId).filter(x => x.sync_status === 'pending').count(),
  ]);
  return counts.reduce((a, b) => a + b, 0);
}
