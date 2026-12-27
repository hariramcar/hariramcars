'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { IconCarOff } from '@tabler/icons-react';
import { generateBlurPlaceholder } from '@/lib/utils';
import imagekitLoader from '@/lib/imagekitLoader';

export default function CarImage(props) {
  // Key by src so a reused card never keeps a previous car's error state.
  return <CarImageInner key={props.src || 'none'} {...props} />;
}

function CarImageInner({ src, alt, className, priority = false, sizes }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [stage, setStage] = useState(0); // 0 Next Image, 1 plain-img retry, 2 fallback
  const imgRef = useRef(null);

  // Cached images can finish before React attaches onLoad (seen on desktop),
  // leaving the photo stuck at opacity-0. Detect that case explicitly.
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) setIsLoaded(true);
  }, [src, stage]);

  if (!src || stage >= 2) {
    return (
      <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 shadow-inner">
        <IconCarOff size={48} stroke={1.5} className="mb-2 opacity-60" />
        <span className="text-sm font-semibold tracking-wide uppercase opacity-80">
          Image Not Available
        </span>
      </div>
    );
  }

  const handleError = () => {
    // Retry once with a plain <img> and a cache-busting query. This bypasses
    // a poisoned service-worker/browser cache entry and any Next srcset issue
    // on desktop instead of immediately showing "Image Not Available".
    setIsLoaded(false);
    setStage((s) => s + 1);
  };

  if (stage === 1) {
    const retrySrc = /^https?:\/\//.test(src)
      ? `${src}${src.includes('?') ? '&' : '?'}retry=1`
      : src;
    return (
      <>
        {!isLoaded && (
          <div className="absolute inset-0 z-10 animate-pulse bg-gray-200 dark:bg-white/10" />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={retrySrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          onLoad={() => setIsLoaded(true)}
          onError={handleError}
          className={`absolute inset-0 w-full h-full ${className || ''} ${
            isLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
          }`}
        />
      </>
    );
  }

  return (
    <>
      {!isLoaded && (
        <div className="absolute inset-0 z-10 animate-pulse bg-gray-200 dark:bg-white/10" />
      )}
      <Image
        ref={imgRef}
        loader={imagekitLoader}
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : 'lazy'}
        placeholder="blur"
        blurDataURL={generateBlurPlaceholder()}
        onLoad={() => setIsLoaded(true)}
        onError={handleError}
        className={`${className} ${
          isLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
        }`}
      />
    </>
  );
}
