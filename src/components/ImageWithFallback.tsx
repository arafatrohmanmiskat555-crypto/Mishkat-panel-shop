import { useState } from 'react';
import { Shield } from 'lucide-react';

interface Props {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackClassName = '',
}: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-rose-50 text-slate-500 select-none ${fallbackClassName || className}`}
        role="img"
        aria-label={alt}
      >
        <Shield className="w-7 h-7 text-[#E50914]/70 mb-1" />
        {fallbackLabel && (
          <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-700 px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
