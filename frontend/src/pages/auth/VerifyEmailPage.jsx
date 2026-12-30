import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { MailCheck, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import BrandLogo from '../../components/BrandLogo';
import { useAuth, getRoleDashboardPath } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [email, setEmail] = useState(params.get('email') || user?.email || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const token = params.get('token');

  useEffect(() => {
    if (token && email) {
      setLoading(true);
      api
        .post('/auth/verify-email', { email, token })
        .then(async ({ data }) => {
          toast.success(data.message);
          await refreshUser();
          navigate(user ? getRoleDashboardPath(user.role) : '/login');
        })
        .catch((err) => toast.error(getErrorMessage(err)))
        .finally(() => setLoading(false));
    }
  }, [token]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-email', { email, otp });
      toast.success(data.message);
      await refreshUser();
      navigate(user ? getRoleDashboardPath(user.role) : '/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      toast.error('Please enter your email address.');
      return;
    }
    setResending(true);
    try {
      const { data } = await api.post('/auth/resend-verification', { email });
      toast.success(data.message);
      if (data.devPreviewOtp) toast.info(`Dev OTP preview: ${data.devPreviewOtp}`, { duration: 10000 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-violet-950 px-4 py-10">
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-50" />
      <div className="animate-float-slow pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
      <div className="animate-float-reverse pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-violet-600/25 blur-3xl" />
      <div className="glass-card animate-card-pop relative w-full max-w-md p-8">
        <div className="mb-6 flex justify-center">
          <Link to="/"><BrandLogo /></Link>
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-slate-900">Verify your email</h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Enter the 6-digit OTP sent to your email address.
        </p>

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">6-Digit OTP</label>
            <input
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className="input-field text-center text-lg font-bold tracking-[0.4em]"
              placeholder="000000"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Verify Email
          </button>
        </form>

        <button
          type="button"
          disabled={resending}
          onClick={handleResend}
          className="mt-4 flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} /> Resend verification code
        </button>
      </div>
    </div>
  );
}
