'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import Turnstile from './Turnstile';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const inputClass =
  'w-full min-w-0 box-border bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3.5 text-sm text-black dark:text-white outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-600/20 transition-all placeholder-gray-400';

export default function ServiceHistoryClient({ initialPrice = 349 }) {
  const [price, setPrice] = useState(initialPrice);
  const [paymentEnabled, setPaymentEnabled] = useState(null);
  const [form, setForm] = useState({ name: '', mobile: '', email: '', regNumber: '', consent: false });
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // {type:'paid'|'whatsapp', orderId, whatsappUrl}
  const [track, setTrack] = useState({ orderId: '', mobile: '' });
  const [trackResult, setTrackResult] = useState(null);
  const [tracking, setTracking] = useState(false);
  const formStartedAt = useRef(0);

  useEffect(() => { formStartedAt.current = Date.now(); }, []);
  useEffect(() => {
    api.get('/service-history/config')
      .then((r) => { setPrice(r.data.price); setPaymentEnabled(r.data.paymentEnabled); })
      .catch(() => setPaymentEnabled(false));
  }, []);

  const onTurnstile = useCallback((t) => setTurnstileToken(t), []);

  const validate = () => {
    const mobile = form.mobile.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const reg = form.regNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (form.name.trim().length < 2) return 'Please enter your name';
    if (!/^[6-9]\d{9}$/.test(mobile)) return 'Please enter a valid 10-digit mobile number';
    if (!(/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{4}$/.test(reg) || /^\d{2}BH\d{4}[A-Z]{1,2}$/.test(reg)))
      return 'Please enter a valid registration number, e.g. GJ05AB1234';
    if (!form.consent) return 'Please accept the terms to continue';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const err = validate();
    if (err) { toast.error(err); return; }
    setSubmitting(true);
    try {
      const { data } = await api.post('/service-history/orders', {
        name: form.name.trim(),
        mobile: form.mobile.replace(/\D/g, ''),
        email: form.email.trim(),
        regNumber: form.regNumber.toUpperCase().replace(/[^A-Z0-9]/g, ''),
        consent: true,
        website: honeypot,
        formStartedAt: formStartedAt.current,
        turnstileToken,
      });
      if (data.paymentEnabled && data.razorpay) {
        const ok = await loadRazorpay();
        if (!ok) throw new Error('checkout-load');
        const rzp = new window.Razorpay({
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || data.razorpay.keyId,
          amount: data.razorpay.amount,
          currency: data.razorpay.currency,
          name: 'Hariram Motors',
          description: `Vehicle Service History Report — ${form.regNumber.toUpperCase()}`,
          order_id: data.razorpay.orderId,
          prefill: {
            name: form.name.trim(),
            contact: form.mobile.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, ''),
            ...(form.email.trim() ? { email: form.email.trim() } : {}),
          },
          // backdrop_color: without it Razorpay's mobile bottom-sheet
          // shows a blank white area above the sheet on iPhone Safari.
          theme: { color: '#7c3aed', backdrop_color: '#0a0a12' },
          handler: async (resp) => {
            try {
              await api.post('/service-history/verify-payment', {
                orderId: data.orderId,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              });
              setResult({ type: 'paid', orderId: data.orderId });
              toast.success('Payment successful!');
            } catch {
              toast.error('Payment received but verification pending. WhatsApp us with order ID ' + data.orderId);
              setResult({ type: 'whatsapp', orderId: data.orderId, whatsappUrl: `https://wa.me/919898558222?text=${encodeURIComponent('Hi Hariram Motors, I paid for Service History Report. My order ID is ' + data.orderId)}` });
            } finally { setSubmitting(false); }
          },
          modal: { ondismiss: () => { setSubmitting(false); toast('Payment cancelled. Your order ID is ' + data.orderId); } },
        });
        rzp.on('payment.failed', (resp) => {
          setSubmitting(false);
          toast.error(resp?.error?.description || 'Payment failed. Please try again or WhatsApp us with order ID ' + data.orderId);
        });
        rzp.open();
      } else {
        setResult({ type: 'whatsapp', orderId: data.orderId, whatsappUrl: data.whatsappUrl });
        setSubmitting(false);
      }
    } catch (error) {
      setSubmitting(false);
      // Turnstile tokens are single-use: after any failed submit the old
      // token is dead, so remount the widget for a fresh one.
      setTurnstileToken('');
      setTurnstileKey((k) => k + 1);
      toast.error(error?.response?.data?.error || 'Could not place order. Please WhatsApp us on +91 98985 58222.');
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    if (tracking) return;
    setTracking(true); setTrackResult(null);
    try {
      const { data } = await api.post('/service-history/track', {
        orderId: track.orderId.trim().toUpperCase(),
        mobile: track.mobile.replace(/\D/g, ''),
      });
      setTrackResult(data);
    } catch (error) {
      toast.error(error?.response?.data?.error || 'Order not found. Check order ID and mobile number.');
    } finally { setTracking(false); }
  };

  const statusLabel = (s) => ({
    new: 'Order received', processing: 'Report being prepared', ready: 'Report ready',
    delivered: 'Delivered', unavailable: 'Report unavailable — refund initiated',
  }[s] || s);

  if (result) {
    return (
      <div className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm text-center">
        <p className="text-5xl mb-3">{result.type === 'paid' ? '✅' : '📋'}</p>
        <h3 className="font-black text-2xl text-black dark:text-white mb-2">
          {result.type === 'paid' ? 'Payment Successful!' : 'Order Placed!'}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Your order ID</p>
        <p className="font-black text-2xl tracking-wide text-purple-600 dark:text-purple-400 mb-4">{result.orderId}</p>
        <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-6">
          {result.type === 'paid'
            ? 'Your service history report will be sent on your WhatsApp and available for download here within 24 hours (usually much faster). Save your order ID to track below.'
            : 'Tap below to confirm on WhatsApp and complete payment. Your report will be delivered on WhatsApp within 24 hours of payment. Save your order ID to track below.'}
        </p>
        {result.whatsappUrl && (
          <a href={result.whatsappUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#25D366] text-black font-bold px-7 py-3.5 rounded-full mb-4">
            Continue on WhatsApp
          </a>
        )}
        <div className="border-t border-gray-200 dark:border-white/10 pt-6 mt-2 text-left">
          <TrackForm track={track} setTrack={setTrack} onSubmit={handleTrack} tracking={tracking}
            trackResult={trackResult} statusLabel={statusLabel} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4 mb-1">
          <h2 className="font-black text-2xl text-black dark:text-white">Order Your Report</h2>
          <div className="text-right shrink-0">
            <p className="font-black text-3xl text-purple-600 dark:text-purple-400">₹{price}</p>
            <p className="text-[11px] text-gray-400">incl. GST · one-time</p>
          </div>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Report on WhatsApp + download within 24 hours. Full refund if the report is unavailable for your vehicle.
        </p>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
          style={{ display: 'none' }} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input className={inputClass} placeholder="Your name *" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required autoComplete="name" />
          <input className={inputClass} placeholder="Mobile / WhatsApp number *" inputMode="tel" value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })} required autoComplete="tel" />
          <input className={`${inputClass} sm:col-span-2 font-bold tracking-widest uppercase`}
            placeholder="Vehicle registration number *  e.g. GJ05AB1234" value={form.regNumber}
            onChange={(e) => setForm({ ...form, regNumber: e.target.value.toUpperCase() })} required />
          <input className={`${inputClass} sm:col-span-2`} type="email" placeholder="Email (optional)"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
        </div>
        <label className="flex items-start gap-2.5 mt-5 text-xs text-gray-500 dark:text-gray-400 cursor-pointer">
          <input type="checkbox" checked={form.consent}
            onChange={(e) => setForm({ ...form, consent: e.target.checked })}
            className="mt-0.5 accent-purple-600 w-4 h-4 shrink-0" />
          <span>I agree to the <a href="/terms" className="text-purple-600 underline font-semibold">Terms</a> and
            understand records are sourced from authorised workshop/OEM data via providers, availability varies by
            vehicle, and I get a full refund if the report cannot be provided.</span>
        </label>
        <Turnstile key={turnstileKey} onToken={onTurnstile} />
        <button type="submit" disabled={submitting}
          className="w-full mt-5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-bold py-4 rounded-full text-base transition-all active:scale-[0.99]">
          {submitting ? 'Please wait…' : paymentEnabled ? `Pay ₹${price} & Get Report` : `Order Report — ₹${price}`}
        </button>
        <p className="text-xs text-gray-400 text-center mt-3">
          {paymentEnabled
            ? 'Secure payment by Razorpay — UPI, cards, netbanking & wallets.'
            : 'Online payment opening soon — order now and pay easily on WhatsApp.'}
        </p>
      </form>

      <div className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
        <TrackForm track={track} setTrack={setTrack} onSubmit={handleTrack} tracking={tracking}
          trackResult={trackResult} statusLabel={statusLabel} />
      </div>
    </div>
  );
}

