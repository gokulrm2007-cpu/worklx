import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  CalendarCheck,
  Clock,
  CheckCircle2,
  MapPin,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import WorkerCard from '../../components/WorkerCard';
import WorkerMap from '../../components/WorkerMap';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function SeekerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [workers, setWorkers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/workers?limit=6&available=true'),
      api.get('/categories'),
      api.get('/bookings/my-bookings?limit=5'),
    ])
      .then(([wRes, cRes, bRes]) => {
        setWorkers(wRes.data.workers || []);
        setCategories(cRes.data.categories || []);
        setBookings(bRes.data.bookings || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/workers?q=${encodeURIComponent(search.trim())}`);
  };

  const activeBookings = bookings.filter((b) =>
    ['Pending', 'Accepted', 'Confirmed', 'In Progress'].includes(b.status)
  ).length;
  const completedBookings = bookings.filter((b) => b.status === 'Completed').length;

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.full_name?.split(' ')[0] || 'Customer'}!`}
      subtitle="Hire verified skilled workers near you."
      actions={
        <Link to="/workers" className="btn-primary !py-2 text-xs">
          <Search className="h-3.5 w-3.5" /> Find Workers
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner text="Loading your dashboard..." />
      ) : (
        <div className="space-y-6">
          {/* Quick Search Hero */}
          <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-violet-600 p-6 text-white shadow-glow sm:p-8">
            <h2 className="text-xl font-extrabold sm:text-2xl">Need a skilled pro today?</h2>
            <p className="mt-1 text-sm text-blue-100">
              Search by service category, skill, or city to book instantly.
            </p>
            <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Electrician, AC repair, plumbing, cleaning..."
                  className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800">
                Search Pros
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {categories.slice(0, 7).map((c) => (
                <Link
                  key={c.id}
                  to={`/workers?category=${c.slug}`}
                  className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Total Bookings', value: bookings.length, icon: CalendarCheck, color: 'text-blue-600 bg-blue-50' },
              { label: 'Active Bookings', value: activeBookings, icon: Clock, color: 'text-amber-600 bg-amber-50' },
              { label: 'Completed Jobs', value: completedBookings, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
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

          {/* Recent Bookings + Interactive Map */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Recent Bookings</h3>
                <Link to="/seeker/bookings" className="text-xs font-semibold text-blue-600 hover:underline">
                  View all →
                </Link>
              </div>
              {bookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <p className="text-sm font-medium text-slate-600">No bookings yet</p>
                  <Link to="/workers" className="btn-primary mt-3 !py-2 text-xs">
                    Book Your First Worker
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 4).map((b) => (
                    <Link
                      key={b.id}
                      to={`/bookings/${b.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/30"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{b.service_title}</p>
                        <p className="text-xs text-slate-500">
                          {b.workerUser?.full_name} • {formatDate(b.booking_date)} at {b.start_time}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className={`badge ${STATUS_COLORS[b.status] || ''}`}>{b.status}</span>
                        <p className="mt-1 text-xs font-bold text-slate-800">{formatINR(b.total_amount)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-blue-600" /> Nearby Professionals
                </h3>
                <Link to="/workers" className="text-xs font-semibold text-blue-600 hover:underline">
                  Expand map →
                </Link>
              </div>
              <WorkerMap workers={workers} height="260px" />
            </div>
          </div>

          {/* Recommended Workers */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Recommended Available Workers</h3>
              <Link to="/workers" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                Browse all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map((w) => (
                <WorkerCard key={w.id} worker={w} />
              ))}
            </div>
          </div>

          {/* Quick Action Strip */}
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Need to coordinate with a worker?</p>
                <p className="text-xs text-slate-500">Open real-time chat or track arrival progress.</p>
              </div>
            </div>
            <Link to="/messages" className="btn-secondary !py-2 text-xs">Open Messages</Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
