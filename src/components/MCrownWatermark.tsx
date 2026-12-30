/** Decorative M-crown watermark & sweeping red/black corner waves matching the reference theme. */
export function MCrownWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative -mx-3 sm:mx-0 mt-2 h-28 overflow-hidden select-none"
    >
      {/* Left sweeping red & black wave */}
      <svg
        viewBox="0 0 220 120"
        className="absolute bottom-0 left-0 w-44 sm:w-64 h-24"
        preserveAspectRatio="none"
      >
        <path d="M0,45 Q75,65 165,120 L0,120 Z" fill="#0A0A0C" />
        <path d="M0,26 Q85,55 190,120 L145,120 Q65,68 0,42 Z" fill="#E50914" />
        <path d="M0,12 Q65,42 125,90" fill="none" stroke="#E50914" strokeWidth="3.5" opacity="0.7" />
      </svg>

      {/* Right sweeping red & black wave */}
      <svg
        viewBox="0 0 220 120"
        className="absolute bottom-0 right-0 w-44 sm:w-64 h-24"
        preserveAspectRatio="none"
      >
        <path d="M220,38 Q135,62 55,120 L220,120 Z" fill="#0A0A0C" />
        <path d="M220,18 Q125,52 28,120 L68,120 Q145,68 220,36 Z" fill="#E50914" />
        <path d="M220,4 Q150,40 92,92" fill="none" stroke="#E50914" strokeWidth="3.5" opacity="0.7" />
      </svg>

      {/* Centered faded M + Crown emblem */}
      <div className="absolute inset-x-0 bottom-1 flex flex-col items-center justify-end opacity-[0.17]">
        <svg viewBox="0 0 120 100" className="w-28 h-24">
          <path
            d="M36,24 L44,8 L60,18 L76,8 L84,24 Z"
            fill="#E50914"
          />
          <rect x="38" y="25" width="44" height="5" rx="2.5" fill="#E50914" />
          <polygon points="18,92 18,34 40,34 60,64 80,34 102,34 102,92 84,92 84,58 60,92 36,58 36,92" fill="#334155" />
          <polygon points="84,56 102,34 102,92 84,92" fill="#E50914" />
        </svg>
      </div>
    </div>
  );
}
