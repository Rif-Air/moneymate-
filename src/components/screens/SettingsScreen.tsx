import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import {
  Settings,
  Download,
  Upload,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Globe,
  DollarSign,
  Palette,
  CheckCircle2,
  AlertTriangle,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { CURRENCY_SYMBOLS } from '../../utils/formatters';
import { getSupabaseConfig, saveSupabaseConfig, clearSupabaseConfig } from '../../lib/supabase';

export const SettingsScreen: React.FC = () => {
  const {
    user,
    updateUser,
    exportBackup,
    importBackup,
    resetAllData,
    isCloudAccount,
    isCloudConfigured,
    syncState,
    pendingSyncCount,
    lastSyncedAt,
    syncNow,
    signOut,
  } = useFinance();

  const [cloudUrl, setCloudUrl] = useState(() => getSupabaseConfig()?.url || '');
  const [cloudKey, setCloudKey] = useState(() => getSupabaseConfig()?.anonKey || '');
  const [showCloudModal, setShowCloudModal] = useState(false);

  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetConfirmationInput, setResetConfirmationInput] = useState('');
  const [resetError, setResetError] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [importError, setImportError] = useState('');

  // PWA Install prompt & Offline Storage status
  const [canInstall, setCanInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [isStoragePersisted, setIsStoragePersisted] = useState(false);

  React.useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(() => setIsOfflineReady(true)).catch(() => {});
    }
    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then(setIsStoragePersisted).catch(() => {});
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setCanInstall(false);
      }
    } else {
      alert('To install MoneyMate as an app on Android or Desktop, tap your browser menu (⋮ or Share) and select "Add to Home screen" or "Install App".');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      setImportJsonText(event.target?.result as string);
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportError('');
    if (!importJsonText.trim()) {
      setImportError('Please select or paste backup JSON data');
      return;
    }
    try {
      await importBackup(importJsonText, importMode);
      setIsImportModalOpen(false);
      setImportJsonText('');
    } catch (err: any) {
      setImportError(err.message || 'Invalid backup format');
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    if (resetConfirmationInput.trim().toUpperCase() !== 'DELETE') {
      setResetError('Please type DELETE in capital letters to confirm');
      return;
    }

    await resetAllData();
    setIsResetModalOpen(false);
    setResetConfirmationInput('');
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex items-center justify-between shadow-card">
        <div>
          <h2 className="text-2xl font-black">Preferences & System Settings</h2>
          <p className="text-xs text-emerald-100 mt-0.5">
            Manage currency, backup/restore, offline PWA, and local storage.
          </p>
        </div>
      </div>

      {/* Preferences Section */}
      <Card className="p-6 space-y-5">
        <h3 className="text-base font-bold text-brand-dark flex items-center gap-2">
          <Globe size={18} className="text-brand-primary" />
          <span>Regional & Localization</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Primary Display Currency"
            value={user.currency}
            onChange={e => updateUser({ currency: e.target.value })}
            options={Object.keys(CURRENCY_SYMBOLS).map(c => ({
              value: c,
              label: `${c} (${CURRENCY_SYMBOLS[c]})`,
            }))}
            helperText="All accounts and dashboards will format using this currency symbol"
          />

          <Select
            label="Language / භාෂාව"
            value={user.language}
            onChange={e => updateUser({ language: e.target.value as 'en' | 'si' })}
            options={[
              { value: 'en', label: 'English (US)' },
              { value: 'si', label: 'සිංහල (Sinhala)' },
            ]}
            helperText="AI queries and interface terminology adapt to your preference"
          />
        </div>
      </Card>

      {/* Multi-Device Cloud Sync (Phone ↔ Laptop) */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0">
              <Cloud size={24} />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-bold text-brand-dark">
                Multi-Device Cloud Sync (Phone ↔ Laptop)
              </h3>
              <p className="text-xs text-brand-muted mt-0.5 max-w-md">
                {isCloudAccount
                  ? `Signed in as ${user.email}. Changes made offline sync automatically when you connect to the internet.`
                  : 'Currently using Offline-Only Local Mode. Sign in with a free cloud account to sync the exact same data between your Phone and Laptop.'}
              </p>
              {isCloudAccount && lastSyncedAt && (
                <p className="text-[11px] text-brand-primary font-semibold mt-1">
                  Last synced: {new Date(lastSyncedAt).toLocaleString()} {pendingSyncCount > 0 ? `• ${pendingSyncCount} pending` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isCloudAccount ? (
              <Button
                variant="primary"
                size="md"
                onClick={syncNow}
                leftIcon={<RefreshCw size={15} className={syncState === 'syncing' ? 'animate-spin' : ''} />}
              >
                {syncState === 'syncing' ? 'Syncing...' : 'Sync Now'}
              </Button>
            ) : isCloudConfigured ? (
              <Button variant="primary" size="md" onClick={signOut}>
                Sign In to Sync
              </Button>
            ) : (
              <Button variant="secondary" size="md" onClick={() => setShowCloudModal(true)}>
                Connect Free Cloud
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* PWA & Installation Section */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0">
              <Smartphone size={24} />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-bold text-brand-dark">
                Offline App & Home Screen Install (PWA)
              </h3>
              <p className="text-xs text-brand-muted mt-0.5 max-w-md">
                Install MoneyMate directly to your phone. Once installed, it works 100% offline without mobile data and keeps all your records safely stored on your device.
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={handleInstallApp}
            leftIcon={<Smartphone size={16} />}
            className="shrink-0"
          >
            {canInstall ? 'Install MoneyMate Now' : 'Install MoneyMate App'}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-brand-border/50">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full ${
              isOfflineReady
                ? 'bg-emerald-50 text-financial-positive border border-emerald-200'
                : 'bg-gray-100 text-brand-muted'
            }`}
          >
            <CheckCircle2 size={13} />
            {isOfflineReady ? 'Offline Mode Ready (No Internet Needed)' : 'Offline Cache: Open Production Build'}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full ${
              isStoragePersisted
                ? 'bg-emerald-50 text-financial-positive border border-emerald-200'
                : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}
          >
            <CheckCircle2 size={13} />
            {isStoragePersisted ? 'Device Storage Protected' : 'IndexedDB Local Storage Active'}
          </span>
        </div>
      </Card>

      {/* Data Backup & Restore (Section 28) */}
      <Card className="p-6 space-y-4">
        <h3 className="text-base font-bold text-brand-dark flex items-center gap-2">
          <Download size={18} className="text-brand-primary" />
          <span>Data Backup & Portability</span>
        </h3>
        <p className="text-xs text-brand-muted">
          Your financial data is stored locally in IndexedDB on this device. Create backups to keep your records safe or transfer them to another device.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            variant="secondary"
            size="md"
            onClick={exportBackup}
            leftIcon={<Download size={16} />}
          >
            Download JSON Backup
          </Button>

          <Button
            variant="outline"
            size="md"
            onClick={() => setIsImportModalOpen(true)}
            leftIcon={<Upload size={16} />}
          >
            Restore / Import Backup
          </Button>
        </div>
      </Card>

      {/* Danger Zone: Reset All Data (Section 29) */}
      <Card className="p-6 border-red-200/80 bg-red-50/20">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-financial-negative flex items-center gap-2">
              <AlertTriangle size={18} />
              <span>Reset All Financial Data</span>
            </h3>
            <p className="text-xs text-brand-muted mt-0.5 max-w-md">
              Permanently clears all accounts, transactions, transfers, budgets, savings goals, and recurring records. Returns to a clean zero state.
            </p>
          </div>

          <Button
            variant="danger"
            size="md"
            onClick={() => {
              setResetConfirmationInput('');
              setResetError('');
              setIsResetModalOpen(true);
            }}
            leftIcon={<RotateCcw size={16} />}
            className="shrink-0"
          >
            Reset All Data
          </Button>
        </div>
      </Card>

      {/* Import Backup Modal */}
      {isImportModalOpen && (
        <Modal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          title="Import Financial Backup"
          subtitle="Restore accounts, transactions, and budgets from JSON"
          maxWidth="md"
        >
          <form onSubmit={handleImportSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-muted mb-2">
                Choose Backup File
              </label>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="w-full text-xs text-brand-dark file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-mint file:text-brand-primary hover:file:bg-brand-mintDark cursor-pointer"
              />
            </div>

            <Select
              label="Import Mode"
              value={importMode}
              onChange={e => setImportMode(e.target.value as any)}
              options={[
                { value: 'replace', label: 'Replace existing data (Clean restore)' },
                { value: 'merge', label: 'Merge with existing records' },
              ]}
              helperText="Replacing clears existing entries first; merge appends non-conflicting IDs."
            />

            {importError && (
              <p className="text-xs text-financial-negative font-semibold">{importError}</p>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Confirm & Restore Backup
            </Button>
          </form>
        </Modal>
      )}

      {/* Reset Confirmation Modal */}
      {isResetModalOpen && (
        <Modal
          isOpen={isResetModalOpen}
          onClose={() => setIsResetModalOpen(false)}
          title="Confirm Complete Data Reset"
          subtitle="This action is irreversible!"
          maxWidth="sm"
        >
          <form onSubmit={handleResetConfirm} className="space-y-4">
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900 leading-relaxed">
              <p className="font-bold mb-1 flex items-center gap-1.5">
                <AlertTriangle size={15} className="text-financial-negative" />
                Warning: Permanent Deletion
              </p>
              This will permanently delete all your stored accounts, transactions, budgets, goals, and history from IndexedDB.
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-dark mb-1">
                Type <span className="font-mono text-financial-negative">DELETE</span> to confirm:
              </label>
              <Input
                placeholder="DELETE"
                value={resetConfirmationInput}
                onChange={e => setResetConfirmationInput(e.target.value)}
                error={resetError}
                autoFocus
              />
            </div>

            <Button type="submit" variant="danger" size="lg" className="w-full">
              Permanently Reset All Data
            </Button>
          </form>
        </Modal>
      )}

      {/* Connect Cloud Sync Modal */}
      {showCloudModal && (
        <Modal
          isOpen={showCloudModal}
          onClose={() => setShowCloudModal(false)}
          title="Connect Free Supabase Cloud"
          subtitle="Sync your Phone and Laptop securely"
          maxWidth="md"
        >
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!cloudUrl.trim().startsWith('https://') || !cloudKey.trim()) return;
              saveSupabaseConfig(cloudUrl, cloudKey);
              setShowCloudModal(false);
              signOut();
              window.location.reload();
            }}
            className="space-y-4"
          >
            <Input
              label="Supabase Project URL"
              placeholder="https://your-project.supabase.co"
              value={cloudUrl}
              onChange={e => setCloudUrl(e.target.value)}
              required
            />
            <Input
              label="Supabase Public Anon Key"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              value={cloudKey}
              onChange={e => setCloudKey(e.target.value)}
              required
            />
            <div className="flex items-center gap-2 pt-2">
              <Button type="submit" variant="primary" size="md" className="flex-1">
                Save & Sign In
              </Button>
              {isCloudConfigured && (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => {
                    clearSupabaseConfig();
                    setShowCloudModal(false);
                    window.location.reload();
                  }}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
