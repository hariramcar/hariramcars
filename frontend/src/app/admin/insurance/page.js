'use client';

import { useEffect, useMemo, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

// Stable identity for a car across sorting/filtering/devices (prefers backend key).
const carKey = (c) => {
  if (c.key) return c.key;
  const reg = String(c.registration || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (reg.length >= 8) return `reg:${reg}`;
  if (c.slug) return `slug:${c.slug}`;
  if (c.permalink) return `link:${c.permalink}`;
  return `spec:${c.year}|${c.make}|${c.model}|${c.variant || ''}|${c.price}|${c.km || ''}`.toLowerCase();
};

const DAY = 86400000;

function bucketOf(expiry, now, fallbackBucket) {
  if (fallbackBucket) return fallbackBucket;
  if (!expiry) return 'nodate';
  const days = Math.ceil((new Date(expiry) - now) / DAY);
  if (days < 0) return 'expired';
  if (days <= 30) return 'd30';
  if (days <= 60) return 'd60';
  if (days <= 90) return 'd90';
  return 'later';
}

const BUCKETS = [
  { key: 'expired', label: 'Expired — Call First', color: '#ef4444', bg: 'bg-red-500/10 border-red-500/30 text-red-400' },
  { key: 'd30', label: 'Expiring in 30 Days', color: '#f59e0b', bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400' },
  { key: 'd60', label: 'Expiring in 60 Days', color: '#a855f7', bg: 'bg-purple-500/10 border-purple-500/30 text-purple-400' },
  { key: 'd90', label: 'Expiring in 90 Days', color: '#6366f1', bg: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' },
  { key: 'later', label: 'Later', color: '#22c55e', bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' },
  { key: 'nodate', label: 'No Date / Unparsed', color: '#9ca3af', bg: 'bg-gray-500/10 border-gray-500/30 text-gray-400' },
];

export default function AdminInsurancePage() {
  const [cars, setCars] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [called, setCalled] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [waBusy, setWaBusy] = useState('');
  const [waMsg, setWaMsg] = useState('');
  const [confirmKind, setConfirmKind] = useState(null);

  const load = () => {
    setLoading(true); setError(false);
    api.get('/whatsapp-automation/insurance/live')
      .then((res) => {
        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        setCars(items);
        const initialCalled = {};
        items.forEach((c) => {
          if (c.called) initialCalled[carKey(c)] = true;
        });
        setCalled(initialCalled);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const checkWhatsAppStatus = async () => {
    setWaBusy('status');
    setWaMsg('Checking WhatsApp automation status…');
    try {
      const { data } = await api.get('/whatsapp-automation/status');
      const insPdf = data.templates?.insuranceDailyPdf?.status || 'UNKNOWN';
      const leadsPdf = data.templates?.leadsDailyPdf?.status || 'UNKNOWN';
      setWaMsg(
        `Configured: ${data.configured ? 'Yes' : 'No'} · API: ${data.graphVersion} · Cron secret: ${data.cronConfigured ? 'Set' : 'Missing'} · Auto-send: ${data.dailyAutomationEnabled ? `On (${data.dailySendHourIst}:00 IST)` : 'Off'} · Insurance PDF template: ${insPdf} · Leads PDF template: ${leadsPdf} · Team recipients: ${data.recipientCounts?.insuranceTeam || 0}/${data.recipientCounts?.leadsTeam || 0}`
      );
    } catch (err) {
      setWaMsg(`⚠️ Status check failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setWaBusy('');
    }
  };

  const triggerDailyPdf = async (kind) => {
    setConfirmKind(null);
    setWaBusy(kind);
    const isInsurance = kind === 'insurance';
    setWaMsg(isInsurance ? 'Generating & sending daily insurance PDF…' : 'Generating & sending daily leads PDF…');
    try {
      const endpoint = isInsurance ? '/whatsapp-automation/insurance' : '/whatsapp-automation/leads';
      const { data } = await api.post(endpoint, { mode: 'daily_pdf_team' });
      if (data.deduped) {
        setWaMsg(`ℹ️ ${isInsurance ? 'Insurance' : 'Leads'} daily PDF was already sent today.`);
      } else {
        const failed = (data.results || []).filter((r) => !r.sent && !r.deduped);
        const failNote = failed.length
          ? ` · ${failed.length} failed (${failed.map((f) => `${f.toMasked || 'recipient'}: ${f.error || 'error'}`).join('; ')})`
          : '';
        setWaMsg(
          `✅ Sent ${data.sentCount || 0} ${isInsurance ? 'insurance' : 'leads'} PDF message(s) for ${data.date}.${failNote}`
        );
      }
    } catch (err) {
      setWaMsg(`⚠️ Send failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setWaBusy('');
    }
  };

  const now = useMemo(() => new Date(new Date().toDateString()), []);
  const withBucket = useMemo(
    () => cars.map((c) => ({ ...c, bucket: bucketOf(c.insuranceExpiry, now, c.bucket) })),
    [cars, now]
  );
  const counts = useMemo(() => {
    const m = {};
    withBucket.forEach((c) => { m[c.bucket] = (m[c.bucket] || 0) + 1; });
    return m;
  }, [withBucket]);
  const maxCount = Math.max(1, ...Object.values(counts));

  const visible = withBucket
    .filter((c) => filter === 'all' || c.bucket === filter)
    .filter((c) => `${c.make} ${c.model} ${c.registration || ''}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.insuranceExpiry || '9999').localeCompare(b.insuranceExpiry || '9999'));

  const toggleCalled = async (key) => {
    const nextVal = !called[key];
    setCalled(prev => ({ ...prev, [key]: nextVal })); // optimistic, shared via server
    try {
      await api.put('/admin-tools/insurance-called', { key, called: nextVal });
    } catch {
      setCalled(prev => ({ ...prev, [key]: !nextVal }));
      toast.error('Could not save Called mark — check connection');
    }
  };

  const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
  const daysLeft = (d) => (d ? Math.ceil((new Date(d) - now) / DAY) : null);

  return (
    <div className="p-4 sm:p-8 max-w-[1400px] mx-auto">
      <h1 className="text-3xl font-black text-white">🛡️ Insurance Reminders</h1>
      <p className="text-gray-400 mt-1 mb-6">
        Live calling list from active website inventory. Call expired &amp; expiring-soon cars first for renewal opportunities.
      </p>

      {/* WhatsApp Daily PDF Automation Panel */}
      <div className="bg-white/[0.03] border border-emerald-500/20 rounded-3xl p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-white text-base">Daily WhatsApp PDF Automation</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Powered by live database records · isolated from Accounting · env-configured recipients &amp; restart-safe dedupe.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={checkWhatsAppStatus}
              disabled={!!waBusy}
              className="px-3.5 py-2 rounded-full text-xs font-bold border border-white/15 text-gray-200 hover:bg-white/10 disabled:opacity-50"
            >
              {waBusy === 'status' ? 'Checking…' : 'Check Status'}
            </button>
            {confirmKind === 'insurance' ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => triggerDailyPdf('insurance')}
                  disabled={!!waBusy}
                  className="px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  Confirm Insurance PDF
                </button>
                <button onClick={() => setConfirmKind(null)} className="px-2.5 py-2 rounded-full text-xs text-gray-400 hover:text-white">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmKind('insurance')}
                disabled={!!waBusy}
                className="px-3.5 py-2 rounded-full text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50"
              >
                {waBusy === 'insurance' ? 'Sending…' : 'Send Insurance PDF'}
              </button>
            )}
            {confirmKind === 'leads' ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => triggerDailyPdf('leads')}
                  disabled={!!waBusy}
                  className="px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  Confirm Leads PDF
                </button>
                <button onClick={() => setConfirmKind(null)} className="px-2.5 py-2 rounded-full text-xs text-gray-400 hover:text-white">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmKind('leads')}
                disabled={!!waBusy}
                className="px-3.5 py-2 rounded-full text-xs font-bold bg-white/10 text-white hover:bg-white/20 disabled:opacity-50"
              >
                {waBusy === 'leads' ? 'Sending…' : 'Send Leads PDF'}
              </button>
            )}
          </div>
        </div>
        {waMsg && (
          <p className="mt-3 text-xs text-gray-200 bg-black/30 border border-white/10 rounded-xl px-3.5 py-2.5 break-words">
            {waMsg}
          </p>
        )}
      </div>

      {error && <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center justify-between gap-3"><span>⚠ Could not load live insurance cars — counts below are not real zeros.</span><button onClick={load} className="px-3 py-1.5 rounded-lg bg-red-500/20 font-bold shrink-0">Retry</button></div>}
      {loading && <div className="h-40 bg-white/5 rounded-3xl animate-pulse mb-8" />}
      {/* Graph */}
      <div className="bg-white/[0.03] border border-purple-500/20 rounded-3xl p-6 mb-8">
        <h2 className="font-bold text-white mb-5">Insurance Expiry Overview — {loading ? 'Loading…' : error ? '⚠ could not load' : `${cars.length} cars`}</h2>
        <div className="space-y-3">
          {BUCKETS.map((b) => (
            <button key={b.key} onClick={() => setFilter(filter === b.key ? 'all' : b.key)} className="w-full flex items-center gap-3 text-left group">
              <span className="w-28 sm:w-44 shrink-0 text-xs sm:text-sm text-gray-300 group-hover:text-white">{b.label}</span>
              <span className="flex-1 h-7 bg-white/5 rounded-full overflow-hidden">
                <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${((counts[b.key] || 0) / maxCount) * 100}%`, background: `linear-gradient(90deg, ${b.color}, #7c3aed)` }} />
              </span>
              <span className="w-10 text-right font-black text-white">{counts[b.key] || 0}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-4">Tap a bar to filter the calling list. Tap again to show all.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-full text-sm font-bold border ${filter === 'all' ? 'bg-purple-600 text-white border-purple-600' : 'border-white/15 text-gray-300'}`}>All ({cars.length})</button>
        {BUCKETS.map((b) => (
          <button key={b.key} onClick={() => setFilter(b.key)} className={`px-4 py-2 rounded-full text-sm font-bold border ${filter === b.key ? 'bg-purple-600 text-white border-purple-600' : 'border-white/15 text-gray-300'}`}>
            {b.label} ({counts[b.key] || 0})
          </button>
        ))}
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search car / number…" className="w-full sm:w-auto sm:ml-auto bg-white/5 border border-white/15 rounded-full px-4 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500" />
      </div>

      {/* Calling list */}
      <div className="bg-white/[0.03] border border-white/10 rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-left text-gray-400 border-b border-white/10">
                <th className="p-4">Car</th><th className="p-4">Customer</th><th className="p-4">Reg. No.</th><th className="p-4">Insurance</th>
                <th className="p-4">Expiry Date</th><th className="p-4">Status</th><th className="p-4">Share</th><th className="p-4">Called</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => {
                const b = BUCKETS.find((x) => x.key === c.bucket);
                const key = carKey(c);
                const d = daysLeft(c.insuranceExpiry);
                return (
                  <tr key={key} className={`border-b border-white/5 hover:bg-purple-500/5 ${called[key] ? 'opacity-40' : ''}`}>
                    <td className="p-4">
                      <p className="font-bold text-white">{c.year} {c.make} {c.model} {c.variant || ''}</p>
                      <p className="text-gray-500 text-xs">{[c.fuel, c.transmission, c.colour, c.km ? `${Number(c.km).toLocaleString('en-IN')} km` : null].filter(Boolean).join(' • ')}</p>
                    </td>
                    <td className="p-4">{c.customerName ? (<div><div className="font-bold text-sm">{c.customerName}</div><div className="text-xs text-gray-500">{c.customerMobile || ''}</div>{c.customerMobile && (<div className="flex gap-1.5 mt-1.5"><a href={`tel:+91${c.customerMobile}`} className="px-3 py-1 rounded-full text-xs font-bold bg-purple-600 text-white whitespace-nowrap">📞 Call</a><a href={`https://wa.me/91${c.customerMobile}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-full text-xs font-bold bg-[#25D366] text-white whitespace-nowrap">WhatsApp</a></div>)}</div>) : (<span className="text-xs text-gray-400">Website stock</span>)}</td>
                    <td className="p-4 text-gray-300">{c.registration || '—'}</td>
                    <td className="p-4 text-gray-300">{c.insuranceRaw || '—'}</td>
                    <td className="p-4 text-white font-semibold">{fmt(c.insuranceExpiry)}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full border text-xs font-bold ${b.bg}`}>
                        {c.statusText || (c.bucket === 'expired' && d !== null ? `Expired ${Math.abs(d)}d ago` : d !== null ? `${d} days left` : b.label)}
                      </span>
                    </td>
                    <td className="p-4">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`🛡️ Insurance Renewal Lead — Hariram Motors\n\nCustomer: ${c.customerName || '-'} ${c.customerMobile || ''}\nCar: ${c.year} ${c.make} ${c.model} ${c.variant || ''}\nReg. No.: ${c.registration || '-'}\nInsurance: ${c.insuranceRaw || '-'}\nExpiry: ${fmt(c.insuranceExpiry)}${d !== null ? (d < 0 ? ` (Expired ${Math.abs(d)} days ago)` : ` (${d} days left)`) : ''}\n\nPlease call the customer for new insurance policy inquiry.`)}`}
                        target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#25D366] text-white hover:bg-[#1eb856] transition-all active:scale-95 whitespace-nowrap"
                      >
                        WhatsApp Share
                      </a>
                    </td>
                    <td className="p-4">
                      <button onClick={() => toggleCalled(key)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${called[key] ? 'bg-emerald-600 text-white' : 'bg-white/10 text-gray-300 hover:bg-purple-600 hover:text-white'}`}>
                        {called[key] ? '✓ Called' : 'Mark Called'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr><td colSpan={8} className="p-8 text-center text-gray-500">{loading ? 'Loading…' : error ? 'Could not load — tap Retry above' : 'No cars in this list.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-4">Live data loaded directly from active cars in the website inventory database — updates automatically whenever cars are added, edited, or marked sold.</p>
    </div>
  );
}
