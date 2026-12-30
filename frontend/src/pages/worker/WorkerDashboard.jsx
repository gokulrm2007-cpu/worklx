import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  CalendarCheck,
  Clock,
  CheckCircle2,
  Star,
  ThumbsUp,
  BadgeCheck,
  AlertTriangle,
  Power,
} from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function WorkerDashboard() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, bRes] = await Promise.all([
        api.get('/workers/me/stats'),
        api.get('/bookings/my-bookings?limit=8'),
      ]);
      setStats(sRes.data.stats);
      setBookings(bRes.data.bookings || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleAvailability = async () => {
    setToggling(true);
    try {
      const { data } = await api.put('/workers/availability', { is_available: !stats?.isAvailable });
      setStats((prev) => ({ ...prev, isAvailable: data.is_available }));
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToggling(false);
    }
  };

  const updateStatus = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking marked as ${status}.`);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <DashboardLayout title="Worker Dashboard"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout
      title="Worker Dashboard"
      subtitle="Manage incoming job requests, availability, and earnings."
      actions={
        <button
          disabled={toggling}
          onClick={toggleAvailability}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            stats?.isAvailable
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
        >
          <Power className="h-3.5 w-3.5" />
          {stats?.isAvailable ? 'Available' : 'Unavailable'}
        </button>
      }
    >
      <div className="space-y-6">
        {/* Verification Status Banner */}
        {stats?.approvalStatus === 'pending' && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">Profile Pending Admin Verification</p>
              <p className="text-xs text-amber-800">
                Your profile will appear publicly as a Verified Professional once an administrator approves your credentials. Complete your bio and services meanwhile.
              </p>
            </div>
          </div>
        )}

        {stats?.isVerified && (
          <div className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-blue-800">
            <BadgeCheck className="h-4 w-4 text-blue-600" /> Verified WORKLX Professional — Visible to customers
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: 'Total Earnings', value: formatINR(stats?.totalEarnings || 0), icon: Wallet, color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Total Bookings', value: stats?.totalBookings || 0, icon: CalendarCheck, color: 'bg-blue-50 text-blue-600' },
            { label: 'Pending Requests', value: stats?.pendingRequests || 0, icon: Clock, color: 'bg-amber-50 text-amber-600' },
            { label: 'Accepted / Active', value: stats?.acceptedBookings || 0, icon: ThumbsUp, color: 'bg-indigo-50 text-indigo-600' },
            { label: 'Completed Jobs', value: stats?.completedJobs || 0, icon: CheckCircle2, color: 'bg-violet-50 text-violet-600' },
            { label: 'Average Rating', value: stats?.avgRating > 0 ? `${stats.avgRating.toFixed(1)} ★` : 'New', icon: Star, color: 'bg-yellow-50 text-yellow-600' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card flex items-center gap-4 p-5">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{value}</p>
                <p className="text-xs font-medium text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Incoming & Recent Bookings */}
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Incoming & Recent Bookings</h2>
            <Link to="/worker/bookings" className="text-xs font-semibold text-blue-600 hover:underline">
              Manage all bookings →
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No booking requests yet.</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-blue-600">{b.booking_code}</span>
                      <span className={`badge ${STATUS_COLORS[b.status] || ''}`}>{b.status}</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900">{b.service_title}</p>
                    <p className="text-xs text-slate-500">
                      Customer: <strong>{b.seeker?.full_name}</strong> • {formatDate(b.booking_date)} at {b.start_time}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 text-sm font-extrabold text-slate-900">{formatINR(b.subtotal)}</span>
                    {b.status === 'Pending' && (
                      <>
                        <button onClick={() => updateStatus(b.id, 'Accepted')} className="btn-primary !px-3 !py-1.5 text-xs">
                          Accept
                        </button>
                        <button onClick={() => updateStatus(b.id, 'Rejected')} className="btn-secondary !px-3 !py-1.5 text-xs text-rose-600">
                          Reject
                        </button>
                      </>
                    )}
                    {['Accepted', 'Confirmed'].includes(b.status) && (
                      <button onClick={() => updateStatus(b.id, 'In Progress')} className="btn-primary !px-3 !py-1.5 text-xs">
                        Start Job
                      </button>
                    )}
                    {b.status === 'In Progress' && (
                      <button onClick={() => updateStatus(b.id, 'Completed')} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                        Complete Job
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
