import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import {
  User,
  Mail,
  ShieldCheck,
  Globe,
  DollarSign,
  Download,
  LogOut,
  Save,
  CheckCircle2,
} from 'lucide-react';

export const ProfileScreen: React.FC = () => {
  const {
    user,
    updateUser,
    accounts,
    transactions,
    exportBackup,
    setIsAuthenticated,
    setCurrentScreen,
  } = useFinance();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [isSaved, setIsSaved] = useState(false);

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
      {/* User Card */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-emerald-800 to-brand-primary text-white flex flex-col sm:flex-row items-center gap-5 shadow-card text-center sm:text-left">
        <div className="w-20 h-20 rounded-full bg-white text-brand-primary flex items-center justify-center font-black text-2xl shadow-md ring-4 ring-emerald-400/30">
          {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
        </div>
        <div className="flex-1">
          <h2 className="text-2xl font-black">{user.name}</h2>
          <p className="text-xs text-emerald-100 mt-0.5">{user.email}</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white flex items-center gap-1">
              <ShieldCheck size={12} /> Local-First Security
            </span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white">
              {accounts.length} Accounts • {transactions.length} Records
            </span>
          </div>
        </div>
      </div>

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
                <CheckCircle2 size={14} /> Profile updated!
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

      {/* Quick Security & Data Actions */}
      <Card className="p-6 divide-y divide-brand-border/60">
        <div className="flex items-center justify-between py-3">
          <div>
            <h4 className="text-xs font-bold text-brand-dark">Local Database Security</h4>
            <p className="text-[11px] text-brand-muted">Zero-knowledge local storage using IndexedDB</p>
          </div>
          <span className="text-xs font-bold text-financial-positive px-2 py-0.5 rounded bg-emerald-50">
            Encrypted & Isolated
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
            <h4 className="text-xs font-bold text-brand-dark">App Version</h4>
            <p className="text-[11px] text-brand-muted">MoneyMate v1.0.0 Clean Release</p>
          </div>
          <span className="text-xs text-brand-muted font-mono">v1.0.0</span>
        </div>
      </Card>

      {/* Logout */}
      <Button
        variant="outline"
        size="lg"
        onClick={() => {
          setIsAuthenticated(false);
          setCurrentScreen('auth');
        }}
        className="w-full text-financial-negative hover:bg-red-50 border-red-200"
        leftIcon={<LogOut size={16} />}
      >
        Sign Out
      </Button>
    </div>
  );
};
