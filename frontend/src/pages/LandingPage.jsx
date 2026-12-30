import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  Clock,
  CreditCard,
  MessageSquare,
  MapPin,
  Star,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import WorkerCard from '../components/WorkerCard';
import { CategoryIcon } from '../utils/icons';
import api, { getErrorMessage } from '../services/api';
import { formatINR } from '../utils/format';

const FAQS = [
  {
    q: 'How does WORKLX verify skilled workers?',
    a: 'Every worker who registers starts in a Pending state. Our administrators review their profile, category, experience, and credentials before issuing a Verified Professional badge.',
  },
  {
    q: 'Can I chat with a worker before the job starts?',
    a: 'Yes! Once a booking is created, a private real-time chat room opens between you and your assigned worker so you can share details and arrival updates.',
  },
  {
    q: 'How are payments processed safely?',
    a: 'WORKLX uses Razorpay checkout (UPI, cards, net banking) with backend HMAC-SHA256 signature verification. During development, a clearly labelled TEST MODE simulates payments with zero real charges.',
  },
  {
    q: 'What if I need to cancel or raise a dispute?',
    a: 'You can cancel pending or accepted bookings directly from your booking detail page, or raise a dispute for our admin team to investigate and resolve.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Priya Menon',
    role: 'Homeowner, Bengaluru',
    quote: 'Booked a verified electrician in 2 minutes. Transparent hourly pricing, real-time tracking, and neat work on our MCB upgrade.',
    rating: 5,
  },
  {
    name: 'Vikramaditya Rao',
    role: 'Property Manager, Mumbai',
    quote: 'WORKLX cut our maintenance turnaround time in half. Having chat, receipts, and verified reviews in one dashboard is awesome.',
    rating: 5,
  },
  {
    name: 'Sneha Deshmukh',
    role: 'Interior Designer, Pune',
    quote: 'Finding reliable carpenters and painters on short notice used to be stressful. Now I only hire through WORKLX.',
    rating: 5,
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const [contact, setContact] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
    api.get('/workers?limit=6&sort=rating').then(({ data }) => setWorkers(data.workers || [])).catch(() => {});
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchCity.trim()) params.set('city', searchCity.trim());
    navigate(`/workers?${params.toString()}`);
  };

  const handleContact = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/contact', contact);
      toast.success(data.message);
      setContact({ name: '', email: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-violet-950 py-20 text-white lg:py-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.28),transparent_40%),radial-gradient(circle_at_80%_70%,rgba(124,58,237,0.32),transparent_45%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-blue-100 backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Admin-Verified Skilled Professionals
              </div>
              <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Hire Trusted{' '}
                <span className="bg-gradient-to-r from-blue-300 via-sky-200 to-violet-300 bg-clip-text text-transparent">
                  Skilled Workers
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Find reliable professionals for your everyday needs. Book skilled workers quickly,
                safely and easily with transparent pricing, real-time chat, live tracking, and
                verified reviews.
              </p>

              <form onSubmit={handleHeroSearch} className="mt-8 flex flex-col gap-2.5 rounded-2xl bg-white p-2.5 shadow-2xl sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Electrician, plumber, AC repair..."
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 sm:w-48">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <input
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    placeholder="City (e.g. Bengaluru)"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary shrink-0 !rounded-xl px-6">
                  Search
                </button>
              </form>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/workers" className="btn-primary px-6 py-3">
                  Find a Worker <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register/worker"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Become a Worker
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Service Categories', value: `${categories.length || 12}+`, sub: 'Ready to book' },
                    { label: 'Verified Pros', value: '100%', sub: 'Admin screened' },
                    { label: 'Live Chat & Map', value: 'Real-Time', sub: 'Socket.io powered' },
                    { label: 'Protected Pay', value: 'HMAC-256', sub: 'Backend verified' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
                      <p className="text-2xl font-extrabold text-white">{s.value}</p>
                      <p className="mt-1 text-xs font-semibold text-blue-200">{s.label}</p>
                      <p className="text-[11px] text-slate-400">{s.sub}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-500/15 p-3.5 ring-1 ring-emerald-400/30">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
                  <p className="text-xs text-emerald-100">
                    Separate secure portals for <strong>Seekers</strong>, <strong>Workers</strong>, and{' '}
                    <strong>Administrators</strong> with persistent MySQL storage.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Popular Services</p>
            <h2 className="mt-1.5 text-3xl font-extrabold text-slate-900">Everything your home & office needs</h2>
          </div>
          <Link to="/workers" className="text-sm font-semibold text-blue-600 hover:underline">
            Browse all professionals →
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link key={cat.id} to={`/workers?category=${cat.slug}`} className="card card-hover group flex flex-col items-start p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-violet-50 text-blue-600 transition group-hover:from-blue-600 group-hover:to-violet-600 group-hover:text-white">
                <CategoryIcon name={cat.icon} className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">{cat.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">{cat.description}</p>
              <div className="mt-3 flex w-full items-center justify-between text-xs font-semibold">
                <span className="text-blue-600">From {formatINR(cat.base_rate)}/hr</span>
                <span className="text-slate-400">{cat.workerCount || 0} pros</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">Top Rated</p>
              <h2 className="mt-1.5 text-3xl font-extrabold text-slate-900">Featured Verified Workers</h2>
            </div>
            <Link to="/workers" className="btn-secondary">
              View All Workers <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {workers.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map((w) => (
                <WorkerCard key={w.id} worker={w} />
              ))}
            </div>
          ) : (
            <div className="card mt-10 p-10 text-center">
              <p className="text-sm text-slate-600">No verified workers are currently listed. Register as a worker or seed demo accounts to preview.</p>
              <Link to="/register/worker" className="btn-primary mt-4">Become a Worker</Link>
            </div>
          )}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Simple Process</p>
          <h2 className="mt-1.5 text-3xl font-extrabold text-slate-900">How WORKLX Works</h2>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: '01', title: 'Search & Filter', desc: 'Filter verified pros by category, city, skills, hourly price, and ratings.' },
            { step: '02', title: 'Book a Slot', desc: 'Choose your service, date, time, and address with overlap protection.' },
            { step: '03', title: 'Chat & Track Live', desc: 'Message your worker in real time and track arrival on OpenStreetMap.' },
            { step: '04', title: 'Pay & Review', desc: 'Verify payment securely and rate completed jobs to guide others.' },
          ].map((item) => (
            <div key={item.step} className="card relative overflow-hidden p-6">
              <span className="text-4xl font-black text-blue-100">{item.step}</span>
              <h3 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="about" className="bg-gradient-to-br from-slate-900 to-blue-950 py-20 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-300">Why Choose WORKLX</p>
            <h2 className="mt-2 text-3xl font-extrabold">Built for trust, speed, and accountability</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              WORKLX bridges skilled independent professionals with customers who value reliability.
              Every booking, message, payment, and review is stored persistently in MySQL with strict
              role-based security and administrator oversight.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: ShieldCheck, title: 'Verified Pros Only', desc: 'Admin-approved professionals receive verified badges.' },
              { icon: Clock, title: 'Smart Scheduling', desc: 'Prevents overlapping bookings for unavailable slots.' },
              { icon: MessageSquare, title: 'Real-Time Chat', desc: 'Private participant-only Socket.io conversations.' },
              { icon: CreditCard, title: 'Verified Payments', desc: 'Backend HMAC signature validation & receipts.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <Icon className="h-6 w-6 text-blue-400" />
                <h3 className="mt-3 text-sm font-bold">{title}</h3>
                <p className="mt-1 text-xs text-slate-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-violet-600">Testimonials</p>
          <h2 className="mt-1.5 text-3xl font-extrabold text-slate-900">Loved by customers nationwide</h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="card p-6">
              <div className="flex gap-1">
                {Array.from({ length: t.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">“{t.quote}”</p>
              <div className="mt-5 border-t border-slate-100 pt-3">
                <p className="text-sm font-bold text-slate-900">{t.name}</p>
                <p className="text-xs text-slate-500">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="contact" className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">FAQ</p>
            <h2 className="mt-1.5 text-3xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
            <div className="mt-6 space-y-3">
              {FAQS.map((faq, idx) => (
                <div key={faq.q} className="rounded-2xl border border-slate-200 bg-slate-50/70">
                  <button onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)} className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900">
                    {faq.q}
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${openFaq === idx ? 'rotate-180 text-blue-600' : ''}`} />
                  </button>
                  {openFaq === idx && <div className="px-5 pb-4 text-sm text-slate-600">{faq.a}</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="card p-7">
            <h3 className="text-xl font-bold text-slate-900">Contact Us</h3>
            <p className="mt-1 text-sm text-slate-500">Questions about hiring, onboarding workers, or support? Send us a message.</p>
            <form onSubmit={handleContact} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} className="input-field" placeholder="Your name" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
                <input required type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="input-field" placeholder="you@example.com" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Message</label>
                <textarea required rows={4} value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} className="input-field" placeholder="Tell us how we can help..." />
              </div>
              <button type="submit" disabled={sending} className="btn-primary w-full">
                <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
