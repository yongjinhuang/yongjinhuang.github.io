'use client';

import { useCallback, useRef, useState } from 'react';
import {
  HiMagnifyingGlassMinus,
  HiMagnifyingGlassPlus,
  HiXMark,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import { useFocusTrap } from '@/lib/docs/hooks/useFocusTrap';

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
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const handleEscape = useCallback(() => onClose(), [onClose]);

  useFocusTrap({
    isOpen: true,
    containerRef: dialogRef,
    initialFocusRef: closeBtnRef,
    onEscape: handleEscape,
  });

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={image.alt || 'Expanded image preview'}
      className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex flex-col p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] overscroll-contain font-sans"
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
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1 rounded-full hover:bg-white/15 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          <HiMagnifyingGlassMinus aria-hidden="true" className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setImageScale(100)}
          className="inline-flex items-center justify-center min-h-11 sm:min-h-0 px-2.5 sm:px-2 font-mono tabular-nums text-xs font-semibold hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded transition-colors"
          title="Reset zoom"
        >
          {imageScale}%
        </button>
        <button
          type="button"
          disabled={imageScale >= 250}
          onClick={() => setImageScale((s) => Math.min(250, s + 50))}
          aria-label="Zoom in image"
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1 rounded-full hover:bg-white/15 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          <HiMagnifyingGlassPlus aria-hidden="true" className="w-4 h-4" />
        </button>
        <div className="h-3.5 w-px bg-white/25 mx-0.5" />
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="inline-flex items-center justify-center min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 p-2 sm:p-1 rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
        >
          <HiXMark aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 overflow-auto flex scrollbar-thin"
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
          className={cn(
            'm-auto shrink-0 object-contain rounded-xl shadow-2xl select-none',
            imageScale > 100 ? 'cursor-zoom-out' : 'cursor-zoom-in'
          )}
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
