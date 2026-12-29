import React, { useState } from 'react';
import { AlertCircle, ArrowRight, KeyRound, ShieldCheck, UserCheck, Users } from 'lucide-react';
import {
  DEMO_ACCOUNTS,
  getDefaultRouteForRole,
  useApp,
  type UserRole,
} from '../context/AppContext';
import { BifrostLogo } from '../components/ui/BifrostLogo';

const ROLE_ICON: Record<UserRole, React.ReactNode> = {
  admin: <ShieldCheck className="w-4 h-4 text-[#0284C7]" />,
  officer: <UserCheck className="w-4 h-4 text-[#059669]" />,
  farmer: <Users className="w-4 h-4 text-[#D97706]" />,
};

const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'District Admin',
  officer: 'Authorised Officer',
  farmer: 'Farmer / Field Volunteer',
};

const ROLE_REDIRECT_LABEL: Record<UserRole, string> = {
  admin: '/admin',
  officer: '/queues',
  farmer: '/farmer',
};

export function LoginPage() {
  const { currentUser, login, quickLogin, logout, setActiveRoute } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4 space-y-6">
      {/* Main Institutional Login Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
          <div className="space-y-1.5">
            <BifrostLogo size="md" showWordmark />
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
              Governance Portal Sign In
            </h1>
            <p className="text-xs text-[#475569]">
              Role-based access control for Solapur Sina River flood claim reconstruction (FH-3).
            </p>
          </div>

          {currentUser && (
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1.5 shrink-0">
              <div className="font-mono text-[10px] font-bold uppercase text-[#059669]">
                Signed In • {currentUser.role}
              </div>
              <div className="font-semibold text-[#0F172A]">{currentUser.name}</div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setActiveRoute(getDefaultRouteForRole(currentUser.role))}
                  className="px-2.5 py-1 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800"
                >
                  Open Portal
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#475569] hover:text-[#0F172A]"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Official / Portal Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="officer.mohol@bifrost.gov.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#0F172A] mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-[#475569] inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#475569]" />
              Session persisted locally in browser storage.
            </span>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* Quick Demo Role Access Section */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Quick Demo Role Access
            </h2>
            <p className="text-xs text-[#475569]">
              Preconfigured institutional personas with strict route and action separation.
            </p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-[#475569]">
            RBAC Enabled
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEMO_ACCOUNTS.map(({ user, password: accPassword, scopeSummary }) => (
            <div
              key={user.id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                    {ROLE_ICON[user.role]}
                    <span>{ROLE_LABEL[user.role]}</span>
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569]">
                    {ROLE_REDIRECT_LABEL[user.role]}
                  </span>
                </div>

                <div>
                  <div className="font-display text-sm font-bold text-[#0F172A]">
                    {user.name}
                  </div>
                  <div className="text-[11px] text-[#475569]">{user.designation}</div>
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">{scopeSummary}</p>

                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[10px] text-[#475569] space-y-0.5">
                  <div className="truncate">
                    <span className="text-[#0F172A] font-semibold">Email:</span> {user.email}
                  </div>
                  <div>
                    <span className="text-[#0F172A] font-semibold">Pass:</span> {accPassword}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => quickLogin(user.role)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Sign In as {ROLE_LABEL[user.role]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
