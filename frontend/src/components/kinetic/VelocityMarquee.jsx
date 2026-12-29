'use client';

import { useRef } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
  useVelocity,
  useAnimationFrame,
  useReducedMotion,
} from 'framer-motion';

function MarqueeRow({ items, baseVelocity = -3, outlined = false, compact = false }) {
  const reducedMotion = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 360 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1400], [0, 4.5], { clamp: false });
  const skewX = useTransform(smoothVelocity, [-1200, 1200], [-4, 4], { clamp: true });

  const directionFactor = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reducedMotion) return;
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) directionFactor.current = -1;
    else if (vf > 0) directionFactor.current = 1;
    moveBy += directionFactor.current * moveBy * Math.min(Math.abs(vf), 4);

    let next = baseX.get() + moveBy;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const x = useTransform(baseX, (v) => `${v}%`);

  return (
    <div className="overflow-hidden whitespace-nowrap select-none [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      <motion.div
        style={reducedMotion ? undefined : { x, skewX }}
        className="flex items-center will-change-transform w-max"
      >
        {[...items, ...items, ...items, ...items].map((label, i) => (
          <span
            key={`${label}-${i}`}
            className={`inline-flex items-center uppercase font-semibold leading-none ${
              compact
                ? 'gap-5 px-4 text-xs sm:text-[13px] font-mono tracking-[0.18em]'
                : 'gap-8 px-6 text-[clamp(2rem,5.4vw,4.8rem)] tracking-[-0.04em]'
            } ${
              outlined
                ? 'text-transparent [-webkit-text-stroke:1px_var(--line-strong)]'
                : compact
                  ? 'text-white/95'
                  : 'text-ink/90'
            }`}
          >
            <span>{label}</span>
            <span
              className={`inline-block rounded-full shrink-0 ${
                compact ? 'h-1.5 w-1.5 bg-[#e9d5ff]' : 'h-2.5 w-2.5 bg-champagne'
              }`}
              aria-hidden="true"
            />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export default function VelocityMarquee({ variant = 'ribbon' }) {
  if (variant === 'ribbon') {
    return (
      <section
        aria-label="Hariram Motors trust highlights"
        style={{ contentVisibility: 'visible' }}
        className="relative py-4 sm:py-4.5 bg-[#6d28d9] border-y border-[#7c3aed] overflow-hidden"
      >
        <MarqueeRow
          items={[
            '100-Point Certified',
            '3,600+ Happy Families',
            'Zero Hidden Fees',
            '29-Min Cash Payout',
            'Instant RC Transfer',
            '4.3★ Google Rated',
            'Varachha · Surat',
          ]}
          baseVelocity={-1.8}
          compact={true}
        />
      </section>
    );
  }

  return (
    <section
      aria-label="Brand highlights"
      className="relative py-12 md:py-16 border-b border-line bg-canvas overflow-hidden space-y-3 md:space-y-4"
    >
      <MarqueeRow
        items={['Hariram Motors', '100-Point Certified', 'Surat Atelier', 'Est. 2020']}
        baseVelocity={-2.2}
        outlined={false}
      />
      <MarqueeRow
        items={['Zero Hidden Fees', '29-Min Cash Payout', 'Instant RC Transfer', '3,600+ Families']}
        baseVelocity={1.9}
        outlined={true}
      />
    </section>
  );
}
