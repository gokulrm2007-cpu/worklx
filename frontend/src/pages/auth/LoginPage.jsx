import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  User,
  Wrench,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Info,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Compass,
  ShieldCheck,
  MessageSquare,
  MapPin,
} from 'lucide-react';
import { toast } from 'sonner';
import BrandLogo from '../../components/BrandLogo';
import { useAuth, getRoleDashboardPath } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

const TABS = [
  {
    key: 'seeker',
    title: 'Login as Seeker',
    short: 'Seeker',
    subtitle: 'Find & book trusted skilled professionals',
    icon: User,
    accent: 'from-blue-600 via-indigo-600 to-cyan-500',
    glow: 'from-blue-600/35 to-cyan-500/25',
    bgClass: 'from-slate-950 via-blue-950 to-indigo-950',
    ringActive: 'border-cyan-400/70 bg-white/95 shadow-glow ring-2 ring-blue-500/25',
    registerLink: '/register/seeker',
    registerLabel: 'Create a Seeker account',
    demoEmail: 'seeker@worklx.test',
  },
  {
    key: 'worker',
    title: 'Login as Worker',
    short: 'Worker',
    subtitle: 'Manage jobs, earnings & customer chats',
    icon: Wrench,
    accent: 'from-violet-600 via-purple-600 to-blue-600',
    glow: 'from-violet-600/35 to-fuchsia-500/25',
    bgClass: 'from-slate-950 via-violet-950 to-blue-950',
    ringActive: 'border-violet-400/70 bg-white/95 shadow-glow ring-2 ring-violet-500/25',
    registerLink: '/register/worker',
    registerLabel: 'Register as a Skilled Worker',
    demoEmail: 'worker@worklx.test',
  },
  {
    key: 'admin',
    title: 'Login as Admin',
    short: 'Admin',
    subtitle: 'Authorized platform administrators only',
    icon: Shield,
    accent: 'from-slate-800 via-indigo-800 to-emerald-700',
    glow: 'from-emerald-500/25 to-indigo-600/30',
    bgClass: 'from-slate-950 via-slate-900 to-emerald-950',
    ringActive: 'border-emerald-400/70 bg-white/95 shadow-glow ring-2 ring-emerald-500/25',
    registerLink: null, // Never allow public admin registration
    registerLabel: null,
    demoEmail: 'admin@worklx.test',
  },
];

const HIGHLIGHTS = [
  { icon: ShieldCheck, title: 'Admin-Verified Pros', desc: 'Every professional is screened before receiving a verified badge.' },
  { icon: MessageSquare, title: 'Real-Time Socket.io Chat', desc: 'Private booking rooms with typing indicators & read receipts.' },
  { icon: MapPin, title: 'Live Map Tracking', desc: 'Interactive OpenStreetMap discovery and arrival tracking.' },
];

