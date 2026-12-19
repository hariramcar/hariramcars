'use client';

import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Maximize2 } from 'lucide-react';

export default function ShowroomVideo() {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);

  // Play only while visible, pause off-screen (saves data/battery)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
    if (!video.muted) video.play().catch(() => {});
  };

  const goFullscreen = async () => {
    const video = videoRef.current;
    const container = containerRef.current;
    try {
      if (video && video.webkitEnterFullscreen) {
        // iOS Safari: native fullscreen player
        video.webkitEnterFullscreen();
      } else if (container && container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (video && video.requestFullscreen) {
        await video.requestFullscreen();
      }
    } catch (_) {}
  };

  return (
    <section className="py-12 md:pt-28 md:pb-6 relative overflow-hidden bg-white dark:bg-[#07070d] transition-colors duration-500">
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[550px] h-[550px] bg-purple-600/10 dark:bg-purple-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[550px] h-[550px] bg-indigo-600/10 dark:bg-indigo-600/15 rounded-full blur-[140px] pointer-events-none" />

      <div className="container max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-8 md:mb-12">
          <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-4 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30 shadow-sm transition-colors">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-600"></span>
            </span>
            <span className="text-purple-700 dark:text-purple-300 text-[11px] md:text-xs uppercase tracking-[0.18em] font-bold transition-colors">
              Inside Our Showroom
            </span>
          </div>

          <h2 className="font-['Outfit'] font-bold text-[32px] sm:text-[42px] md:text-[48px] text-gray-950 dark:text-white leading-[1.15] mb-4 tracking-tight transition-colors">
            Experience <span className="bg-gradient-to-r from-purple-600 via-pink-500 to-indigo-500 bg-clip-text text-transparent">Hariram Motors</span>
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-[15px] sm:text-[17px] md:text-[18px] font-['Inter'] leading-relaxed max-w-2xl mx-auto transition-colors">
            Step inside Surat&apos;s certified pre-owned showroom. Browse pristine luxury vehicles inspected with meticulous precision.
          </p>
        </div>

        <div className="relative group max-w-[1600px] mx-auto">
          <div className="absolute -inset-1.5 bg-gradient-to-r from-purple-600/30 via-pink-500/20 to-indigo-600/30 rounded-[34px] blur-2xl opacity-60 dark:opacity-75 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

          <motion.div
            ref={containerRef}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative overflow-hidden select-none rounded-2xl sm:rounded-3xl shadow-2xl shadow-purple-950/20 dark:shadow-black/70 border border-gray-200/80 dark:border-white/15 bg-black w-full aspect-video"
          >
            <video
              ref={videoRef}
              src="/experience-video.mp4"
              poster="/experience-poster.jpg"
              className="absolute inset-0 w-full h-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />

            <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
                className="w-11 h-11 rounded-full bg-black/65 backdrop-blur-md flex items-center justify-center border border-white/25 text-white hover:bg-black/85 transition-all shadow-xl active:scale-90"
              >
                {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-purple-400" />}
              </button>
              <button
                type="button"
                onClick={goFullscreen}
                aria-label="Watch fullscreen"
                className="w-11 h-11 rounded-full bg-black/65 backdrop-blur-md flex items-center justify-center border border-white/25 text-white hover:bg-black/85 transition-all shadow-xl active:scale-90"
              >
                <Maximize2 className="w-5 h-5" />
              </button>
            </div>

            <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 pointer-events-none">
              <span className="inline-flex items-center gap-2 bg-black/55 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 text-white text-xs sm:text-sm font-semibold">
                <span className="w-2 h-2 rounded-full bg-purple-400" />
                Hariram Motors Showroom
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
