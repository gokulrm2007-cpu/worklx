import { useState, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function AdminPaymentsPage() {
  const [data, setData] = useState({ summary: { totalVolume: 0, platformRevenue: 0, refundedTotal: 0 }, payments: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/admin/payments').then(({ data: res }) => setData(res)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRefund = async (payment) => {
    const reason = window.prompt(`Refund ${formatINR(payment.amount)} for ${payment.transaction_id}. Enter reason:`);
    if (reason === null) return;
    try {
      await api.post(`/admin/payments/${payment.id}/refund`, { reason });
      toast.success('Refund processed.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Payment Management" subtitle="Track transactions, platform revenue, and refunds.">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5"><p className="text-xs text-slate-500">Gross Volume</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{formatINR(data.summary.totalVolume)}</p></div>
            <div className="card p-5"><p className="text-xs text-slate-500">Platform Revenue</p><p className="mt-1 text-2xl font-extrabold text-blue-600">{formatINR(data.summary.platformRevenue)}</p></div>
            <div className="card p-5"><p className="text-xs text-slate-500">Refunded</p><p className="mt-1 text-2xl font-extrabold text-purple-600">{formatINR(data.summary.refundedTotal)}</p></div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Transaction</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Fee</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{p.transaction_id}</td>
                      <td className="px-4 py-3 text-xs">{p.booking?.booking_code}</td>
                      <td className="px-4 py-3"><span className={`badge ${p.payment_mode === 'mock_test' ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>{p.payment_mode === 'mock_test' ? 'TEST MODE' : 'Razorpay'}</span></td>
                      <td className="px-4 py-3 text-xs font-bold">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3 text-xs text-emerald-700">{formatINR(p.platform_fee)}</td>
                      <td className="px-4 py-3"><span className={`badge ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span></td>
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'paid' && (
                          <button onClick={() => handleRefund(p)} className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 hover:bg-purple-100">
                            <RotateCcw className="h-3 w-3" /> Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
