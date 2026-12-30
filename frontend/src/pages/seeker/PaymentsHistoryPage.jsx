import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api from '../../services/api';
import { formatINR, formatDate, STATUS_COLORS } from '../../utils/format';

export default function PaymentsHistoryPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/payments/history').then(({ data }) => setPayments(data.payments || [])).finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Payment History" subtitle="Receipts and verified transactions.">
      {loading ? (
        <LoadingSpinner />
      ) : payments.length === 0 ? (
        <div className="card p-12 text-center">
          <CreditCard className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-600">No payments yet.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Transaction</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{p.transaction_id}</td>
                    <td className="px-4 py-3">
                      <Link to={`/bookings/${p.booking_id}`} className="text-xs font-semibold text-blue-600 hover:underline">
                        {p.booking?.booking_code || `#${p.booking_id}`}
                      </Link>
                      <p className="text-[11px] text-slate-500">{p.booking?.service_title}</p>
                    </td>
                    <td className="px-4 py-3">
                      {p.payment_mode === 'mock_test' ? (
                        <span className="badge bg-amber-50 text-amber-800 border border-amber-200">TEST MODE</span>
                      ) : (
                        <span className="badge bg-blue-50 text-blue-700 border border-blue-200">Razorpay</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{formatINR(p.amount)}</td>
                    <td className="px-4 py-3"><span className={`badge ${STATUS_COLORS[p.status] || ''}`}>{p.status}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.created_at)}</td>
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
