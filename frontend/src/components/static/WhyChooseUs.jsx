'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { ArrowUpRight, ShieldCheck, FileCheck2, Zap } from 'lucide-react';
import { EASE_ATELIER } from '@/lib/animations';

const STACK_CARDS = [
  {
    index: '01',
    icon: ShieldCheck,
    eyebrow: 'Hariram Certified',
    title: '100-Point Inspection. Zero Surprises.',
    desc: 'Engine, chassis, paint depth, flood check, and genuine odometer verified before any car hits our floor. Non-major accidental car guarantee only — honest, transparent condition reports.',
    cta: 'Meet Our Team',
    href: '/about',
    image: '/standard-inspection.jpg',
    imgClass: 'object-cover object-top',
    surface: 'bg-[#6d28d9] text-white border-[#7c3aed]',
    eyebrowCls: 'text-[#e9d5ff]',
    descCls: 'text-white/80',
    btnCls: 'bg-white text-[#4c1d95] hover:bg-[#f3e8ff]',
    metrics: [
      { value: '100+', label: 'Checks' },
      { value: '100%', label: 'Transparent' },
      { value: 'Zero', label: 'Major Accidents' },
    ],
    metricCls: 'border-white/20 bg-white/10 text-white',
    topOffset: 'top-[78px] sm:top-24 lg:top-28',
    zIndex: 'z-10',
  },
  {
    index: '02',
    icon: FileCheck2,
    eyebrow: 'Zero Paperwork Stress',
    title: 'Instant Loan & Full RC Transfer.',
    desc: 'Direct tie-ups with leading Indian banks for fast approvals, low down payments, insurance renewal, and complete RTO transfer under one roof.',
    cta: 'Get Insurance Quote',
    href: '/insurance',
    image: '/standard-finance-rc-v2.jpg',
    imgClass: 'object-cover object-top',
    surface: 'bg-[#ffffff] text-[#120e1c] border-[#6d28d9]/20 dark:bg-[#151122] dark:text-[#f7f5fc] dark:border-white/15',
    eyebrowCls: 'text-[#6d28d9] dark:text-[#c4b5fd]',
    descCls: 'text-[#4e465f] dark:text-[#b2abc4]',
    btnCls: 'bg-[#6d28d9] text-white hover:bg-[#5b21b6]',
    metrics: [
      { value: '12+', label: 'Banks' },
      { value: '2-Hr', label: 'Approval' },
      { value: '100%', label: 'RTO Handled' },
    ],
    metricCls: 'border-[#6d28d9]/18 bg-[#f5f2fc] text-[#120e1c] dark:border-white/15 dark:bg-white/[0.06] dark:text-white',
    topOffset: 'top-[92px] sm:top-28 lg:top-32',
    zIndex: 'z-20',
  },
  {
    index: '03',
    icon: Zap,
    eyebrow: 'Instant Buyback · Surat',
    title: 'Sell Your Car in 29 Minutes.',
    desc: 'Free doorstep inspection anywhere in Surat, fair market valuation with zero commission, and same-day bank transfer with Aadhaar e-Sign RC.',
    cta: 'Get Free Valuation',
    href: '/sell-your-car',
    image: '/standard-sell-car.jpg',
    imgClass: 'object-cover object-top',
    surface: 'bg-[#120b24] text-white border-white/15',
    eyebrowCls: 'text-[#c4b5fd]',
    descCls: 'text-white/75',
    btnCls: 'bg-[#7c3aed] text-white hover:bg-[#6d28d9]',
    metrics: [
      { value: '29 Min', label: 'Inspection' },
      { value: 'Same-Day', label: 'Payout' },
      { value: '₹0', label: 'Commission' },
    ],
    metricCls: 'border-white/15 bg-white/[0.06] text-white',
    topOffset: 'top-[106px] sm:top-32 lg:top-36',
    zIndex: 'z-30',
  },
];

