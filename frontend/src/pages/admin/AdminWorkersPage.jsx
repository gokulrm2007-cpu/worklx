import { useState, useEffect, useCallback } from 'react';
import { BadgeCheck, XCircle, Ban } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import RatingStars from '../../components/RatingStars';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, STATUS_COLORS, getAvatarFallback } from '../../utils/format';

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/admin/workers?status=${status}`).then(({ data }) => setWorkers(data.workers || [])).finally(() => setLoading(false));
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, action) => {
    const notes = action === 'reject' ? window.prompt('Reason for rejection:') : '';
    if (action === 'reject' && notes === null) return;
    try {
      await api.patch(`/admin/workers/${id}/${action}`, { notes });
      toast.success(`Worker ${action}d successfully.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Worker Management" subtitle="Verify credentials, approve, reject, or suspend workers.">
      <div className="mb-4 flex gap-2">
        {['all', 'pending', 'approved', 'rejected', 'suspended'].map((st) => (
          <button
            key={st}
            onClick={() => setStatus(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
              status === st ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {workers.map((w) => (
            <div key={w.id} className="card p-5">
              <div className="flex items-start gap-3.5">
                <img src={w.user?.avatar_url || getAvatarFallback(w.user?.full_name)} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{w.user?.full_name}</h3>
                    <span className={`badge capitalize ${STATUS_COLORS[w.approval_status] || ''}`}>{w.approval_status}</span>
                  </div>
                  <p className="text-xs text-blue-600">{w.category?.name} • {w.city}</p>
                  <p className="text-xs text-slate-500">{w.user?.email} • {w.experience_years} yrs • {formatINR(w.hourly_rate)}/hr</p>
                  <div className="mt-1"><RatingStars rating={w.avg_rating} showValue count={w.total_reviews} /></div>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-xs text-slate-600">{w.bio}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {w.approval_status !== 'approved' && (
                  <button onClick={() => act(w.id, 'approve')} className="btn-primary !px-3 !py-1.5 text-xs">
                    <BadgeCheck className="h-3.5 w-3.5" /> Approve & Verify
                  </button>
                )}
                {w.approval_status !== 'rejected' && (
                  <button onClick={() => act(w.id, 'reject')} className="btn-secondary !px-3 !py-1.5 text-xs text-rose-600">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                )}
                {w.approval_status !== 'suspended' && (
                  <button onClick={() => act(w.id, 'suspend')} className="btn-secondary !px-3 !py-1.5 text-xs text-amber-700">
                    <Ban className="h-3.5 w-3.5" /> Suspend
                  </button>
                )}
              </div>
            </div>
          ))}
          {workers.length === 0 && <div className="card col-span-full p-10 text-center text-sm text-slate-500">No workers found.</div>}
        </div>
      )}
    </DashboardLayout>
  );
}
