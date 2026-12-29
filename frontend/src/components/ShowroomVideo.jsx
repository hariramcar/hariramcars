'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Volume2, VolumeX, Maximize2, Minimize2, RotateCw } from 'lucide-react';

function useShowroomVideoPlayer(isDesktop) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateSize = () => {
      if (isFullscreen) {
        setDimensions({ width: window.innerWidth, height: window.innerHeight });
      } else if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    let ro = null;
    if (containerRef.current) {
      ro = new ResizeObserver(updateSize);
      ro.observe(containerRef.current);
    }
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
      ro?.disconnect();
    };
  }, [isFullscreen]);

  // Play only while visible, pause off-screen (saves data/battery)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => { });
          } else if (!isFullscreen) {
            video.pause();
          }
        });
      },
      { threshold: 0.2 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  useEffect(() => {
    const handleOtherVideoUnmuted = (e) => {
      if (e.detail?.src !== 'showroom-video') {
        setIsMuted(true);
        if (videoRef.current) videoRef.current.muted = true;
      }
    };
    window.addEventListener('video-unmuted', handleOtherVideoUnmuted);
    return () => window.removeEventListener('video-unmuted', handleOtherVideoUnmuted);
  }, []);

  const enterFullscreenMode = useCallback(async () => {
    const elem = containerRef.current;
    const video = videoRef.current;
    if (!elem) return;
    try {
      if (video?.webkitEnterFullscreen && !isDesktop) {
        video.webkitEnterFullscreen();
        return;
      }
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
      }
    } catch (_) { }
    setIsFullscreen(true);
    setShowControls(true);
    video?.play?.().catch(() => { });
    try {
      await screen.orientation?.lock?.('landscape');
    } catch (_) { }
  }, [isDesktop]);

  const exitFullscreenMode = useCallback(async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
      }
    } catch (_) { }
    setIsFullscreen(false);
    setIsRotated(false);
    setShowControls(true);
    try {
      screen.orientation?.unlock?.();
    } catch (_) { }
  }, []);

  useEffect(() => {
    const handleChange = () => {
      const native = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (!native && isFullscreen) {
        setIsFullscreen(false);
        setIsRotated(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape' && isFullscreen) exitFullscreenMode();
    };
    document.addEventListener('fullscreenchange', handleChange);
    document.addEventListener('webkitfullscreenchange', handleChange);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('fullscreenchange', handleChange);
      document.removeEventListener('webkitfullscreenchange', handleChange);
      window.removeEventListener('keydown', onEsc);
    };
  }, [isFullscreen, exitFullscreenMode]);

  const resetControlsTimer = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isFullscreen) {
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3500);
    }
  }, [isFullscreen]);

  const toggleMute = (e) => {
    e?.stopPropagation();
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted) {
        video.play().catch(() => { });
        window.dispatchEvent(new CustomEvent('video-unmuted', { detail: { src: 'showroom-video' } }));
      }
    }
  };

  const toggleFullscreen = (e) => {
    e?.stopPropagation();
    if (isFullscreen) exitFullscreenMode();
    else enterFullscreenMode();
  };

  const getVideoStyle = useCallback(() => {
    if (isFullscreen && dimensions.height > dimensions.width && isRotated) {
      return {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        width: `${dimensions.height}px`,
        height: `${dimensions.width}px`,
        maxWidth: 'none',
        maxHeight: 'none',
      };
    }
    return undefined;
  }, [dimensions, isFullscreen, isRotated]);

  return {
    containerRef,
    videoRef,
    isMuted,
    isFullscreen,
    isRotated,
    setIsRotated,
    showControls,
    setShowControls,
    dimensions,
    resetControlsTimer,
    toggleMute,
    toggleFullscreen,
    getVideoStyle,
  };
}

