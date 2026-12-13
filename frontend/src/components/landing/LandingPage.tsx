'use client';

import { useState } from 'react';
import {
  TrendingUp, Eye, EyeOff, X, BarChart3, Wallet,
  PieChart, Repeat, Shield, Zap, ArrowRight, CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage, SUPPORTED_CURRENCIES } from '@/lib/format';
import { Spinner } from '@/components/ui/Spinner';
import { useTheme } from '@/context/ThemeContext';
import { Moon, Sun } from 'lucide-react';
import toast from 'react-hot-toast';

type ModalMode = 'login' | 'register' | null;

/* ── Auth Modal ───────────────────────────────────────────── */
function AuthModal({ mode, onClose }: { mode: ModalMode; onClose: () => void }) {
  const { login, register, loginDemo } = useAuth();

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);

  const [currentMode, setCurrentMode] = useState<'login' | 'register'>(mode ?? 'login');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail || !loginPassword) { setLoginError('Please fill in all fields.'); return; }
    setLoginLoading(true);
    try {
      await login(loginEmail, loginPassword);
      toast.success('Welcome back!');
    } catch (err) {
      setLoginError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleDemo = async () => {
    setDemoLoading(true);
    try {
      await loginDemo();
      toast.success('Welcome to the demo!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Demo login failed.'));
    } finally {
      setDemoLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!regName.trim()) { setRegError('Name is required.'); return; }
    if (!regEmail) { setRegError('Email is required.'); return; }
    if (!regPassword || regPassword.length < 6) { setRegError('Password must be at least 6 characters.'); return; }
    setRegLoading(true);
    try {
      await register(regName, regEmail, regPassword, 'USD');
      toast.success('Account created! Welcome to CashFlow.');
    } catch (err) {
      setRegError(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setRegLoading(false);
    }
  };

  if (!mode) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <TrendingUp size={18} />
            </div>
            <span className="font-bold text-slate-900 dark:text-slate-100 text-lg">CashFlow</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setCurrentMode('login')}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              currentMode === 'login'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setCurrentMode('register')}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              currentMode === 'register'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="p-6">
          {/* LOGIN FORM */}
          {currentMode === 'login' && (
            <>
              {loginError && (
                <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
                  {loginError}
                </div>
              )}
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Email</label>
                  <input type="email" className="form-input" placeholder="you@example.com"
                    value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} autoComplete="email" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Password</label>
                  <div className="relative">
                    <input type={showLoginPw ? 'text' : 'password'} className="form-input pr-10"
                      placeholder="••••••••" value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)} autoComplete="current-password" />
                    <button type="button" onClick={() => setShowLoginPw(!showLoginPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showLoginPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loginLoading} className="btn-primary w-full">
                  {loginLoading && <Spinner size="sm" />} Sign in
                </button>
              </form>
              <div className="mt-3 relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <div className="relative flex justify-center text-xs text-slate-400">
                  <span className="bg-white dark:bg-slate-900 px-2">or</span>
                </div>
              </div>
              <button onClick={handleDemo} disabled={demoLoading} className="btn-secondary w-full mt-3">
                {demoLoading && <Spinner size="sm" />} Try the demo
              </button>
            </>
          )}

          {/* REGISTER FORM */}
          {currentMode === 'register' && (
            <>
              {regError && (
                <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
                  {regError}
                </div>
              )}
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Full Name</label>
                  <input type="text" className="form-input" placeholder="Jane Smith"
                    value={regName} onChange={(e) => setRegName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Email</label>
                  <input type="email" className="form-input" placeholder="you@example.com"
                    value={regEmail} onChange={(e) => setRegEmail(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Password</label>
                  <div className="relative">
                    <input type={showRegPw ? 'text' : 'password'} className="form-input pr-10"
                      placeholder="Min. 6 characters" value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)} />
                    <button type="button" onClick={() => setShowRegPw(!showRegPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showRegPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={regLoading} className="btn-primary w-full">
                  {regLoading && <Spinner size="sm" />} Create account — it&apos;s free
                </button>
              </form>
              <p className="text-xs text-slate-400 text-center mt-3">
                You can set your currency in Settings after signing up.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Feature Card ─────────────────────────────────────────── */
function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
        {icon}
      </div>
      <h3 className="font-bold text-slate-900 dark:text-slate-100 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}

/* ── Landing Page ─────────────────────────────────────────── */
export function LandingPage() {
  const [modal, setModal] = useState<ModalMode>(null);
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0f1a] text-slate-900 dark:text-slate-100">

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0b0f1a]/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <TrendingUp size={18} />
            </div>
            <span className="font-bold text-xl">CashFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={toggleTheme} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => setModal('login')}
              className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors px-3 py-2">
              Sign in
            </button>
            <button onClick={() => setModal('register')}
              className="btn-primary text-sm px-5 py-2">
              Get started free
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        {/* Background gradient blobs */}
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-6xl px-6 pt-24 pb-20 text-center relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/30 px-4 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-8">
            <Zap size={12} /> Free personal finance tracker
          </div>

          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
            Take control of{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-violet-500">
              your money
            </span>
          </h1>

          <p className="text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            CashFlow helps you track income and expenses, set budgets, automate recurring payments,
            and understand your finances with beautiful charts — all in one place.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => setModal('register')}
              className="btn-primary text-base px-8 py-3 gap-2 shadow-lg shadow-indigo-500/25">
              Start for free <ArrowRight size={18} />
            </button>
            <button onClick={() => setModal('login')}
              className="btn-secondary text-base px-8 py-3">
              Try the demo
            </button>
          </div>

          <p className="mt-5 text-xs text-slate-400">No credit card required · Free forever</p>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-6 py-10 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {[
            { value: '100%', label: 'Free to use' },
            { value: '6', label: 'Account types' },
            { value: 'ETB, USD +', label: '9 currencies' },
            { value: '∞', label: 'Transactions' },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">{s.value}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Everything you need</h2>
          <p className="text-slate-500 dark:text-slate-400 text-lg max-w-xl mx-auto">
            All your financial tools in one clean, fast dashboard.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard icon={<BarChart3 size={24} />} title="Analytics Dashboard"
            desc="Beautiful bar charts, pie charts, and daily trend lines. See exactly where your money goes each month." />
          <FeatureCard icon={<Wallet size={24} />} title="Multiple Accounts"
            desc="Track bank accounts, credit cards, cash wallets, and savings. Balances update automatically with every transaction." />
          <FeatureCard icon={<PieChart size={24} />} title="Smart Budgets"
            desc="Set monthly spending limits per category. Get ON TRACK, WARNING, and EXCEEDED alerts so you never overspend." />
          <FeatureCard icon={<Repeat size={24} />} title="Recurring Transactions"
            desc="Automate rent, salary, subscriptions. The scheduler posts them daily at 1 AM — no manual entry needed." />
          <FeatureCard icon={<TrendingUp size={24} />} title="Income & Expense Tracking"
            desc="Log every transaction with category, merchant, tags, and notes. Filter and export to CSV anytime." />
          <FeatureCard icon={<Shield size={24} />} title="Secure & Private"
            desc="JWT authentication, BCrypt password hashing, and strict per-user data isolation. Your data is yours only." />
        </div>
      </section>

      {/* ── Checklist section ── */}
      <section className="bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-6xl px-6 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-extrabold mb-4">Built for real people</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-8 text-lg">
              Whether you earn in ETB, USD, or EUR — CashFlow adapts to your currency and your lifestyle.
            </p>
            <ul className="space-y-3">
              {[
                'Track income and expenses with categories',
                'Set monthly budgets with custom alert thresholds',
                'Automate recurring payments like rent and salary',
                'View yearly cashflow charts and savings rate',
                'Export all your data to CSV at any time',
                'Dark mode and light mode support',
                'Works on mobile, tablet, and desktop',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-600 font-bold">A</div>
                <div>
                  <p className="font-semibold text-sm">Alex Rivera</p>
                  <p className="text-xs text-slate-400">demo@cashflow.app</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Balance', value: '$28K' },
                  { label: 'Income', value: '$6.7K' },
                  { label: 'Expenses', value: '$3.2K' },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                    <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{s.value}</p>
                    <p className="text-xs text-slate-400">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/20 p-5 text-center">
              <p className="font-semibold text-indigo-700 dark:text-indigo-300 mb-1">Try the live demo</p>
              <p className="text-xs text-indigo-500 dark:text-indigo-400 mb-4">Pre-loaded with 4 months of realistic data</p>
              <button onClick={() => setModal('login')} className="btn-primary w-full">
                Open demo account
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="mx-auto max-w-6xl px-6 py-24 text-center">
        <h2 className="text-4xl font-extrabold mb-4">Ready to track your finances?</h2>
        <p className="text-slate-500 dark:text-slate-400 text-lg mb-8">
          Create your free account in 30 seconds. No credit card, no subscriptions.
        </p>
        <button onClick={() => setModal('register')}
          className="btn-primary text-base px-10 py-3 gap-2 shadow-lg shadow-indigo-500/25">
          Get started — it&apos;s free <ArrowRight size={18} />
        </button>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 text-center text-sm text-slate-400">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <TrendingUp size={12} />
          </div>
          <span className="font-bold text-slate-700 dark:text-slate-300">CashFlow</span>
        </div>
        <p>Personal Finance Tracker · Free forever</p>
      </footer>

      {/* ── Modal ── */}
      {modal && <AuthModal mode={modal} onClose={() => setModal(null)} />}
    </div>
  );
}
