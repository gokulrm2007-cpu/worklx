import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CategoryIcon } from '../../utils/icons';
import api, { getErrorMessage } from '../../services/api';
import { formatINR } from '../../utils/format';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', icon: 'Wrench', base_rate: '400', description: '' });

  const load = useCallback(() => {
    setLoading(true);
    api.get('/admin/categories').then(({ data }) => setCategories(data.categories || [])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing.id}`, form);
        toast.success('Category updated.');
      } else {
        await api.post('/admin/categories', form);
        toast.success('Category created.');
      }
      setEditing(null);
      setForm({ name: '', icon: 'Wrench', base_rate: '400', description: '' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      toast.success('Category deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Service Categories" subtitle="Add, edit, or remove marketplace service categories.">
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="card h-fit space-y-4 p-6">
          <h3 className="text-base font-bold text-slate-900">{editing ? `Edit: ${editing.name}` : 'Add New Category'}</h3>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="e.g. Solar Installer" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Lucide Icon</label>
              <input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="input-field" placeholder="Zap, Wrench..." />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Base Rate (INR)</label>
              <input type="number" min="50" value={form.base_rate} onChange={(e) => setForm({ ...form, base_rate: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1"><Plus className="h-4 w-4" /> {editing ? 'Update' : 'Create'}</button>
            {editing && (
              <button type="button" onClick={() => { setEditing(null); setForm({ name: '', icon: 'Wrench', base_rate: '400', description: '' }); }} className="btn-secondary">Cancel</button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {categories.map((c) => (
                <div key={c.id} className="card flex items-start justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <CategoryIcon name={c.icon} className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{c.name}</p>
                      <p className="text-xs text-blue-600">Base: {formatINR(c.base_rate)}/hr</p>
                      <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{c.description}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => {
                        setEditing(c);
                        setForm({ name: c.name, icon: c.icon || 'Wrench', base_rate: String(c.base_rate), description: c.description || '' });
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(c.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
