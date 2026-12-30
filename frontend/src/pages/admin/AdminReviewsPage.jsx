import { useState, useEffect, useCallback } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import RatingStars from '../../components/RatingStars';
import api, { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/format';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/admin/reviews').then(({ data }) => setReviews(data.reviews || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleHide = async (r) => {
    try {
      await api.patch(`/admin/reviews/${r.id}`, { is_hidden: !r.is_hidden });
      toast.success(r.is_hidden ? 'Review restored.' : 'Review hidden.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Permanently remove this review?')) return;
    try {
      await api.delete(`/admin/reviews/${id}`);
      toast.success('Review deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Review Moderation" subtitle="Hide or remove inappropriate reviews and maintain quality.">
      {loading ? (
        <LoadingSpinner />
      ) : reviews.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">No reviews submitted yet.</div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className={`card p-5 ${r.is_hidden ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <RatingStars rating={r.rating} showValue />
                    {r.is_hidden && <span className="badge bg-slate-200 text-slate-700">Hidden</span>}
                  </div>
                  <p className="mt-2 text-sm text-slate-800">{r.comment || 'No comment text.'}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    By <strong>{r.seeker?.full_name}</strong> for <strong>{r.workerUser?.full_name}</strong> ({r.booking?.booking_code}) • {formatDate(r.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => toggleHide(r)} className="btn-secondary !px-3 !py-1.5 text-xs">
                    {r.is_hidden ? <><Eye className="h-3.5 w-3.5" /> Restore</> : <><EyeOff className="h-3.5 w-3.5" /> Hide</>}
                  </button>
                  <button onClick={() => remove(r.id)} className="btn-secondary !px-3 !py-1.5 text-xs text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