function StandardStackCard({ card, index, total }) {
  const wrapperRef = useRef(null);
  const Icon = card.icon;
  const isLast = index === total - 1;

  // Scroll-linked physical deck depth on BOTH mobile & desktop (always-mounted ref)
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start end', 'end start'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.3 });

  // Card settles up when entering, then softly recedes into stack as the next card glides over it
  const cardScale = useTransform(
    smooth,
    isLast ? [0, 0.32, 1] : [0, 0.32, 0.66, 1],
    isLast ? [0.93, 1, 1] : [0.93, 1, 1, 0.94]
  );
  const cardY = useTransform(smooth, [0, 0.32], [28, 0]);
  const cardOpacity = useTransform(
    smooth,
    isLast ? [0, 0.2] : [0, 0.2, 0.72, 1],
    isLast ? [0.75, 1] : [0.75, 1, 1, 0.86]
  );
  const imgScale = useTransform(smooth, [0.05, 0.5, 1], [1.1, 1.02, 1.0]);

  return (
    <div ref={wrapperRef} className={`sticky ${card.topOffset} ${card.zIndex}`}>
      <motion.div
        style={{
          scale: cardScale,
          y: cardY,
          opacity: cardOpacity,
          transformOrigin: 'center top',
        }}
        className={`group rounded-[1.75rem] sm:rounded-[2.25rem] border overflow-hidden shadow-[0_28px_70px_-20px_rgba(18,14,28,0.28)] will-change-transform ${card.surface}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center p-5 sm:p-10 lg:p-14">
          <div className="lg:col-span-6 space-y-4 sm:space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, ease: EASE_ATELIER }}
              className="flex items-center gap-3"
            >
              <span className={`font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] ${card.eyebrowCls}`}>
                {card.index} · {card.eyebrow}
              </span>
            </motion.div>

            <motion.h3
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.52, delay: 0.05, ease: EASE_ATELIER }}
              className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.032em] leading-[1.06]"
            >
              {card.title}
            </motion.h3>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.52, delay: 0.1, ease: EASE_ATELIER }}
              className={`text-[13.5px] sm:text-base leading-relaxed max-w-lg ${card.descCls}`}
            >
              {card.desc}
            </motion.p>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-lg">
              {card.metrics.map((m, mi) => (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, y: 14, scale: 0.94 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.42, delay: 0.12 + mi * 0.06, ease: EASE_ATELIER }}
                  className={`rounded-xl sm:rounded-2xl border px-2 py-2 sm:px-4 sm:py-3 backdrop-blur-sm transition-transform duration-300 group-hover:-translate-y-0.5 ${card.metricCls}`}
                >
                  <p className="text-[13px] sm:text-lg font-bold tracking-[-0.02em] leading-tight tabular-nums whitespace-nowrap">
                    {m.value}
                  </p>
                  <p className="mt-1 font-mono text-[8.5px] sm:text-[10px] uppercase tracking-[0.04em] sm:tracking-[0.1em] leading-tight opacity-80">
                    {m.label}
                  </p>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.22, ease: EASE_ATELIER }}
              className="pt-1 sm:pt-2"
            >
              <motion.div whileTap={{ scale: 0.95 }} className="inline-block">
                <Link
                  href={card.href}
                  className={`inline-flex h-11 sm:h-12 items-center gap-2 rounded-full px-6 sm:px-7 text-xs sm:text-sm font-semibold transition-all duration-300 hover:shadow-lg ${card.btnCls}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{card.cta}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </motion.div>
            </motion.div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              <motion.div
                style={{ scale: imgScale }}
                className="relative w-full h-full will-change-transform"
              >
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className={`${card.imgClass || 'object-cover'} transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]`}
                />
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function WhyChooseUs() {
  return (
    <section
      style={{ contentVisibility: 'visible' }}
      className="relative py-12 md:py-16 bg-canvas border-t border-line overflow-x-clip"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.6, ease: EASE_ATELIER }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8 md:mb-10"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-champagne mb-2.5 flex items-center gap-2.5">
              <span className="h-px w-6 bg-champagne" aria-hidden="true" />
              03 · The Hariram Standard
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.06] text-ink">
              Why Thousands{' '}
              <span className="text-champagne-gradient">
                Trust Us
              </span>
            </h2>
          </div>

          <p className="text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-md">
            Serving families across Gujarat since 2020 with verified vehicles, honest pricing, and smooth doorstep-to-RTO support.
          </p>
        </motion.div>

        {/* Sticky Full-Width Color-Block Stacking Cards (Mobile + Tablet + Desktop) */}
        <div className="space-y-6 sm:space-y-8 pb-4">
          {STACK_CARDS.map((card, idx) => (
            <StandardStackCard
              key={card.index}
              card={card}
              index={idx}
              total={STACK_CARDS.length}
            />
          ))}
        </div>

        {/* Compact 4-Step Buying Journey */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { step: '01', title: 'Shortlist Online', desc: 'Filter live stock, check real photos & specs.' },
            { step: '02', title: 'Inspect & Drive', desc: 'Visit Varachha showroom for a full test drive.' },
            { step: '03', title: 'Easy Loan & RC', desc: 'Fast bank approval, insurance & RTO transfer.' },
            { step: '04', title: 'Drive Home Happy', desc: 'Clean handover with complete paperwork.' },
          ].map((s, idx) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_ATELIER }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="rounded-2xl border border-line hover:border-champagne/45 bg-surface-elevated p-4 sm:p-5 flex flex-col gap-1.5 transition-colors hover:shadow-[0_14px_34px_-16px_rgba(109,40,217,0.22)]"
            >
              <span className="font-mono text-[10.5px] sm:text-[11px] font-bold tracking-[0.16em] text-champagne inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-champagne" aria-hidden="true" />
                STEP {s.step}
              </span>
              <h4 className="font-display text-sm sm:text-[15px] font-bold text-ink leading-snug">
                {s.title}
              </h4>
              <p className="text-xs leading-relaxed text-ink-muted">
                {s.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