export default function LoginPage({ initialRole = 'seeker' }) {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [transitionTarget, setTransitionTarget] = useState(null);

  useEffect(() => {
    setRole(initialRole);
    setError('');
  }, [initialRole]);

  useEffect(() => {
    if (isAuthenticated && user && !transitionTarget) {
      navigate(getRoleDashboardPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate, transitionTarget]);

  useEffect(() => {
    api
      .get('/config/public')
      .then(({ data }) => setDemoEnabled(Boolean(data.demoAccountsEnabled)))
      .catch(() => setDemoEnabled(false));
  }, []);

  const activeTab = TABS.find((t) => t.key === role) || TABS[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const data = await login({
        email: email.trim().toLowerCase(),
        password,
        expectedRole: role,
        remember,
      });

      const target =
        location.state?.from && !location.state.from.startsWith('/login') && location.state.from !== '/'
          ? location.state.from
          : data.redirectTo || getRoleDashboardPath(data.user.role);

      // Show smooth animated welcome overlay before navigating to the next page
      setTransitionTarget({ name: data.user.full_name, role: data.user.role, target });
      toast.success(`Welcome back, ${data.user.full_name}!`);
      setTimeout(() => {
        navigate(target, { replace: true });
      }, 950);
    } catch (err) {
      const msg = getErrorMessage(err, 'Login failed. Please check your credentials.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail(activeTab.demoEmail);
    setPassword('WorklxDemo@123');
    toast.info(`Filled development TEST account for ${role}.`);
  };

  return (
    <div
      className={`relative min-h-screen overflow-hidden bg-gradient-to-br ${activeTab.bgClass} transition-colors duration-700`}
    >
      {/* Animated Ambient Gradient Orbs & Grid */}
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <div
        className={`animate-float-slow pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-gradient-to-br ${activeTab.glow} blur-3xl transition-colors duration-700`}
      />
      <div
        className={`animate-float-reverse pointer-events-none absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full bg-gradient-to-tr ${activeTab.glow} blur-3xl transition-colors duration-700`}
      />
      <div className="animate-float-slow pointer-events-none absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />

      {/* Smooth Welcome Transition Overlay on Sign-In */}
      {transitionTarget && (
        <div className="animate-fade-in fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 text-white backdrop-blur-xl">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-blue-600 shadow-2xl">
            <span className="animate-pulse-ring absolute inset-0 rounded-3xl bg-emerald-400/50" />
            <CheckCircle2 className="h-10 w-10 text-white" />
          </div>
          <h2 className="mt-6 text-2xl font-extrabold">Welcome, {transitionTarget.name}!</h2>
          <p className="mt-1.5 text-sm text-blue-200">
            Entering your <span className="font-bold capitalize">{transitionTarget.role}</span> workspace...
          </p>
          <div className="mt-6 h-1.5 w-52 overflow-hidden rounded-full bg-white/15">
            <div className="animate-gradient-x h-full w-full bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400" />
          </div>
        </div>
      )}

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Bar */}
        <header className="animate-card-pop flex items-center justify-between">
          <Link to="/home" className="transition hover:opacity-90">
            <BrandLogo dark />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              to="/home"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <Compass className="h-3.5 w-3.5" /> Explore Marketplace
            </Link>
            <Link
              to="/register"
              className="hidden items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-blue-50 sm:inline-flex"
            >
              Create Account <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Main Split Layout */}
        <div className="my-auto grid items-center gap-10 py-10 lg:grid-cols-12">
          {/* Left Showcase Column */}
          <div className="hidden space-y-6 text-white lg:col-span-5 lg:block">
            <div className="animate-card-pop stagger-1 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-blue-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> WORKLX Marketplace v2.0
            </div>
            <h1 className="animate-card-pop stagger-2 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
              Hire Trusted{' '}
              <span className="bg-gradient-to-r from-blue-300 via-cyan-200 to-violet-300 bg-clip-text text-transparent">
                Skilled Workers
              </span>
            </h1>
            <p className="animate-card-pop stagger-3 max-w-md text-sm leading-relaxed text-slate-300">
              Sign in to book verified electricians, plumbers, technicians, and everyday pros — or
              manage jobs, real-time chats, live tracking, and earnings from your dedicated portal.
            </p>

            <div className="space-y-3 pt-2">
              {HIGHLIGHTS.map(({ icon: Icon, title, desc }, idx) => (
                <div
                  key={title}
                  className={`animate-card-pop stagger-${idx + 3} flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur transition hover:border-white/25 hover:bg-white/10`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/30 to-violet-500/30 text-blue-200">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{title}</p>
                    <p className="text-xs text-slate-300">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="animate-card-pop stagger-5 flex items-center gap-3 pt-2">
              <Link to="/workers" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 hover:underline">
                Browse verified workers as guest <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Auth Portal Column */}
          <div className="lg:col-span-7">
            <div className="mb-4 text-center lg:hidden">
              <h1 className="text-3xl font-extrabold text-white">Welcome to WORKLX</h1>
              <p className="mt-1 text-xs text-slate-300">Hire Trusted Skilled Workers</p>
            </div>

            {/* 3 Animated Role Cards */}
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              {TABS.map(({ key, title, subtitle, icon: Icon, accent, ringActive }, idx) => {
                const active = role === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setRole(key);
                      setError('');
                      navigate(`/login/${key}`, { replace: true });
                    }}
                    className={`animate-card-pop stagger-${idx + 1} group rounded-2xl border p-4 text-left transition-all duration-300 ${
                      active
                        ? ringActive
                        : 'border-white/15 bg-white/10 text-white backdrop-blur hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/15'
                    }`}
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className={`mt-3 text-sm font-bold ${active ? 'text-slate-900' : 'text-white'}`}>
                      {title}
                    </p>
                    <p className={`mt-0.5 text-[11px] ${active ? 'text-slate-500' : 'text-slate-300'}`}>
                      {subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Glassmorphic Login Form Card */}
            <div className="glass-card animate-card-pop stagger-3 mx-auto max-w-xl overflow-hidden">
              <div className={`animate-gradient-x bg-gradient-to-r ${activeTab.accent} px-7 py-5 text-white`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold">{activeTab.title}</h2>
                    <p className="text-xs text-white/85">{activeTab.subtitle}</p>
                  </div>
                  <div className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur sm:flex">
                    <activeTab.icon className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 p-7">
                {error && (
                  <div className="animate-card-pop rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field pl-10"
                      placeholder={activeTab.demoEmail}
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field pl-10 pr-10"
                      placeholder="Enter your password"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                      aria-label="Toggle password visibility"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Remember me
                  </label>
                  <Link to="/forgot-password" className="font-semibold text-blue-600 hover:underline">
                    Forgot password?
                  </Link>
                </div>

                <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-sm">
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Authenticating...
                    </>
                  ) : (
                    <>
                      Sign in as {activeTab.short} & Continue <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  {activeTab.registerLink ? (
                    <p className="text-slate-600">
                      New here?{' '}
                      <Link to={activeTab.registerLink} className="font-bold text-blue-600 hover:underline">
                        {activeTab.registerLabel}
                      </Link>
                    </p>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Admin registration is restricted to CLI provisioning.
                    </span>
                  )}
                  <Link to="/home" className="font-semibold text-slate-500 hover:text-blue-600 hover:underline">
                    Continue to Marketplace →
                  </Link>
                </div>

                {demoEnabled && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Info className="h-3.5 w-3.5 text-amber-600" /> Dev Test Account ({activeTab.short})
                      </span>
                      <button
                        type="button"
                        onClick={fillDemo}
                        className="rounded-lg bg-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-900 transition hover:bg-amber-300 active:scale-95"
                      >
                        Fill Credentials
                      </button>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-amber-800">
                      {activeTab.demoEmail} / WorklxDemo@123
                    </p>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>

        <footer className="py-3 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} WORKLX — Hire Trusted Skilled Workers
        </footer>
      </div>
    </div>
  );
}
