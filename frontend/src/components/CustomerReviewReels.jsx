'use client';

import { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ArrowUpRight,
  BadgeCheck,
  Star,
} from 'lucide-react';
import { IconBrandWhatsapp } from '@tabler/icons-react';
import ReelVideo from '@/components/ReelVideo';
import { getWhatsAppLink } from '@/lib/utils';
import { EASE_ATELIER } from '@/lib/animations';

// 100% Native local HD MP4 stories — ZERO YouTube logo, ZERO ads, ZERO external tracking
const REELS = [
  {
    id: 'DgmF4biNGBY',
    src: '/review-reels/DgmF4biNGBY.mp4',
    poster: '/review-reels/DgmF4biNGBY.jpg',
    name: 'Shaileshbhai Khunt',
    car: 'Hyundai Creta',
    city: 'Surat Delivery',
    category: 'SUV',
  },
  {
    id: 'DgUj4tuhTLK',
    src: '/review-reels/DgUj4tuhTLK.mp4',
    poster: '/review-reels/DgUj4tuhTLK.jpg',
    name: 'Gaurang Patel',
    car: 'Mahindra XUV300',
    city: 'Vadodara',
    category: 'SUV',
  },
  {
    id: 'DfRb_58hV32',
    src: '/review-reels/DfRb_58hV32.mp4',
    poster: '/review-reels/DfRb_58hV32.jpg',
    name: 'Happy Customer',
    car: 'Kia Sonet',
    city: 'Surat Delivery',
    category: 'SUV',
  },
  {
    id: 'DfMUFJINBpj',
    src: '/review-reels/DfMUFJINBpj.mp4',
    poster: '/review-reels/DfMUFJINBpj.jpg',
    name: 'Happy Customer',
    car: 'Hyundai Creta',
    city: 'Ahmedabad',
    category: 'SUV',
  },
  {
    id: 'DfMTwjLNcDK',
    src: '/review-reels/DfMTwjLNcDK.mp4',
    poster: '/review-reels/DfMTwjLNcDK.jpg',
    name: 'Happy Customer',
    car: 'Hyundai Creta',
    city: 'Surat Delivery',
    category: 'SUV',
  },
  {
    id: 'DfJmdzFh0Ov',
    src: '/review-reels/DfJmdzFh0Ov.mp4',
    poster: '/review-reels/DfJmdzFh0Ov.jpg',
    name: 'Happy Customer',
    car: 'Tata Harrier',
    city: 'Ahmedabad',
    category: 'SUV',
  },
  {
    id: 'DfJh3xntKxv',
    src: '/review-reels/DfJh3xntKxv.mp4',
    poster: '/review-reels/DfJh3xntKxv.jpg',
    name: 'Happy Customer',
    car: 'MG Windsor EV',
    city: 'Surat Delivery',
    category: 'Compact',
  },
  {
    id: 'De6bxMCN3OL',
    src: '/review-reels/De6bxMCN3OL.mp4',
    poster: '/review-reels/De6bxMCN3OL.jpg',
    name: 'Happy Customer',
    car: 'Hyundai i20',
    city: 'Surat Delivery',
    category: 'Compact',
  },
  {
    id: 'De6TVw9t0MH',
    src: '/review-reels/De6TVw9t0MH.mp4',
    poster: '/review-reels/De6TVw9t0MH.jpg',
    name: 'Happy Customer',
    car: 'Tata Tigor',
    city: 'Surat Delivery',
    category: 'Compact',
  },
  {
    id: 'De6KFZ0BV5Q',
    src: '/review-reels/De6KFZ0BV5Q.mp4',
    poster: '/review-reels/De6KFZ0BV5Q.jpg',
    name: 'Happy Customer',
    car: 'Mahindra XUV700',
    city: 'Surat Delivery',
    category: 'SUV',
  },
  {
    id: 'DeyenCItHOD',
    src: '/review-reels/DeyenCItHOD.mp4',
    poster: '/review-reels/DeyenCItHOD.jpg',
    name: 'Happy Customer',
    car: 'Tata Tigor',
    city: 'Kutch',
    category: 'Compact',
  },
  {
    id: 'DeWRmTdteU6',
    src: '/review-reels/DeWRmTdteU6.mp4',
    poster: '/review-reels/DeWRmTdteU6.jpg',
    name: 'Gopalbhai',
    car: 'Hyundai i20',
    city: 'Talaja',
    category: 'Compact',
  },
];

