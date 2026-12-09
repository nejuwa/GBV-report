import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  LogOut,
  RefreshCw,
  Inbox,
  UserPlus,
  SendHorizontal,
  CheckCircle2,
  BarChart3,
  ShieldAlert,
  Lock,
  Search,
  Monitor,
  Sun,
  Moon,
  Activity,
} from 'lucide-react';
import { api } from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import StakeholderMessagingDrawer from './StakeholderMessagingDrawer';

const STAKEHOLDER_ROLES = [
  { value: 'medical_staff', label: 'Medical Staff (One-Stop Center)' },
  { value: 'legal_officer', label: 'Legal Officer (EWLA)' },
  { value: 'police_officer', label: 'Police Officer (Women & Child Desk)' },
  { value: 'shelter_coordinator', label: 'Safe Shelter Coordinator' },
  { value: 'psychosocial_counselor', label: 'Psychosocial Counselor' },
  { value: 'policy_analyst', label: 'Policy Analyst (Aggregated Only)' },
  { value: 'super_admin', label: 'Super Admin' },
];

const CASE_STATUSES = ['submitted', 'under_review', 'referred', 'active', 'closed'];

const STATUS_COLORS = {
  submitted: '#38bdf8',
  under_review: '#f59e0b',
  referred: '#a855f7',
  active: '#10b981',
  closed: '#64748b',
};

