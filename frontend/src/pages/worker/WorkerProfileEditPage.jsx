import { useState, useEffect, useCallback } from 'react';
import { Upload, Plus, Trash2, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, getAvatarFallback } from '../../utils/format';

export default function WorkerProfileEditPage() {
  const { refreshUser } = useAuth();
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [preview, setPreview] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    category_id: '',
    headline: '',
    bio: '',
    skills: '',
    experience_years: 0,
    hourly_rate: 400,
    city: '',
    address: '',
    latitude: '',
    longitude: '',
  });

  const [newSvc, setNewSvc] = useState({
    title: '',
    description: '',
    price: '500',
    pricing_type: 'hourly',
    duration_minutes: '60',
  });

  const loadProfile = useCallback(async () => {
    try {
      const [pRes, cRes] = await Promise.all([api.get('/workers/me/profile'), api.get('/categories')]);
      const w = pRes.data.worker;
      setCategories(cRes.data.categories || []);
      setServices(w.services || []);
      setPreview(w.user?.avatar_url || '');
      setForm({
        full_name: w.user?.full_name || '',
        phone: w.user?.phone || '',
        category_id: String(w.category_id || ''),
        headline: w.headline || '',
        bio: w.bio || '',
        skills: Array.isArray(w.skills) ? w.skills.join(', ') : '',
        experience_years: w.experience_years || 0,
        hourly_rate: w.hourly_rate || 400,
        city: w.city || '',
        address: w.address || '',
        latitude: w.latitude ?? '',
        longitude: w.longitude ?? '',
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photoFile) fd.append('avatar', photoFile);
      const { data } = await api.put('/workers/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message);
      await refreshUser();
      loadProfile();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/workers/services', newSvc);
      toast.success('Service added!');
      setNewSvc({ title: '', description: '', price: '500', pricing_type: 'hourly', duration_minutes: '60' });
      loadProfile();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteService = async (id) => {
    try {
      await api.delete(`/workers/services/${id}`);
      toast.success('Service removed.');
      setServices((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <DashboardLayout title="My Profile & Services"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="My Profile & Services" subtitle="Keep your skills, pricing, and service menu up to date.">
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSave} className="card space-y-5 p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src={preview || getAvatarFallback(form.full_name)}
              alt=""
              className="h-20 w-20 rounded-2xl object-cover ring-2 ring-slate-100"
            />
            <label className="btn-secondary cursor-pointer !py-2 text-xs">
              <Upload className="h-3.5 w-3.5" /> Change Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setPhotoFile(file);
                    setPreview(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Primary Category</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Hourly Rate (INR)</label>
              <input type="number" min="50" value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Experience (Years)</label>
              <input type="number" min="0" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Headline</label>
            <input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} className="input-field" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Skills (comma separated)</label>
            <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className="input-field" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">About Me / Bio</label>
            <textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="input-field" />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile Changes
          </button>
        </form>

        {/* Services Offered Manager */}
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="text-base font-bold text-slate-900">Your Services ({services.length})</h3>
            <div className="mt-3 space-y-2.5">
              {services.length === 0 ? (
                <p className="text-xs text-slate-500">Add fixed or hourly service packages.</p>
              ) : (
                services.map((s) => (
                  <div key={s.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{s.title}</p>
                      <p className="text-[11px] text-slate-500">{formatINR(s.price)} • {s.pricing_type} • {s.duration_minutes}m</p>
                    </div>
                    <button onClick={() => handleDeleteService(s.id)} className="text-rose-500 hover:text-rose-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddService} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-800">Add New Service</p>
              <input required placeholder="Service title" value={newSvc.title} onChange={(e) => setNewSvc({ ...newSvc, title: e.target.value })} className="input-field !py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="number" min="50" placeholder="Price INR" value={newSvc.price} onChange={(e) => setNewSvc({ ...newSvc, price: e.target.value })} className="input-field !py-2 text-xs" />
                <select value={newSvc.pricing_type} onChange={(e) => setNewSvc({ ...newSvc, pricing_type: e.target.value })} className="input-field !py-2 text-xs">
                  <option value="hourly">Hourly</option>
                  <option value="fixed">Fixed</option>
                </select>
              </div>
              <button type="submit" className="btn-secondary w-full !py-2 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add Service
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
