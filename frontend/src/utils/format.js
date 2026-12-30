export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatTimeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

export const STATUS_COLORS = {
  Pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  Accepted: 'bg-blue-50 text-blue-700 border border-blue-200',
  Rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  Confirmed: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  'In Progress': 'bg-violet-50 text-violet-700 border border-violet-200',
  Completed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',
  paid: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  unpaid: 'bg-slate-100 text-slate-600 border border-slate-200',
  failed: 'bg-rose-50 text-rose-700 border border-rose-200',
  refunded: 'bg-purple-50 text-purple-700 border border-purple-200',
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  suspended: 'bg-red-50 text-red-700 border border-red-200',
};

export const getAvatarFallback = (name) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=2563eb&color=fff&bold=true`;
