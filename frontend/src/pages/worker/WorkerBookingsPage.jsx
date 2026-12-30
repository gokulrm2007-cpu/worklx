import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, MessageSquare, Navigation, CheckCircle2, Play, X } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function WorkerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(() => {
    setLoading(true);
    api
      .get(`/bookings/my-bookings?status=${statusFilter}`)
      .then(({ data }) => setBookings(data.bookings || []))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const changeStatus = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Job updated to ${status}`);
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="My Job Bookings" subtitle="Accept requests, start jobs, share location, and mark complete.">
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {['all', 'Pending', 'Accepted', 'Confirmed', 'In Progress', 'Completed', 'Rejected', 'Cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              statusFilter === st ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {st === 'all' ? 'All' : st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : bookings.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No bookings match this filter.</div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="card p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600">{b.booking_code}</span>
                    <span className={`badge ${STATUS_COLORS[b.status] || ''}`}>{b.status}</span>
                    <span className={`badge ${STATUS_COLORS[b.payment_status] || ''}`}>Payment: {b.payment_status}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{b.service_title}</h3>
                  <p className="text-xs text-slate-600">
                    Customer: <strong>{b.seeker?.full_name}</strong> ({b.seeker?.phone || b.seeker?.email})
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {formatDate(b.booking_date)} • {b.start_time}–{b.end_time}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {b.service_address}</span>
                  </div>
                  {b.instructions && <p className="text-xs text-slate-500">Note: {b.instructions}</p>}
                </div>

                <div className="flex flex-col items-start gap-2 lg:items-end">
                  <p className="text-lg font-extrabold text-slate-900">{formatINR(b.subtotal)} <span className="text-xs font-normal text-slate-400">subtotal</span></p>
                  <div className="flex flex-wrap gap-2">
                    {b.status === 'Pending' && (
                      <>
                        <button onClick={() => changeStatus(b.id, 'Accepted')} className="btn-primary !px-3.5 !py-1.5 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                        </button>
                        <button onClick={() => changeStatus(b.id, 'Rejected')} className="btn-secondary !px-3.5 !py-1.5 text-xs text-rose-600">
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {['Accepted', 'Confirmed'].includes(b.status) && (
                      <button onClick={() => changeStatus(b.id, 'In Progress')} className="btn-primary !px-3.5 !py-1.5 text-xs">
                        <Play className="h-3.5 w-3.5" /> Start Job
                      </button>
                    )}
                    {b.status === 'In Progress' && (
                      <button onClick={() => changeStatus(b.id, 'Completed')} className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 inline mr-1" /> Mark Completed
                      </button>
                    )}
                    {['Accepted', 'Confirmed', 'In Progress'].includes(b.status) && (
                      <Link to={`/tracking/${b.id}`} className="btn-secondary !px-3 !py-1.5 text-xs text-violet-700">
                        <Navigation className="h-3.5 w-3.5" /> Share Location
                      </Link>
                    )}
                    {b.conversation?.id && (
                      <Link to={`/messages/${b.conversation.id}`} className="btn-secondary !px-3 !py-1.5 text-xs">
                        <MessageSquare className="h-3.5 w-3.5" /> Chat
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
