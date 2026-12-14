"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BriefcaseBusiness,
  CreditCard,
  Eye,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { appLinks } from "@/lib/app-links";

const authApi = (process.env.NEXT_PUBLIC_AUTH_API_URL?.trim() || "http://localhost:5179").replace(/\/+$/, "");

type CustomerRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  emergencyPhone?: string;
  provider: string;
  createdAt: string;
};

type AdminOverview = {
  generatedAt: string;
  admin: { email: string; name?: string; role: string };
  officeStaff?: Array<{ email: string; name: string; role: string; createdAt: string }>;
  visitors: {
    totalVisits: number;
    uniqueVisitors: number;
    todayVisits: number;
    byPath: Array<{ path: string; count: number }>;
    recentVisits: Array<{ path: string; visitorId: string; createdAt: string }>;
  };
  customers: {
    total: number;
    withPhone: number;
    googleAccounts: number;
    activeSessions: number;
    records: CustomerRecord[];
  };
  applications: {
    savedTripsTotal: number;
    paymentOrdersTotal: number;
    paidOrdersTotal: number;
    pendingOrdersTotal: number;
    revenueInr: number;
    byDestination: Array<{ destination: string; count: number }>;
    recentTrips: Array<{ id: string; destination: string; title: string; updatedAt: string }>;
    recentOrders: Array<{
      orderId: string;
      amountInr: number;
      currency: string;
      tripId: string;
      gateway: string;
      status: string;
      createdAt: string;
      verifiedAt: string | null;
    }>;
  };
  safety: {
    sosTotal: number;
    sosActive: number;
    incidentsTotal: number;
    trustedContactsTotal: number;
    routeAlertsTotal: number;
    trackingSessionsTotal: number;
    trackingActive: number;
    checkInsTotal: number;
    auditLogsTotal: number;
    recentSos: Array<{ id: string; trigger: string; status: string; location: string; createdAt: string }>;
    recentIncidents: Array<{ id: string; category: string; severity: string; location: string; createdAt: string }>;
  };
  chartSeries: Array<{
    date: string;
    label: string;
    visits: number;
    customers: number;
    applications: number;
    safetyEvents: number;
  }>;
};

const CHART_COLORS = ["#0f766e", "#2563eb", "#d97706", "#dc2626", "#7c3aed", "#059669"];

