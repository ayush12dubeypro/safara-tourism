import React, { useState } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import PartnerLogo from './PartnerLogo';

export default function SafaraDirectCheckout({ item, onConfirmed }) {
  const [travellerName, setTravellerName] = useState('SAFARA Traveller');
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState('upi');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [testSig, setTestSig] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!item) return null;

  const amountInr = Math.max(100, Math.round(Number(item.amountInr || 1500)));

  const startOrder = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const tripId = `SFR-${Date.now().toString(36).toUpperCase()}`;
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `checkout-${tripId}`,
        },
        body: JSON.stringify({ amountInr, tripId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || 'Could not initialize SAFARA payment order.');
      }
      setOrder(json.order);
      setTestSig(json.testHelperSignature || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment initialization failed.');
    } finally {
      setLoading(false);
    }
  };

  const confirmPayment = async () => {
    if (!order) return;
    setLoading(true);
    setError('');
    try {
      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.order_id,
          paymentId: testSig ? 'pay_test_001' : `pay_safara_${Date.now().toString(36)}`,
          signature: testSig || 'live_manual_upi',
        }),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.ok) {
        throw new Error(verifyJson.message || 'Payment verification failed.');
      }

      const tripRecord = {
        id: order.trip_id || order.order_id,
        title: item.title,
        partnerBenchmark: item.partnerName || 'SAFARA Direct',
        travellerName: travellerName.trim() || 'SAFARA Traveller',
        phone: phone.trim(),
        amountInr,
        paymentMethod: method,
        paymentOrderId: order.order_id,
        paymentStatus: verifyJson.order?.status || 'paid',
        confirmedAt: new Date().toISOString(),
        plan: {
          destination: item.destination || item.title,
          mode: item.service || 'booking',
        },
      };

      await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tripRecord),
      }).catch(() => null);

      setConfirmedBooking(tripRecord);
      onConfirmed?.(tripRecord);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify payment.');
    } finally {
      setLoading(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 space-y-3">
        <div className="flex items-center gap-2 text-emerald-800 font-bold text-lg">
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          <span>Booking &amp; Payment Confirmed on SAFARA</span>
        </div>
        <p className="text-sm text-emerald-900">
          Reference ID: <strong>{confirmedBooking.id}</strong> · Amount Paid:{' '}
          <strong>₹{confirmedBooking.amountInr.toLocaleString('en-IN')}</strong> · Mode:{' '}
          <strong className="uppercase">{confirmedBooking.paymentMethod}</strong>
        </p>
        <p className="text-xs text-emerald-800">
          Traveller: {confirmedBooking.travellerName} · Market benchmark compared: {confirmedBooking.partnerBenchmark}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            to="/my-trips"
            className="inline-flex items-center rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            View in My Trips
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-blue-600 bg-blue-50/40 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {item.partner && <PartnerLogo partner={item.partner} size={32} />}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">SAFARA Direct Checkout</p>
            <h3 className="font-bold text-gray-900">{item.title}</h3>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-gray-900">₹{amountInr.toLocaleString('en-IN')}</div>
          <div className="text-[11px] font-semibold text-emerald-700 flex items-center justify-end gap-1">
            <ShieldCheck size={12} /> Paid directly to SAFARA (no external site redirect)
          </div>
        </div>
      </div>

      {!order ? (
        <form onSubmit={startOrder} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={travellerName}
              onChange={(e) => setTravellerName(e.target.value)}
              placeholder="Primary Traveller Name"
              className="rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number (+91...)"
              className="rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMethod('upi')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border ${
                method === 'upi' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              <Smartphone size={14} /> Direct UPI (0% Fee)
            </button>
            <button
              type="button"
              onClick={() => setMethod('razorpay')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border ${
                method === 'razorpay' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              <CreditCard size={14} /> Razorpay / Card / Netbanking
            </button>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0055FF] px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Preparing SAFARA Order...' : `Create SAFARA Payment Order (₹${amountInr.toLocaleString('en-IN')})`}
          </button>
        </form>
      ) : (
        <div className="space-y-3 rounded-xl bg-white border border-blue-200 p-4">
          <div className="text-xs text-gray-600">
            Order ID: <strong className="text-gray-900">{order.order_id}</strong> · Gateway:{' '}
            <strong className="uppercase">{order.gateway}</strong>
          </div>
          {order.upi_intent && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-xs text-slate-700 break-all">
              <strong>UPI Deep Link:</strong> {order.upi_intent}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {order.upi_intent && (
              <a
                href={order.upi_intent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Smartphone size={14} /> Open UPI App
              </a>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={confirmPayment}
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Confirm Payment & Issue SAFARA Ticket'}
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}
