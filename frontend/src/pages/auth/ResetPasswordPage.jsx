import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import BrandLogo from '../../components/BrandLogo';
import { PasswordStrengthMeter } from '../../components/UIEffects';
import api, { getErrorMessage } from '../../services/api';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState(params.get('email') || '');
  const [token] = useState(params.get('token') || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email,
        token: token || undefined,
        otp: otp || undefined,
        password,
      });
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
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
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-slate-900">Reset Password</h1>
        <p className="mt-1 text-center text-sm text-slate-500">Choose a strong new password for your account.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
          </div>
          {!token && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">6-Digit OTP</label>
              <input required value={otp} onChange={(e) => setOtp(e.target.value)} className="input-field" placeholder="Enter OTP from email" />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">New Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="Minimum 8 characters" />
            <PasswordStrengthMeter password={password} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Confirm New Password</label>
            <input required type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input-field" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
