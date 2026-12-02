import React, { useState, useRef, useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { BrandLogo, CUSTOM_LOGO_KEY } from '../ui/BrandLogo';
import {
  ShieldCheck,
  Download,
  LogOut,
  Save,
  CheckCircle2,
  Camera,
  Trash2,
  RefreshCw,
  ArrowUpCircle,
  Sparkles,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  APP_VERSION,
  APP_BUILD_NOTES,
  VERSION_CHECK_URL,
  LATEST_APK_URL,
} from '../../version';

interface RemoteVersionInfo {
  version: string;
  apkUrl?: string;
  releasePage?: string;
  notes?: string;
  builtAt?: string;
}

/**
 * Crops and compresses an uploaded image file cleanly to a square Data URL on canvas
 * so profile images sync quickly across Phone & Laptop without bloating storage.
 */
function compressSquareImage(file: File, size = 256, mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg'): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        resolve(canvas.toDataURL(mimeType, mimeType === 'image/jpeg' ? 0.85 : undefined));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const ProfileScreen: React.FC = () => {
  const {
    user,
    updateUser,
    accounts,
    transactions,
    exportBackup,
    signOut,
    isOnline,
  } = useFinance();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [isSaved, setIsSaved] = useState(false);
  const [hasCustomLogo, setHasCustomLogo] = useState(() => !!localStorage.getItem(CUSTOM_LOGO_KEY));

  const profileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Version Update Check State
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [remoteVersion, setRemoteVersion] = useState<RemoteVersionInfo | null>(null);
  const [updateError, setUpdateError] = useState('');
  const [isUpdatingPwa, setIsUpdatingPwa] = useState(false);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
  }, [user.name, user.email]);

  const checkForUpdates = async () => {
    if (!navigator.onLine) {
      setUpdateError('Connect to internet to check for newer versions.');
      return;
    }
    setCheckingUpdate(true);
    setUpdateError('');
    try {
      const res = await fetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Could not reach update server');
      const data = (await res.json()) as RemoteVersionInfo;
      setRemoteVersion(data);
    } catch {
      setUpdateError('Unable to check updates right now.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    if (isOnline) {
      checkForUpdates();
    }
  }, [isOnline]);

  const hasNewerVersion = !!(remoteVersion && remoteVersion.version && remoteVersion.version !== APP_VERSION);

  const handleProfileImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressSquareImage(file, 256, 'image/jpeg');
      await updateUser({ profile_image: compressed });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch {
      alert('Please select a valid image file (JPG, PNG, WebP).');
    }
    e.target.value = '';
  };

  const handleRemoveProfileImage = async () => {
    await updateUser({ profile_image: '' });
  };

  const handleCustomLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressSquareImage(file, 256, 'image/png');
      localStorage.setItem(CUSTOM_LOGO_KEY, compressed);
      setHasCustomLogo(true);
      window.dispatchEvent(new Event('mm-logo-updated'));
    } catch {
      alert('Please select a valid image file for your logo.');
    }
    e.target.value = '';
  };

  const handleResetLogo = () => {
    localStorage.removeItem(CUSTOM_LOGO_KEY);
    setHasCustomLogo(false);
    window.dispatchEvent(new Event('mm-logo-updated'));
  };

  const handlePwaUpdateAndReload = async () => {
    setIsUpdatingPwa(true);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } finally {
      window.location.reload();
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await updateUser({
      name: name.trim(),
      email: email.trim(),
    });

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12 max-w-3xl mx-auto">
      {/* User Hero Card with Customizable Profile Photo */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-center gap-5 shadow-card text-center sm:text-left relative overflow-hidden hero-shine">
        <div className="relative group shrink-0">
          <div className="w-24 h-24 rounded-full bg-white text-brand-primary flex items-center justify-center font-black text-3xl shadow-md ring-4 ring-emerald-400/40 overflow-hidden">
            {user.profile_image ? (
              <img src={user.profile_image} alt={user.name} className="w-full h-full object-cover" />
            ) : user.name ? (
              user.name.charAt(0).toUpperCase()
            ) : (
              'U'
            )}
          </div>

          <button
            type="button"
            onClick={() => profileInputRef.current?.click()}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white text-brand-primary shadow-md flex items-center justify-center hover:scale-110 transition-transform ring-2 ring-brand-primary"
            title="Change Profile Picture"
          >
            <Camera size={15} />
          </button>

          <input
            ref={profileInputRef}
            type="file"
            accept="image/*"
            onChange={handleProfileImageChange}
            className="hidden"
          />
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-black truncate">{user.name}</h2>
          <p className="text-xs text-emerald-100 mt-0.5 truncate">{user.email}</p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
            <button
              type="button"
              onClick={() => profileInputRef.current?.click()}
              className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center gap-1.5 transition-colors"
            >
              <Camera size={12} />
              <span>{user.profile_image ? 'Change Photo' : 'Add Profile Photo'}</span>
            </button>

            {user.profile_image && (
              <button
                type="button"
                onClick={handleRemoveProfileImage}
                className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-500/30 hover:bg-red-500/50 text-white flex items-center gap-1 transition-colors"
              >
                <Trash2 size={11} />
                <span>Remove</span>
              </button>
            )}

            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/15 text-emerald-100">
              {accounts.length} Accounts • {transactions.length} Records
            </span>
          </div>
        </div>
      </div>

      {/* App Version & Updates Section (Requested: dedicated Version Update & Download section in Profile) */}
      <Card className="p-6 space-y-4 border-brand-mintDark/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0">
              <Sparkles size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-brand-dark">Version Update</h3>
                <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-brand-mint text-brand-primary font-mono">
                  v{APP_VERSION}
                </span>
                {hasNewerVersion ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 animate-pulse">
                    New Update: v{remoteVersion?.version}
                  </span>
                ) : remoteVersion ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-financial-positive">
                    Up to date ✓
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-brand-muted mt-0.5">
                {hasNewerVersion
                  ? remoteVersion?.notes || 'A newer version of MoneyMate is ready to download and update!'
                  : APP_BUILD_NOTES}
              </p>
              {updateError && <p className="text-[11px] text-amber-700 mt-1">{updateError}</p>}
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={checkForUpdates}
            isLoading={checkingUpdate}
            leftIcon={<RefreshCw size={14} />}
            className="shrink-0"
          >
            Check Update
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-brand-border/50">
          <a
            href={remoteVersion?.apkUrl || LATEST_APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-primary text-white text-xs font-bold hover:bg-brand-hover shadow-sm transition-all active:scale-[0.98]"
          >
            <Smartphone size={15} />
            <span>
              {hasNewerVersion
                ? `Download New APK (v${remoteVersion?.version})`
                : `Download Latest APK (v${remoteVersion?.version || APP_VERSION})`}
            </span>
          </a>

          <Button
            variant="secondary"
            size="md"
            onClick={handlePwaUpdateAndReload}
            isLoading={isUpdatingPwa}
            leftIcon={<ArrowUpCircle size={15} />}
          >
            {hasNewerVersion ? 'Update & Reload App' : 'Refresh App Cache'}
          </Button>
        </div>
      </Card>

      {/* Profile Details Edit Form */}
      <Card className="p-6">
        <h3 className="text-base font-bold text-brand-dark mb-4">Edit Personal Information</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          <div className="pt-2 flex items-center justify-between">
            {isSaved && (
              <span className="text-xs text-financial-positive font-bold flex items-center gap-1">
                <CheckCircle2 size={14} /> Profile & photo saved!
              </span>
            )}
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon={<Save size={15} />}
              className="ml-auto"
            >
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Custom Brand Logo Section */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BrandLogo className="w-12 h-12 shadow-sm shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-brand-dark">Customize App Logo</h3>
              <p className="text-xs text-brand-muted mt-0.5">
                Using your custom MoneyMate emblem. Upload your own image anytime or reset to default.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomLogoUpload}
              className="hidden"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => logoInputRef.current?.click()}
              leftIcon={<Upload size={14} />}
            >
              Change Logo
            </Button>
            {hasCustomLogo && (
              <Button variant="outline" size="sm" onClick={handleResetLogo}>
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Quick Security & Data Actions */}
      <Card className="p-6 divide-y divide-brand-border/60">
        <div className="flex items-center justify-between py-3">
          <div>
            <h4 className="text-xs font-bold text-brand-dark">Database Security</h4>
            <p className="text-[11px] text-brand-muted">Strict user-isolated storage (IndexedDB + Cloud RLS)</p>
          </div>
          <span className="text-xs font-bold text-financial-positive px-2 py-0.5 rounded bg-emerald-50 flex items-center gap-1">
            <ShieldCheck size={13} /> Protected
          </span>
        </div>

        <div className="flex items-center justify-between py-3">
          <div>
            <h4 className="text-xs font-bold text-brand-dark">Export All Data</h4>
            <p className="text-[11px] text-brand-muted">Download offline JSON backup file</p>
          </div>
          <Button variant="outline" size="sm" onClick={exportBackup} leftIcon={<Download size={13} />}>
            Export
          </Button>
        </div>

        <div className="flex items-center justify-between py-3">
          <div>
            <h4 className="text-xs font-bold text-brand-dark">Installed App Version</h4>
            <p className="text-[11px] text-brand-muted">MoneyMate Offline + Cloud Sync Edition</p>
          </div>
          <span className="text-xs text-brand-muted font-mono">v{APP_VERSION}</span>
        </div>
      </Card>

      {/* Logout */}
      <Button
        variant="outline"
        size="lg"
        onClick={signOut}
        className="w-full text-financial-negative hover:bg-red-50 border-red-200"
        leftIcon={<LogOut size={16} />}
      >
        Sign Out
      </Button>
    </div>
  );
};
