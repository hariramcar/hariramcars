'use client';
import { useEffect, useState } from 'react';
import { Eye, MessageCircle, Phone, TrendingUp, AlertTriangle, IndianRupee, ShieldCheck, FileSearch, Users } from 'lucide-react';
import api from '@/lib/api';

const inr = (n) => n == null ? '—' : n >= 100000 ? `₹${(n/100000).toFixed(2)}L` : `₹${Number(n).toLocaleString('en-IN')}`;
const Box = ({ title, sub, children }) => (
  <div className="bg-[#12121a] border border-white/5 rounded-2xl p-4 sm:p-5 shadow-xl min-w-0">
    <h2 className="text-base font-bold text-white">{title}</h2>
    {sub && <p className="text-xs text-gray-400 mt-0.5 mb-3">{sub}</p>}
    {children}
  </div>
);
const Bars = ({ rows }) => !rows?.length ? <p className="text-xs text-gray-500">Collecting from 21 Dec 2026…</p> : (
  <div className="space-y-2">{rows.map(r => (
    <div key={r.name} className="flex items-center gap-2 text-xs">
      <span className="w-28 shrink-0 truncate text-gray-300">{r.name}</span>
      <div className="flex-1 bg-white/5 rounded-full h-2 overflow-hidden"><div className="h-2 bg-purple-500 rounded-full" style={{ width: `${Math.max(6, r.count / rows[0].count * 100)}%` }} /></div>
      <span className="w-8 text-right text-white font-semibold">{r.count}</span>
    </div>))}</div>
);
const CarTable = ({ rows, empty }) => !rows?.length ? <p className="text-xs text-gray-500">{empty}</p> : (
  <div className="overflow-x-auto -mx-1 px-1"><table className="w-full text-xs min-w-[420px]">
    <thead><tr className="text-gray-500 text-left"><th className="py-1 pr-2">Car</th><th>Views</th><th>WA</th><th>Call</th><th>TD</th><th>Price</th><th>Days</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.slug} className="border-t border-white/5 text-gray-300">
      <td className="py-1.5 pr-2"><a className="text-purple-300 hover:underline" href={`/catalog/${r.slug}`} target="_blank" rel="noreferrer">{r.title}</a></td>
      <td>{r.views}</td><td>{r.whatsapp}</td><td>{r.calls}</td><td>{r.testDrive}</td><td>{inr(r.price)}</td><td>{r.daysInStock ?? '—'}</td></tr>)}</tbody>
  </table></div>
);

