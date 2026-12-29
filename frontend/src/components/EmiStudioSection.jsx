'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { IconBrandWhatsapp } from '@tabler/icons-react';
import { formatPrice, extractImageUrl, getOptimizedImage, getWhatsAppLink } from '@/lib/utils';
import { EASE_ATELIER } from '@/lib/animations';

const TENURES = [36, 48, 60, 72];
const RATES = [9.5, 10.5, 12];

export default function EmiStudioSection({ cars = [] }) {
  const [heroOverride, setHeroOverride] = useState(null);
  const selectableCars = useMemo(() => {
    if (!heroOverride) return cars;
    if (cars.some((c) => c._id === heroOverride._id)) return cars;
    return [heroOverride, ...cars];
  }, [cars, heroOverride]);

  const [selectedId, setSelectedId] = useState(cars[0]?._id || '');
  const [tenureMonths, setTenureMonths] = useState(60);
  const [downPercent, setDownPercent] = useState(20);
  const [interestRate, setInterestRate] = useState(10.5);
  const [highlightPulse, setHighlightPulse] = useState(false);

  // Allow HeroSection "Calculate EMI" button to pre-select the exact active showcase car
  useEffect(() => {
    const onSelectCar = (e) => {
      const payload = e.detail;
      const targetId = typeof payload === 'string' ? payload : payload?._id;
      const targetSlug = typeof payload === 'object' ? payload?.slug : null;
      const targetMake = typeof payload === 'object' ? String(payload?.make || '').toLowerCase() : '';
      const targetModel = typeof payload === 'object' ? String(payload?.model || '').toLowerCase() : '';

      const match =
        (targetId && cars.find((c) => c._id === targetId)) ||
        (targetSlug && cars.find((c) => c.slug === targetSlug)) ||
        (targetMake &&
          targetModel &&
          cars.find(
            (c) =>
              String(c.make || '').toLowerCase() === targetMake &&
              String(c.model || '').toLowerCase() === targetModel
          ));

      if (match) {
        setHeroOverride(null);
        setSelectedId(match._id);
      } else if (payload && typeof payload === 'object' && payload._id && payload.price) {
        setHeroOverride({
          ...payload,
          images: payload.cutout ? [payload.cutout] : [],
        });
        setSelectedId(payload._id);
      } else if (targetId) {
        setSelectedId(targetId);
      }

      setHighlightPulse(true);
      setTimeout(() => setHighlightPulse(false), 1100);
    };
    window.addEventListener('select-emi-car', onSelectCar);
    return () => window.removeEventListener('select-emi-car', onSelectCar);
  }, [cars]);

  const car = selectableCars.find((c) => c._id === selectedId) || selectableCars[0];
  const carPrice = Number(car?.price || 1000000);

  const { downAmount, loanPrincipal, monthlyEmi, totalInterest } = useMemo(() => {
    const dp = Math.round((carPrice * downPercent) / 100);
    const P = Math.max(0, carPrice - dp);
    const r = interestRate / 12 / 100;
    const n = tenureMonths;
    if (P <= 0) return { downAmount: dp, loanPrincipal: 0, monthlyEmi: 0, totalInterest: 0 };
    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPay = emi * n;
    return {
      downAmount: dp,
      loanPrincipal: P,
      monthlyEmi: Math.round(emi),
      totalInterest: Math.round(totalPay - P),
    };
  }, [carPrice, downPercent, tenureMonths, interestRate]);

  const totalCost = Math.max(1, loanPrincipal + totalInterest);
  const principalPct = Math.round((loanPrincipal / totalCost) * 100);
  const sliderFillPct = ((downPercent - 10) / (70 - 10)) * 100;

  if (!car) return null;

  const rawImg = car.images?.[0] ? extractImageUrl(car.images[0]) : '/placeholder-car.svg';
  const imgUrl = rawImg.startsWith('/') ? rawImg : getOptimizedImage(rawImg, 900, 80);
  const yr = car.registerYear || car.year || '';
  const waMessage = `Hi Hariram Motors! I checked EMI on the ${car.make} ${car.model} (${yr}) priced at ${formatPrice(carPrice)}. With ${downPercent}% down (${formatPrice(downAmount)}) for ${tenureMonths} months at ${interestRate}%, my est. EMI is ${formatPrice(monthlyEmi)}/mo. Please share loan details!`;
  const waUrl = getWhatsAppLink(process.env.NEXT_PUBLIC_WHATSAPP || '+919898558222', waMessage);

  return (
    <section
      id="emi-studio"
      style={{ contentVisibility: 'visible' }}
      className="relative scroll-mt-24 py-12 md:py-16 bg-surface-elevated border-t border-line overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Split Interactive Card */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: EASE_ATELIER }}
          className={`rounded-[1.75rem] sm:rounded-[2.25rem] border bg-canvas p-5 sm:p-10 lg:p-12 shadow-[0_24px_70px_-24px_rgba(109,40,217,0.16)] grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 lg:gap-12 items-center transition-all duration-500 ${highlightPulse
              ? 'border-champagne ring-4 ring-champagne/25'
              : 'border-line'
            }`}
        >
          {/* LEFT: Heading + Live Vehicle Preview */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-champagne mb-2.5 flex items-center gap-2.5">
                <span className="h-px w-6 bg-champagne" aria-hidden="true" />
                02 · Finance Studio
              </p>
              <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.035em] leading-[1.06] text-ink">
                Estimate your{' '}
                <span className="text-champagne-gradient">
                  monthly EMI.
                </span>
              </h2>
              <p className="mt-2.5 text-sm sm:text-[15px] text-ink-muted max-w-md">
                Pick any car in our showroom, tune your down payment &amp; loan tenure, and send the exact quote straight to WhatsApp.
              </p>
            </div>

            {/* Live Selected Vehicle Preview */}
            <div className="relative aspect-[16/10] w-full rounded-3xl overflow-hidden border border-line bg-surface-subtle">
              <AnimatePresence mode="wait">
                <motion.div
                  key={car._id}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: EASE_ATELIER }}
                  className="absolute inset-0"
                >
                  <Image
                    src={imgUrl}
                    alt={`${car.make} ${car.model}`}
                    fill
                    unoptimized={!imgUrl.startsWith('/')}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className={
                      imgUrl.startsWith('/hero-cutouts/')
                        ? 'object-contain object-center p-4 pb-16'
                        : 'object-cover object-[50%_88%]'
                    }
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#c4b5fd]">
                        {car.make} · {yr}
                      </p>
                      <p className="text-xl font-bold tracking-[-0.02em]">{car.model}</p>
                    </div>
                    <p className="text-lg font-bold text-[#c4b5fd] tabular-nums">
                      {formatPrice(carPrice)}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-subtle">
              12+ Partner Banks · Low Down Payment · Fast 2-Hr Approval
            </p>
          </div>

          {/* RIGHT: Interactive Controls + Huge Readout + WhatsApp CTA */}
          <div className="lg:col-span-6 space-y-6">
            {/* Car Dropdown */}
            <div className="space-y-2">
              <label
                htmlFor="emi-car-select"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subtle"
              >
                01 · Select Vehicle
              </label>
              <select
                id="emi-car-select"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-12 w-full rounded-2xl border border-line-strong bg-surface-elevated px-4 text-sm sm:text-[15px] font-semibold text-ink outline-none focus:border-champagne cursor-pointer"
              >
                {selectableCars.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.make} {c.model} ({c.registerYear || c.year}) — {formatPrice(c.price)}
                  </option>
                ))}
              </select>
            </div>

            {/* Term Length Pill Toggles + Rate Pills */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subtle">
                  02 · Loan Tenure
                </p>
                <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-subtle p-1">
                  {RATES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setInterestRate(r)}
                      aria-pressed={interestRate === r}
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold transition-colors cursor-pointer tabular-nums ${interestRate === r
                          ? 'bg-champagne text-champagne-ink'
                          : 'text-ink-muted hover:text-ink'
                        }`}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                {TENURES.map((mo) => {
                  const active = tenureMonths === mo;
                  return (
                    <button
                      key={mo}
                      type="button"
                      onClick={() => setTenureMonths(mo)}
                      aria-pressed={active}
                      className={`h-10 sm:h-11 px-1 rounded-xl font-mono text-[11px] sm:text-sm font-semibold border transition-all cursor-pointer tabular-nums whitespace-nowrap ${active
                          ? 'border-champagne bg-champagne text-champagne-ink shadow-[0_8px_20px_-6px_rgba(109,40,217,0.5)]'
                          : 'border-line bg-surface-elevated text-ink-muted hover:border-champagne/50 hover:text-ink'
                        }`}
                    >
                      {mo} mo
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Down Payment Range Slider (Zero extra dependencies) */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="emi-down-slider"
                  className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subtle"
                >
                  03 · Down Payment
                </label>
                <p className="text-sm font-bold text-ink tabular-nums">
                  {downPercent}%{' '}
                  <span className="font-normal text-ink-muted">({formatPrice(downAmount)})</span>
                </p>
              </div>
              <div className="relative py-2 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full bg-champagne transition-[width] duration-75"
                    style={{ width: `${sliderFillPct}%` }}
                  />
                </div>
                <input
                  id="emi-down-slider"
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={downPercent}
                  onChange={(e) => setDownPercent(Number(e.target.value))}
                  aria-label="Down payment percentage"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 rounded-full border-2 border-champagne bg-canvas shadow-md"
                  style={{ left: `${sliderFillPct}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[9.5px] text-ink-subtle tabular-nums">
                <span>10%</span>
                <span>40%</span>
                <span>70%</span>
              </div>
            </div>

            {/* Readout Box with Visual Principal vs Interest Split */}
            <div className="rounded-2xl border border-champagne/25 bg-champagne-soft p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-champagne mb-1">
                    Estimated Monthly Payment
                  </p>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`${monthlyEmi}-${tenureMonths}-${interestRate}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-ink tabular-nums leading-none"
                    >
                      {formatPrice(monthlyEmi)}
                      <span className="text-sm font-medium text-ink-muted ml-1">/mo</span>
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="text-xs text-ink-muted space-y-1 sm:text-right font-mono tabular-nums">
                  <p>
                    Loan: <strong className="text-ink">{formatPrice(loanPrincipal)}</strong>
                  </p>
                  <p>
                    Interest ({interestRate}%):{' '}
                    <strong className="text-champagne">{formatPrice(totalInterest)}</strong>
                  </p>
                </div>
              </div>

              {/* Principal vs Interest Stacked Bar */}
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full overflow-hidden bg-champagne/20 flex">
                  <motion.div
                    initial={false}
                    animate={{ width: `${principalPct}%` }}
                    transition={{ duration: 0.4, ease: EASE_ATELIER }}
                    className="h-full bg-champagne"
                  />
                </div>
                <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-ink-subtle tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-champagne" />
                    Principal {principalPct}%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-champagne/30" />
                    Interest {100 - principalPct}%
                  </span>
                </div>
              </div>
            </div>

            {/* 1-Tap Prefilled WhatsApp CTA + Full Finance Link — always side-by-side */}
            <div className="grid grid-cols-[1.4fr_1fr] sm:flex sm:flex-row gap-2 sm:gap-2.5">
              <motion.a
                whileTap={{ scale: 0.97 }}
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:flex-1 flex h-12 sm:h-13 items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] px-3 sm:px-5 text-white text-xs sm:text-sm font-semibold transition-colors shadow-[0_10px_26px_-8px_rgba(37,211,102,0.5)] whitespace-nowrap"
              >
                <IconBrandWhatsapp size={17} stroke={2} className="shrink-0 sm:w-[19px] sm:h-[19px]" />
                <span className="sm:hidden">WhatsApp Plan</span>
                <span className="hidden sm:inline">Get This EMI Plan on WhatsApp</span>
              </motion.a>
              <motion.div whileTap={{ scale: 0.97 }} className="sm:shrink-0">
                <Link
                  href="/finance"
                  className="inline-flex w-full h-12 sm:h-13 items-center justify-center gap-1 sm:gap-1.5 rounded-full border border-line-strong bg-canvas px-3 sm:px-5 text-xs sm:text-sm font-semibold text-ink hover:border-champagne hover:text-champagne transition-colors whitespace-nowrap"
                >
                  <span>Full Details</span>
                  <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                </Link>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
