import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import BrandLogo from '../../components/BrandLogo';
import api, { getErrorMessage } from '../../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.devPreviewOtp) {
        toast.info(`Dev Reset OTP preview: ${data.devPreviewOtp}`, { duration: 12000 });
      }
      navigate(`/reset-password?email=${encodeURIComponent(email)}${data.devPreviewToken ? `&token=${data.devPreviewToken}` : ''}`);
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
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-slate-900">Forgot Password?</h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Enter your email to receive a password reset OTP and secure link.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send Reset Instructions
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