export default function BusinessDashboard() {
  const [d, setD] = useState(null);
  const [ins, setIns] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    api.get('/analytics/business').then(r => setD(r.data)).catch(() => setErr(true));
    fetch('/api/admin-insurance', { headers: { Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}` } })
      .then(r => r.ok ? r.json() : []).then(cars => {
        const now = Date.now(), b = { expired: 0, d30: 0, d60: 0, d90: 0, nodate: 0 };
        (Array.isArray(cars) ? cars : []).forEach(c => {
          if (!c.insuranceExpiry) return b.nodate++;
          const days = Math.ceil((new Date(c.insuranceExpiry) - now) / 864e5);
          if (days < 0) b.expired++; else if (days <= 30) b.d30++; else if (days <= 60) b.d60++; else if (days <= 90) b.d90++;
        });
        setIns(b);
      }).catch(() => {});
  }, []);
  if (err) return <Box title="Business Dashboard" sub="Data will appear after backend deploy."><p className="text-xs text-gray-500">Collecting from 21 Dec 2026…</p></Box>;
  if (!d) return <div className="h-40 bg-white/5 rounded-2xl animate-pulse" />;
  const t = d.traffic, ev = d.eventsByType || {};
  const period = [['Today', t.today], ['7 Days', t.week], ['30 Days', t.month]];
  return (
    <div className="space-y-4 sm:space-y-6">
      <Box title="Business Dashboard" sub="Car views, enquiries & search demand collecting from 21 Dec 2026. Leads, stock & orders use existing records.">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {period.map(([label, v]) => <div key={label} className="bg-white/[0.03] rounded-xl p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-gray-500">{label}</p>
            <p className="text-lg sm:text-2xl font-bold text-white">{v.visitors}</p>
            <p className="text-[10px] text-gray-400">visitors · {v.pageViews} views</p></div>)}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-center">
          {[[Eye, 'Car Views', ev.car_view || 0], [MessageCircle, 'WhatsApp Clicks', ev.whatsapp_click || 0], [Phone, 'Call Clicks', ev.call_click || 0], [TrendingUp, 'Test Drive Clicks', ev.test_drive_click || 0]].map(([Icon, label, v]) => (
            <div key={label} className="bg-white/[0.03] rounded-xl p-3"><Icon size={16} className="mx-auto text-purple-400" /><p className="text-lg font-bold text-white mt-1">{v}</p><p className="text-[10px] text-gray-400">{label} (30d)</p></div>))}
        </div>
      </Box>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <Box title="Most Viewed Cars" sub="Views vs enquiries per car (30 days)"><CarTable rows={d.mostViewed} empty="Collecting from 21 Dec 2026…" /></Box>
        <Box title="⚠️ High Views, No Enquiry" sub="Check price / photos for these cars"><CarTable rows={d.highViewsNoEnquiry} empty="None yet — good, or data still collecting." /></Box>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <Box title="Leads by Type (30 days)" sub={`${d.leads.total30d} messages · ${d.leads.unread} unread · ${d.leads.read} read`}>
          <Bars rows={Object.entries(d.leads.byType).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)} />
          <p className="text-xs text-gray-400 mt-3">Sell requests: {Object.entries(d.leads.sellByStatus).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>
          <p className="text-xs text-gray-400 mt-1">Traffic source: {d.sources.map(s => `${s.name} ${s.count}`).join(' · ') || 'collecting…'}</p>
          <p className="text-xs text-gray-400 mt-1">Device: {d.devices.map(s => `${s.name} ${s.count}`).join(' · ') || 'collecting…'}</p>
        </Box>
        <Box title="Customer Demand" sub="What buyers search in catalogue filters">
          <p className="text-[11px] font-semibold text-gray-400 mb-1">Brand</p><Bars rows={d.demand.brand} />
          <p className="text-[11px] font-semibold text-gray-400 mt-3 mb-1">Budget</p><Bars rows={d.demand.budget} />
          <p className="text-[11px] font-semibold text-gray-400 mt-3 mb-1">Fuel / Transmission</p>
          <Bars rows={[...d.demand.fuel, ...d.demand.transmission].sort((a, b) => b.count - a.count).slice(0, 6)} />
        </Box>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <Box title="Stock Health" sub={`${d.stock.count} cars · value ${inr(d.stock.value)} · avg ${inr(d.stock.avgPrice)}`}>
          <Bars rows={Object.entries(d.stock.ageing).map(([name, count]) => ({ name: `${name} days`, count }))} />
          <p className="text-[11px] font-semibold text-gray-400 mt-3 mb-1">Oldest in stock</p>
          <div className="space-y-1">{d.stock.oldest.slice(0, 5).map(c => <div key={c.slug} className="flex justify-between text-xs text-gray-300 gap-2"><span className="truncate">{c.title}</span><span className="shrink-0">{inr(c.price)} · {c.daysInStock}d</span></div>)}</div>
        </Box>
        <div className="space-y-4 sm:space-y-6">
          <Box title="Insurance Expiry Pipeline" sub="Renewal calling opportunity">
            {ins ? <div className="grid grid-cols-5 gap-2 text-center">{[['Expired', ins.expired, 'text-red-400'], ['≤30d', ins.d30, 'text-orange-400'], ['≤60d', ins.d60, 'text-amber-400'], ['≤90d', ins.d90, 'text-emerald-400'], ['No date', ins.nodate, 'text-gray-400']].map(([l, v, c]) => <div key={l} className="bg-white/[0.03] rounded-xl p-2"><p className={`text-lg font-bold ${c}`}>{v}</p><p className="text-[10px] text-gray-400">{l}</p></div>)}</div> : <p className="text-xs text-gray-500">Loading…</p>}
          </Box>
          <Box title="Service History Orders" sub="Paid revenue from report orders">
            <div className="flex items-center gap-4 text-sm text-gray-300 flex-wrap">
              <span className="flex items-center gap-1"><FileSearch size={15} className="text-purple-400" />{d.serviceHistory.orders} orders</span>
              <span>{d.serviceHistory.paid} paid</span><span>{d.serviceHistory.pending} pending</span><span>{d.serviceHistory.delivered} delivered</span>
              <span className="flex items-center gap-1 font-bold text-emerald-400"><IndianRupee size={15} />{d.serviceHistory.revenue.toLocaleString('en-IN')}</span>
            </div>
          </Box>
          <Box title="Top Pages (30 days)"><Bars rows={d.topPages} /></Box>
        </div>
      </div>
    </div>
  );
}