// ── MOBILE & PORTRAIT TABLET (< 1024px): Owns its own hydrated mobileSectionRef ──
function ShowroomVideoMobile() {
  const mobileSectionRef = useRef(null);
  const {
    containerRef,
    videoRef,
    isMuted,
    isFullscreen,
    toggleMute,
    toggleFullscreen,
    getVideoStyle,
  } = useShowroomVideoPlayer(false);

  const { scrollYProgress: mobileScroll } = useScroll({
    target: mobileSectionRef,
    offset: ['start end', 'end start'],
  });
  const mobileSmooth = useSpring(mobileScroll, { stiffness: 115, damping: 24, mass: 0.35 });
  const mobileCardScale = useTransform(mobileSmooth, [0, 0.42, 0.85, 1], [0.88, 1, 1, 0.96]);
  const mobileCardY = useTransform(mobileSmooth, [0, 0.42, 1], [36, 0, -18]);
  const mobileCardRotateX = useTransform(mobileSmooth, [0, 0.45], [8, 0]);
  const mobileInsideX = useTransform(mobileSmooth, [0.1, 0.9], [16, -24]);
  const mobileShowroomX = useTransform(mobileSmooth, [0.1, 0.9], [-16, 24]);
  const mobileGlowOpacity = useTransform(mobileSmooth, [0, 0.42, 1], [0.22, 0.82, 0.3]);

  return (
    <section
      ref={mobileSectionRef}
      style={{ contentVisibility: 'visible' }}
      className="relative py-14 sm:py-20 bg-canvas text-ink dark:bg-[#060609] dark:text-[#f4f1ea] overflow-hidden transition-colors duration-500"
    >
      {/* Layered ambient violet cinema glow */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: mobileGlowOpacity }}
        className="pointer-events-none absolute inset-0"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(80% 55% at 50% 48%, rgba(124,58,237,0.22), transparent 72%)',
          }}
        />
        <div
          className="hidden dark:block absolute inset-0"
          style={{
            background:
              'radial-gradient(45% 35% at 50% 52%, rgba(167,139,250,0.18), transparent 75%)',
          }}
        />
      </motion.div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 flex flex-col gap-6 sm:gap-8">
        {/* Editorial Split-Type Header — Staggered reveal + live opposing scroll parallax */}
        <div className="text-center flex flex-col items-center gap-3 overflow-x-clip">
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-full border border-line-strong/80 dark:border-white/15 bg-surface-elevated/90 dark:bg-white/[0.06] backdrop-blur-md px-3.5 py-1.5 shadow-[0_4px_18px_-8px_rgba(109,40,217,0.28)]"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7c3aed] dark:bg-[#a78bfa] opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#7c3aed] dark:bg-[#a78bfa]" />
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-[#d8b4fe]">
              Live Floor Tour · Surat
            </span>
          </motion.div>

          <h2 className="m-0 flex flex-col items-center leading-none w-full">
            <motion.span
              initial={{ opacity: 0, x: -34 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              style={{ x: mobileInsideX }}
              className="text-[2.7rem] sm:text-[3.5rem] font-bold tracking-[-0.045em] text-ink dark:text-[#f4f1ea] will-change-transform"
            >
              INSIDE
            </motion.span>
            <motion.span
              initial={{ opacity: 0, x: 34 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.78, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              style={{ x: mobileShowroomX }}
              className="font-display font-bold tracking-[-0.04em] text-[2.95rem] sm:text-[3.8rem] -mt-1 text-champagne-gradient dark:drop-shadow-[0_4px_26px_rgba(167,139,250,0.4)] will-change-transform"
            >
              Showroom
            </motion.span>
          </h2>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="m-0 text-[13px] sm:text-sm leading-relaxed text-ink-muted max-w-sm"
          >
            Walk our Varachha floor from home — every car 100-point inspected, RC-verified, and ready to drive.
          </motion.p>
        </div>

        {/* Double-Layered Luxury Glass Cinema Bezel with 3D Scroll Tilt & Breathing Halo */}
        <div style={{ perspective: '1100px' }}>
          <motion.div
            style={
              isFullscreen
                ? undefined
                : {
                  scale: mobileCardScale,
                  y: mobileCardY,
                  rotateX: mobileCardRotateX,
                  transformOrigin: 'center bottom',
                }
            }
            className="relative will-change-transform"
          >
            {/* Breathing royal-violet ambient halo */}
            <motion.div
              aria-hidden="true"
              animate={{ scale: [1, 1.055, 1], opacity: [0.55, 0.88, 0.55] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-2.5 sm:-inset-4 rounded-[36px] bg-gradient-to-tr from-[#7c3aed]/25 via-transparent to-[#a855f7]/25 blur-2xl"
            />

            <div className="relative overflow-hidden rounded-[28px] p-[5px] bg-gradient-to-b from-white via-violet-200/70 to-slate-200/80 dark:from-white/25 dark:via-[#8b5cf6]/35 dark:to-white/[0.06] shadow-[0_30px_75px_-18px_rgba(88,28,135,0.38)] dark:shadow-[0_34px_92px_-16px_rgba(0,0,0,0.9)]">
              {/* Specular light sweep gliding gently across bezel rim */}
              <motion.div
                aria-hidden="true"
                initial={{ x: '-120%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 3.4, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 dark:via-[#c4b5fd]/40 to-transparent -skew-x-12 z-0"
              />

              <div
                ref={containerRef}
                onClick={toggleMute}
                className={
                  isFullscreen
                    ? 'fixed inset-0 z-[99999] w-screen h-screen bg-black flex items-center justify-center overflow-hidden'
                    : 'relative z-10 w-full aspect-video rounded-[23px] overflow-hidden bg-black cursor-pointer'
                }
              >
                <video
                  ref={videoRef}
                  src="/experience-video.mp4"
                  poster="/experience-poster.jpg"
                  style={getVideoStyle()}
                  className="w-full h-full object-contain bg-black"
                  autoPlay
                  muted={isMuted}
                  loop
                  playsInline
                  preload="metadata"
                />

                {/* Only two icon buttons on the video: Mute/Unmute & Fullscreen */}
                <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                    className={`h-10 w-10 rounded-full backdrop-blur-md flex items-center justify-center border transition-colors cursor-pointer ${!isMuted
                        ? 'bg-[#7c3aed] border-[#c4b5fd] text-white shadow-[0_6px_22px_-4px_rgba(124,58,237,0.8)]'
                        : 'bg-black/60 border-white/25 text-white hover:bg-black/85'
                      }`}
                  >
                    {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="h-10 w-10 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md flex items-center justify-center border border-white/25 text-white cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ── DESKTOP (>= 1024px): Owns its own hydrated stageRef ──
function ShowroomVideoDesktop() {
  const stageRef = useRef(null);
  const {
    containerRef,
    videoRef,
    isMuted,
    isFullscreen,
    isRotated,
    setIsRotated,
    showControls,
    setShowControls,
    dimensions,
    resetControlsTimer,
    toggleMute,
    toggleFullscreen,
    getVideoStyle,
  } = useShowroomVideoPlayer(true);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 110, damping: 24, mass: 0.35 });
  const cardScale = useTransform(smooth, [0, 0.85], [0.78, 1]);
  const cardRadius = useTransform(smooth, [0, 0.85], [32, 0]);
  const wordLeftX = useTransform(smooth, [0, 0.7], ['0%', '-28%']);
  const wordRightX = useTransform(smooth, [0, 0.7], ['0%', '28%']);
  const wordOpacity = useTransform(smooth, [0, 0.42], [1, 0]);

  return (
    <section
      ref={stageRef}
      style={{ contentVisibility: 'visible' }}
      className="relative h-[180vh] bg-canvas text-ink dark:bg-[#08080a] dark:text-[#f4f1ea] transition-colors duration-500"
    >
      <div className="sticky top-0 h-[100svh] w-full flex items-center justify-center overflow-hidden">
        {/* Theme-aware ambient radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(54% 48% at 50% 50%, rgba(124,58,237,0.16), transparent 72%)',
          }}
        />

        {/* Animated parting INSIDE / Showroom headline on laptop/desktop */}
        <motion.span
          aria-hidden="true"
          style={{ x: wordLeftX, opacity: wordOpacity }}
          className="pointer-events-none absolute left-[13.5%] top-[15.5%] font-display text-[clamp(2.8rem,5.4vw,5.25rem)] font-bold tracking-[-0.045em] leading-none text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] [text-shadow:0_6px_28px_rgba(0,0,0,0.85)] z-20 will-change-transform select-none"
        >
          INSIDE
        </motion.span>
        <motion.span
          aria-hidden="true"
          style={{ x: wordRightX, opacity: wordOpacity }}
          className="pointer-events-none absolute right-[13.5%] bottom-[16.5%] font-display text-[clamp(2.8rem,5.4vw,5.25rem)] font-bold tracking-[-0.04em] leading-none text-[#e9d5ff] drop-shadow-[0_2px_12px_rgba(0,0,0,0.92)] [text-shadow:0_8px_32px_rgba(0,0,0,0.9)] z-20 will-change-transform select-none"
        >
          Showroom
        </motion.span>

        {/* Expanding Cinema Viewport — clean footage with only the 2 icon buttons */}
        <motion.div
          ref={containerRef}
          data-cursor={isMuted ? 'SOUND' : 'SHOWROOM'}
          style={isFullscreen ? undefined : { scale: cardScale, borderRadius: cardRadius }}
          className={
            isFullscreen
              ? 'fixed inset-0 z-[99999] w-screen h-screen bg-black flex items-center justify-center overflow-hidden'
              : 'relative z-10 w-full h-[100svh] bg-black overflow-hidden shadow-[0_32px_90px_-16px_rgba(109,40,217,0.28)] dark:shadow-[0_32px_90px_rgba(0,0,0,0.75)] will-change-transform border border-line-strong dark:border-white/10'
          }
        >
          <video
            ref={videoRef}
            src="/experience-video.mp4"
            poster="/experience-poster.jpg"
            style={getVideoStyle()}
            className={
              isFullscreen
                ? 'w-full h-full object-contain'
                : 'absolute inset-0 w-full h-full object-cover'
            }
            autoPlay
            muted={isMuted}
            loop
            playsInline
            preload="metadata"
          />

          <div
            onClick={() => {
              if (isFullscreen) {
                setShowControls((p) => !p);
                resetControlsTimer();
              }
            }}
            onMouseMove={() => {
              if (isFullscreen) {
                setShowControls(true);
                resetControlsTimer();
              }
            }}
            className="absolute inset-0 z-10 bg-transparent pointer-events-auto"
          />

          {/* Only two icon buttons on the video: Mute/Unmute & Fullscreen */}
          <div
            className={`absolute bottom-6 right-6 z-30 flex items-center gap-2.5 transition-opacity duration-300 ${isFullscreen && !showControls ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
          >
            {isFullscreen && dimensions.height > dimensions.width && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRotated((p) => !p);
                }}
                aria-label="Rotate video"
                className={`h-11 w-11 rounded-full backdrop-blur-md flex items-center justify-center border cursor-pointer ${isRotated
                    ? 'bg-[#7c3aed] border-[#a78bfa] text-white'
                    : 'bg-black/65 border-white/20 text-white'
                  }`}
              >
                <RotateCw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute video' : 'Mute video'}
              className={`h-11 w-11 rounded-full backdrop-blur-md flex items-center justify-center border transition-colors cursor-pointer ${!isMuted
                  ? 'bg-[#7c3aed] border-[#a78bfa] text-white'
                  : 'bg-black/65 border-white/20 text-white hover:bg-black/90'
                }`}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="h-11 w-11 rounded-full bg-black/65 hover:bg-black/90 backdrop-blur-md flex items-center justify-center border border-white/20 text-white cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default function ShowroomVideo() {
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isDesktop ? <ShowroomVideoDesktop /> : <ShowroomVideoMobile />;
}
