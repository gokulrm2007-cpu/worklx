import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, MapPin, Briefcase, CheckCircle2, Clock, CalendarCheck, MessageSquare, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import RatingStars from '../components/RatingStars';
import LoadingSpinner from '../components/LoadingSpinner';
import WorkerMap from '../components/WorkerMap';
import api, { getErrorMessage } from '../services/api';
import { formatINR, formatDate, getAvatarFallback } from '../utils/format';

export default function WorkerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/workers/${id}`).then(({ data }) => setWorker(data.worker)).catch((err) => {
      toast.error(getErrorMessage(err, 'Worker not found.'));
      navigate('/workers');
    }).finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <div className="min-h-screen bg-slate-50"><Navbar /><LoadingSpinner fullScreen /></div>;
  if (!worker) return null;

  const user = worker.user || {};
  const skills = Array.isArray(worker.skills) ? worker.skills : [];
  const services = worker.services || [];
  const reviews = worker.reviews || [];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/workers" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"><ArrowLeft className="h-4 w-4" /> Back to Workers</Link>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="card p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <img src={user.avatar_url || getAvatarFallback(user.full_name)} alt={user.full_name} className="h-24 w-24 rounded-2xl object-cover ring-4 ring-blue-50" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-extrabold text-slate-900">{user.full_name}</h1>
                    {worker.is_verified && <span className="badge bg-blue-50 text-blue-700 ring-1 ring-blue-200"><BadgeCheck className="h-3.5 w-3.5" /> Verified Pro</span>}
                    <span className={`badge ${worker.is_available ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600'}`}><Clock className="h-3 w-3" /> {worker.is_available ? 'Available' : 'Busy'}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-blue-600">{worker.category?.name}</p>
                  {worker.headline && <p className="mt-1.5 text-sm text-slate-600">{worker.headline}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <RatingStars rating={worker.avg_rating} size="md" showValue count={worker.total_reviews} />
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {worker.city}</span>
                    <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5 text-slate-400" /> {worker.experience_years} yrs exp</span>
                    <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> {worker.completed_jobs} jobs done</span>
                  </div>
                </div>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-sm font-bold text-slate-900">About Me</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{worker.bio || 'Dedicated skilled professional committed to reliable, timely service.'}</p>
              </div>
              {skills.length > 0 && (
                <div className="mt-5">
                  <h2 className="text-sm font-bold text-slate-900">Skills & Specialties</h2>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {skills.map((skill) => <span key={skill} className="rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-1 text-xs font-semibold text-blue-700">{skill}</span>)}
                  </div>
                </div>
              )}
            </div>

            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900">Services Offered</h2>
              {services.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Standard hourly rate of <strong>{formatINR(worker.hourly_rate)}/hr</strong> applies.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {services.map((svc) => (
                    <div key={svc.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{svc.title}</p>
                        {svc.description && <p className="text-xs text-slate-500">{svc.description}</p>}
                        <p className="mt-0.5 text-[11px] text-slate-400">Est. {svc.duration_minutes} mins • {svc.pricing_type === 'fixed' ? 'Fixed Price' : 'Hourly'}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-slate-900">{formatINR(svc.price)}</span>
                        <Link to={`/booking/${worker.id}?serviceId=${svc.id}`} className="btn-primary !px-3.5 !py-1.5 text-xs">Book</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Customer Reviews ({reviews.length})</h2>
                <RatingStars rating={worker.avg_rating} size="md" showValue />
              </div>
              {reviews.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">No reviews yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {reviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <img src={r.seeker?.avatar_url || getAvatarFallback(r.seeker?.full_name)} alt="" className="h-8 w-8 rounded-lg object-cover" />
                          <div>
                            <p className="text-xs font-bold text-slate-900">{r.seeker?.full_name}</p>
                            <p className="text-[11px] text-slate-400">{formatDate(r.created_at)}</p>
                          </div>
                        </div>
                        <RatingStars rating={r.rating} />
                      </div>
                      {r.comment && <p className="mt-2.5 text-sm text-slate-600">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="card sticky top-20 p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Starting Rate</p>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-slate-900">{formatINR(worker.hourly_rate)}</span>
                <span className="text-sm text-slate-500">/ hour</span>
              </div>
              <div className="mt-5 space-y-2.5">
                <Link to={`/booking/${worker.id}`} className="btn-primary w-full py-3"><CalendarCheck className="h-4 w-4" /> Book {user.full_name?.split(' ')[0]}</Link>
                <Link to="/messages" className="btn-secondary w-full py-2.5"><MessageSquare className="h-4 w-4" /> Messages (after booking)</Link>
              </div>
              {worker.latitude && worker.longitude && (
                <div className="mt-5">
                  <p className="mb-2 text-xs font-bold text-slate-700">Service Area</p>
                  <WorkerMap workers={[worker]} height="200px" zoom={12} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