const FILTERS = [
  { id: 'all', label: 'All Stories' },
  { id: 'SUV', label: 'SUVs' },
  { id: 'Compact', label: 'Hatch / Sedan / EV' },
];

function ReelTheaterModal({ reels, activeIndex, onClose, onSelectIndex }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  const active = reels[activeIndex];

  const goPrev = useCallback(() => {
    onSelectIndex((activeIndex - 1 + reels.length) % reels.length);
  }, [activeIndex, reels.length, onSelectIndex]);

  const goNext = useCallback(() => {
    onSelectIndex((activeIndex + 1) % reels.length);
  }, [activeIndex, reels.length, onSelectIndex]);

  // Lock page scroll & support keyboard shortcuts
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) {
          v.play().catch(() => { });
          setIsPlaying(true);
        } else {
          v.pause();
          setIsPlaying(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, goNext, goPrev]);

  // Restart playback cleanly whenever active story changes
  useEffect(() => {
    setProgress(0);
    setIsPlaying(true);
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.muted = isMuted;
      v.play().catch(() => { });
    }
    window.dispatchEvent(new CustomEvent('stop-all-reels'));
    window.dispatchEvent(new CustomEvent('video-unmuted', { detail: { src: 'reel-theater' } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => { });
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    const next = !isMuted;
    setIsMuted(next);
    if (v) v.muted = next;
  };

  const handleSeek = (e) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    v.currentTime = pct * v.duration;
    setProgress(pct * 100);
  };

  if (!active) return null;

  const modelQuery = active.car.split(' ').slice(-1)[0];
  const waUrl = getWhatsAppLink(
    process.env.NEXT_PUBLIC_WHATSAPP || '+919898558222',
    `Hi Hariram Motors! I just watched ${active.name}'s ${active.car} delivery reel. I'm interested in a similar car!`
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/92 backdrop-blur-xl p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${active.name} — ${active.car} delivery story`}
      onClick={onClose}
    >
      {/* Close */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close theater view"
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50 h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white inline-flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Prev / Next arrows (desktop sides) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          goPrev();
        }}
        aria-label="Previous story"
        className="hidden sm:inline-flex fixed left-5 lg:left-10 top-1/2 -translate-y-1/2 z-50 h-12 w-12 rounded-full bg-white/10 hover:bg-[#6d28d9] border border-white/20 text-white items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          goNext();
        }}
        aria-label="Next story"
        className="hidden sm:inline-flex fixed right-5 lg:right-10 top-1/2 -translate-y-1/2 z-50 h-12 w-12 rounded-full bg-white/10 hover:bg-[#6d28d9] border border-white/20 text-white items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Main Theater Frame */}
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 8 }}
        transition={{ duration: 0.3, ease: EASE_ATELIER }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col md:flex-row items-stretch w-full max-w-4xl max-h-[92svh] rounded-3xl overflow-hidden bg-[#100d1a] border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
      >
        {/* Left: Native 9:16 Video Player */}
        <div className="relative bg-black flex-1 md:flex-none md:w-[390px] aspect-[9/16] max-h-[56svh] md:max-h-[88svh] mx-auto w-full">
          <video
            key={active.src}
            ref={videoRef}
            src={active.src}
            poster={active.poster}
            onClick={togglePlay}
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (v?.duration) setProgress((v.currentTime / v.duration) * 100);
            }}
            onEnded={goNext}
            autoPlay
            muted={isMuted}
            playsInline
            className="w-full h-full object-cover cursor-pointer"
          />

          {/* Top Story Step Bars (Instagram Stories feel) */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex gap-1">
            {reels.map((r, i) => (
              <div key={r.id} className="h-[2.5px] flex-1 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full bg-white transition-[width] duration-150 ease-linear"
                  style={{
                    width: i < activeIndex ? '100%' : i === activeIndex ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Floating Mute & Play/Pause controls */}
          <div className="absolute top-6 right-3 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute video' : 'Mute video'}
              className="h-9 w-9 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white inline-flex items-center justify-center cursor-pointer hover:bg-[#6d28d9] transition-colors"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#c4b5fd]" />}
            </button>
          </div>

          {!isPlaying && (
            <div
              onClick={togglePlay}
              className="absolute inset-0 z-10 flex items-center justify-center bg-black/30 cursor-pointer"
            >
              <div className="h-16 w-16 rounded-full bg-[#6d28d9]/90 border border-white/30 text-white flex items-center justify-center shadow-2xl">
                <Play className="h-7 w-7 ml-1" fill="currentColor" />
              </div>
            </div>
          )}

          {/* Scrubbable Bottom Progress */}
          <div
            onClick={handleSeek}
            role="slider"
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="absolute bottom-0 left-0 right-0 h-4 flex items-end cursor-pointer z-20 group"
          >
            <div className="w-full h-1 group-hover:h-1.5 bg-white/20 transition-all">
              <div
                className="h-full bg-gradient-to-r from-[#7c3aed] to-[#c4b5fd]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Story Details & Actions */}
        <div className="flex-1 p-5 sm:p-7 flex flex-col justify-between gap-5 text-[#f7f5fc] bg-gradient-to-b from-[#161028] to-[#0d0a16]">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified Delivery
              </span>
              <span className="font-mono text-[11px] tracking-[0.14em] text-white/55 tabular-nums">
                {String(activeIndex + 1).padStart(2, '0')} / {String(reels.length).padStart(2, '0')}
              </span>
            </div>

            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#c4b5fd] mb-1.5">
              {active.car}
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] leading-tight">
              {active.name}
            </h3>
            <p className="mt-1.5 text-sm text-white/65">{active.city}</p>

            <div className="mt-5 flex items-center gap-2 text-xs text-white/75 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400 shrink-0" />
              <span>Real unedited customer handover filmed at Hariram Motors, Surat.</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
            >
              <IconBrandWhatsapp size={19} stroke={2} />
              Ask About Similar {modelQuery}
            </a>

            <Link
              href={`/catalog?search=${encodeURIComponent(modelQuery)}`}
              onClick={onClose}
              className="w-full h-11 rounded-full bg-white/10 hover:bg-[#6d28d9] border border-white/15 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              Browse Similar Cars
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            {/* Mobile Prev / Play / Next */}
            <div className="flex sm:hidden items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={goPrev}
                className="flex-1 h-10 rounded-full border border-white/15 bg-white/5 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="h-10 w-10 rounded-full bg-[#6d28d9] text-white inline-flex items-center justify-center cursor-pointer shrink-0"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex-1 h-10 rounded-full border border-white/15 bg-white/5 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function CustomerReviewReels() {
  const sectionRef = useRef(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [theaterIndex, setTheaterIndex] = useState(null);
  const [selectedSnap, setSelectedSnap] = useState(0);

  const filteredReels = useMemo(() => {
    if (activeFilter === 'all') return REELS;
    return REELS.filter((r) => r.category === activeFilter);
  }, [activeFilter]);

  // Dual-speed alternating scroll parallax (inspired by reference design)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const colEvenY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const colOddY = useTransform(scrollYProgress, [0, 1], [-18, 18]);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: 'start',
    slidesToScroll: 1,
    dragFree: true,
  });

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setSelectedSnap(emblaApi.selectedScrollSnap());
      window.dispatchEvent(new CustomEvent('stop-all-reels'));
    };
    emblaApi.on('select', onSelect);
    return () => emblaApi.off('select', onSelect);
  }, [emblaApi]);

  // Reset carousel position when filter changes
  useEffect(() => {
    emblaApi?.scrollTo(0, true);
    setSelectedSnap(0);
    window.dispatchEvent(new CustomEvent('stop-all-reels'));
  }, [activeFilter, emblaApi]);

  return (
    <section
      ref={sectionRef}
      id="owner-stories"
      style={{ contentVisibility: 'visible' }}
      className="relative py-12 md:py-16 bg-canvas border-t border-line overflow-hidden"
    >
      {/* Subtle architectural ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[360px] rounded-full blur-[120px] opacity-40 dark:opacity-25"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.28) 0%, transparent 70%)' }}
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        {/* Modern Editorial Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: EASE_ATELIER }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6 md:mb-8"
        >
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-champagne mb-2.5 flex items-center gap-2.5">
              <span className="h-px w-6 bg-champagne" aria-hidden="true" />
              04 · Owner Stories · Real Deliveries
            </p>
            <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.04] text-ink">
              In their own{' '}
              <span className="text-champagne-gradient">
                words.
              </span>
            </h2>
            <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-md">
              Unedited handover moments from families across Gujarat. Hover to preview, tap to listen, or expand into theater mode.
            </p>
          </div>

          {/* Proof Stats + Carousel Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-3.5 rounded-full border border-line bg-surface-elevated px-4 py-2 text-xs text-ink">
              <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                4.3 Google
              </span>
              <span className="h-3.5 w-px bg-line-strong" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />
                {REELS.length} Real Reels
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => emblaApi?.scrollPrev()}
                aria-label="Previous review reels"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface-elevated text-ink hover:bg-champagne hover:text-champagne-ink hover:border-champagne transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => emblaApi?.scrollNext()}
                aria-label="Next review reels"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface-elevated text-ink hover:bg-champagne hover:text-champagne-ink hover:border-champagne transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Category Filter Pills (matches Curated Stock) */}
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
            {FILTERS.map((f) => {
              const active = activeFilter === f.id;
              const count = f.id === 'all' ? REELS.length : REELS.filter((r) => r.category === f.id).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  aria-pressed={active}
                  className={`relative h-9 px-4 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${active
                      ? 'text-champagne-ink font-semibold'
                      : 'text-ink-muted border border-line bg-surface-elevated hover:border-champagne/45 hover:text-ink'
                    }`}
                >
                  {active && (
                    <motion.span
                      layoutId="reels-filter-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-champagne shadow-[0_8px_20px_-6px_rgba(109,40,217,0.5)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {f.label}
                    <span className={`font-mono text-[10px] ${active ? 'opacity-80' : 'text-ink-subtle'}`}>
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-flex items-center font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle tabular-nums shrink-0">
            Slide {String(selectedSnap + 1).padStart(2, '0')} / {String(filteredReels.length).padStart(2, '0')}
          </span>
        </div>

        {/* Staggered Dual-Speed Parallax Carousel (ALL 12 stories, zero YouTube logo) */}
        <div className="overflow-visible">
          <div className="overflow-hidden -mx-2 px-2 py-4" ref={emblaRef}>
            <div className="flex -ml-4 sm:-ml-5">
              {filteredReels.map((video, index) => (
                <motion.div
                  key={`${activeFilter}-${video.id}`}
                  style={{ y: index % 2 === 0 ? colEvenY : colOddY }}
                  initial={{ opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.25), ease: EASE_ATELIER }}
                  className={`flex-[0_0_78%] sm:flex-[0_0_44%] lg:flex-[0_0_24%] xl:flex-[0_0_20.5%] pl-4 sm:pl-5 will-change-transform ${index % 2 === 1 ? 'md:mt-6' : ''
                    }`}
                >
                  <div className="relative rounded-[1.5rem] overflow-hidden border border-line hover:border-champagne/60 bg-black aspect-[9/16] shadow-[0_18px_46px_-18px_rgba(18,14,28,0.35)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)] transition-all duration-300 hover:-translate-y-1">
                    <ReelVideo
                      src={video.src}
                      poster={video.poster}
                      customerName={video.name}
                      carModel={video.car}
                      city={video.city}
                      indexLabel={`${String(index + 1).padStart(2, '0')} / ${String(filteredReels.length).padStart(2, '0')}`}
                      onExpand={() => setTheaterIndex(index)}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Theater Lightbox Modal */}
      <AnimatePresence>
        {theaterIndex !== null && (
          <ReelTheaterModal
            reels={filteredReels}
            activeIndex={theaterIndex}
            onClose={() => setTheaterIndex(null)}
            onSelectIndex={setTheaterIndex}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
