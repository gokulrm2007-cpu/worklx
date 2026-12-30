import { useState, useEffect } from 'react';
import { Wallet, TrendingUp, Receipt } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function WorkerEarningsPage() {
  const [data, setData] = useState({ summary: { totalPayout: 0, totalFees: 0, paidCount: 0 }, payments: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/workers/me/earnings').then(({ data: res }) => setData(res)).finally(() => setLoading(false));
  }, []);

  const chartData = data.payments
    .filter((p) => p.status === 'paid')
    .slice(0, 8)
    .reverse()
    .map((p) => ({
      name: p.booking?.booking_code?.slice(-4) || `#${p.id}`,
      payout: Number(p.worker_payout),
    }));

  return (
    <DashboardLayout title="Earnings & Payouts" subtitle="View your verified job payouts and platform fee breakdown.">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><Wallet className="h-6 w-6" /></div>
              <div><p className="text-2xl font-extrabold text-slate-900">{formatINR(data.summary.totalPayout)}</p><p className="text-xs text-slate-500">Net Earnings</p></div>
            </div>
            <div className="card flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><TrendingUp className="h-6 w-6" /></div>
              <div><p className="text-2xl font-extrabold text-slate-900">{data.summary.paidCount}</p><p className="text-xs text-slate-500">Paid Jobs</p></div>
            </div>
            <div className="card flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600"><Receipt className="h-6 w-6" /></div>
              <div><p className="text-2xl font-extrabold text-slate-900">{formatINR(data.summary.totalFees)}</p><p className="text-xs text-slate-500">Platform Fees</p></div>
            </div>
          </div>

          {chartData.length > 0 && (
            <div className="card p-6">
              <h3 className="mb-4 text-base font-bold text-slate-900">Recent Payouts</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Bar dataKey="payout" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Gross</th>
                    <th className="px-4 py-3">Platform Fee</th>
                    <th className="px-4 py-3">Your Payout</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-600">{p.booking?.booking_code}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">{p.seeker?.full_name}</td>
                      <td className="px-4 py-3 text-xs">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">-{formatINR(p.platform_fee)}</td>
                      <td className="px-4 py-3 font-bold text-emerald-700">{formatINR(p.worker_payout)}</td>
                      <td className="px-4 py-3"><span className={`badge ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span></td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.created_at)}</td>
                    </tr>
                  ))}
                  {data.payments.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">No earnings recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