export default function StakeholderPortal() {
  const { themeMode, setThemeMode } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [responder, setResponder] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [queue, setQueue] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Queue filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showProfile, setShowProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState('');

  // Referral & Status state
  const [referralOrgId, setReferralOrgId] = useState('');
  const [referralService, setReferralService] = useState('medical_only');
  const [actionNotice, setActionNotice] = useState('');

  // Super Admin Staff Registration state
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState('medical_staff');
  const [staffOrgId, setStaffOrgId] = useState('');
  const [staffResult, setStaffResult] = useState('');
  const [creatingStaff, setCreatingStaff] = useState(false);

  const loadQueueAndOrgs = async (authToken) => {
    setRefreshing(true);
    try {
      const [qRes, oRes] = await Promise.all([
        api.responderQueue(authToken),
        api.responderOrganizations(authToken).catch(() => ({ organizations: [] })),
      ]);
      setQueue(qRes.reports || qRes.queue || []);
      setOrganizations(oRes.organizations || []);
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.responderLogin(email.trim(), password);
      const authToken = res.access_token || res.token;
      setToken(authToken);
      setResponder(res.responder || null);
      await loadQueueAndOrgs(authToken);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCase = async (caseCode) => {
    setError('');
    setActionNotice('');
    setActiveView('cases');
    try {
      const detail = await api.responderCase(token, caseCode);
      setSelectedCase(detail);
    } catch (err) {
      setError(err.message || 'Unable to open case');
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedCase?.report?.case_code) return;
    setActionNotice('');
    try {
      await api.responderUpdateStatus(token, selectedCase.report.case_code, { status: newStatus });
      setActionNotice(`Status updated to ${newStatus}`);
      await handleOpenCase(selectedCase.report.case_code);
      await loadQueueAndOrgs(token);
    } catch (err) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    if (!selectedCase?.report?.case_code || !referralOrgId) return;
    setActionNotice('');
    setError('');
    try {
      await api.responderCreateReferral(token, selectedCase.report.case_code, {
        to_organization_id: referralOrgId,
        service_needed: referralService,
      });
      setActionNotice('30-Minute SLA Referral dispatched');
      await handleOpenCase(selectedCase.report.case_code);
    } catch (err) {
      setError(err.message || 'Failed to dispatch referral');
    }
  };

  const handleRegisterStaff = async (e) => {
    e.preventDefault();
    setError('');
    setStaffResult('');
    setCreatingStaff(true);
    try {
      await api.responderCreateStaff(token, {
        full_name: staffName.trim(),
        email: staffEmail.trim(),
        password: staffPassword,
        role: staffRole,
        organization_id: staffOrgId || undefined,
      });
      setStaffResult(`Registered ${staffEmail.trim()} as ${staffRole}`);
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot reach backend server (port 5000). Ensure `cd server; npm run dev` is running.'
          : err.message || 'Failed to register stakeholder'
      );
    } finally {
      setCreatingStaff(false);
    }
  };

  // Live Dashboard Analytics
  const stats = useMemo(() => {
    const total = queue.length;
    const pepCount = queue.filter((c) => c.requires_pep_72h).length;
    const monitoredCount = queue.filter((c) => c.is_phone_monitored).length;
    const openCount = queue.filter((c) => c.status !== 'closed').length;

    const statusCounts = CASE_STATUSES.map((st) => ({
      status: st,
      count: queue.filter((c) => (c.status || 'submitted') === st).length,
      color: STATUS_COLORS[st],
    }));

    const incidentMap = new Map();
    const regionMap = new Map();
    for (const c of queue) {
      const inc = c.incident_type || 'other';
      incidentMap.set(inc, (incidentMap.get(inc) || 0) + 1);
      const reg = c.region || 'Ethiopia';
      regionMap.set(reg, (regionMap.get(reg) || 0) + 1);
    }

    const incidentBars = Array.from(incidentMap.entries())
      .map(([name, count]) => ({ name: name.replace(/_/g, ' '), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const regionBars = Array.from(regionMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return { total, pepCount, monitoredCount, openCount, statusCounts, incidentBars, regionBars };
  }, [queue]);

  const filteredQueue = useMemo(() => {
    return queue.filter((item) => {
      const matchesStatus = statusFilter === 'all' || (item.status || 'submitted') === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        String(item.case_code || '').toLowerCase().includes(q) ||
        String(item.region || '').toLowerCase().includes(q) ||
        String(item.incident_type || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [queue, statusFilter, searchQuery]);

  if (!token) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex items-center justify-center p-4">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Gasha Stakeholder Portal</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Verified One-Stop Center, EWLA, Police &amp; Shelter Access
              </p>
            </div>
          </div>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Responder Email"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
          />

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-sm"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </motion.button>

          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={() => {
                setEmail('admin@gasha.et');
                setPassword('GashaAdmin2026!');
              }}
              className="w-full py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Use Dev Super Admin (admin@gasha.et)
            </button>
          )}
        </motion.form>
      </div>
    );
  }

  // Donut Chart Calculations
  const donutTotal = Math.max(stats.total, 1);
  let cumulativePercent = 0;

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Header with Interactive Profile */}
        <header className="relative rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-wrap items-center justify-between gap-3 transition-colors duration-500">
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.3 }}
              type="button"
              onClick={() => setShowProfile((p) => !p)}
              className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400/25 via-teal-400/20 to-sky-400/25 border border-[var(--accent-primary)]/40 flex items-center justify-center font-bold text-sm text-[var(--accent-primary)] cursor-pointer shadow-sm"
              title="View Stakeholder Profile"
            >
              {(responder?.full_name || responder?.email || 'G')[0].toUpperCase()}
            </motion.button>
            <div>
              <h1 className="text-lg font-bold">Stakeholder Case &amp; Analytics Portal</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {responder?.full_name || responder?.email} • {responder?.role}
                {responder?.organization_name ? ` • ${responder.organization_name}` : ''}
              </p>
            </div>
          </div>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="w-full mt-2 rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--bg-soft)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1.5">
                  <p className="font-bold text-[var(--text-primary)]">{responder?.full_name || 'Verified Stakeholder'}</p>
                  <p className="text-[var(--text-secondary)]">{responder?.email}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={profileNameDraft}
                      onChange={(e) => setProfileNameDraft(e.target.value)}
                      placeholder="Update display name..."
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs"
                    />
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => {
                        if (!profileNameDraft.trim()) return;
                        setResponder((prev) => ({ ...prev, full_name: profileNameDraft.trim() }));
                        setProfileNameDraft('');
                      }}
                      className="px-2.5 py-1 rounded-xl bg-[var(--accent-primary)] text-[#042F32] font-bold cursor-pointer"
                    >
                      Save Name
                    </motion.button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                    2FA Verified
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold capitalize">
                    {String(responder?.role || '').replace(/_/g, ' ')}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-2">
            {/* 3-Mode Theme Switcher */}
            <div className="flex items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-1">
              {[
                { id: 'system', icon: Monitor, label: 'System theme' },
                { id: 'light', icon: Sun, label: 'Light theme' },
                { id: 'dark', icon: Moon, label: 'Dark theme' },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  onClick={() => setThemeMode(id)}
                  className={`p-1.5 rounded-xl transition ${
                    themeMode === id
                      ? 'bg-[var(--accent-primary)] text-[#042F32]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.25 }}
              type="button"
              disabled={refreshing}
              onClick={() => loadQueueAndOrgs(token)}
              className="px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] hover:border-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors duration-300 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[var(--accent-primary)]' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.25 }}
              type="button"
              onClick={() => {
                setToken('');
                setResponder(null);
                setSelectedCase(null);
                setShowProfile(false);
                setActiveView('dashboard');
              }}
              className="px-3.5 py-2 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors duration-300"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </motion.button>
          </div>
        </header>

        {/* Animated Navigation Tabs */}
        <nav className="flex flex-wrap gap-2">
          {[
            { id: 'dashboard', label: 'Analytics Dashboard', icon: BarChart3 },
            { id: 'cases', label: `Cases & Messaging (${queue.length})`, icon: Inbox },
            ...(responder?.role === 'super_admin'
              ? [{ id: 'staff', label: 'Register Stakeholder', icon: UserPlus }]
              : []),
          ].map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id;
            return (
              <motion.button
                key={id}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setActiveView(id)}
                className={`relative px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition ${
                  isActive
                    ? 'bg-[var(--accent-primary)] text-[#042F32] shadow-md'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </motion.button>
            );
          })}
        </nav>

        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* 1. ANALYTICS DASHBOARD */}
          {activeView === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-5"
            >
              {/* Interactive KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Total Consented Cases',
                    value: stats.total,
                    icon: Inbox,
                    accent: 'text-[var(--accent-primary)] bg-[var(--accent-soft)]',
                    hoverClass: 'hover:border-teal-400/60 hover:bg-teal-500/5',
                    onClick: () => {
                      setStatusFilter('all');
                      setActiveView('cases');
                    },
                  },
                  {
                    label: '72h HIV PEP Priority',
                    value: stats.pepCount,
                    icon: ShieldAlert,
                    accent: 'text-rose-400 bg-rose-500/15',
                    hoverClass: 'hover:border-rose-400/60 hover:bg-rose-500/5',
                    onClick: () => setActiveView('cases'),
                  },
                  {
                    label: 'Monitored-Phone Locks',
                    value: stats.monitoredCount,
                    icon: Lock,
                    accent: 'text-amber-400 bg-amber-500/15',
                    hoverClass: 'hover:border-amber-400/60 hover:bg-amber-500/5',
                    onClick: () => setActiveView('cases'),
                  },
                  {
                    label: 'Active / Open Cases',
                    value: stats.openCount,
                    icon: Activity,
                    accent: 'text-emerald-400 bg-emerald-500/15',
                    hoverClass: 'hover:border-emerald-400/60 hover:bg-emerald-500/5',
                    onClick: () => {
                      setStatusFilter('active');
                      setActiveView('cases');
                    },
                  },
                ].map((kpi, idx) => (
                  <motion.button
                    key={kpi.label}
                    type="button"
                    onClick={kpi.onClick}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4, scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    className={`w-full text-left rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-center justify-between cursor-pointer transition-colors duration-500 shadow-sm hover:shadow-lg ${kpi.hoverClass}`}
                  >
                    <div>
                      <p className="text-xs text-[var(--text-secondary)]">{kpi.label}</p>
                      <p className="text-2xl font-bold mt-1">{kpi.value}</p>
                    </div>
                    <div className={`p-3 rounded-2xl ${kpi.accent}`}>
                      <kpi.icon className="w-5 h-5" />
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* SVG Donut Chart: Case Status Distribution */}
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                  <h3 className="text-sm font-bold">Case Status Distribution</h3>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <svg viewBox="0 0 42 42" className="w-36 h-36 shrink-0 -rotate-90">
                      <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--bg-soft)" strokeWidth="5" />
                      {stats.statusCounts.map((item) => {
                        const pct = (item.count / donutTotal) * 100;
                        const offset = 100 - cumulativePercent;
                        cumulativePercent += pct;
                        if (pct === 0) return null;
                        return (
                          <circle
                            key={item.status}
                            cx="21"
                            cy="21"
                            r="15.915"
                            fill="transparent"
                            stroke={item.color}
                            strokeWidth="5"
                            strokeDasharray={`${pct} ${100 - pct}`}
                            strokeDashoffset={offset}
                          />
                        );
                      })}
                    </svg>

                    <div className="flex-1 w-full space-y-2">
                      {stats.statusCounts.map((item) => (
                        <div key={item.status} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 capitalize">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            {item.status.replace('_', ' ')}
                          </span>
                          <span className="font-mono font-bold">{item.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Animated Horizontal Bar Chart: Incident Types */}
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                  <h3 className="text-sm font-bold">Incident Types &amp; Regional Breakdown</h3>
                  {stats.incidentBars.length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)] py-8 text-center">
                      No consented cases recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {stats.incidentBars.map((bar, i) => {
                        const pct = Math.round((bar.count / Math.max(stats.total, 1)) * 100);
                        return (
                          <div key={bar.name} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="capitalize font-medium">{bar.name}</span>
                              <span className="font-mono text-[var(--text-secondary)]">
                                {bar.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-[var(--bg-soft)] overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.6, delay: i * 0.08 }}
                                className="h-full rounded-full bg-[var(--accent-primary)]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* 2. REGISTER STAKEHOLDER (SUPER ADMIN) */}
          {activeView === 'staff' && responder?.role === 'super_admin' && (
            <motion.form
              key="staff"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              onSubmit={handleRegisterStaff}
              className="max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
            >
              <h2 className="text-base font-bold flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[var(--accent-primary)]" />
                Register Verified Stakeholder
              </h2>

              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
              />
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="Work Email"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                placeholder="Temporary Password"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
              />
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
              >
                {STAKEHOLDER_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <select
                value={staffOrgId}
                onChange={(e) => setStaffOrgId(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-4 py-2.5 text-sm"
              >
                <option value="">-- Optional Institution --</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.city || org.org_type})
                  </option>
                ))}
              </select>

              {staffResult && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{staffResult}</span>
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={creatingStaff}
                className="w-full py-3 rounded-2xl bg-[var(--accent-primary)] text-[#042F32] font-bold text-sm disabled:opacity-60 cursor-pointer"
              >
                {creatingStaff ? 'Creating Stakeholder Account...' : 'Create Stakeholder Account'}
              </motion.button>
            </motion.form>
          )}

          {/* 3. CASES & MESSAGING */}
          {activeView === 'cases' && (
            <motion.div
              key="cases"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-5"
            >
              {/* Consented Queue with Search & Filter */}
              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search GSH code or region..."
                    className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] pl-9 pr-3 py-2 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {['all', ...CASE_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize border ${
                        statusFilter === st
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-soft)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {filteredQueue.map((item) => (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      key={item.case_code}
                      type="button"
                      onClick={() => handleOpenCase(item.case_code)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition ${
                        selectedCase?.report?.case_code === item.case_code
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-soft)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="font-mono">{item.case_code}</span>
                        <span className="capitalize">{item.status}</span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        {item.incident_type} • {item.region || 'Ethiopia'}
                      </p>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Case Actions & Messaging Workspace */}
              <div className="lg:col-span-2 space-y-4">
                {selectedCase ? (
                  <>
                    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-secondary)]">Case Status:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {CASE_STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateStatus(st)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                selectedCase.report?.status === st
                                  ? 'bg-[var(--accent-primary)] text-[#042F32] border-[var(--accent-primary)]'
                                  : 'bg-[var(--bg-soft)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <form onSubmit={handleCreateReferral} className="flex flex-wrap items-center gap-2">
                        <select
                          value={referralOrgId}
                          onChange={(e) => setReferralOrgId(e.target.value)}
                          className="flex-1 min-w-[180px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3 py-2 text-xs"
                        >
                          <option value="">Select Facility for 30m SLA Referral...</option>
                          {organizations.map((org) => (
                            <option key={org.id} value={org.id}>
                              {org.name} ({org.org_type})
                            </option>
                          ))}
                        </select>
                        <select
                          value={referralService}
                          onChange={(e) => setReferralService(e.target.value)}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3 py-2 text-xs"
                        >
                          <option value="medical_only">Medical / 72h PEP</option>
                          <option value="legal_aid">EWLA Legal Aid</option>
                          <option value="safe_shelter">Safe Shelter</option>
                          <option value="psychosocial">Psychosocial</option>
                          <option value="police_protection">Police Protection</option>
                        </select>
                        <button
                          type="submit"
                          disabled={!referralOrgId}
                          className="px-3.5 py-2 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <SendHorizontal className="w-3.5 h-3.5" />
                          Dispatch Referral
                        </button>
                      </form>

                      {actionNotice && (
                        <p className="text-xs text-emerald-400 font-semibold">{actionNotice}</p>
                      )}
                    </div>

                    <StakeholderMessagingDrawer
                      token={token}
                      responder={responder}
                      caseDetail={selectedCase}
                      onRefresh={() => handleOpenCase(selectedCase.report.case_code)}
                    />
                  </>
                ) : (
                  <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-secondary)]">
                    Select a consented case from the queue to view details, dispatch referrals, and message the survivor silently.
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
