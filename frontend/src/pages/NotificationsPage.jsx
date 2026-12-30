import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { formatTimeAgo } from '../utils/format';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { markNotificationRead, markAllRead, fetchNotifications } = useSocket();
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/notifications?limit=50&unreadOnly=${unreadOnly}`);
      setItems(data.notifications || []);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => { load(); }, [load]);

  const handleMarkAll = async () => {
    await markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    toast.success('All notifications marked as read.');
  };

  const handleDelete = async (id) => {
    await api.delete(`/notifications/${id}`);
    setItems((prev) => prev.filter((n) => n.id !== id));
    fetchNotifications();
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Real-time alerts saved securely in your account."
      actions={<button onClick={handleMarkAll} className="btn-secondary !py-2 text-xs"><CheckCheck className="h-3.5 w-3.5" /> Mark all read</button>}
    >
      <div className="mb-4 flex gap-2">
        <button onClick={() => setUnreadOnly(false)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${!unreadOnly ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>All</button>
        <button onClick={() => setUnreadOnly(true)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${unreadOnly ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>Unread Only</button>
      </div>
      {loading ? <LoadingSpinner /> : items.length === 0 ? (
        <div className="card p-12 text-center"><Bell className="mx-auto h-10 w-10 text-slate-300" /><p className="mt-3 text-sm font-semibold text-slate-600">You are all caught up!</p></div>
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {items.map((n) => (
            <div key={n.id} className={`flex items-start justify-between gap-4 p-4 ${!n.is_read ? 'bg-blue-50/40' : 'bg-white'}`}>
              <button onClick={async () => { if (!n.is_read) await markNotificationRead(n.id); setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))); if (n.link) navigate(n.link); }} className="flex-1 text-left">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <span className="text-[11px] text-slate-400">{formatTimeAgo(n.created_at)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
              </button>
              <button onClick={() => handleDelete(n.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
