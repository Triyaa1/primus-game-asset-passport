'use client';

import Image from 'next/image';
import { Shield } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface SafeArtworkProps {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
  fallbackLabel?: string;
}

export function SafeArtwork({
  src,
  alt,
  className,
  imageClassName,
  sizes = '(max-width: 768px) 100vw, 480px',
  priority = false,
  fallbackLabel,
}: SafeArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center bg-canvas-elevated text-ink-muted',
          className
        )}
      >
        <Shield className="h-8 w-8 text-lime mb-2" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="font-mono text-xs text-ink-muted">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-canvas-elevated', className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('object-cover', imageClassName)}
      />
    </div>
  );
}
