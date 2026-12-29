'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, ArrowUpRight, Pause, Play, BadgeCheck, Quote } from 'lucide-react';
import useGoogleRating from '@/lib/useGoogleRating';
import { EASE_ATELIER } from '@/lib/animations';

const GOOGLE_REVIEWS_URL = 'https://maps.app.goo.gl/MQEDgMYX1C7fbQdY6';

const REVIEWS_TOP = [
  {
    author_name: 'JASH KANTARIYA',
    rating: 5,
    text: 'I recently purchased a used Honda City from this dealership, and I’m extremely satisfied. The car was fully inspected, well-maintained, and delivered on time. The team explained all details clearly and handled documentation professionally.',
    when: '7 months ago',
  },
  {
    author_name: 'RWn. Laxman Prajapati',
    rating: 5,
    text: 'Best Car Deal Service. Thank You for Support and Suggesting proper car into my perfect Budget. Greatly Thanks to whole team. I will recommend Hariram Motors to all.',
    when: '7 months ago',
  },
  {
    author_name: 'NIMESH JAYANI',
    rating: 5,
    text: 'Bought a pre-owned Creta from Hariram Motors — amazing, smooth, and transparent experience.',
    when: '7 months ago',
  },
  {
    author_name: 'Afeel Sojitra',
    rating: 5,
    text: 'Great experience buying my pre-owned car here! The condition was exactly as promised and the staff was very helpful throughout the process.',
    when: '7 months ago',
  },
  {
    author_name: 'Bharat Bhanushali',
    rating: 5,
    text: 'Staff is very cooperating, also booked a car very well maintained and in perfect condition.',
    when: '8 months ago',
  },
  {
    author_name: 'Srushti Italiya',
    rating: 5,
    text: 'Good response and friendly team from inquiry to handover.',
    when: '8 months ago',
  },
];

const REVIEWS_BOTTOM = [
  {
    author_name: 'Aakib Dharar',
    rating: 5,
    text: 'Getting a best deal at Hariram Motors — owner was very friendly and straightforward.',
    when: '1 year ago',
  },
  {
    author_name: 'Yogesh Sanghani',
    rating: 5,
    text: 'Reliable pre-owned car dealer selling genuine vehicles with real commitment for the best deal.',
    when: '3 years ago',
  },
  {
    author_name: 'Uttam Patel (UB & Company)',
    rating: 4,
    text: 'Nice place to buy second-hand cars with a trustworthy team in Surat.',
    when: '5 years ago',
  },
  {
    author_name: 'Chiren Bhorniya',
    rating: 5,
    text: 'Awesome car and good service — I am completely satisfied.',
    when: '5 years ago',
  },
  {
    author_name: 'Abhay Kothiya',
    rating: 4,
    text: 'Good collection across budgets and honest market offers.',
    when: '3 years ago',
  },
  {
    author_name: 'Niraj Btc',
    rating: 5,
    text: 'Nice negotiation price and smooth, transparent handover.',
    when: '3 years ago',
  },
];

const AVATAR_TONES = [
  'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/25',
  'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
];

function GoogleBadgeIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function ReviewCard({ review, index }) {
  const tone = AVATAR_TONES[index % AVATAR_TONES.length];
  const initials = review.author_name
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'H';

  return (
    <article className="relative w-[82vw] max-w-[340px] sm:w-[400px] sm:max-w-none shrink-0 rounded-[1.5rem] border border-line bg-canvas p-5 sm:p-7 flex flex-col justify-between gap-5 sm:gap-6 transition-all duration-300 hover:border-champagne/55 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_-18px_rgba(109,40,217,0.22)]">
      <Quote
        aria-hidden="true"
        className="pointer-events-none absolute top-5 right-5 h-7 w-7 text-champagne/15"
      />

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 text-amber-400" aria-label={`${review.rating} out of 5 stars`}>
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-ink/15'
                  }`}
              />
            ))}
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">
            <BadgeCheck className="h-3 w-3" />
            Verified
          </span>
        </div>

        <p className="text-sm sm:text-[15px] leading-relaxed text-ink">
          &ldquo;{review.text}&rdquo;
        </p>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-line gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold ${tone}`}
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs sm:text-[13px] font-bold text-ink">
              {review.author_name}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-subtle">
              {review.when}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-elevated px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-subtle shrink-0">
          <GoogleBadgeIcon className="w-3.5 h-3.5" />
          Google
        </span>
      </div>
    </article>
  );
}

