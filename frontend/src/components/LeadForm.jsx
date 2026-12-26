'use client';

import { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { trackEvent } from '@/lib/track';
import Turnstile, { TURNSTILE_SITE_KEY } from './Turnstile';

// Shared lead form for Finance / Insurance / Test Drive.
// Leads are saved to the existing admin Messages inbox with a clear
// subject line, and the customer can also continue on WhatsApp.
export default function LeadForm({ type, title, subtitle, fields = [], context = '' }) {
  const [form, setForm] = useState({ name: '', phone: '' });
  const [extra, setExtra] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const formStartedAt = useRef(0);
  useEffect(() => { formStartedAt.current = Date.now(); }, []);

  const inputClass =
    'w-full min-w-0 box-border bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3.5 text-sm text-black dark:text-white outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-600/20 transition-all placeholder-gray-400';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const phone = form.phone.replace(/\s+/g, '').replace(/^\+91/, '');
    if (!form.name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
      toast.error('Please enter your name and a valid 10-digit mobile number');
      return;
    }
    const lines = [`[${type}] New lead from hariramcars.com`];
    if (context) lines.push(context);
    fields.forEach((f) => {
      if (extra[f.name]) lines.push(`${f.label}: ${extra[f.name]}`);
    });

    setSubmitting(true);
    try {
      await api.post('/messages', { name: form.name.trim(), phone, message: lines.join('\n'), website: honeypot, formStartedAt: formStartedAt.current, turnstileToken });
      trackEvent('lead', { meta: { leadType: type } });
      setDone(true);
      toast.success('Request received! We will call you shortly.');
    } catch {
      toast.error('Could not submit. Please call or WhatsApp us on +91 98985 58222.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-3xl p-8 text-center">
        <p className="text-4xl mb-3">✅</p>
        <h3 className="font-bold text-xl text-black dark:text-white mb-2">Request received!</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-5">
          Thank you, {form.name.split(' ')[0]}. Our team will call you on {form.phone} shortly
          (9:30 AM – 8:00 PM, closed 2nd &amp; 4th Saturday).
        </p>
        <a
          href={`https://wa.me/919898558222?text=${encodeURIComponent(`Hi Hariram Motors, I just submitted a ${type} request on your website. My name is ${form.name}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-[#25D366] text-black font-bold px-6 py-3 rounded-full"
        >
          Continue on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
      <h3 className="font-bold text-2xl text-black dark:text-white">{title}</h3>
      {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-6">{subtitle}</p>}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          className={inputClass}
          placeholder="Your name *" autoComplete="name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          className={inputClass}
          placeholder="Mobile number (10 digit) *" autoComplete="tel-national" maxLength={13}
          inputMode="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          required
        />
        {fields.map((f) => (
          <label key={f.name} className="block min-w-0">
            <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">{f.label}</span>
            {f.options ? (
            <select
              key={f.name}
              className={inputClass}
              value={extra[f.name] || ''}
              onChange={(e) => setExtra({ ...extra, [f.name]: e.target.value })}
            >
              <option value="">{f.label}</option>
              {f.options.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
            ) : (
            <input
              className={inputClass}
              type={f.type || 'text'}
              placeholder={f.label}
              value={extra[f.name] || ''}
              onChange={(e) => setExtra({ ...extra, [f.name]: e.target.value })}
            />
            )}
          </label>
        ))}
      </div>
      <Turnstile onToken={setTurnstileToken} />
      <button
        type="submit"
        disabled={submitting}
        className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold py-4 rounded-full text-base transition-all"
      >
        {submitting ? 'Submitting…' : 'Request a Callback'}
      </button>
      <p className="text-xs text-gray-400 text-center mt-3">
        No spam. We call only about your request.
      </p>
    </form>
  );
}
