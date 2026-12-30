import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Wrench, Eye, EyeOff, Upload, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import BrandLogo from '../../components/BrandLogo';
import { PasswordStrengthMeter } from '../../components/UIEffects';
import { useAuth, getRoleDashboardPath } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

export default function RegisterPage({ initialRole = 'seeker' }) {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole === 'worker' ? 'worker' : 'seeker');
  const [categories, setCategories] = useState([]);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    city: '',
    address: '',
    category_id: '',
    headline: '',
    skills: '',
    experience_years: '2',
    hourly_rate: '450',
    bio: '',
    is_available: true,
  });

  useEffect(() => {
    setRole(initialRole === 'worker' ? 'worker' : 'seeker');
  }, [initialRole]);

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => {
        const list = data.categories || [];
        setCategories(list);
        if (list.length > 0 && !form.category_id) {
          setForm((prev) => ({ ...prev, category_id: String(list[0].id) }));
        }
      })
      .catch(() => {});
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      toast.error('Please accept the Terms and Conditions.');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('role', role);
      fd.append('full_name', form.full_name.trim());
      fd.append('email', form.email.trim().toLowerCase());
      fd.append('phone', form.phone.trim());
      fd.append('password', form.password);
      fd.append('city', form.city.trim());
      fd.append('address', form.address.trim());
      if (photoFile) fd.append('avatar', photoFile);

      if (role === 'worker') {
        fd.append('category_id', form.category_id);
        fd.append('headline', form.headline.trim());
        fd.append('skills', form.skills);
        fd.append('experience_years', form.experience_years);
        fd.append('hourly_rate', form.hourly_rate);
        fd.append('bio', form.bio.trim());
        fd.append('is_available', String(form.is_available));
      }

      const data = await register(fd, true);
      toast.success(data.message || 'Account created!');
      if (data.devPreviewOtp) {
        toast.info(`Dev Email OTP preview: ${data.devPreviewOtp}`, { duration: 10000 });
      }
      navigate(getRoleDashboardPath(role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const setField = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-violet-950 px-4 py-10 sm:px-6 lg:px-8">
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-50" />
      <div className="animate-float-slow pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
      <div className="animate-float-reverse pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-violet-600/25 blur-3xl" />
      <div className="relative mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/home">
            <BrandLogo dark />
          </Link>
          <Link to="/login" className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20">
            Already have an account? Login
          </Link>
        </div>

        <div className="glass-card animate-card-pop overflow-hidden">
          <div className="animate-gradient-x bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-6 py-6 text-white sm:px-8">
            <h1 className="text-2xl font-extrabold">Create your WORKLX account</h1>
            <p className="mt-1 text-sm text-blue-100">Choose whether you want to hire skilled workers or offer your services.</p>
          </div>

          <div className="p-6 sm:p-8">
            {/* Role Picker */}
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { key: 'seeker', title: 'I am a Seeker', desc: 'I want to hire trusted professionals', icon: User },
                { key: 'worker', title: 'I am a Worker', desc: 'I provide skilled services & want bookings', icon: Wrench },
              ].map(({ key, title, desc, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRole(key)}
                  className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
                    role === key
                      ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      role === key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{title}</p>
                    <p className="text-xs text-slate-500">{desc}</p>
                  </div>
                  {role === key && <CheckCircle2 className="h-5 w-5 text-blue-600" />}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Common Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                  <input required value={form.full_name} onChange={setField('full_name')} className="input-field" placeholder="e.g. Ananya Sharma" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address *</label>
                  <input required type="email" value={form.email} onChange={setField('email')} className="input-field" placeholder="you@example.com" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone Number *</label>
                  <input required value={form.phone} onChange={setField('phone')} className="input-field" placeholder="+91 98765 43210" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">City *</label>
                  <input required value={form.city} onChange={setField('city')} className="input-field" placeholder="Bengaluru" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Complete Address *</label>
                <input required value={form.address} onChange={setField('address')} className="input-field" placeholder="Street, area, landmark, PIN code" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Password (min 8 chars) *</label>
                  <div className="relative">
                    <input
                      required
                      type={showPass ? 'text' : 'password'}
                      value={form.password}
                      onChange={setField('password')}
                      className="input-field pr-10"
                      placeholder="Create a strong password"
                    />
                    <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <PasswordStrengthMeter password={form.password} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Confirm Password *</label>
                  <input
                    required
                    type={showPass ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={setField('confirmPassword')}
                    className="input-field"
                    placeholder="Re-enter password"
                  />
                </div>
              </div>

              {/* Worker-specific Fields */}
              {role === 'worker' && (
                <div className="space-y-4 rounded-2xl border border-violet-100 bg-violet-50/40 p-5">
                  <h3 className="text-sm font-bold text-violet-900">Professional Details</h3>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="h-16 w-16 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      {photoPreview ? (
                        <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Upload className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <label className="btn-secondary cursor-pointer !py-2 text-xs">
                      <Upload className="h-3.5 w-3.5" /> Upload Profile Photo
                      <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                    </label>
                    <span className="text-[11px] text-slate-500">JPG, PNG or WEBP up to 5 MB</span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Service Category *</label>
                      <select required value={form.category_id} onChange={setField('category_id')} className="input-field">
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Experience (years) *</label>
                      <input required type="number" min="0" max="60" value={form.experience_years} onChange={setField('experience_years')} className="input-field" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">Hourly Rate (INR) *</label>
                      <input required type="number" min="50" value={form.hourly_rate} onChange={setField('hourly_rate')} className="input-field" />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Skills (comma separated) *</label>
                    <input required value={form.skills} onChange={setField('skills')} className="input-field" placeholder="Wiring, MCB Panels, Inverter Setup, Fault Finding" />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Professional Headline</label>
                    <input value={form.headline} onChange={setField('headline')} className="input-field" placeholder="Licensed Electrician with 6+ Years Experience" />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Professional Description *</label>
                    <textarea required rows={3} value={form.bio} onChange={setField('bio')} className="input-field" placeholder="Describe your experience, certifications, and quality guarantee..." />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.is_available}
                      onChange={(e) => setForm((p) => ({ ...p, is_available: e.target.checked }))}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Mark me as currently available once approved by admin
                  </label>
                </div>
              )}

              <label className="flex items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  I agree to the WORKLX Terms of Service and Privacy Policy. Accounts are stored securely in our MySQL database with bcrypt password hashing.
                </span>
              </label>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Creating Account...' : `Create ${role === 'worker' ? 'Worker' : 'Seeker'} Account`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
