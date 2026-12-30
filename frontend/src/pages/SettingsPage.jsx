import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Upload, Lock, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../services/api';
import { getAvatarFallback } from '../utils/format';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ full_name: user?.full_name || '', phone: user?.phone || '', city: user?.city || '', address: user?.address || '' });
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(user?.avatar_url || '');
  const [saving, setSaving] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [changingPw, setChangingPw] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photo) fd.append('avatar', photo);
      const { data } = await api.put('/auth/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(data.message);
      await refreshUser();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) { toast.error('New password must be at least 8 characters.'); return; }
    if (passwords.newPassword !== passwords.confirm) { toast.error('New passwords do not match.'); return; }
    setChangingPw(true);
    try {
      const { data } = await api.put('/auth/change-password', { currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <DashboardLayout title="Account Settings" subtitle="Manage your personal details, avatar, and password.">
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSave} className="card space-y-4 p-6">
          <h2 className="text-base font-bold text-slate-900">Profile Details</h2>
          <div className="flex items-center gap-4">
            <img src={preview || getAvatarFallback(user?.full_name)} alt="" className="h-16 w-16 rounded-2xl object-cover" />
            <label className="btn-secondary cursor-pointer !py-2 text-xs">
              <Upload className="h-3.5 w-3.5" /> Upload Avatar
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPhoto(f); setPreview(URL.createObjectURL(f)); } }} />
            </label>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
            <span className="font-medium text-slate-700">{user?.email}</span>
            {user?.is_email_verified ? <span className="inline-flex items-center gap-1 font-bold text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" /> Verified</span> : <Link to={`/verify-email?email=${encodeURIComponent(user?.email || '')}`} className="inline-flex items-center gap-1 font-bold text-amber-600 hover:underline"><AlertTriangle className="h-3.5 w-3.5" /> Verify Email</Link>}
          </div>
          <div><label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" /></div>
            <div><label className="mb-1 block text-xs font-semibold text-slate-700">City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" /></div>
          </div>
          <div><label className="mb-1 block text-xs font-semibold text-slate-700">Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" /></div>
          <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Changes</button>
        </form>

        <form onSubmit={handlePassword} className="card h-fit space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><Lock className="h-4 w-4 text-blue-600" /> Change Password</h2>
          <div><label className="mb-1 block text-xs font-semibold text-slate-700">Current Password</label><input required type="password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} className="input-field" /></div>
          <div><label className="mb-1 block text-xs font-semibold text-slate-700">New Password</label><input required type="password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} className="input-field" placeholder="Minimum 8 characters" /></div>
          <div><label className="mb-1 block text-xs font-semibold text-slate-700">Confirm New Password</label><input required type="password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} className="input-field" /></div>
          <button type="submit" disabled={changingPw} className="btn-primary">{changingPw && <Loader2 className="h-4 w-4 animate-spin" />} Update Password</button>
        </form>
      </div>
    </DashboardLayout>
  );
}
