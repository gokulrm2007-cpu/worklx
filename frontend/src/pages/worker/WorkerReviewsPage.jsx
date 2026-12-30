import { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import RatingStars from '../../components/RatingStars';
import api from '../../services/api';
import { formatDate, getAvatarFallback } from '../../utils/format';

export default function WorkerReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/reviews/my-reviews').then(({ data }) => setReviews(data.reviews || [])).finally(() => setLoading(false));
  }, []);

  const avg = reviews.length > 0 ? reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length : 0;

  return (
    <DashboardLayout title="Customer Reviews" subtitle="Feedback from completed jobs.">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="card flex items-center gap-6 p-6">
            <div className="text-center">
              <p className="text-4xl font-extrabold text-slate-900">{avg > 0 ? avg.toFixed(1) : '—'}</p>
              <RatingStars rating={avg} size="md" />
              <p className="mt-1 text-xs text-slate-500">{reviews.length} review{reviews.length === 1 ? '' : 's'}</p>
            </div>
          </div>

          <div className="space-y-4">
            {reviews.length === 0 ? (
              <div className="card p-10 text-center text-sm text-slate-500">No reviews received yet.</div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img src={r.seeker?.avatar_url || getAvatarFallback(r.seeker?.full_name)} alt="" className="h-10 w-10 rounded-xl object-cover" />
                      <div>
                        <p className="text-sm font-bold text-slate-900">{r.seeker?.full_name}</p>
                        <p className="text-xs text-slate-500">{r.booking?.service_title} • {formatDate(r.created_at)}</p>
                      </div>
                    </div>
                    <RatingStars rating={r.rating} showValue />
                  </div>
                  {r.comment && <p className="mt-3 text-sm text-slate-700">{r.comment}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
