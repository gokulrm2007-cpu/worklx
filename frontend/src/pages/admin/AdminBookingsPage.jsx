import { useState, useEffect, useCallback } from 'react';
import { Search, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [tab, setTab] = useState('bookings');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, dRes] = await Promise.all([
        api.get(`/admin/bookings?q=${encodeURIComponent(q)}&status=${status}`),
        api.get('/admin/disputes'),
      ]);
      setBookings(bRes.data.bookings || []);
      setDisputes(dRes.data.disputes || []);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    load();
  }, [load]);

  const resolveDispute = async (id) => {
    const note = window.prompt('Resolution note:');
    if (note === null) return;
    try {
      await api.patch(`/admin/disputes/${id}/resolve`, { status: 'resolved', resolution_note: note });
      toast.success('Dispute resolved.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Bookings & Disputes" subtitle="Monitor all marketplace bookings and resolve disputes.">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button onClick={() => setTab('bookings')} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === 'bookings' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            Bookings ({bookings.length})
          </button>
          <button onClick={() => setTab('disputes')} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === 'disputes' ? 'bg-amber-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            Disputes ({disputes.length})
          </button>
        </div>

        {tab === 'bookings' && (
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Booking ID..." className="input-field !py-2 pl-9 text-xs" />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field !py-2 text-xs">
              <option value="all">All Status</option>
              {['Pending', 'Accepted', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'bookings' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Seeker</th>
                  <th className="px-4 py-3">Worker</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-blue-600">{b.booking_code}</td>
                    <td className="px-4 py-3 text-xs">{b.seeker?.full_name}</td>
                    <td className="px-4 py-3 text-xs">{b.workerUser?.full_name}</td>
                    <td className="px-4 py-3 text-xs">{b.service_title}</td>
                    <td className="px-4 py-3 text-xs font-bold">{formatINR(b.total_amount)}</td>
                    <td className="px-4 py-3"><span className={`badge ${STATUS_COLORS[b.status] || ''}`}>{b.status}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(b.booking_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {disputes.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">No disputes filed.</div>
          ) : (
            disputes.map((d) => (
              <div key={d.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="badge bg-amber-50 text-amber-800 uppercase">{d.status}</span>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">{d.reason}</h3>
                    <p className="text-xs text-slate-600">{d.description}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Booking: {d.booking?.booking_code} • Raised by {d.raisedByUser?.full_name}
                    </p>
                  </div>
                  {d.status !== 'resolved' && (
                    <button onClick={() => resolveDispute(d.id)} className="btn-primary !px-3 !py-1.5 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                    </button>
                  )}
                </div>
                {d.resolution_note && (
                  <p className="mt-3 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">Resolution: {d.resolution_note}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
