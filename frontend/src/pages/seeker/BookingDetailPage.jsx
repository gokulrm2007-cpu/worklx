import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  CreditCard,
  MessageSquare,
  Navigation,
  Star,
  AlertTriangle,
  XCircle,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import RatingStars from '../../components/RatingStars';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS, getAvatarFallback } from '../../utils/format';

export default function BookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [dispute, setDispute] = useState({ reason: '', description: '' });

  const loadBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleCancel = async () => {
    const reason = window.prompt('Optional reason for cancellation:');
    if (reason === null) return;
    try {
      await api.patch(`/bookings/${id}/cancel`, { reason });
      toast.success('Booking cancelled.');
      loadBooking();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post('/reviews', { booking_id: booking.id, rating, comment });
      toast.success('Review submitted! Thank you.');
      loadBooking();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDispute = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/bookings/${id}/dispute`, dispute);
      toast.success('Dispute raised for admin review.');
      setShowDispute(false);
      setDispute({ reason: '', description: '' });
      loadBooking();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <DashboardLayout title="Booking Details"><LoadingSpinner /></DashboardLayout>;
  if (!booking) return <DashboardLayout title="Booking Not Found"><p className="text-sm text-slate-500">Booking could not be loaded.</p></DashboardLayout>;

  return (
    <DashboardLayout
      title={`Booking ${booking.booking_code}`}
      subtitle={booking.service_title}
      actions={
        <Link to="/seeker/bookings" className="btn-secondary !py-2 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>
      }
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Status Card */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`badge ${STATUS_COLORS[booking.status] || ''}`}>{booking.status}</span>
                <span className={`badge ${STATUS_COLORS[booking.payment_status] || ''}`}>
                  Payment: {booking.payment_status}
                </span>
              </div>
              <span className="text-xl font-extrabold text-slate-900">{formatINR(booking.total_amount)}</span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                <img
                  src={booking.workerUser?.avatar_url || getAvatarFallback(booking.workerUser?.full_name)}
                  alt=""
                  className="h-11 w-11 rounded-xl object-cover"
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Assigned Worker</p>
                  <p className="text-sm font-bold text-slate-900">{booking.workerUser?.full_name}</p>
                  <p className="text-xs text-slate-500">{booking.workerUser?.phone || booking.workerUser?.email}</p>
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-blue-600" /> {formatDate(booking.booking_date)} • {booking.start_time}–{booking.end_time}</p>
                <p className="flex items-start gap-1.5"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" /> {booking.service_address}</p>
              </div>
            </div>

            {booking.instructions && (
              <div className="mt-4 rounded-xl border border-slate-100 p-3.5 text-xs text-slate-600">
                <strong className="text-slate-800">Instructions:</strong> {booking.instructions}
              </div>
            )}

            {/* Quick Action Buttons */}
            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
              {booking.payment_status !== 'paid' && !['Cancelled', 'Rejected'].includes(booking.status) && (
                <Link to={`/payment/${booking.id}`} className="btn-primary !py-2 text-xs">
                  <CreditCard className="h-3.5 w-3.5" /> Pay Now
                </Link>
              )}
              {booking.conversation?.id && (
                <Link to={`/messages/${booking.conversation.id}`} className="btn-secondary !py-2 text-xs">
                  <MessageSquare className="h-3.5 w-3.5" /> Chat with Worker
                </Link>
              )}
              {['Accepted', 'Confirmed', 'In Progress'].includes(booking.status) && (
                <Link to={`/tracking/${booking.id}`} className="btn-secondary !py-2 text-xs text-violet-700">
                  <Navigation className="h-3.5 w-3.5" /> Live Tracking
                </Link>
              )}
              {['Pending', 'Accepted', 'Confirmed'].includes(booking.status) && (
                <button onClick={handleCancel} className="btn-secondary !py-2 text-xs text-rose-600 hover:bg-rose-50">
                  <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                </button>
              )}
              <button onClick={() => setShowDispute((v) => !v)} className="btn-secondary !py-2 text-xs text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" /> Raise Dispute
              </button>
            </div>
          </div>

          {/* Dispute Form */}
          {showDispute && (
            <form onSubmit={handleDispute} className="card space-y-3 border-amber-200 bg-amber-50/40 p-5">
              <h3 className="text-sm font-bold text-amber-900">Report an Issue / Dispute</h3>
              <input
                required
                value={dispute.reason}
                onChange={(e) => setDispute((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Reason (e.g. Incomplete work, late arrival)"
                className="input-field"
              />
              <textarea
                required
                rows={3}
                value={dispute.description}
                onChange={(e) => setDispute((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe what happened..."
                className="input-field"
              />
              <button type="submit" className="btn-primary !py-2 text-xs">Submit Dispute</button>
            </form>
          )}

          {/* Review Section */}
          {booking.status === 'Completed' && (
            <div className="card p-6">
              <h3 className="text-base font-bold text-slate-900">Rate Your Experience</h3>
              {booking.review ? (
                <div className="mt-3 rounded-xl bg-emerald-50/60 p-4">
                  <RatingStars rating={booking.review.rating} size="md" showValue />
                  <p className="mt-2 text-sm text-slate-700">{booking.review.comment}</p>
                </div>
              ) : (
                <form onSubmit={handleReview} className="mt-4 space-y-4">
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 transition hover:scale-110"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how the service went..."
                    className="input-field"
                  />
                  <button type="submit" disabled={submittingReview} className="btn-primary">
                    {submittingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                    Submit Review
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right Timeline & Charges */}
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-900">Charges Summary</h3>
            <div className="mt-3 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between"><span>Subtotal ({booking.duration_hours} hrs)</span><span className="font-semibold text-slate-900">{formatINR(booking.subtotal)}</span></div>
              <div className="flex justify-between"><span>Service Fee</span><span className="font-semibold text-slate-900">{formatINR(booking.service_fee)}</span></div>
              <hr className="border-slate-100" />
              <div className="flex justify-between text-sm font-extrabold text-slate-900"><span>Total</span><span>{formatINR(booking.total_amount)}</span></div>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-900">Status Timeline</h3>
            <div className="mt-4 space-y-3 border-l-2 border-blue-100 pl-4">
              {(booking.statusHistory || []).map((h) => (
                <div key={h.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-blue-600 ring-4 ring-white" />
                  <p className="text-xs font-bold text-slate-900">{h.to_status}</p>
                  <p className="text-[11px] text-slate-500">{h.note}</p>
                  <p className="text-[10px] text-slate-400">{formatDate(h.created_at)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
