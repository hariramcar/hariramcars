'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, BellRing } from 'lucide-react';
import { IconBrandWhatsapp } from '@tabler/icons-react';
import {
  formatPrice,
  formatKms,
  extractImageUrl,
  getOptimizedImage,
  getCarInquiryLink,
} from '@/lib/utils';
import { EASE_ATELIER } from '@/lib/animations';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'SUV', label: 'SUV' },
  { id: 'Sedan', label: 'Sedan' },
  { id: 'Hatchback', label: 'Hatchback' },
  { id: 'MUV', label: 'MUV' },
  { id: 'Automatic', label: 'Automatic' },
  { id: 'CNG', label: 'CNG' },
];

export default function FleetGridSection({ cars = [] }) {
  const [activeTab, setActiveTab] = useState('all');

  const filteredCars = useMemo(() => {
    if (activeTab === 'all') return cars.slice(0, 8);
    if (activeTab === 'Automatic') {
      return cars
        .filter((c) => /auto|cvt|amt|dct/i.test(c.transmission || ''))
        .slice(0, 8);
    }
    if (activeTab === 'CNG') {
      return cars.filter((c) => /cng/i.test(c.fuelType || '')).slice(0, 8);
    }
    return cars
      .filter((c) => (c.bodyType || '').toLowerCase() === activeTab.toLowerCase())
      .slice(0, 8);
  }, [cars, activeTab]);

  // Only show tabs that actually have matches (keep 'all' always)
  const visibleTabs = useMemo(() => {
    return FILTER_TABS.filter((tab) => {
      if (tab.id === 'all') return true;
      if (tab.id === 'Automatic') {
        return cars.some((c) => /auto|cvt|amt|dct/i.test(c.transmission || ''));
      }
      if (tab.id === 'CNG') {
        return cars.some((c) => /cng/i.test(c.fuelType || ''));
      }
      return cars.some((c) => (c.bodyType || '').toLowerCase() === tab.id.toLowerCase());
    });
  }, [cars]);

  return (
    <section
      id="fleet"
      style={{ contentVisibility: 'visible' }}
      className="relative py-12 md:py-16 bg-canvas border-t border-line overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[220px] rounded-full blur-[110px] opacity-30 dark:opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.28) 0%, transparent 72%)' }}
      />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header Row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: EASE_ATELIER }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-champagne mb-2.5 flex items-center gap-2.5">
              <span className="h-px w-6 bg-champagne" aria-hidden="true" />
              01 · Curated Stock · Surat
            </p>
            <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.04] text-ink">
              Find your next{' '}
              <span className="text-champagne-gradient">
                verified car.
              </span>
            </h2>
          </div>

          <p className="text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-md">
            Every vehicle passes a 100-point mechanical &amp; legal check before listing. Filter live stock by body style or jump straight to your budget below.
          </p>
        </motion.div>

        {/* Category Filter Pills (with animated layoutId active pill) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 hide-scrollbar">
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`relative h-10 px-5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${isActive
                    ? 'text-champagne-ink font-semibold'
                    : 'text-ink-muted border border-line bg-surface-elevated hover:border-champagne/45 hover:text-ink'
                  }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="fleet-filter-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-champagne shadow-[0_8px_20px_-6px_rgba(109,40,217,0.5)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}

          <span className="ml-auto hidden lg:inline-flex items-center rounded-full border border-line bg-surface-elevated px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle tabular-nums shrink-0">
            Showing {filteredCars.length} of {cars.length}
          </span>
          <Link
            href="/catalog"
            className="ml-auto lg:ml-2 hidden sm:inline-flex items-center gap-1.5 h-10 px-4 text-xs font-mono uppercase tracking-[0.14em] text-champagne hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Full Catalog
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Reel 2 Watermark-Year Studio Card Grid */}
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredCars.map((car, i) => {
              const year = car.registerYear || car.year || '';
              const rawImg = car.images?.[0] ? extractImageUrl(car.images[0]) : '/placeholder-car.svg';
              const imgUrl = rawImg.startsWith('/') ? rawImg : getOptimizedImage(rawImg, 640, 78);
              const href = car.isDemo ? '/catalog' : `/catalog/${car.slug}`;
              const waUrl = getCarInquiryLink(car, process.env.NEXT_PUBLIC_WHATSAPP || '+919898558222');

              return (
                <motion.div
                  layout
                  key={`${activeTab}-${car._id}`}
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    duration: 0.42,
                    delay: Math.min(i * 0.045, 0.28),
                    ease: EASE_ATELIER,
                  }}
                >
                  <div className="group relative flex flex-col justify-between h-full rounded-[1.75rem] bg-surface-elevated border border-line hover:border-champagne/55 p-4 sm:p-5 overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-18px_rgba(109,40,217,0.22)]">
                    {/* OVERSIZED WATERMARK YEAR — unclipped top-right header layer */}
                    {year && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute top-2.5 right-4 font-bold tracking-[-0.06em] leading-none text-[1.95rem] text-ink/[0.08] dark:text-ink/[0.11] tabular-nums transition-all duration-500 group-hover:text-champagne/25 group-hover:scale-105"
                      >
                        {year}
                      </span>
                    )}

                    <Link href={href} data-cursor="VIEW" className="block relative z-10">
                      {/* Top Model Label + Fuel Badge on Right */}
                      <div className="mb-3.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subtle truncate pr-20">
                          {car.make}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1.5">
                          <h3 className="text-[17px] font-bold tracking-[-0.02em] text-ink truncate group-hover:text-champagne transition-colors">
                            {car.model}
                          </h3>
                          <span className="shrink-0 font-mono text-[9px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-champagne-soft text-champagne border border-champagne/25 leading-tight">
                            {car.fuelType || 'Petrol'}
                          </span>
                        </div>
                      </div>

                      {/* Crisp Rounded Vehicle Photo (100% unobstructed) */}
                      <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-surface-subtle shadow-[0_12px_28px_-12px_rgba(18,14,28,0.25)]">
                        <Image
                          src={imgUrl}
                          alt={`${car.make} ${car.model} ${year}`}
                          fill
                          unoptimized={!imgUrl.startsWith('/')}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover object-[50%_88%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
                        />
                      </div>
                    </Link>

                    {/* Bottom Price + WhatsApp Circle + View Pill CTA */}
                    <div className="relative z-10 mt-5 pt-4 border-t border-line flex items-end justify-between gap-2">
                      <Link href={href} className="min-w-0">
                        <p className="text-xl font-bold tracking-[-0.025em] text-ink tabular-nums leading-none">
                          {formatPrice(car.price)}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-ink-subtle tabular-nums truncate">
                          {[car.transmission, car.kms ? formatKms(car.kms) : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </Link>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Chat on WhatsApp about ${car.make} ${car.model}`}
                          title="WhatsApp Inquiry"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_6px_16px_-4px_rgba(37,211,102,0.5)] hover:bg-[#1ebe5d] hover:scale-105 active:scale-95 transition-all shrink-0"
                        >
                          <IconBrandWhatsapp size={18} stroke={2} />
                        </a>

                        <Link
                          href={href}
                          className="inline-flex h-9 items-center gap-1 rounded-full bg-ink px-4 text-xs font-semibold text-canvas group-hover:bg-champagne group-hover:text-champagne-ink transition-colors shrink-0"
                        >
                          View
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Bottom Budget Finder + Stock Alert Strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: EASE_ATELIER }}
          className="mt-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 rounded-3xl border border-line bg-surface-elevated p-5 sm:p-6 shadow-[0_14px_40px_-24px_rgba(109,40,217,0.18)]"
        >
          <div className="space-y-2.5">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-champagne font-semibold">
              Shop by Budget
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Under ₹5 Lakh', href: '/catalog?maxPrice=500000' },
                { label: '₹5 – 10 Lakh', href: '/catalog?minPrice=500000&maxPrice=1000000' },
                { label: '₹10 Lakh+', href: '/catalog?minPrice=1000000' },
                { label: 'Automatic', href: '/catalog?transmission=Automatic' },
                { label: 'CNG', href: '/catalog?fuelType=CNG' },
              ].map((b) => (
                <Link
                  key={b.label}
                  href={b.href}
                  className="inline-flex h-9 items-center rounded-full border border-line-strong bg-canvas px-4 text-xs font-semibold text-ink hover:border-champagne hover:text-champagne transition-colors"
                >
                  {b.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 lg:justify-end shrink-0">
            <Link
              href="/car-alerts"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-canvas px-5 text-xs sm:text-sm font-semibold text-ink hover:border-champagne hover:text-champagne transition-colors"
            >
              <BellRing className="h-4 w-4 text-champagne" />
              Get Stock Alerts
            </Link>
            <Link
              href="/catalog"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#6d28d9] hover:bg-[#5b21b6] px-6 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(109,40,217,0.5)] transition-all active:scale-[0.97]"
            >
              Browse Full Inventory
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
