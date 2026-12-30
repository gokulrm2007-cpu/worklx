import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, MessageSquare, CreditCard, Navigation, Eye } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS, getAvatarFallback } from '../../utils/format';

export default function SeekerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/bookings/my-bookings?status=${statusFilter}`)
      .then(({ data }) => setBookings(data.bookings || []))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <DashboardLayout
      title="My Bookings"
      subtitle="Track every service request, payment, and review."
      actions={
        <Link to="/workers" className="btn-primary !py-2 text-xs">
          + New Booking
        </Link>
      }
    >
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {['all', 'Pending', 'Accepted', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === st ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st === 'all' ? 'All' : st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading bookings..." />
      ) : bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-base font-bold text-slate-800">No bookings found</p>
          <p className="mt-1 text-sm text-slate-500">Book a skilled professional to get started.</p>
          <Link to="/workers" className="btn-primary mt-4">Find a Worker</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="card p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <img
                    src={b.workerUser?.avatar_url || getAvatarFallback(b.workerUser?.full_name)}
                    alt={b.workerUser?.full_name}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-blue-600">{b.booking_code}</span>
                      <span className={`badge ${STATUS_COLORS[b.status] || ''}`}>{b.status}</span>
                      <span className={`badge ${STATUS_COLORS[b.payment_status] || ''}`}>
                        Pay: {b.payment_status}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">{b.service_title}</h3>
                    <p className="text-xs text-slate-600">Worker: <strong>{b.workerUser?.full_name}</strong> ({b.category?.name})</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {formatDate(b.booking_date)} • {b.start_time}–{b.end_time}</span>
                      <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {b.service_address}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <span className="text-lg font-extrabold text-slate-900">{formatINR(b.total_amount)}</span>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/bookings/${b.id}`} className="btn-secondary !px-3 !py-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" /> Details
                    </Link>
                    {b.payment_status !== 'paid' && !['Cancelled', 'Rejected'].includes(b.status) && (
                      <Link to={`/payment/${b.id}`} className="btn-primary !px-3 !py-1.5 text-xs">
                        <CreditCard className="h-3.5 w-3.5" /> Pay Now
                      </Link>
                    )}
                    {['Accepted', 'Confirmed', 'In Progress'].includes(b.status) && (
                      <Link to={`/tracking/${b.id}`} className="btn-secondary !px-3 !py-1.5 text-xs text-violet-700">
                        <Navigation className="h-3.5 w-3.5" /> Track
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
