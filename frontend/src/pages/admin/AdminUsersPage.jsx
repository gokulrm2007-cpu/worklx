import { useState, useEffect, useCallback } from 'react';
import { Search, Ban, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';
import { formatDate, getAvatarFallback } from '../../utils/format';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get(`/admin/users?q=${encodeURIComponent(q)}&role=${role}`)
      .then(({ data }) => setUsers(data.users || []))
      .finally(() => setLoading(false));
  }, [q, role]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSuspend = async (user) => {
    const nextSuspended = !user.is_suspended;
    const reason = nextSuspended ? window.prompt('Reason for suspension:') : '';
    if (nextSuspended && reason === null) return;
    try {
      await api.patch(`/admin/users/${user.id}/status`, { is_suspended: nextSuspended, reason });
      toast.success(nextSuspended ? 'User suspended.' : 'User reactivated.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="User Management" subtitle="Search, filter, block, or suspend marketplace accounts.">
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, city..." className="input-field pl-10" />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field w-44">
          <option value="all">All Roles</option>
          <option value="seeker">Seekers</option>
          <option value="worker">Workers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <img src={u.avatar_url || getAvatarFallback(u.full_name)} alt="" className="h-9 w-9 rounded-lg object-cover" />
                        <div>
                          <p className="text-xs font-bold text-slate-900">{u.full_name}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="badge bg-blue-50 capitalize text-blue-700">{u.role}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-600">{u.city || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${u.is_suspended ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {u.is_suspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => toggleSuspend(u)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            u.is_suspended
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.is_suspended ? <><CheckCircle className="h-3.5 w-3.5" /> Unblock</> : <><Ban className="h-3.5 w-3.5" /> Suspend</>}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
