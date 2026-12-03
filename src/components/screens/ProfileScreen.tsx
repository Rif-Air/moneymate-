import React, { useState, useRef, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import {
  ShieldCheck,
  Download,
  LogOut,
  Save,
  CheckCircle2,
  Camera as CameraIcon,
  Trash2,
  RefreshCw,
  ArrowUpCircle,
  Sparkles,
  Smartphone,
  ZoomIn,
  ZoomOut,
  Move,
  RotateCcw,
  KeyRound,
  Lock,
  Mail,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  APP_VERSION,
  APP_BUILD_NOTES,
  VERSION_CHECK_URL,
  OTA_BUNDLE_URL,
  LATEST_APK_URL,
} from '../../version';

interface RemoteVersionInfo {
  version: string;
  otaBundleUrl?: string;
  apkUrl?: string;
  releasePage?: string;
  notes?: string;
  builtAt?: string;
}

function isVersionNewer(remote: string, current: string): boolean {
  const rParts = remote.split('.').map(n => parseInt(n, 10) || 0);
  const cParts = current.split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(rParts.length, cParts.length);
  for (let i = 0; i < len; i++) {
    const r = rParts[i] ?? 0;
    const c = cParts[i] ?? 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

const CROP_VIEW_SIZE = 240;
const OUTPUT_SIZE = 256;
const MAX_CROP_SOURCE_PX = 800;

/**
 * Downscales any huge phone camera photo to <= 800px so Android WebView
 * renders the interactive cropper smoothly with zero memory crashes.
 */
function normalizeImageSource(src: string): Promise<{ dataUrl: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_CROP_SOURCE_PX / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.92), w, h });
    };
    img.onerror = () => reject(new Error('Invalid image'));
    img.src = src;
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
    syncNow,
    isCloudAccount,
    changeCloudCredentials,
  } = useFinance();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [isSaved, setIsSaved] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Cloud Login Email & Password Change State
  const [newLoginEmail, setNewLoginEmail] = useState(user.email);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [updatingEmail, setUpdatingEmail] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [credError, setCredError] = useState('');
  const [credSuccess, setCredSuccess] = useState('');

  const profileInputRef = useRef<HTMLInputElement>(null);

  // Interactive Profile Photo Cropper State
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState<string>('');
  const [imgDimensions, setImgDimensions] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  // Version Update Check State
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [remoteVersion, setRemoteVersion] = useState<RemoteVersionInfo | null>(null);
  const [updateError, setUpdateError] = useState('');
  const [isUpdatingPwa, setIsUpdatingPwa] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);
  const [updateStatusText, setUpdateStatusText] = useState('');

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setNewLoginEmail(user.email);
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

  const hasNewerVersion = !!(remoteVersion?.version && isVersionNewer(remoteVersion.version, APP_VERSION));

  const openCropperWithSource = async (src: string) => {
    setPhotoError('');
    try {
      const normalized = await normalizeImageSource(src);
      setImgDimensions({ w: normalized.w, h: normalized.h });
      setRawImageSrc(normalized.dataUrl);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropModalOpen(true);
    } catch {
      setPhotoError('Could not load that image. Please try another photo.');
    }
  };

  // Native Android Gallery/Camera picker on APK, clean file input on Web/Laptop
  const handlePickPhoto = async () => {
    setPhotoError('');
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await Camera.getPhoto({
          quality: 85,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Prompt,
          width: 800,
          height: 800,
        });
        if (photo.dataUrl) {
          await openCropperWithSource(photo.dataUrl);
        }
        return;
      } catch (err: any) {
        const msg = (err?.message || '').toLowerCase();
        if (msg.includes('cancel')) {
          return;
        }
        // Fallback to standard file picker if native prompt fails
      }
    }
    profileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    try {
      await openCropperWithSource(objectUrl);
    } finally {
      URL.revokeObjectURL(objectUrl);
      e.target.value = '';
    }
  };

  // Compute rendered cover dimensions inside the 240x240 circle at current zoom
  const baseScale = Math.max(CROP_VIEW_SIZE / imgDimensions.w, CROP_VIEW_SIZE / imgDimensions.h);
  const effectiveScale = baseScale * zoom;
  const renderedW = imgDimensions.w * effectiveScale;
  const renderedH = imgDimensions.h * effectiveScale;
  const imgLeft = (CROP_VIEW_SIZE - renderedW) / 2 + offset.x;
  const imgTop = (CROP_VIEW_SIZE - renderedH) / 2 + offset.y;

  const clampOffset = (x: number, y: number, currentZoom = zoom) => {
    const sc = baseScale * currentZoom;
    const rw = imgDimensions.w * sc;
    const rh = imgDimensions.h * sc;
    const maxOffsetX = Math.max(0, (rw - CROP_VIEW_SIZE) / 2);
    const maxOffsetY = Math.max(0, (rh - CROP_VIEW_SIZE) / 2);
    return {
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, x)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, y)),
    };
  };

  const handlePointerDown = (clientX: number, clientY: number) => {
    setIsDragging(true);
    dragStartRef.current = { x: clientX, y: clientY, origX: offset.x, origY: offset.y };
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = clientX - dragStartRef.current.x;
    const dy = clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleZoomChange = (newZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, newZoom));
    setZoom(clampedZoom);
    setOffset(prev => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleSaveCroppedPhoto = () => {
    if (!rawImageSrc) return;
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const ratio = OUTPUT_SIZE / CROP_VIEW_SIZE;
      const drawW = renderedW * ratio;
      const drawH = renderedH * ratio;
      const drawX = imgLeft * ratio;
      const drawY = imgTop * ratio;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      await updateUser({ profile_image: dataUrl });
      setCropModalOpen(false);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
      syncNow();
    };
    img.src = rawImageSrc;
  };

  const handleRemoveProfileImage = async () => {
    await updateUser({ profile_image: '' });
    syncNow();
  };

  const handleAppUpdateAndRefresh = async () => {
    if (!navigator.onLine) {
      setUpdateError('Please connect to the internet to download and apply the update.');
      return;
    }

    setIsUpdatingPwa(true);
    setUpdateError('');
    setUpdateProgress(null);
    setUpdateStatusText('Checking latest build...');

    let downloadListener: { remove: () => Promise<void> } | null = null;
    try {
      // Always fetch fresh metadata so users get the newest build immediately
      let meta: RemoteVersionInfo | null = remoteVersion;
      try {
        const res = await fetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          meta = (await res.json()) as RemoteVersionInfo;
          setRemoteVersion(meta);
        }
      } catch {
        // Keep previously fetched meta if transient hiccup
      }

      if (Capacitor.isNativePlatform()) {
        const targetVersion = meta?.version || APP_VERSION;
        const bundleUrl = meta?.otaBundleUrl || OTA_BUNDLE_URL;

        setUpdateStatusText(`Downloading v${targetVersion} in-app...`);
        setUpdateProgress(5);
        downloadListener = await CapacitorUpdater.addListener('download', (info) => {
          setUpdateProgress(info.percent);
        });

        // Use unique bundle version key if refreshing same version so Capgo always downloads fresh assets
        const bundleTag = isVersionNewer(targetVersion, APP_VERSION)
          ? targetVersion
          : `${targetVersion}-${Date.now()}`;

        const bundle = await CapacitorUpdater.download({
          url: `${bundleUrl}?t=${Date.now()}`,
          version: bundleTag,
        });

        setUpdateProgress(100);
        setUpdateStatusText('Installing & reloading...');
        await CapacitorUpdater.set({ id: bundle.id });
        return;
      }

      // Laptop / Web PWA update flow
      setUpdateStatusText('Refreshing web cache...');
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      window.location.reload();
    } catch (err: any) {
      setUpdateError(
        err?.message
          ? `Could not auto-update (${err.message}). Try again or use APK download below.`
          : 'Auto-update failed. Please check internet and try again.'
      );
      setIsUpdatingPwa(false);
      setUpdateProgress(null);
      setUpdateStatusText('');
    } finally {
      if (downloadListener) {
        downloadListener.remove().catch(() => {});
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await updateUser({
      name: name.trim(),
      ...(!isCloudAccount ? { email: email.trim() } : {}),
    });

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleUpdateCloudEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredError('');
    setCredSuccess('');

    const trimmed = newLoginEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setCredError('Please enter a valid email address.');
      return;
    }
    if (trimmed.toLowerCase() === (user.email || '').toLowerCase()) {
      setCredError('Enter a different email address to update.');
      return;
    }

    setUpdatingEmail(true);
    const res = await changeCloudCredentials({ newEmail: trimmed });
    setUpdatingEmail(false);

    if (res.error) {
      setCredError(res.error);
    } else {
      setCredSuccess(res.message || 'Login email updated!');
    }
  };

  const handleUpdateCloudPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredError('');
    setCredSuccess('');

    if (!newPassword || newPassword.length < 6) {
      setCredError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setCredError('New passwords do not match.');
      return;
    }

    setUpdatingPassword(true);
    const res = await changeCloudCredentials({ newPassword });
    setUpdatingPassword(false);

    if (res.error) {
      setCredError(res.error);
    } else {
      setNewPassword('');
      setConfirmNewPassword('');
      setCredSuccess(res.message || 'Password updated! Use it on all devices.');
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-12 max-w-3xl mx-auto">
      {/* User Hero Card with Native + Web Photo Picker */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-center gap-5 shadow-card text-center sm:text-left relative overflow-hidden hero-shine">
        <div className="relative group shrink-0">
          <div
            onClick={handlePickPhoto}
            className="w-24 h-24 rounded-full bg-white text-brand-primary flex items-center justify-center font-black text-3xl shadow-md ring-4 ring-emerald-400/40 overflow-hidden cursor-pointer"
          >
            {user.profile_image ? (
              <img
                src={user.profile_image}
                alt={user.name}
                className="w-full h-full object-cover object-center"
              />
            ) : user.name ? (
              user.name.charAt(0).toUpperCase()
            ) : (
              'U'
            )}
          </div>

          <button
            type="button"
            onClick={handlePickPhoto}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white text-brand-primary shadow-md flex items-center justify-center hover:scale-110 transition-transform ring-2 ring-brand-primary"
            title="Upload & Adjust Profile Photo"
          >
            <CameraIcon size={15} />
          </button>

          <input
            ref={profileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="sr-only"
          />
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-black truncate">{user.name}</h2>
          <p className="text-xs text-emerald-100 mt-0.5 truncate">{user.email}</p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
            <button
              type="button"
              onClick={handlePickPhoto}
              className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center gap-1.5 transition-colors"
            >
              <CameraIcon size={12} />
              <span>{user.profile_image ? 'Change / Adjust Photo' : 'Add Profile Photo'}</span>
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

          {photoError && (
            <p className="text-[11px] text-amber-200 font-semibold mt-2">{photoError}</p>
          )}
        </div>
      </div>

      {/* App Version & Updates Section */}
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

        <div className="space-y-3 pt-2 border-t border-brand-border/50">
          {isUpdatingPwa && updateProgress !== null && (
            <div className="space-y-1.5 p-3 rounded-xl bg-brand-mint/40 border border-brand-mintDark/60">
              <div className="flex items-center justify-between text-xs font-bold text-brand-primary">
                <span>{updateStatusText || 'Updating MoneyMate...'}</span>
                <span className="font-mono">{updateProgress}%</span>
              </div>
              <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-primary rounded-full transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.max(5, updateProgress))}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={handleAppUpdateAndRefresh}
              isLoading={isUpdatingPwa}
              leftIcon={<ArrowUpCircle size={16} />}
            >
              {Capacitor.isNativePlatform()
                ? hasNewerVersion
                  ? `Update Android to v${remoteVersion?.version}`
                  : 'Update Android & Refresh'
                : hasNewerVersion
                ? `Update & Refresh to v${remoteVersion?.version}`
                : 'Refresh App Cache'}
            </Button>

            <a
              href={remoteVersion?.apkUrl || LATEST_APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-brand-border text-brand-dark text-xs font-bold hover:bg-gray-50 transition-all active:scale-[0.98]"
            >
              <Smartphone size={15} className="text-brand-primary" />
              <span>
                Download APK ({`v${remoteVersion?.version || APP_VERSION}`})
              </span>
            </a>
          </div>

          {Capacitor.isNativePlatform() && (
            <p className="text-[11px] text-brand-muted leading-relaxed">
              Tap <strong>Update Android &amp; Refresh</strong> to install new updates directly inside MoneyMate — no APK download or Play Protect prompt needed.
            </p>
          )}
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
            {!isCloudAccount ? (
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            ) : (
              <Input
                label="Current Cloud Email"
                type="email"
                value={user.email}
                disabled
                helperText="Change login email below so all devices sync"
              />
            )}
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

      {/* Cloud Login Email & Password Management */}
      {isCloudAccount && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-mint text-brand-primary flex items-center justify-center shrink-0">
              <KeyRound size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-brand-dark">Change Login Email &amp; Password</h3>
              <p className="text-xs text-brand-muted">
                Update your credentials here — use the new email or password when signing in from another Phone or Laptop.
              </p>
            </div>
          </div>

          {credError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-financial-negative font-semibold">
              {credError}
            </div>
          )}

          {credSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2">
              <CheckCircle2 size={15} className="text-financial-positive shrink-0" />
              <span>{credSuccess}</span>
            </div>
          )}

          {/* Change Email Form */}
          <form onSubmit={handleUpdateCloudEmail} className="space-y-3 pt-2 border-t border-brand-border/60">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <Input
                  label="New Login Email"
                  type="email"
                  placeholder="newemail@example.com"
                  value={newLoginEmail}
                  onChange={e => setNewLoginEmail(e.target.value)}
                  leftIcon={<Mail size={15} />}
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                size="md"
                isLoading={updatingEmail}
                disabled={!isOnline}
                className="shrink-0"
              >
                Update Email
              </Button>
            </div>
          </form>

          {/* Change Password Form */}
          <form onSubmit={handleUpdateCloudPassword} className="space-y-3 pt-4 border-t border-brand-border/60">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="New Password"
                type={showNewPassword ? 'text' : 'password'}
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                leftIcon={<Lock size={15} />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(p => !p)}
                    className="text-brand-muted hover:text-brand-dark p-0.5"
                    tabIndex={-1}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />
              <Input
                label="Confirm New Password"
                type={showNewPassword ? 'text' : 'password'}
                placeholder="Repeat new password"
                value={confirmNewPassword}
                onChange={e => setConfirmNewPassword(e.target.value)}
                leftIcon={<Lock size={15} />}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={updatingPassword}
                disabled={!isOnline}
                leftIcon={<KeyRound size={15} />}
              >
                Update Password
              </Button>
            </div>
          </form>
        </Card>
      )}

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

      {/* Interactive Face-Framing Profile Photo Crop Modal */}
      {cropModalOpen && (
        <Modal
          isOpen={cropModalOpen}
          onClose={() => setCropModalOpen(false)}
          title="Adjust Profile Photo"
          subtitle="Drag & zoom so your face is centered cleanly"
          maxWidth="sm"
        >
          <div className="space-y-5">
            {/* Circular Interactive Viewport with exact pixel coordinates */}
            <div className="flex flex-col items-center">
              <div
                className="relative rounded-full overflow-hidden border-4 border-brand-primary shadow-card bg-gray-100 select-none cursor-grab active:cursor-grabbing"
                style={{ width: CROP_VIEW_SIZE, height: CROP_VIEW_SIZE, touchAction: 'none' }}
                onMouseDown={e => handlePointerDown(e.clientX, e.clientY)}
                onMouseMove={e => handlePointerMove(e.clientX, e.clientY)}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={e => {
                  if (e.touches[0]) handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
                }}
                onTouchMove={e => {
                  if (e.touches[0]) handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
                }}
                onTouchEnd={handlePointerUp}
              >
                <img
                  src={rawImageSrc}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    width: `${renderedW}px`,
                    height: `${renderedH}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    position: 'absolute',
                    left: `${imgLeft}px`,
                    top: `${imgTop}px`,
                    pointerEvents: 'none',
                  }}
                />
                {/* Subtle framing guide */}
                <div className="absolute inset-3 rounded-full border border-dashed border-white/60 pointer-events-none" />
              </div>

              <p className="text-[11px] text-brand-muted mt-2.5 flex items-center gap-1">
                <Move size={12} /> Drag image to center your face
              </p>
            </div>

            {/* Zoom Controls */}
            <div className="space-y-2 bg-gray-50 p-3.5 rounded-2xl border border-brand-border">
              <div className="flex items-center justify-between text-xs font-bold text-brand-dark">
                <span>Zoom</span>
                <span className="font-mono text-brand-primary">{zoom.toFixed(1)}x</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom - 0.15)}
                  className="p-1.5 rounded-lg bg-white border border-brand-border text-brand-dark hover:bg-gray-100"
                >
                  <ZoomOut size={14} />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={e => handleZoomChange(parseFloat(e.target.value))}
                  className="flex-1 accent-brand-primary cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom + 0.15)}
                  className="p-1.5 rounded-lg bg-white border border-brand-border text-brand-dark hover:bg-gray-100"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="p-1.5 rounded-lg bg-white border border-brand-border text-brand-muted hover:text-brand-dark"
                  title="Reset"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>

            {/* Save / Cancel */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setCropModalOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleSaveCroppedPhoto}
                className="flex-1"
                leftIcon={<CheckCircle2 size={16} />}
              >
                Save Photo
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
