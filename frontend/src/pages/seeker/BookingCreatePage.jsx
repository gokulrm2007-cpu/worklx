import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, ShieldCheck, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import Navbar from '../../components/Navbar';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, getAvatarFallback } from '../../utils/format';

export default function BookingCreatePage() {
  const { workerId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    service_id: params.get('serviceId') || '',
    service_title: '',
    booking_date: tomorrow,
    start_time: '10:00',
    duration_hours: 2,
    service_address: user?.address || '',
    instructions: '',
  });

  useEffect(() => {
    api
      .get(`/workers/${workerId}`)
      .then(({ data }) => {
        const w = data.worker;
        setWorker(w);
        const preSvc = w.services?.find((s) => String(s.id) === params.get('serviceId'));
        if (preSvc) {
          setForm((p) => ({
            ...p,
            service_id: String(preSvc.id),
            service_title: preSvc.title,
          }));
        } else {
          setForm((p) => ({
            ...p,
            service_title: `${w.category?.name || 'Skilled'} Service`,
          }));
        }
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/workers');
      })
      .finally(() => setLoading(false));
  }, [workerId, navigate, params]);

  if (loading) return <div className="min-h-screen bg-slate-50"><Navbar /><LoadingSpinner fullScreen /></div>;
  if (!worker) return null;

  const selectedService = worker.services?.find((s) => String(s.id) === String(form.service_id));
  const duration = Number(form.duration_hours || 2);
  const subtotal = selectedService
    ? selectedService.pricing_type === 'fixed'
      ? Number(selectedService.price)
      : Number(selectedService.price) * duration
    : Number(worker.hourly_rate) * duration;
  const serviceFee = 49;
  const estimatedTotal = subtotal + serviceFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        worker_profile_id: worker.id,
        service_id: form.service_id ? Number(form.service_id) : null,
        service_title: selectedService ? selectedService.title : form.service_title,
        booking_date: form.booking_date,
        start_time: form.start_time,
        duration_hours: duration,
        service_address: form.service_address,
        latitude: worker.latitude ? Number(worker.latitude) + 0.015 : 12.9716,
        longitude: worker.longitude ? Number(worker.longitude) + 0.012 : 77.6412,
        instructions: form.instructions,
      });
      toast.success(`Booking ${data.booking.booking_code} created!`);
      navigate(`/payment/${data.booking.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link to={`/workers/${worker.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600">
          <ArrowLeft className="h-4 w-4" /> Back to Profile
        </Link>

        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Book {worker.user?.full_name}</h1>
        <p className="mt-1 text-sm text-slate-500">Review your service details and estimated charges before confirming.</p>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card space-y-5 p-6 lg:col-span-2">
            {/* Worker Mini Banner */}
            <div className="flex items-center gap-3.5 rounded-2xl bg-slate-50 p-3.5">
              <img
                src={worker.user?.avatar_url || getAvatarFallback(worker.user?.full_name)}
                alt={worker.user?.full_name}
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">{worker.user?.full_name}</p>
                <p className="text-xs text-blue-600">{worker.category?.name} • {worker.city}</p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Select Service</label>
              <select
                value={form.service_id}
                onChange={(e) => {
                  const svc = worker.services?.find((s) => String(s.id) === e.target.value);
                  setForm((p) => ({
                    ...p,
                    service_id: e.target.value,
                    service_title: svc ? svc.title : `${worker.category?.name} Service`,
                  }));
                }}
                className="input-field"
              >
                <option value="">General Hourly Rate ({formatINR(worker.hourly_rate)}/hr)</option>
                {(worker.services || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} — {formatINR(s.price)} ({s.pricing_type === 'fixed' ? 'Fixed' : 'Hourly'})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5" /> Booking Date *
                </label>
                <input
                  required
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={form.booking_date}
                  onChange={(e) => setForm((p) => ({ ...p, booking_date: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5" /> Start Time *
                </label>
                <input
                  required
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Duration (Hours)</label>
                <select
                  value={form.duration_hours}
                  onChange={(e) => setForm((p) => ({ ...p, duration_hours: Number(e.target.value) }))}
                  className="input-field"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((h) => (
                    <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <MapPin className="h-3.5 w-3.5" /> Complete Service Address *
              </label>
              <input
                required
                value={form.service_address}
                onChange={(e) => setForm((p) => ({ ...p, service_address: e.target.value }))}
                placeholder="Flat/House no, building, street, landmark, city"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Special Instructions (Optional)</label>
              <textarea
                rows={3}
                value={form.instructions}
                onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
                placeholder="Describe the issue, tools needed, gate entry code, etc."
                className="input-field"
              />
            </div>
          </div>

          {/* Summary Card */}
          <div className="card h-fit p-6">
            <h3 className="text-base font-bold text-slate-900">Price Breakdown</h3>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {selectedService?.pricing_type === 'fixed'
                    ? selectedService.title
                    : `Labor (${duration} hr)`}
                </span>
                <span className="font-semibold text-slate-900">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Service Fee</span>
                <span className="font-semibold text-slate-900">{formatINR(serviceFee)}</span>
              </div>
              <hr className="border-slate-100" />
              <div className="flex justify-between text-base font-extrabold text-slate-900">
                <span>Estimated Total</span>
                <span className="text-blue-600">{formatINR(estimatedTotal)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full py-3">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating Booking...' : 'Confirm Booking & Pay'}
            </button>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-[11px] text-emerald-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Final charges are always recalculated and verified securely on the backend server.</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
