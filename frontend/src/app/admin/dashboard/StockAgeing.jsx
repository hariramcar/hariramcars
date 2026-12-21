'use client';
import { useMemo, useState } from 'react';

const money = (n) => {
  const v = Number(n || 0);
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(2)} Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)} L`;
  return `₹${v.toLocaleString('en-IN')}`;
};

const META = {
  fresh: { label: 'Fresh', range: '0–29 days', action: 'Healthy', color: '#22c55e', text: 'text-green-400' },
  watch: { label: 'Watch', range: '30–59 days', action: 'Push photos', color: '#eab308', text: 'text-yellow-400' },
  slow: { label: 'Slow', range: '60–89 days', action: 'Price check', color: '#f97316', text: 'text-orange-400' },
  urgent: { label: 'Urgent', range: '90+ days', action: 'Act now', color: '#ef4444', text: 'text-red-400' },
};
const ORDER = ['fresh', 'watch', 'slow', 'urgent'];

export default function StockAgeing({ stock }) {
  const buckets = useMemo(() => {
    const byKey = Object.fromEntries((stock?.buckets || []).map((b) => [b.key, b]));
    return ORDER.map((key) => ({ key, count: 0, value: 0, cars: [], ...byKey[key], ...META[key] }));
  }, [stock]);
  const total = stock?.count || buckets.reduce((s, b) => s + b.count, 0);
  const urgent = buckets.find((b) => b.key === 'urgent');
  const [selected, setSelected] = useState(null);
  const active = selected || (urgent?.count ? 'urgent' : 'all');
  const allCars = useMemo(
    () => buckets.flatMap((b) => (b.cars || []).map((c) => ({ ...c, bucket: b.key }))).sort((a, b) => b.daysInStock - a.daysInStock),
    [buckets]
  );
  const shown = active === 'all' ? allCars.slice(0, 10) : allCars.filter((c) => c.bucket === active);
  const maxDays = Math.max(90, ...allCars.map((c) => c.daysInStock || 0));

  // Donut segments (SVG circles with dash offsets)
  const R = 80, C = 2 * Math.PI * R;
  const segments = buckets.map((b, i) => {
    const frac = total ? b.count / total : 0;
    const before = total ? buckets.slice(0, i).reduce((sum, x) => sum + x.count, 0) / total : 0;
    return { ...b, dash: `${Math.max(0, frac * C - 3)} ${C}`, offset: -before * C };
  });

  if (!stock?.buckets?.length) return (
    <section className="bg-[#12121a] border border-white/5 rounded-2xl p-4 sm:p-5 shadow-xl">
      <h2 className="text-xl font-bold text-white">Stock Ageing</h2>
      <p className="text-xs text-gray-400 mt-1">{total} cars in stock · ageing graph updating after backend deploy…</p>
    </section>
  );
  return (
    <section className="bg-[#12121a] border border-white/5 rounded-2xl p-4 sm:p-5 shadow-xl min-w-0" aria-label="Stock ageing">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Stock Ageing</h2>
          <p className="text-xs text-gray-400 mt-0.5">How long each car is sitting · tap a colour to see those cars</p>
        </div>
        {urgent?.count > 0 && (
          <button type="button" onClick={() => setSelected('urgent')}
            className="bg-red-500 hover:bg-red-400 text-white text-xs sm:text-sm font-bold rounded-xl px-3 py-2">
            {urgent.count} URGENT&nbsp;•&nbsp;{money(urgent.value)} locked
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Donut */}
        <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 flex flex-col items-center">
          <div className="relative w-[210px] h-[210px] max-w-full">
            <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90" role="img" aria-label={`${total} cars in stock`}>
              <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="30" />
              {segments.filter((s) => s.count > 0).map((s) => (
                <circle key={s.key} cx="100" cy="100" r={R} fill="none" stroke={s.color} strokeWidth="30"
                  strokeDasharray={s.dash} strokeDashoffset={s.offset} className="cursor-pointer"
                  onClick={() => setSelected(active === s.key ? 'all' : s.key)}>
                  <title>{s.label} {s.range}: {s.count} cars</title>
                </circle>
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-4xl font-extrabold text-white leading-none">{total}</span>
              <span className="text-[11px] text-gray-400 mt-1">cars in stock</span>
              <span className="text-sm font-bold text-purple-400">{money(stock?.value)}</span>
            </div>
          </div>
          <div className="w-full mt-3 space-y-1.5">
            {buckets.map((b) => (
              <button key={b.key} type="button" onClick={() => setSelected(active === b.key ? 'all' : b.key)}
                className={`w-full flex items-center gap-2 text-xs rounded-lg px-2 py-1 text-left ${active === b.key ? 'bg-white/10' : 'hover:bg-white/5'}`}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: b.color }} />
                <span className="text-gray-300 flex-1">{b.label} {b.range}</span>
                <span className="text-white font-semibold">{b.count} ({total ? Math.round(b.count / total * 100) : 0}%)</span>
              </button>
            ))}
          </div>
        </div>

        {/* Colour cards */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-3 sm:gap-4">
          {buckets.map((b) => (
            <button key={b.key} type="button" aria-pressed={active === b.key}
              onClick={() => setSelected(active === b.key ? 'all' : b.key)}
              className={`relative overflow-hidden text-left bg-white/[0.03] border rounded-2xl p-3 sm:p-4 transition ${active === b.key ? 'border-white/50 ring-2 ring-white/20' : 'border-white/5 hover:border-white/20'}`}>
              <span className="absolute top-0 left-0 right-0 h-1.5" style={{ background: b.color }} />
              <span className="flex items-baseline justify-between gap-2 mt-1">
                <span className={`text-[11px] sm:text-xs font-extrabold tracking-wider uppercase ${b.text}`}>{b.label}</span>
                <span className="text-[10px] sm:text-xs text-gray-400">{b.range}</span>
              </span>
              <span className="block mt-1 text-white"><span className="text-3xl sm:text-5xl font-extrabold leading-none">{b.count}</span><span className="text-xs text-gray-400 ml-1">cars</span></span>
              <span className="block mt-1 text-sm sm:text-lg font-bold text-white">{money(b.value)} locked</span>
              <span className="flex items-center gap-2 mt-2">
                <span className="flex-1 bg-white/10 rounded-full h-2 overflow-hidden">
                  <span className="block h-2 rounded-full" style={{ width: `${total ? Math.max(b.count ? 6 : 0, b.count / total * 100) : 0}%`, background: b.color }} />
                </span>
                <span className={`text-[10px] sm:text-xs font-bold ${b.text}`}>{b.action}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filtered car list */}
      <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-bold text-white">
            {active === 'all' ? 'Oldest cars — action first' : `${META[active].label} cars (${shown.length})`}
          </h3>
          <div className="flex gap-1.5 flex-wrap">
            <button type="button" onClick={() => setSelected('all')}
              className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${active === 'all' ? 'bg-purple-600 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'}`}>All oldest</button>
            {buckets.map((b) => (
              <button key={b.key} type="button" onClick={() => setSelected(b.key)}
                className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${active === b.key ? 'text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'}`}
                style={active === b.key ? { background: b.color } : undefined}>{b.label} {b.count}</button>
            ))}
          </div>
        </div>
        {!shown.length ? <p className="text-xs text-gray-500">No cars in this group. 🎉</p> : (
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {shown.map((c) => (
              <div key={c.slug || c.title} className="grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(180px,1.2fr)_1fr_auto_auto] items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                <a href={`/catalog/${c.slug}`} target="_blank" rel="noreferrer" className="text-gray-200 hover:text-purple-300 hover:underline truncate">{c.title}</a>
                <span className="text-right sm:order-3 font-bold whitespace-nowrap" style={{ color: META[c.bucket].color }}>{c.daysInStock} days</span>
                <span className="sm:order-2 bg-white/10 rounded-full h-2.5 overflow-hidden">
                  <span className="block h-2.5 rounded-full" style={{ width: `${Math.max(4, c.daysInStock / maxDays * 100)}%`, background: META[c.bucket].color }} />
                </span>
                <span className="sm:order-4 text-white font-semibold whitespace-nowrap sm:w-20 text-right">{money(c.price)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] text-gray-500 mt-3">Tap a car to open its listing · price / photo / push action from there. Age counted from listing date.</p>
      </div>
    </section>
  );
}
