'use client';

import { useEffect, useState } from 'react';
import {
  HiMagnifyingGlassMinus,
  HiMagnifyingGlassPlus,
  HiXMark,
} from 'react-icons/hi2';

export interface ZoomedImage {
  readonly src: string;
  readonly alt: string;
}

export interface ImageLightboxModalProps {
  readonly image: ZoomedImage | null;
  readonly onClose: () => void;
}

function ImageLightboxDialog({
  image,
  onClose,
}: {
  readonly image: ZoomedImage;
  readonly onClose: () => void;
}) {
  const [imageScale, setImageScale] = useState(100);

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      prevFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.alt || 'Expanded image preview'}
      className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex flex-col p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overscroll-contain font-sans"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between gap-2 px-3 py-1.5 mx-auto mb-3 rounded-full bg-white/12 border border-white/20 text-white text-xs backdrop-blur-md"
      >
        <button
          type="button"
          disabled={imageScale <= 100}
          onClick={() => setImageScale((s) => Math.max(100, s - 50))}
          aria-label="Zoom out image"
          className="p-1 rounded-full hover:bg-white/15 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <HiMagnifyingGlassMinus aria-hidden="true" className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setImageScale(100)}
          className="px-2 font-mono tabular-nums text-[11px] font-semibold hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          title="Reset zoom"
        >
          {imageScale}%
        </button>
        <button
          type="button"
          disabled={imageScale >= 250}
          onClick={() => setImageScale((s) => Math.min(250, s + 50))}
          aria-label="Zoom in image"
          className="p-1 rounded-full hover:bg-white/15 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <HiMagnifyingGlassPlus aria-hidden="true" className="w-4 h-4" />
        </button>
        <div className="h-3.5 w-px bg-white/25 mx-0.5" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="p-1 rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <HiXMark aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 overflow-auto flex items-center justify-center scrollbar-thin"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={image.alt}
          onDoubleClick={() => setImageScale((s) => (s === 100 ? 175 : 100))}
          style={{
            maxWidth: imageScale === 100 ? '100%' : 'none',
            maxHeight: imageScale === 100 ? '80dvh' : 'none',
            width: imageScale === 100 ? undefined : `${imageScale}%`,
          }}
          className="object-contain rounded-lg shadow-2xl select-none cursor-zoom-in"
        />
      </div>

      {image.alt && (
        <p className="mt-2.5 text-xs text-gray-200 text-center max-w-xl mx-auto">
          {image.alt}
        </p>
      )}
    </div>
  );
}

export function ImageLightboxModal({
  image,
  onClose,
}: ImageLightboxModalProps) {
  if (!image) return null;
  return (
    <ImageLightboxDialog key={image.src} image={image} onClose={onClose} />
  );
}
