'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { IconSearch, IconStarFilled, IconChevronRight } from '@tabler/icons-react';
import useGoogleRating from '@/lib/useGoogleRating';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] },
  }),
};

function formatPrice(price) {
  if (!price) return '';
  if (price >= 100000) return `₹${(price / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  return `₹${price.toLocaleString('en-IN')}`;
}

export default function HeroSection({ initialLatestCar = null }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [latestCar, setLatestCar] = useState(initialLatestCar);
  const { rating } = useGoogleRating();

  useEffect(() => {
    if (initialLatestCar) return;
    const base = process.env.NEXT_PUBLIC_API_URL || 'https://haririamcars.onrender.com/api';
    fetch(`${base}/cars?limit=1&fields=card`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const car = data?.cars?.[0] || data?.[0];
        if (car) setLatestCar(car);
      })
      .catch(() => {});
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/catalog?search=${encodeURIComponent(q)}` : '/catalog');
  };

  const carImage = latestCar?.images?.[0]?.url || latestCar?.images?.[0];
  const carSlug = latestCar?.slug;

  return (
    <section className="relative overflow-hidden bg-[#07070f] text-white">
      {/* soft ambient glow */}
      <div className="absolute -top-32 right-0 w-[420px] h-[420px] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 -left-24 w-[360px] h-[360px] bg-indigo-600/15 rounded-full blur-[110px] pointer-events-none" />

      <div className="relative max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-10 md:pt-10 md:pb-16">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Photo */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="relative rounded-[28px] overflow-hidden shadow-2xl shadow-purple-950/40 border border-white/10 order-1"
          >
            <Image
              src="/hero-family.jpg"
              alt="Happy customer receiving car keys at Hariram Motors"
              width={1000}
              height={665}
              priority
              className="w-full h-auto object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 pointer-events-none">
              <h1 className="font-['Outfit'] font-bold text-[30px] leading-[1.15] sm:text-4xl text-white drop-shadow-lg">
                Surat&apos;s{' '}
                <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-amber-300 bg-clip-text text-transparent">
                  Trusted Car
                </span>{' '}
                Destination
              </h1>
            </div>
          </motion.div>

          {/* Text */}
          <div className="order-2">

            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={2}
              className="text-[16px] sm:text-lg text-gray-300"
            >
              Certified pre-owned cars in Surat.
            </motion.p>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={3}
              className="mt-4 flex items-center gap-2 text-sm sm:text-[15px] text-gray-200"
            >
              <span className="flex gap-0.5 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <IconStarFilled key={i} size={17} className={i < 4 ? '' : 'opacity-40'} />
                ))}
              </span>
              <span className="font-bold text-white">{rating.toFixed(1)}</span>
              <span className="text-gray-400">·</span>
              <span>3,600+ Happy Customers</span>
            </motion.div>

            <motion.form
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={4}
              onSubmit={onSearch}
              className="mt-7 flex items-center gap-2 bg-white rounded-full p-1.5 shadow-xl shadow-purple-950/30"
            >
              <IconSearch size={20} className="ml-3 text-gray-400 shrink-0" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find Your Car"
                className="flex-1 min-w-0 bg-transparent text-gray-900 placeholder-gray-500 text-[15px] sm:text-base outline-none py-2"
              />
              <button
                type="submit"
                className="shrink-0 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-bold text-[15px] px-6 sm:px-8 py-3 rounded-full transition-all active:scale-95"
              >
                Search
              </button>
            </motion.form>

            {/* View Catalogue */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={5}
              className="mt-5 bg-white/[0.06] backdrop-blur-md border border-white/10 rounded-3xl p-4 sm:p-5 shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-[0.22em] text-purple-300 uppercase">All Cars Live</p>
                  <h2 className="font-['Outfit'] font-bold text-lg sm:text-2xl mt-1">Your next car is one tap away</h2>
                </div>
                <Link
                  href="/catalog"
                  className="shrink-0 inline-flex items-center gap-1 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white text-sm sm:text-base font-bold px-5 sm:px-7 py-3 rounded-full transition-all active:scale-95 shadow-lg shadow-purple-950/30"
                >
                  View All Cars <IconChevronRight size={18} />
                </Link>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/catalog?maxPrice=500000" className="rounded-full border border-white/15 bg-white/[0.04] hover:bg-purple-600/30 px-4 py-2 text-sm font-semibold text-gray-100 transition-colors">₹ Under 5 Lakh</Link>
                <Link href="/catalog?minPrice=500000&maxPrice=1000000" className="rounded-full border border-white/15 bg-white/[0.04] hover:bg-purple-600/30 px-4 py-2 text-sm font-semibold text-gray-100 transition-colors">₹ 5–10 Lakh</Link>
                <Link href="/catalog?minPrice=1000000" className="rounded-full border border-white/15 bg-white/[0.04] hover:bg-purple-600/30 px-4 py-2 text-sm font-semibold text-gray-100 transition-colors">₹ 10 Lakh +</Link>
                <Link href="/catalog?transmission=Automatic" className="rounded-full border border-white/15 bg-white/[0.04] hover:bg-purple-600/30 px-4 py-2 text-sm font-semibold text-gray-100 transition-colors">Automatic</Link>
              </div>
            </motion.div>

            {/* Just Arrived */}
            {latestCar && (
              <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={5} className="mt-9">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-[11px] font-bold tracking-[0.22em] text-purple-300 uppercase">Just Arrived</span>
                  <span className="flex-1 h-px bg-white/10" />
                </div>
                <div className="flex items-center gap-4 bg-white/[0.06] backdrop-blur-md border border-white/10 rounded-3xl p-3 sm:p-4 shadow-xl">
                  {carImage && (
                    <div className="relative w-32 h-24 sm:w-44 sm:h-32 rounded-2xl overflow-hidden shrink-0">
                      <Image
                        src={carImage}
                        alt={`${latestCar.make} ${latestCar.model}`}
                        fill
                        sizes="176px"
                        className="object-cover object-[center_72%]"
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-['Outfit'] font-bold text-lg sm:text-2xl truncate">
                      {latestCar.make} {latestCar.model} {latestCar.registerYear || latestCar.year}
                    </h3>
                    <p className="mt-1 text-emerald-400 font-bold text-lg sm:text-2xl">{formatPrice(latestCar.price)}</p>
                    <Link
                      href={carSlug ? `/catalog/${carSlug}` : '/catalog'}
                      className="mt-3 inline-flex items-center gap-1 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white text-sm font-bold px-5 py-2.5 rounded-full transition-all active:scale-95"
                    >
                      View Details <IconChevronRight size={16} />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
