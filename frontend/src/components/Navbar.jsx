'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Moon,
  Menu,
  X,
  ArrowUpRight,
  Phone,
  MapPin,
} from 'lucide-react';
import { IconBrandWhatsapp } from '@tabler/icons-react';
import { useTheme } from 'next-themes';
import { EASE_ATELIER } from '@/lib/animations';

const NAV_LINKS = [
  { name: 'Home', path: '/' },
  { name: 'Inventory', path: '/catalog' },
  { name: 'Sell Car', path: '/sell-your-car' },
  { name: 'Insurance', path: '/insurance' },
  { name: 'About', path: '/about' },
];

const PHONE_DISPLAY = '+91 98985 58222';
const PHONE_HREF = 'tel:+919898558222';
const WHATSAPP_HREF =
  'https://wa.me/919898558222?text=Hi%20Hariram%20Motors!%20I%20would%20like%20to%20inquire%20about%20a%20car.';

export default function Navbar() {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onEsc);
    };
  }, [isMobileMenuOpen]);

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled ? 'py-2.5 md:py-3' : 'py-3 md:py-4'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <nav
            aria-label="Primary"
            className={`flex items-center justify-between gap-2 sm:gap-4 rounded-full px-3.5 sm:px-5 h-[64px] md:h-[70px] transition-all duration-500 ${
              scrolled
                ? 'atelier-glass shadow-[0_12px_40px_rgba(109,40,217,0.12)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)]'
                : 'bg-canvas/95 backdrop-blur-xl border border-line'
            }`}
          >
            {/* Brand Logo */}
            <Link
              href="/"
              className="flex items-center shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne rounded-full"
              aria-label="Hariram Motors — Home"
            >
              <div className="relative w-[118px] h-[46px] sm:w-[136px] sm:h-[52px] md:w-[146px] md:h-[56px] transition-opacity duration-300 group-hover:opacity-90">
                <Image
                  src="/navbar-logo-light.png"
                  alt="Hariram Motors"
                  fill
                  priority
                  sizes="150px"
                  className="object-contain object-left block dark:hidden transition-all duration-300"
                />
                <Image
                  src="/navbar-logo.png"
                  alt="Hariram Motors"
                  fill
                  priority
                  sizes="150px"
                  className="object-contain object-left hidden dark:block brand-logo-mark transition-all duration-300"
                />
              </div>
            </Link>

            {/* Desktop Center Nav */}
            <div className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive =
                  pathname === link.path ||
                  (link.path !== '/' && pathname.startsWith(link.path));
                return (
                  <Link
                    key={link.path}
                    href={link.path}
                    className={`relative px-4 py-2 text-[13px] font-medium tracking-[0.01em] rounded-full transition-colors duration-250 whitespace-nowrap ${
                      isActive
                        ? 'text-ink font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span className="relative z-10">{link.name}</span>
                    {isActive && (
                      <motion.span
                        layoutId="atelier-nav-pill"
                        transition={{ duration: 0.35, ease: EASE_ATELIER }}
                        className="absolute inset-0 rounded-full border bg-surface-subtle border-line-strong"
                      />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Action Cluster: Theme + Call Us + WhatsApp + Mobile Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {mounted && (
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    resolvedTheme === 'dark'
                      ? 'Switch to light theme'
                      : 'Switch to dark theme'
                  }
                  className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-line bg-surface-subtle/70 text-ink-muted hover:border-line-strong hover:text-ink transition-all cursor-pointer"
                >
                  {resolvedTheme === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
              )}

              <a
                href={PHONE_HREF}
                aria-label={`Call Hariram Motors at ${PHONE_DISPLAY}`}
                title={`Call ${PHONE_DISPLAY}`}
                className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:h-10 sm:w-auto sm:px-4 rounded-full border border-line-strong bg-surface-elevated text-ink hover:border-champagne hover:text-champagne text-xs font-semibold tracking-[0.01em] transition-all whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Call Us</span>
              </a>

              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with Hariram Motors on WhatsApp"
                title="WhatsApp"
                className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:h-10 sm:w-auto sm:px-4 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold tracking-[0.01em] shadow-[0_8px_20px_-6px_rgba(37,211,102,0.5)] transition-all whitespace-nowrap"
              >
                <IconBrandWhatsapp size={17} stroke={2} className="shrink-0" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="lg:hidden inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink hover:border-line-strong transition-colors cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Full-Height Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-0 z-50 lg:hidden flex justify-end"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.4, ease: EASE_ATELIER }}
              className="relative z-10 flex h-full w-full max-w-[400px] flex-col bg-canvas border-l border-line px-6 pt-6 pb-8 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-6 border-b border-line">
                <div className="relative w-[164px] h-[63px]">
                  <Image
                    src="/navbar-logo-light.png"
                    alt="Hariram Motors"
                    fill
                    sizes="164px"
                    className="object-contain object-left block dark:hidden"
                  />
                  <Image
                    src="/navbar-logo.png"
                    alt="Hariram Motors"
                    fill
                    sizes="164px"
                    className="object-contain object-left hidden dark:block brand-logo-mark"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink hover:border-line-strong cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav aria-label="Mobile" className="flex flex-col divide-y divide-line my-6">
                {NAV_LINKS.map((link, idx) => {
                  const isActive =
                    pathname === link.path ||
                    (link.path !== '/' && pathname.startsWith(link.path));
                  return (
                    <Link
                      key={link.path}
                      href={link.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="group flex items-center justify-between py-4"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                          0{idx + 1}
                        </span>
                        <span
                          className={`text-2xl font-medium tracking-[-0.025em] transition-colors ${
                            isActive
                              ? 'text-champagne'
                              : 'text-ink group-hover:text-champagne'
                          }`}
                        >
                          {link.name}
                        </span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-ink-subtle group-hover:text-champagne transition-colors" />
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto space-y-5 pt-6 border-t border-line">
                <div className="flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed">
                  <MapPin className="h-3.5 w-3.5 text-champagne shrink-0 mt-0.5" />
                  <span>
                    Simada Canal, BRTS Rd, near Setubandh Hills, Varachha, Surat 395006
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  <a
                    href={WHATSAPP_HREF}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold transition-colors"
                  >
                    <IconBrandWhatsapp size={19} stroke={2} />
                    Chat on WhatsApp
                  </a>
                  <a
                    href={PHONE_HREF}
                    className="flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface-elevated text-ink hover:border-champagne hover:text-champagne text-sm font-semibold transition-colors"
                  >
                    <Phone className="h-4 w-4" />
                    Call {PHONE_DISPLAY}
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