function TrackForm({ track, setTrack, onSubmit, tracking, trackResult, statusLabel }) {
  const steps = ['new', 'processing', 'ready', 'delivered'];
  const stepIdx = trackResult ? steps.indexOf(trackResult.fulfilmentStatus) : -1;
  return (
    <div>
      <h3 className="font-bold text-lg text-black dark:text-white mb-1">Track Your Order</h3>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Enter your order ID and mobile number to see status and download your report.</p>
      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3">
        <input className={inputClass} placeholder="Order ID e.g. HM-SH-ABC123" value={track.orderId}
          onChange={(e) => setTrack({ ...track, orderId: e.target.value.toUpperCase() })} required />
        <input className={inputClass} placeholder="Mobile number" inputMode="tel" value={track.mobile}
          onChange={(e) => setTrack({ ...track, mobile: e.target.value })} required />
        <button type="submit" disabled={tracking}
          className="bg-black dark:bg-white text-white dark:text-black font-bold px-6 py-3.5 rounded-2xl disabled:opacity-60">
          {tracking ? 'Checking…' : 'Track'}
        </button>
      </form>
      {trackResult && (
        <div className="mt-5 bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-2xl p-5">
          <div className="flex flex-wrap justify-between gap-2 text-sm mb-4">
            <span className="font-bold text-black dark:text-white">{trackResult.orderId} · {trackResult.regNumber}</span>
            <span className={trackResult.paymentStatus === 'paid' ? 'text-green-600 font-bold' : 'text-amber-600 font-bold'}>
              {trackResult.paymentStatus === 'paid' ? 'Paid' : trackResult.paymentStatus === 'refunded' ? 'Refunded' : 'Payment pending'}
            </span>
          </div>
          {trackResult.fulfilmentStatus === 'unavailable' ? (
            <p className="text-sm text-red-500 font-semibold">{statusLabel('unavailable')}. Questions? WhatsApp +91 98985 58222.</p>
          ) : (
            <ol className="flex items-center gap-1 sm:gap-2">
              {steps.map((s, i) => (
                <li key={s} className="flex-1 min-w-0">
                  <div className={`h-1.5 rounded-full ${i <= stepIdx ? 'bg-purple-600' : 'bg-gray-200 dark:bg-white/10'}`} />
                  <p className={`text-[10px] sm:text-[11px] mt-1.5 font-semibold truncate ${i <= stepIdx ? 'text-purple-600 dark:text-purple-400' : 'text-gray-400'}`}>
                    {statusLabel(s)}
                  </p>
                </li>
              ))}
            </ol>
          )}
          {trackResult.downloadPath && (
            <a href={`${API_URL}${trackResult.downloadPath}`}
              className="inline-flex mt-5 bg-purple-600 hover:bg-purple-700 text-white font-bold px-6 py-3 rounded-full text-sm">
              Download Report PDF
            </a>
          )}
        </div>
      )}
    </div>
  );
}
