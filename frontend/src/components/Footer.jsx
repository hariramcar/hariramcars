'use client';

import { useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, MapPin, Phone, Clock, Mail } from 'lucide-react';
import {
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandYoutube,
  IconBrandWhatsapp,
} from '@tabler/icons-react';

const WHATSAPP_HREF =
  'https://wa.me/919898558222?text=Hi%20Hariram%20Motors!%20I%20would%20like%20to%20inquire%20about%20a%20car.';

export default function Footer() {
  const footerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  });
  const wordY = useTransform(scrollYProgress, [0, 1], ['22%', '0%']);
  const wordOpacity = useTransform(scrollYProgress, [0, 0.8], [0.25, 1]);

  const isOpenNow = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        const now = new Date();
        const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const day = ist.getDay();
        const weekOfMonth = Math.ceil(ist.getDate() / 7);
        const isClosedSat = day === 6 && (weekOfMonth === 2 || weekOfMonth === 4);
        const minutes = ist.getHours() * 60 + ist.getMinutes();
        return !isClosedSat && minutes >= 9 * 60 + 30 && minutes <= 20 * 60;
      } catch {
        return null;
      }
    },
    () => null
  );

  return (
    <footer
      ref={footerRef}
      className="relative bg-canvas text-ink-muted overflow-hidden transition-colors duration-500"
    >
      {/* Subtle tapered luminous whisper (no harsh full-width seam) */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[min(70%,760px)] h-px bg-gradient-to-r from-transparent via-champagne/40 to-transparent"
        aria-hidden="true"
      />
      {/* Ambient corner glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 w-[520px] h-[260px] rounded-full blur-[130px] opacity-25 dark:opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.35) 0%, transparent 70%)' }}
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-16 md:pt-20 pb-8 relative z-10">
        {/* Monumental Statement Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 lg:gap-10 pb-12 md:pb-16 border-b border-line">
          <div className="max-w-2xl space-y-4">
            {isOpenNow !== null && (
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-elevated px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOpenNow ? 'bg-emerald-500 animate-pulse' : 'bg-ink-subtle'
                  }`}
                />
                {isOpenNow ? 'Showroom Open Now · Until 8:00 PM' : 'Opens 9:30 AM · Surat'}
              </span>
            )}
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.03] text-ink">
              Let&apos;s hit the{' '}
              <span className="font-editorial italic font-normal text-champagne-gradient">
                road.
              </span>
            </h2>
            <p className="text-sm sm:text-[15px] text-ink-muted max-w-lg leading-relaxed">
              Visit our Varachha showroom or message us directly for live stock photos, loan quotes, and instant RC transfer details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              href="/catalog"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#6d28d9] hover:bg-[#5b21b6] px-6 sm:px-7 text-sm font-semibold text-white shadow-[0_10px_28px_-8px_rgba(109,40,217,0.5)] transition-colors"
            >
              Explore Inventory
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] px-5 sm:px-6 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(37,211,102,0.45)] transition-colors"
            >
              <IconBrandWhatsapp size={18} stroke={2} />
              WhatsApp Us
            </a>
            <Link
              href="/sell-your-car"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong bg-surface-elevated px-5 sm:px-6 text-sm font-semibold text-ink hover:border-champagne hover:text-champagne transition-colors"
            >
              Sell Your Car
            </Link>
          </div>
        </div>

        {/* Columns (All live SEO & legal links preserved) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 py-12 md:py-14">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block" aria-label="Hariram Motors">
              <div className="relative w-56 h-[86px]">
                <Image
                  src="/navbar-logo-light.png"
                  alt="Hariram Motors"
                  fill
                  sizes="224px"
                  className="object-contain object-left block dark:hidden"
                />
                <Image
                  src="/navbar-logo.png"
                  alt="Hariram Motors"
                  fill
                  sizes="224px"
                  className="object-contain object-left hidden dark:block brand-logo-mark"
                />
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-ink-muted max-w-sm">
              Surat&apos;s premier destination for curated luxury and certified pre-owned vehicles. Built on trust since 2020, transparently priced with full RTO documentation.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://www.instagram.com/hariram_motors?igsh=MTljZmdmOXFvbHRncQ%3D%3D&utm_source=qr"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface-elevated text-ink-muted hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:border-transparent hover:text-white transition-all"
              >
                <IconBrandInstagram size={18} stroke={1.6} />
              </a>
              <a
                href="https://www.facebook.com/share/192ndW3BAW/?mibextid=wwXIfr"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface-elevated text-ink-muted hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white transition-all"
              >
                <IconBrandFacebook size={18} stroke={1.6} />
              </a>
              <a
                href="https://youtube.com/@harirammotors?si=QgG9YbGyDO2HbCGS"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface-elevated text-ink-muted hover:bg-[#FF0000] hover:border-[#FF0000] hover:text-white transition-all"
              >
                <IconBrandYoutube size={18} stroke={1.6} />
              </a>
            </div>
          </div>

          {/* Showroom */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-subtle mb-4">
              Showroom
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Home', href: '/' },
                { label: 'Our Inventory', href: '/catalog' },
                { label: 'About Us', href: '/about' },
                { label: 'Contact', href: '/contact' },
                { label: 'Book a Test Drive', href: '/catalog' },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="hover:text-ink transition-colors inline-flex items-center gap-1 group">
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services (SEO-rich routes preserved from live footer) */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-subtle mb-4">
              Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Used Cars in Surat', href: '/used-cars-surat' },
                { label: 'Sell Your Car in Surat', href: '/sell-your-car-surat' },
                { label: 'Exchange Car', href: '/sell-your-car?mode=exchange' },
                { label: 'Car Loan in Surat', href: '/car-loan-surat' },
                { label: 'Car Insurance in Surat', href: '/car-insurance-surat' },
                { label: 'WhatsApp Car Alerts', href: '/car-alerts' },
                { label: 'Service History Check', href: '/vehicle-service-history-check' },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-ink transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Visit Us */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-subtle mb-4">
              Visit Us
            </h3>
            <ul className="space-y-3.5 text-sm">
              <li className="flex items-start gap-3">
                <span className="inline-flex h-8 w-8 rounded-full bg-champagne-soft text-champagne items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="h-4 w-4" />
                </span>
                <a
                  href="https://maps.app.goo.gl/x78uQPe6dTPCW4uE6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-ink transition-colors leading-relaxed"
                >
                  Simada Canal, BRTS Rd, near Setubandh Hills, Varachha, Surat 395006
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 rounded-full bg-champagne-soft text-champagne items-center justify-center shrink-0">
                  <Phone className="h-4 w-4" />
                </span>
                <a href="tel:+919898558222" className="tabular-nums hover:text-ink transition-colors">
                  +91 98985 58222
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 rounded-full bg-champagne-soft text-champagne items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </span>
                <a href="mailto:hariramcar@gmail.com" className="hover:text-ink transition-colors break-all">
                  hariramcar@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-3">
                <span className="inline-flex h-8 w-8 rounded-full bg-champagne-soft text-champagne items-center justify-center shrink-0 mt-0.5">
                  <Clock className="h-4 w-4" />
                </span>
                <span>
                  Mon – Sun: 9:30 AM – 8:00 PM
                  <br />
                  <span className="text-xs text-ink-subtle">2nd &amp; 4th Saturday Closed</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Monumental Display Wordmark — bold & crystal-clear in BOTH Light & Dark mode, zero clipping */}
        <div
          className="relative border-t border-line pt-8 pb-6 md:pt-10 md:pb-8 overflow-x-clip overflow-y-visible"
          aria-hidden="true"
        >
          {/* Ambient halo behind wordmark */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] h-[70%] rounded-full blur-[70px] bg-[#7c3aed]/12 dark:bg-[#7c3aed]/25"
            aria-hidden="true"
          />

          <motion.div
            style={{ y: wordY, opacity: wordOpacity }}
            className="relative z-10 flex flex-col items-center gap-3 will-change-transform"
          >
            <div className="flex items-center justify-center flex-nowrap w-full gap-[0.22em] sm:gap-[0.34em] text-[clamp(1.32rem,6.8vw,7rem)] font-black uppercase tracking-[0.04em] leading-[1.12] select-none">
              <span className="text-transparent bg-clip-text bg-gradient-to-b from-[#140b29] via-[#2b175c] to-[#5b21b6] dark:from-[#ffffff] dark:via-[#f3e8ff] dark:to-[#c4b5fd] drop-shadow-[0_4px_18px_rgba(91,33,182,0.16)] dark:drop-shadow-[0_6px_28px_rgba(167,139,250,0.28)]">
                HARIRAM
              </span>
              <span
                className="inline-block h-[0.14em] w-[0.14em] shrink-0 rotate-45 rounded-[2px] bg-gradient-to-br from-[#6d28d9] to-[#a855f7] dark:from-[#f3e8ff] dark:to-[#7c3aed] shadow-[0_0_16px_rgba(109,40,217,0.45)] dark:shadow-[0_0_24px_rgba(196,181,253,0.75)]"
                aria-hidden="true"
              />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] dark:from-[#c4b5fd] dark:via-[#a78bfa] dark:to-[#7c3aed] drop-shadow-[0_4px_20px_rgba(109,40,217,0.24)] dark:drop-shadow-[0_6px_30px_rgba(124,58,237,0.42)]">
                MOTORS
              </span>
            </div>

            <p className="font-mono text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.3em] text-ink-subtle text-center">
              Est. 2020 · Certified Pre-Owned · Surat
            </p>
          </motion.div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="pt-5 border-t border-line pb-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-subtle font-mono">
          <p>© {new Date().getFullYear()} Hariram Motors. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <span className="h-3 w-px bg-line-strong" aria-hidden="true" />
            <Link href="/terms" className="hover:text-ink transition-colors">
              Terms of Use
            </Link>
          </div>
          <p className="tracking-[0.14em] uppercase">Varachha · Surat · Gujarat</p>
        </div>

        {/* Agency Branding — Webiox Digital Solutions */}
        <div className="pt-4 pb-20 sm:pb-4 border-t border-line/60 flex items-center justify-center">
          <a
            href="https://wa.me/919664736245?text=Hi%20Webiox!%20I%20visited%20Hariram%20Motors%20website%20and%20would%20like%20to%20build%20a%20website."
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Website crafted by Webiox Digital Solutions"
            className="group inline-flex items-center gap-2.5 rounded-full border border-line bg-surface-elevated/70 hover:border-[#377a9b]/60 px-3.5 py-1.5 transition-all duration-300 hover:shadow-[0_6px_20px_-8px_rgba(14,94,100,0.35)]"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-subtle group-hover:text-ink transition-colors">
              Designed &amp; Built by
            </span>
            <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 ring-1 ring-black/5 dark:ring-white/15 shadow-xs transition-transform duration-300 group-hover:scale-[1.03]">
              <Image
                src="/webiox-logo.png"
                alt="Webiox Digital Solutions"
                width={90}
                height={24}
                className="h-[18px] w-auto object-contain"
              />
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle group-hover:text-[#377a9b] dark:group-hover:text-[#ffc312] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
