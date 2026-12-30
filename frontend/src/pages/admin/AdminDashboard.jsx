import { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  Clock,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  CreditCard,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../services/api';
import { formatINR } from '../../utils/format';

const PIE_COLORS = ['#2563eb', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#64748b'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then(({ data: res }) => setData(res)).finally(() => setLoading(false));
  }, []);

  if (loading) return <DashboardLayout title="Admin Analytics"><LoadingSpinner /></DashboardLayout>;
  if (!data) return <DashboardLayout title="Admin Analytics"><p className="text-sm text-slate-500">Unable to load metrics.</p></DashboardLayout>;

  const { stats, charts } = data;

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, sub: `${stats.totalSeekers} seekers • ${stats.totalWorkers} workers`, icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'Verified Workers', value: stats.verifiedWorkers, sub: `${stats.pendingWorkers} pending approval`, icon: UserCheck, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Bookings', value: stats.totalBookings, sub: `${stats.completedBookings} completed • ${stats.cancelledBookings} cancelled`, icon: CalendarCheck, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Gross Booking Volume', value: formatINR(stats.grossBookingVolume), sub: `${stats.totalTransactions} transactions`, icon: CreditCard, color: 'bg-violet-50 text-violet-600' },
    { label: 'Platform Revenue', value: formatINR(stats.platformRevenue), sub: 'Service fees + commission', icon: TrendingUp, color: 'bg-cyan-50 text-cyan-700' },
    { label: 'Pending Approvals', value: stats.pendingWorkers, sub: `${stats.openDisputes} open disputes`, icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Completed Bookings', value: stats.completedBookings, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Cancelled Bookings', value: stats.cancelledBookings, icon: XCircle, color: 'bg-rose-50 text-rose-600' },
  ];

  return (
    <DashboardLayout title="Admin Analytics" subtitle="Real-time WORKLX marketplace KPIs from MySQL.">
      <div className="space-y-6">
        {stats.pendingWorkers > 0 && (
          <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {stats.pendingWorkers} worker profile(s) are awaiting credential verification in the Workers module.
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(({ label, value, sub, icon: Icon, color }) => (
            <div key={label} className="card flex items-start gap-3.5 p-5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold text-slate-900">{value}</p>
                <p className="text-xs font-semibold text-slate-700">{label}</p>
                {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900">Monthly Revenue & GBV</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend />
                  <Area type="monotone" dataKey="gbv" name="GBV" stroke="#2563eb" fill="#dbeafe" />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#7c3aed" fill="#ede9fe" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900">Booking Statistics by Status</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.bookingStatusCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900">User Growth</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="seekers" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="workers" stroke="#7c3aed" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900">Worker Category Distribution</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts.categoryDistribution} dataKey="workers" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                    {charts.categoryDistribution.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="mb-4 text-base font-bold text-slate-900">Payment Statistics</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.paymentStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