function formatDate(value?: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminPortalPage() {
  const [adminUser, setAdminUser] = useState<{ email: string; role: string } | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("owner@safara.app");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"customers" | "applications" | "safety" | "visitors" | "security">("customers");
  const [chartMode, setChartMode] = useState<"trend" | "bars">("trend");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [staffForm, setStaffForm] = useState({ name: "", email: "", role: "office_ops", password: "" });
  const [securityMsg, setSecurityMsg] = useState("");
  const [securityErr, setSecurityErr] = useState("");

  const fetchOverview = useCallback(async () => {
    setLoadingData(true);
    setDataError("");
    try {
      const res = await fetch(`${authApi}/api/admin/overview`, {
        credentials: "include",
        cache: "no-store",
      });
      if (res.status === 401) {
        setAdminUser(null);
        setOverview(null);
        return;
      }
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Unable to load owner metrics.");
      setOverview(payload);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to load admin metrics.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${authApi}/api/admin/session`, { credentials: "include", cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((payload) => {
        if (!active) return;
        if (payload?.admin) {
          setAdminUser(payload.admin);
          void fetchOverview();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [fetchOverview]);

  useEffect(() => {
    if (!adminUser || !autoRefresh) return undefined;
    const id = window.setInterval(() => {
      void fetchOverview();
    }, 10_000);
    return () => window.clearInterval(id);
  }, [adminUser, autoRefresh, fetchOverview]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${authApi}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Invalid administrator credentials.");
      setAdminUser(payload.admin);
      setPassword("");
      await fetchOverview();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch(`${authApi}/api/admin/logout`, { method: "POST", credentials: "include" }).catch(() => {});
    setAdminUser(null);
    setOverview(null);
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    setSecurityErr("");
    setSecurityMsg("");
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setSecurityErr("New password and confirmation do not match.");
      return;
    }
    try {
      const res = await fetch(`${authApi}/api/admin/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update password.");
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSecurityMsg(data.message || "Admin password updated securely.");
    } catch (err) {
      setSecurityErr(err instanceof Error ? err.message : "Failed to update password.");
    }
  };

  const handleAddStaff = async (event: FormEvent) => {
    event.preventDefault();
    setSecurityErr("");
    setSecurityMsg("");
    try {
      const res = await fetch(`${authApi}/api/admin/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(staffForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create office staff login.");
      setStaffForm({ name: "", email: "", role: "office_ops", password: "" });
      setSecurityMsg("Office team member access created.");
      await fetchOverview();
    } catch (err) {
      setSecurityErr(err instanceof Error ? err.message : "Failed to add office staff.");
    }
  };

  const handleRemoveStaff = async (staffEmail: string) => {
    setSecurityErr("");
    setSecurityMsg("");
    try {
      const res = await fetch(`${authApi}/api/admin/staff/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: staffEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to revoke office member.");
      setSecurityMsg(`Revoked access for ${staffEmail}.`);
      await fetchOverview();
    } catch (err) {
      setSecurityErr(err instanceof Error ? err.message : "Failed to remove office member.");
    }
  };

  const filteredCustomers = useMemo(() => {
    const records = overview?.customers.records || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.provider.toLowerCase().includes(q),
    );
  }, [overview, searchQuery]);

  const safetyBreakdownData = useMemo(() => {
    if (!overview) return [];
    return [
      { metric: "SOS Total", count: overview.safety.sosTotal },
      { metric: "SOS Active", count: overview.safety.sosActive },
      { metric: "Live Tracks", count: overview.safety.trackingSessionsTotal },
      { metric: "Incidents", count: overview.safety.incidentsTotal },
      { metric: "Route Alerts", count: overview.safety.routeAlertsTotal },
      { metric: "Contacts", count: overview.safety.trustedContactsTotal },
    ];
  }, [overview]);

  const authMixData = useMemo(() => {
    if (!overview) return [];
    const total = overview.customers.total;
    const google = overview.customers.googleAccounts;
    const direct = Math.max(0, total - google);
    return [
      { name: "Direct Email/Phone", value: direct || 0 },
      { name: "Google OAuth", value: google || 0 },
    ].filter((entry) => entry.value > 0);
  }, [overview]);

  if (checkingSession) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-6 py-4 text-sm font-medium">
          Checking SAFARA Owner session...
        </div>
      </main>
    );
  }

  if (!adminUser) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
                <Lock size={20} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Restricted Access</p>
                <h1 className="text-xl font-bold text-white">SAFARA Owner Admin</h1>
              </div>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              <ArrowLeft size={14} /> Traveler App
            </Link>
          </div>

          <p className="mb-5 text-xs leading-relaxed text-slate-400">
            Separate owner authentication portal for customer records, visitor analytics, booking applications, and live SOS safety counters.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-slate-300">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@safara.app"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-slate-300">
                Administrator Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            {authError && (
              <div role="alert" className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting ? "Verifying Owner Access..." : "Sign In to Owner Portal"}
            </button>
          </form>

          <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-400">
            Configured server-side via <code className="text-slate-200">ADMIN_EMAIL</code> and{" "}
            <code className="text-slate-200">ADMIN_PASSWORD</code> environment variables with dedicated{" "}
            <code className="text-slate-200">safara_admin_session</code> HttpOnly cookie isolation.
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Operations Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">SAFARA Owner Telemetry &amp; Admin</h1>
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  LIVE LOCAL
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Signed in as <strong>{adminUser.email}</strong> ({adminUser.role})
                {overview ? ` • Synced ${formatDate(overview.generatedAt)}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={appLinks.landing} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
              Landing
            </Link>
            <Link href="/dashboard" className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
              User Dashboard
            </Link>
            <Link href={appLinks.smartPlanningHome} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
              Smart Planning
            </Link>
            <Link href={appLinks.safetyCenter} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
              Safety Center
            </Link>
            <button
              type="button"
              onClick={() => {
                setActiveTab("security");
                document.getElementById("admin-records-section")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Change Password / Office Team
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${autoRefresh ? "border-blue-200 bg-blue-50 text-blue-800" : "border-slate-200 bg-white text-slate-600"}`}
            >
              {autoRefresh ? "Live Auto-Sync: ON (10s)" : "Live Auto-Sync: OFF"}
            </button>
            <button
              type="button"
              onClick={() => void fetchOverview()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <RefreshCw size={13} className={loadingData ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        {dataError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
            {dataError}
          </div>
        )}

        {/* High-Density KPI Summary Grid */}
        <section aria-label="Platform Key Metrics" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>VISITOR COUNT</span>
              <Eye size={15} className="text-blue-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
              {overview?.visitors.totalVisits ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {overview?.visitors.uniqueVisitors ?? 0} unique • {overview?.visitors.todayVisits ?? 0} today
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>CUSTOMERS</span>
              <Users size={15} className="text-emerald-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
              {overview?.customers.total ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {overview?.customers.withPhone ?? 0} phone linked • {overview?.customers.activeSessions ?? 0} live
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>APPLICATIONS</span>
              <BriefcaseBusiness size={15} className="text-indigo-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
              {(overview?.applications.savedTripsTotal ?? 0) + (overview?.applications.paymentOrdersTotal ?? 0)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {overview?.applications.savedTripsTotal ?? 0} trips • {overview?.applications.paymentOrdersTotal ?? 0} orders
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>REVENUE / PAID</span>
              <CreditCard size={15} className="text-amber-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
              ₹{(overview?.applications.revenueInr ?? 0).toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {overview?.applications.paidOrdersTotal ?? 0} paid • {overview?.applications.pendingOrdersTotal ?? 0} pending
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-red-700">
              <span>SOS COUNTER</span>
              <ShieldAlert size={15} className="text-red-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-red-900">
              {overview?.safety.sosTotal ?? 0}
            </p>
            <p className="mt-1 text-[11px] font-medium text-red-700">
              {overview?.safety.sosActive ?? 0} active SOS • {overview?.safety.trackingActive ?? 0} tracking
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>INCIDENTS &amp; ALERTS</span>
              <AlertTriangle size={15} className="text-orange-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
              {(overview?.safety.incidentsTotal ?? 0) + (overview?.safety.routeAlertsTotal ?? 0)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {overview?.safety.trustedContactsTotal ?? 0} contacts • {overview?.safety.checkInsTotal ?? 0} check-ins
            </p>
          </div>
        </section>

        {/* Visual Analytics & Graphs */}
        <section aria-label="Telemetry Charts" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">7-Day Platform Activity Trend</h2>
                <p className="text-[11px] text-slate-500">Daily visits, customer registrations, booking applications, and safety triggers</p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setChartMode("trend")}
                  className={`rounded-md px-2 py-1 ${chartMode === "trend" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                >
                  Area
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode("bars")}
                  className={`rounded-md px-2 py-1 ${chartMode === "bars" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                >
                  Bars
                </button>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === "trend" ? (
                  <AreaChart data={overview?.chartSeries || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area type="monotone" dataKey="visits" name="Visits" stroke="#2563eb" fill="#2563eb" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="customers" name="Signups" stroke="#059669" fill="#059669" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="applications" name="Applications" stroke="#d97706" fill="#d97706" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="safetyEvents" name="Safety" stroke="#dc2626" fill="#dc2626" fillOpacity={0.2} />
                  </AreaChart>
                ) : (
                  <BarChart data={overview?.chartSeries || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="visits" name="Visits" fill="#2563eb" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="customers" name="Signups" fill="#059669" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="applications" name="Applications" fill="#d97706" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="safetyEvents" name="Safety" fill="#dc2626" radius={[3, 3, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-3">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-slate-900">Safety Counter Breakdown</h2>
              <p className="text-[11px] text-slate-500">Live SOS, tracking, incidents &amp; contacts</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={safetyBreakdownData} layout="vertical" margin={{ top: 4, right: 12, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="metric" type="category" width={78} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Records" radius={[0, 4, 4, 0]}>
                    {safetyBreakdownData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-3">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-slate-900">Auth Mix &amp; Top Pages</h2>
              <p className="text-[11px] text-slate-500">Signup channel split + top visited routes</p>
            </div>
            <div className="h-36 w-full">
              {authMixData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={authMixData} dataKey="value" nameKey="name" innerRadius={28} outerRadius={48} paddingAngle={3}>
                      {authMixData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No registered customer accounts yet
                </div>
              )}
            </div>
            <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">
              {(overview?.visitors.byPath || []).slice(0, 4).map((p) => (
                <div key={p.path} className="flex items-center justify-between text-[11px]">
                  <span className="truncate font-mono text-slate-600">{p.path}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">{p.count}</span>
                </div>
              ))}
              {(!overview?.visitors.byPath || overview.visitors.byPath.length === 0) && (
                <p className="text-[11px] text-slate-400">Visit paths appear automatically as users browse.</p>
              )}
            </div>
          </div>
        </section>

        {/* Detailed Records Tabs */}
        <section id="admin-records-section" className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["customers", `Customer Records (${overview?.customers.total ?? 0})`],
                  ["applications", `Trips & Payment Orders (${(overview?.applications.savedTripsTotal ?? 0) + (overview?.applications.paymentOrdersTotal ?? 0)})`],
                  ["safety", `Safety Alerts & Incidents (${(overview?.safety.sosTotal ?? 0) + (overview?.safety.incidentsTotal ?? 0)})`],
                  ["visitors", `Recent Visitor Log (${overview?.visitors.recentVisits.length ?? 0})`],
                  ["security", `Security & Office (${overview?.officeStaff?.length ?? 1})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === key
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "customers" && (
              <div className="relative w-full sm:w-64">
                <Search size={14} className="pointer-events-none absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter name, email or phone..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          <div className="overflow-x-auto p-4">
            {activeTab === "customers" && (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Phone / WhatsApp</th>
                    <th className="py-2 pr-3">Family Alternate</th>
                    <th className="py-2 pr-3">Auth Provider</th>
                    <th className="py-2">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-semibold text-slate-900">{c.name}</td>
                      <td className="py-2 pr-3 text-slate-700">{c.email}</td>
                      <td className="py-2 pr-3 font-mono text-slate-700">{c.phone}</td>
                      <td className="py-2 pr-3 font-mono text-slate-700">{c.emergencyPhone || "—"}</td>
                      <td className="py-2 pr-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {c.provider}
                        </span>
                      </td>
                      <td className="py-2 text-slate-500">{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No matching customer records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "applications" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Saved Trip Plans</h3>
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-1.5 pr-2">Trip ID</th>
                        <th className="py-1.5 pr-2">Destination</th>
                        <th className="py-1.5">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(overview?.applications.recentTrips || []).map((t) => (
                        <tr key={t.id}>
                          <td className="py-1.5 pr-2 font-mono text-slate-700">{t.id}</td>
                          <td className="py-1.5 pr-2 font-medium text-slate-900">{t.destination}</td>
                          <td className="py-1.5 text-slate-500">{formatDate(t.updatedAt)}</td>
                        </tr>
                      ))}
                      {(!overview?.applications.recentTrips || overview.applications.recentTrips.length === 0) && (
                        <tr><td colSpan={3} className="py-4 text-center text-slate-400">No trip plans saved yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Payment &amp; Booking Orders</h3>
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-1.5 pr-2">Order ID</th>
                        <th className="py-1.5 pr-2">Amount</th>
                        <th className="py-1.5 pr-2">Status</th>
                        <th className="py-1.5">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(overview?.applications.recentOrders || []).map((o) => (
                        <tr key={o.orderId}>
                          <td className="py-1.5 pr-2 font-mono text-slate-700">{o.orderId}</td>
                          <td className="py-1.5 pr-2 font-semibold text-slate-900">₹{o.amountInr}</td>
                          <td className="py-1.5 pr-2">
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${o.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                              {o.status}
                            </span>
                          </td>
                          <td className="py-1.5 text-slate-500">{formatDate(o.createdAt)}</td>
                        </tr>
                      ))}
                      {(!overview?.applications.recentOrders || overview.applications.recentOrders.length === 0) && (
                        <tr><td colSpan={4} className="py-4 text-center text-slate-400">No booking payment orders yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "safety" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-700">
                    <Activity size={13} /> Recent SOS Events
                  </h3>
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-1.5 pr-2">Trigger</th>
                        <th className="py-1.5 pr-2">Location</th>
                        <th className="py-1.5 pr-2">Status</th>
                        <th className="py-1.5">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(overview?.safety.recentSos || []).map((s, idx) => (
                        <tr key={`${s.id}-${idx}`}>
                          <td className="py-1.5 pr-2 font-semibold text-slate-900">{s.trigger}</td>
                          <td className="py-1.5 pr-2 text-slate-700">{s.location}</td>
                          <td className="py-1.5 pr-2">
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">{s.status}</span>
                          </td>
                          <td className="py-1.5 text-slate-500">{formatDate(s.createdAt)}</td>
                        </tr>
                      ))}
                      {(!overview?.safety.recentSos || overview.safety.recentSos.length === 0) && (
                        <tr><td colSpan={4} className="py-4 text-center text-slate-400">No SOS alerts triggered.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Recent Incident Reports</h3>
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-1.5 pr-2">Category</th>
                        <th className="py-1.5 pr-2">Area</th>
                        <th className="py-1.5 pr-2">Severity</th>
                        <th className="py-1.5">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(overview?.safety.recentIncidents || []).map((inc, idx) => (
                        <tr key={`${inc.id}-${idx}`}>
                          <td className="py-1.5 pr-2 font-semibold text-slate-900">{inc.category}</td>
                          <td className="py-1.5 pr-2 text-slate-700">{inc.location}</td>
                          <td className="py-1.5 pr-2">{inc.severity}</td>
                          <td className="py-1.5 text-slate-500">{formatDate(inc.createdAt)}</td>
                        </tr>
                      ))}
                      {(!overview?.safety.recentIncidents || overview.safety.recentIncidents.length === 0) && (
                        <tr><td colSpan={4} className="py-4 text-center text-slate-400">No incident reports logged.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "visitors" && (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-3">Page Path</th>
                    <th className="py-2 pr-3">Visitor ID</th>
                    <th className="py-2">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(overview?.visitors.recentVisits || []).map((v, idx) => (
                    <tr key={`${v.visitorId}-${idx}`}>
                      <td className="py-1.5 pr-3 font-mono font-medium text-slate-800">{v.path}</td>
                      <td className="py-1.5 pr-3 font-mono text-slate-500">{v.visitorId}</td>
                      <td className="py-1.5 text-slate-500">{formatDate(v.createdAt)}</td>
                    </tr>
                  ))}
                  {(!overview?.visitors.recentVisits || overview.visitors.recentVisits.length === 0) && (
                    <tr><td colSpan={3} className="py-4 text-center text-slate-400">No visits recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "security" && (
              <div className="space-y-5">
                {securityMsg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    {securityMsg}
                  </div>
                )}
                {securityErr && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                    {securityErr}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <form onSubmit={handleChangePassword} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">Change My Owner / Office Password</h3>
                    <p className="text-[11px] text-slate-500">Enter your previous password first so nobody else can alter access without verification.</p>
                    <input
                      type="password"
                      required
                      value={pwForm.currentPassword}
                      onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      placeholder="Previous (Current) password"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                      placeholder="New strong password (min 8 chars)"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      placeholder="Confirm new password"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                    <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                      Update Password
                    </button>
                  </form>

                  <form onSubmit={handleAddStaff} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">Create Office Team Member Access</h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={staffForm.name}
                        onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Office Member Name"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                      />
                      <select
                        value={staffForm.role}
                        onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                      >
                        <option value="office_ops">Office Operations</option>
                        <option value="safety_desk">Safety Monitoring Desk</option>
                      </select>
                    </div>
                    <input
                      type="email"
                      required
                      value={staffForm.email}
                      onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="staff@safara.app"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={staffForm.password}
                      onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Assign custom office password (min 8 chars)"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={adminUser.role !== "owner"}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Add Office Login
                    </button>
                  </form>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Authorized Office &amp; Owner Accounts</h3>
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-1.5 pr-3">Name</th>
                        <th className="py-1.5 pr-3">Office Email</th>
                        <th className="py-1.5 pr-3">Role</th>
                        <th className="py-1.5 pr-3">Added</th>
                        <th className="py-1.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(overview?.officeStaff || []).map((member) => (
                        <tr key={member.email}>
                          <td className="py-1.5 pr-3 font-semibold text-slate-900">{member.name}</td>
                          <td className="py-1.5 pr-3 font-mono text-slate-700">{member.email}</td>
                          <td className="py-1.5 pr-3">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">{member.role}</span>
                          </td>
                          <td className="py-1.5 pr-3 text-slate-500">{formatDate(member.createdAt)}</td>
                          <td className="py-1.5">
                            {member.email !== adminUser.email && adminUser.role === "owner" ? (
                              <button
                                type="button"
                                onClick={() => void handleRemoveStaff(member.email)}
                                className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                              >
                                Revoke
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">Protected</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
