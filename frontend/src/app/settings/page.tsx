'use client';

import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { Spinner } from '@/components/ui/Spinner';
import { authApi } from '@/lib/api';
import type { UserProfile } from '@/types';
import { getApiErrorMessage, SUPPORTED_CURRENCIES } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import toast from 'react-hot-toast';
import { Moon, Sun } from 'lucide-react';

const AVATAR_COLORS = ['#6366f1','#8b5cf6','#ec4899','#f43f5e','#f97316','#f59e0b','#10b981','#14b8a6','#3b82f6','#0ea5e9'];

function ProfileSection({ user, onUpdate }: { user: UserProfile; onUpdate: (u: UserProfile) => void }) {
  const [fullName, setFullName]   = useState(user.fullName);
  const [currency, setCurrency]   = useState(user.currency);
  const [incomeGoal, setGoal]     = useState(String(user.monthlyIncomeGoal ?? ''));
  const [avatarColor, setAvatar]  = useState(user.avatarColor ?? '#6366f1');
  const [saving, setSaving]       = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authApi.updateProfile({ fullName, currency, monthlyIncomeGoal: parseFloat(incomeGoal) || 0, avatarColor });
      onUpdate(updated);
      toast.success('Profile saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-5">Profile</h2>
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full text-white text-2xl font-bold" style={{backgroundColor: avatarColor}}>
            {fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Avatar color</p>
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setAvatar(c)}
                  className={`h-7 w-7 rounded-full transition-all ${avatarColor===c?'ring-2 ring-offset-2 ring-indigo-500 scale-110':'hover:scale-110'}`}
                  style={{backgroundColor:c}} />
              ))}
            </div>
          </div>
        </div>
        <div>
          <label className="form-label">Full name</label>
          <input type="text" className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <label className="form-label">Email</label>
          <input type="email" className="form-input opacity-60 cursor-not-allowed" value={user.email} readOnly />
          <p className="text-xs text-slate-400 mt-1">Email cannot be changed.</p>
        </div>
        <div>
          <label className="form-label">Currency</label>
          <select className="form-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {SUPPORTED_CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Monthly income goal</label>
          <input type="number" min="0" step="0.01" className="form-input" placeholder="0.00" value={incomeGoal} onChange={(e) => setGoal(e.target.value)} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving && <Spinner size="sm" />} Save profile
        </button>
      </form>
    </div>
  );
}

function PasswordSection() {
  const [currentPw, setCurrent] = useState('');
  const [newPw, setNew]         = useState('');
  const [confirm, setConfirm]   = useState('');
  const [saving, setSaving]     = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirm) { toast.error('Passwords do not match.'); return; }
    if (newPw.length < 6)  { toast.error('New password must be at least 6 characters.'); return; }
    setSaving(true);
    try {
      await authApi.changePassword({ currentPassword: currentPw, newPassword: newPw });
      toast.success('Password changed!');
      setCurrent(''); setNew(''); setConfirm('');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-5">Change Password</h2>
      <form onSubmit={handleSave} className="space-y-4 max-w-sm">
        <div>
          <label className="form-label">Current password</label>
          <input type="password" className="form-input" value={currentPw} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div>
          <label className="form-label">New password</label>
          <input type="password" className="form-input" value={newPw} onChange={(e) => setNew(e.target.value)} />
        </div>
        <div>
          <label className="form-label">Confirm new password</label>
          <input type="password" className="form-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving && <Spinner size="sm" />} Update password
        </button>
      </form>
    </div>
  );
}

function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="card p-6">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-5">Appearance</h2>
      <div className="flex gap-3">
        {(['light','dark'] as const).map((t) => (
          <button key={t} onClick={() => setTheme(t)}
            className={`flex-1 flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${
              theme===t ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
            }`}>
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${t==='dark'?'bg-slate-800 text-slate-200':'bg-slate-100 text-slate-700'}`}>
              {t === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize">{t}</span>
            {theme===t && <span className="badge-on-track">Active</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  if (!user) return null;
  return (
    <RequireAuth>
      <AppShell title="Settings">
        <div className="max-w-2xl space-y-5">
          <ProfileSection user={user} onUpdate={(u) => setUser(u)} />
          <PasswordSection />
          <AppearanceSection />
        </div>
      </AppShell>
    </RequireAuth>
  );
}
