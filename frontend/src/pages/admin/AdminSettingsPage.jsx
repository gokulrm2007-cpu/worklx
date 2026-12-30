import { useState, useEffect } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then(({ data }) => setSettings(data.settings || [])).finally(() => setLoading(false));
  }, []);

  const updateValue = (key, val) => {
    setSettings((prev) => prev.map((s) => (s.setting_key === key ? { ...s, setting_value: val } : s)));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings });
      toast.success('Platform settings saved!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Platform Settings" subtitle="Configure service fees, commission percentage, and email settings.">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="card max-w-2xl space-y-4 p-6">
          {settings.map((s) => (
            <div key={s.setting_key}>
              <label className="mb-1 block text-xs font-bold text-slate-800">{s.setting_key.replace(/_/g, ' ').toUpperCase()}</label>
              {s.description && <p className="mb-1 text-[11px] text-slate-500">{s.description}</p>}
              <input
                value={s.setting_value}
                onChange={(e) => updateValue(s.setting_key, e.target.value)}
                className="input-field"
              />
            </div>
          ))}
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Settings
          </button>
        </form>
      )}
    </DashboardLayout>
  );
}