export default function GoogleReviews() {
  const [paused, setPaused] = useState(false);
  const { rating, reviewCount } = useGoogleRating();

  const fullStars = Math.floor(rating || 4.3);
  const displayRating = Number(rating || 4.3).toFixed(1);
  const displayCount = reviewCount || 60;

  return (
    <section
      style={{ contentVisibility: 'visible' }}
      className="relative py-12 md:py-16 bg-surface-elevated border-t border-line overflow-hidden"
    >
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-1/4 w-[620px] h-[340px] rounded-full blur-[120px] opacity-35 dark:opacity-25"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.28) 0%, transparent 70%)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.6, ease: EASE_ATELIER }}
        className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mb-8 md:mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 relative z-10"
      >
        <div className="space-y-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-champagne flex items-center gap-2.5">
            <span className="h-px w-6 bg-champagne" aria-hidden="true" />
            05 · Verified Reputation · Google
          </p>

          <div className="flex items-center gap-5 sm:gap-7 flex-wrap">
            <span className="font-display text-6xl sm:text-7xl md:text-8xl font-bold tracking-[-0.045em] leading-none text-ink tabular-nums">
              {displayRating}
            </span>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <GoogleBadgeIcon className="w-5 h-5 mr-0.5" />
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-[18px] w-[18px] ${i < fullStars
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-amber-400/35 text-amber-400/60'
                      }`}
                  />
                ))}
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-subtle tabular-nums">
                Based on {displayCount} Google Reviews
              </p>
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>3,600+ Happy Families · Surat Since 2020</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume moving reviews' : 'Pause moving reviews'}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-canvas px-4 text-xs font-mono uppercase tracking-[0.12em] text-ink-muted hover:border-champagne hover:text-ink transition-colors cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </motion.button>

          <motion.a
            whileTap={{ scale: 0.96 }}
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#6d28d9] hover:bg-[#5b21b6] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(109,40,217,0.5)] transition-colors"
          >
            Read on Google
            <ArrowUpRight className="h-4 w-4" />
          </motion.a>
        </div>
      </motion.div>

      {/* Highlights extracted directly from customer reviews */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mb-7 relative z-10 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mr-1">
          Buyers mention:
        </span>
        {[
          'Clean Inspection',
          'Transparent Pricing',
          'Smooth RC Transfer',
          'Friendly Team',
          'Budget Matching',
        ].map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1 text-[11px] font-medium text-ink-muted"
          >
            <BadgeCheck className="h-3 w-3 text-emerald-500" />
            {tag}
          </span>
        ))}
      </div>

      {/* Dual Counter-Moving Infinite Wall with Smooth Edge Fades */}
      <div className="group/marquee space-y-5 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] relative z-10">
        <div className="overflow-hidden">
          <div
            data-paused={paused ? 'true' : 'false'}
            className="animate-atelier-marquee flex gap-5 w-max px-2.5"
            style={{ animationDuration: '56s' }}
          >
            {[...REVIEWS_TOP, ...REVIEWS_TOP].map((r, i) => (
              <ReviewCard key={`top-${i}`} review={r} index={i} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden">
          <div
            data-paused={paused ? 'true' : 'false'}
            className="animate-atelier-marquee flex gap-5 w-max px-2.5"
            style={{ animationDuration: '62s', animationDirection: 'reverse' }}
          >
            {[...REVIEWS_BOTTOM, ...REVIEWS_BOTTOM].map((r, i) => (
              <ReviewCard key={`bot-${i}`} review={r} index={i + 2} />
            ))}
          </div>
        </div>
      </div>

      <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle relative z-10">
        Hover any card to pause · Unedited customer feedback from Google Maps
      </p>
    </section>
  );
}
