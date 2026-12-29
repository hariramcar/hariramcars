'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Volume2, VolumeX, Play, Pause, Maximize2, BadgeCheck } from 'lucide-react';

export default function ReelVideo({
  src,
  customerName,
  carModel,
  poster,
  className = '',
  indexLabel,
  onExpand,
  autoHoverPreview = true,
  city,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const hoverTimerRef = useRef(null);

  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isHoverPreviewing, setIsHoverPreviewing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  const isYouTube = src && (src.includes('youtube.com') || src.includes('youtu.be'));
  let youtubeId = '';
  if (isYouTube) {
    if (src.includes('/shorts/')) youtubeId = src.split('/shorts/')[1].split('?')[0];
    else if (src.includes('youtu.be/')) youtubeId = src.split('youtu.be/')[1].split('?')[0];
    else if (src.includes('v=')) youtubeId = src.split('v=')[1].split('&')[0];
  }

  const sendYouTubeCommand = useCallback((func, args = []) => {
    if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func, args }),
          '*'
        );
      } catch (_) {}
    }
  }, []);

  const stopPlayback = useCallback(
    ({ resetPreview = true } = {}) => {
      clearTimeout(hoverTimerRef.current);
      if (isYouTube) {
        sendYouTubeCommand('pauseVideo');
        sendYouTubeCommand('mute');
      } else if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.muted = true;
      }
      setIsPlaying(false);
      if (resetPreview) setIsHoverPreviewing(false);
      setIsMuted(true);
    },
    [isYouTube, sendYouTubeCommand]
  );

  // Pause & mute when scrolled off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting && (isPlaying || isHoverPreviewing)) {
            stopPlayback();
          }
        });
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isPlaying, isHoverPreviewing, stopPlayback]);

  // Global audio & carousel coordination
  useEffect(() => {
    const handleGlobalPlay = (e) => {
      if (e.detail?.id !== src) {
        stopPlayback();
      }
    };
    const handleStopAll = () => stopPlayback();

    window.addEventListener('global-video-play', handleGlobalPlay);
    window.addEventListener('stop-all-reels', handleStopAll);
    return () => {
      clearTimeout(hoverTimerRef.current);
      window.removeEventListener('global-video-play', handleGlobalPlay);
      window.removeEventListener('stop-all-reels', handleStopAll);
    };
  }, [src, stopPlayback]);

  // Sync playback start once <video> mounts
  useEffect(() => {
    if (!hasStarted || isYouTube || !videoRef.current) return;
    const video = videoRef.current;
    if (isPlaying) {
      video.muted = isMuted;
      video.play().catch(() => {});
    } else if (isHoverPreviewing) {
      video.muted = true;
      video.play().catch(() => {});
    }
  }, [hasStarted, isPlaying, isHoverPreviewing, isMuted, isYouTube]);

  // Desktop hover silent live preview (180ms intent delay to avoid wasted bandwidth)
  const handleMouseEnter = () => {
    if (!autoHoverPreview || isYouTube || isPlaying) return;
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setHasStarted(true);
      setIsHoverPreviewing(true);
      setIsMuted(true);
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.play().catch(() => {});
      }
    }, 180);
  };

  const handleMouseLeave = () => {
    clearTimeout(hoverTimerRef.current);
    if (isHoverPreviewing && !isPlaying) {
      videoRef.current?.pause();
      setIsHoverPreviewing(false);
    }
  };

  const handleTogglePlay = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    clearTimeout(hoverTimerRef.current);

    if (isPlaying) {
      if (isYouTube) sendYouTubeCommand('pauseVideo');
      else videoRef.current?.pause();
      setIsPlaying(false);
      setIsHoverPreviewing(false);
    } else {
      setHasStarted(true);
      setIsHoverPreviewing(false);
      setIsPlaying(true);
      setIsMuted(false);

      if (isYouTube) {
        sendYouTubeCommand('unMute');
        sendYouTubeCommand('playVideo');
      } else if (videoRef.current) {
        videoRef.current.muted = false;
        videoRef.current.play().catch(() => {});
      }

      window.dispatchEvent(new CustomEvent('global-video-play', { detail: { id: src } }));
      window.dispatchEvent(new CustomEvent('video-unmuted', { detail: { src: `reel-${src}` } }));
    }
  };

  const toggleMute = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (isYouTube) {
      sendYouTubeCommand(newMuted ? 'mute' : 'unMute');
    } else if (videoRef.current) {
      videoRef.current.muted = newMuted;
    }
    if (!newMuted) {
      window.dispatchEvent(new CustomEvent('video-unmuted', { detail: { src: `reel-${src}` } }));
    }
  };

  const handleExpand = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    stopPlayback();
    onExpand?.();
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  };

  const isInstagram = src && src.includes('instagram.com');
  const videoSrc =
    src && src.includes('cloudinary.com')
      ? `${src.replace('f_auto', 'f_mp4')}?sw_ignore=true`
      : src;
  const posterUrl = poster
    ? poster
    : isYouTube && youtubeId
      ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
      : src && src.includes('cloudinary.com')
        ? src.replace('f_auto', 'f_auto,so_1').replace(/\.(mp4|MOV|mov)$/i, '.jpg')
        : undefined;

  const showActiveBadge = isPlaying && !isMuted;

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={`${isPlaying ? 'Pause' : 'Play'} customer story: ${customerName || 'Hariram Motors'}${carModel ? ` — ${carModel}` : ''}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTogglePlay(e);
        }
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleTogglePlay}
      className={`relative w-full h-full bg-[#09080f] overflow-hidden group cursor-pointer select-none ${className}`}
    >
      {/* Always keep crisp poster underneath so video transitions have zero black flash */}
      {posterUrl && (
        <Image
          src={posterUrl}
          alt={customerName || 'Customer story preview'}
          fill
          sizes="(max-width: 640px) 82vw, (max-width: 1024px) 44vw, 24vw"
          className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isPlaying || isHoverPreviewing ? 'scale-[1.01]' : 'group-hover:scale-105'
          }`}
          unoptimized
        />
      )}

      {/* Native HTML5 Video — ZERO YouTube logo or external branding */}
      {hasStarted && (
        isInstagram ? (
          <iframe
            className="w-full h-full absolute inset-0"
            src={`${src.replace(/\/$/, '')}/embed/`}
            title={customerName || 'Customer Reel'}
            scrolling="no"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : isYouTube ? (
          <iframe
            ref={iframeRef}
            className="w-full h-full object-contain absolute inset-0 pointer-events-none"
            src={`https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&autoplay=1&mute=0&loop=1&playlist=${youtubeId}&controls=0&rel=0&modestbranding=1&playsinline=1`}
            title={customerName || 'Customer Reel'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onLoad={() => {
              sendYouTubeCommand('unMute');
              sendYouTubeCommand('playVideo');
            }}
          />
        ) : (
          <video
            ref={videoRef}
            src={videoSrc}
            poster={posterUrl}
            onTimeUpdate={handleTimeUpdate}
            className="absolute inset-0 w-full h-full object-cover"
            muted={isMuted || isHoverPreviewing}
            autoPlay
            loop
            playsInline
            preload="metadata"
          />
        )
      )}

      {/* Editorial Top & Bottom Gradient Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/40" />

      {/* Top Row: Story Index / Live Soundwave Pill + Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        {showActiveBadge ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6d28d9]/90 backdrop-blur-md px-2.5 py-1 border border-white/20 text-[10px] font-mono uppercase tracking-[0.12em] text-white shadow-lg">
            <span className="inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
              <span className="w-[2px] h-1.5 bg-white rounded-full animate-pulse" />
              <span className="w-[2px] h-2.5 bg-white rounded-full animate-pulse [animation-delay:120ms]" />
              <span className="w-[2px] h-1 bg-white rounded-full animate-pulse [animation-delay:240ms]" />
            </span>
            Playing
          </span>
        ) : isHoverPreviewing ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 border border-white/20 text-[10px] font-mono uppercase tracking-[0.12em] text-white/95">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c4b5fd] animate-pulse" />
            Preview
          </span>
        ) : indexLabel ? (
          <span className="inline-flex items-center rounded-full bg-black/50 backdrop-blur-md px-2.5 py-1 border border-white/15 font-mono text-[10px] font-semibold tracking-[0.14em] text-white/90 tabular-nums">
            {indexLabel}
          </span>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1.5 pointer-events-auto">
          {isPlaying && (
            <button
              type="button"
              onClick={toggleMute}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              aria-label={isMuted ? 'Unmute reel' : 'Mute reel'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/65 backdrop-blur-md border border-white/20 text-white hover:bg-[#6d28d9] transition-colors shadow-lg cursor-pointer active:scale-90"
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[#c4b5fd]" />}
            </button>
          )}
          {onExpand && (
            <button
              type="button"
              onClick={handleExpand}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              aria-label={`Open ${customerName || 'story'} in theater mode`}
              title="Full View"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white/90 hover:bg-[#6d28d9] hover:border-[#a78bfa] hover:text-white transition-colors shadow-lg cursor-pointer active:scale-90"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Center Minimal Glass Play / Pause Trigger */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center z-10 transition-opacity duration-300 ${
          isPlaying ? 'opacity-0 group-hover:opacity-100' : isHoverPreviewing ? 'opacity-70' : 'opacity-100'
        }`}
      >
        <div
          className={`inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-black/45 backdrop-blur-md text-white shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 ${
            !isPlaying ? 'group-hover:scale-110 group-hover:bg-[#6d28d9] group-hover:border-[#c4b5fd]' : ''
          }`}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" fill="currentColor" />
          ) : (
            <Play className="h-5 w-5 ml-0.5" fill="currentColor" />
          )}
        </div>
      </div>

      {/* Bottom Owner Metadata + Verified Delivery Tag */}
      {(customerName || carModel) && (
        <div className="pointer-events-none absolute bottom-4 left-3.5 right-3.5 z-20">
          <div className="flex items-center gap-1.5 mb-1">
            {carModel && (
              <span className="inline-flex items-center rounded-full bg-white/15 backdrop-blur-md px-2 py-0.5 border border-white/15 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#e9d5ff] truncate">
                {carModel}
              </span>
            )}
            <BadgeCheck className="h-3.5 w-3.5 text-[#34d399] shrink-0" aria-label="Verified delivery" />
          </div>
          {customerName && (
            <p className="text-sm font-bold leading-snug text-white drop-shadow truncate">
              {customerName}
            </p>
          )}
          {city && (
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/65 truncate mt-0.5">
              {city}
            </p>
          )}
        </div>
      )}

      {/* Live Royal Purple Playback Progress Bar */}
      {(isPlaying || isHoverPreviewing) && progress > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-white/20 z-30"
        >
          <div
            className="h-full bg-gradient-to-r from-[#7c3aed] to-[#c4b5fd] transition-[width] duration-150 ease-linear"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      )}
    </div>
  );
}
