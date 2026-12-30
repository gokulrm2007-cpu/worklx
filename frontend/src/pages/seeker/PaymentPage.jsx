import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Smartphone,
  Landmark,
  Printer,
} from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';
import { formatINR, formatDate } from '../../utils/format';

const METHODS = [
  { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
  { id: 'debit_card', label: 'Debit Card', icon: CreditCard },
  { id: 'credit_card', label: 'Credit Card', icon: CreditCard },
  { id: 'net_banking', label: 'Net Banking', icon: Landmark },
];

export default function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [config, setConfig] = useState({ paymentMode: 'mock_test' });
  const [method, setMethod] = useState('upi');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    Promise.all([api.get(`/bookings/${bookingId}`), api.get('/config/public')])
      .then(([bRes, cRes]) => {
        setBooking(bRes.data.booking);
        setConfig(cRes.data);
        const paid = bRes.data.booking?.payments?.find((p) => p.status === 'paid');
        if (paid) setReceipt(paid);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/seeker/bookings');
      })
      .finally(() => setLoading(false));
  }, [bookingId, navigate]);

  const handlePay = async (simulateFailure = false) => {
    setProcessing(true);
    try {
      const { data } = await api.post('/payments/create-order', {
        booking_id: booking.id,
        payment_method: method,
      });

      const { order, payment, mockCheckoutPayload } = data;

      if (order.mode === 'mock_test' && mockCheckoutPayload) {
        // Backend still verifies cryptographic HMAC signature!
        const verifyRes = await api.post('/payments/verify', {
          payment_id: payment.id,
          razorpay_order_id: mockCheckoutPayload.razorpay_order_id,
          razorpay_payment_id: mockCheckoutPayload.razorpay_payment_id,
          razorpay_signature: mockCheckoutPayload.razorpay_signature,
          payment_method: simulateFailure ? 'test_mode' : method,
          simulate_failure: simulateFailure,
        });
        toast.success(verifyRes.data.message);
        setReceipt(verifyRes.data.payment);
        return;
      }

      // Live / Sandbox Razorpay Checkout
      if (!window.Razorpay) {
        toast.error('Razorpay Checkout SDK could not load. Please refresh and try again.');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'WORKLX',
        description: `Booking ${booking.booking_code}`,
        order_id: order.orderId,
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              payment_id: payment.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              payment_method: method,
            });
            toast.success(verifyRes.data.message);
            setReceipt(verifyRes.data.payment);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        },
        theme: { color: '#2563eb' },
      });
      rzp.on('payment.failed', (resp) => {
        toast.error(resp.error?.description || 'Payment failed.');
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <DashboardLayout title="Payment"><LoadingSpinner /></DashboardLayout>;
  if (!booking) return null;

  return (
    <DashboardLayout
      title="Checkout & Payment"
      subtitle={`Booking ${booking.booking_code}`}
    >
      {receipt ? (
        <div className="card mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">Payment Verified!</h2>
          {receipt.payment_mode === 'mock_test' && (
            <span className="badge mt-2 bg-amber-100 text-amber-800 ring-1 ring-amber-300">
              TEST MODE — No real money charged
            </span>
          )}
          <div className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-5 text-left text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Transaction ID</span><span className="font-mono font-bold text-slate-900">{receipt.transaction_id}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Booking Code</span><span className="font-semibold text-slate-900">{booking.booking_code}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Service</span><span className="font-semibold text-slate-900">{booking.service_title}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Amount Paid</span><span className="font-extrabold text-emerald-700">{formatINR(receipt.amount)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Date</span><span>{formatDate(receipt.updated_at || receipt.created_at)}</span></div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={() => window.print()} className="btn-secondary">
              <Printer className="h-4 w-4" /> Print Receipt
            </button>
            <Link to={`/bookings/${booking.id}`} className="btn-primary">
              View Booking
            </Link>
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-5">
          <div className="card space-y-5 p-6 lg:col-span-3">
            {config.paymentMode === 'mock_test' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">TEST MODE — Simulated Payment Gateway</p>
                  <p className="mt-0.5">
                    Razorpay keys are not configured in this environment. Payments are simulated for
                    development testing with backend HMAC-SHA256 signature verification. <strong>No real money is charged.</strong>
                  </p>
                </div>
              </div>
            )}

            <h3 className="text-base font-bold text-slate-900">Choose Payment Method</h3>
            <div className="space-y-2.5">
              {METHODS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-medium transition ${
                    method === id
                      ? 'border-blue-600 bg-blue-50/60 text-blue-900 ring-2 ring-blue-500/20'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${method === id ? 'text-blue-600' : 'text-slate-400'}`} />
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button disabled={processing} onClick={() => handlePay(false)} className="btn-primary flex-1 py-3">
                {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                {config.paymentMode === 'mock_test'
                  ? `Pay ${formatINR(booking.total_amount)} (TEST MODE)`
                  : `Pay ${formatINR(booking.total_amount)} via Razorpay`}
              </button>
              {config.paymentMode === 'mock_test' && (
                <button disabled={processing} onClick={() => handlePay(true)} className="btn-secondary text-xs text-rose-600">
                  Simulate Failure
                </button>
              )}
            </div>
          </div>

          <div className="card h-fit p-6 lg:col-span-2">
            <h3 className="text-base font-bold text-slate-900">Order Summary</h3>
            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p className="font-semibold text-slate-900">{booking.service_title}</p>
              <p className="text-xs">Worker: {booking.workerUser?.full_name}</p>
              <p className="text-xs">Date: {formatDate(booking.booking_date)} • {booking.start_time}</p>
              <hr className="my-3 border-slate-100" />
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(booking.subtotal)}</span></div>
              <div className="flex justify-between"><span>Service Fee</span><span>{formatINR(booking.service_fee)}</span></div>
              <div className="flex justify-between pt-2 text-base font-extrabold text-slate-900">
                <span>Total Due</span>
                <span className="text-blue-600">{formatINR(booking.total_amount)}</span>
              </div>
            </div>
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-[11px] text-emerald-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Every payment signature is verified cryptographically on our Express backend.</span>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
