interface Props {
  name: string;
  accentColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Crisp offline-safe brand logos for Bangladeshi MFS gateways (bKash, Nagad, Upay, Rocket).
 * Renders cleanly at all DPIs inside both Web/PWA and bundled Android APKs.
 */
export function PaymentGatewayLogo({ name, accentColor, size = 'sm' }: Props) {
  const lower = name.toLowerCase();
  const dim =
    size === 'lg'
      ? 'w-12 h-12'
      : size === 'md'
        ? 'w-9 h-9'
        : 'w-7 h-7';

  // Official-style bKash magenta origami bird mark
  if (lower.includes('bkash') || lower.includes('bikash')) {
    return (
      <span
        className={`${dim} rounded-xl bg-white flex items-center justify-center shrink-0 p-0.5 shadow-xs border border-pink-100`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Upper back wing */}
          <polygon points="10,20 55,44 36,68" fill="#E2136E" />
          {/* Inner light wing fold */}
          <polygon points="10,20 36,68 23,55" fill="#F03D8C" />
          {/* Main front wing */}
          <polygon points="55,44 82,49 48,74" fill="#D12053" />
          {/* Lower tail triangle */}
          <polygon points="36,68 48,74 34,94" fill="#E2136E" />
          <polygon points="36,68 48,74 44,62" fill="#B51845" />
          {/* Neck & head beak */}
          <polygon points="55,44 68,26 82,49" fill="#E2136E" />
          <polygon points="82,49 95,54 76,60" fill="#B51845" />
          {/* Wing highlight crease */}
          <polygon points="55,44 44,62 28,46" fill="#FF5A9D" opacity="0.55" />
        </svg>
      </span>
    );
  }

  // Official-style Nagad circular orange-red flame emblem
  if (lower.includes('nagad') || lower.includes('nogod')) {
    return (
      <span
        className={`${dim} rounded-full bg-white flex items-center justify-center shrink-0 p-0.5 shadow-xs border border-orange-100`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <linearGradient id="nagadOuterGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBB03B" />
              <stop offset="50%" stopColor="#F15A24" />
              <stop offset="100%" stopColor="#ED1C24" />
            </linearGradient>
            <linearGradient id="nagadFlameGrad" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#FFF200" />
              <stop offset="55%" stopColor="#F7941D" />
              <stop offset="100%" stopColor="#ED1C24" />
            </linearGradient>
          </defs>
          {/* Outer fiery ring */}
          <circle cx="50" cy="52" r="41" fill="url(#nagadOuterGrad)" />
          {/* Crescent swoosh */}
          <path
            d="M22 62 C20 38, 38 18, 63 21 C45 27, 34 43, 35 61 C36 74, 46 82, 58 84 C40 87, 24 77, 22 62 Z"
            fill="#FFFFFF"
            opacity="0.28"
          />
          {/* Inner red disc */}
          <circle cx="51" cy="53" r="30" fill="#ED1C24" />
          {/* Stylized Nagad flame/runner */}
          <path
            d="M52 16 C64 26, 75 40, 72 58 C70 72, 58 81, 44 79 C32 77, 27 66, 31 53 C34 42, 43 34, 47 26 C49 22, 50 18, 52 16 Z"
            fill="url(#nagadFlameGrad)"
          />
          {/* Flame cutout dot */}
          <path
            d="M50 40 C58 46, 61 55, 57 63 C53 70, 44 71, 40 64 C37 58, 41 49, 50 40 Z"
            fill="#ED1C24"
          />
          <circle cx="49" cy="59" r="6" fill="#FFF200" />
        </svg>
      </span>
    );
  }

  // Official-style Upay blue smiling U with golden inner curve
  if (lower.includes('upay')) {
    return (
      <span
        className={`${dim} rounded-xl bg-white flex items-center justify-center shrink-0 p-0.5 shadow-xs border border-sky-100`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Twin blue dots above U */}
          <circle cx="33" cy="22" r="8" fill="#0066B3" />
          <circle cx="67" cy="22" r="8" fill="#0066B3" />
          {/* Main deep blue U body */}
          <path
            d="M20 32 L20 55 C20 76, 33 88, 50 88 C67 88, 80 76, 80 55 L80 32 L64 32 L64 54 C64 66, 58 72, 50 72 C42 72, 36 66, 36 54 L36 32 Z"
            fill="#0066B3"
          />
          {/* Golden yellow smile arc inside */}
          <path
            d="M31 54 C35 72, 65 72, 69 54"
            fill="none"
            stroke="#FFC20E"
            strokeWidth="10"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  // Official-style DBBL Rocket purple rocket badge
  if (lower.includes('rocket')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#8C3494] flex items-center justify-center shrink-0 p-1 shadow-xs`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {/* Nose cone & body */}
          <path
            d="M50 10 C64 26, 68 46, 64 68 L36 68 C32 46, 36 26, 50 10 Z"
            fill="#FFFFFF"
          />
          {/* Side fins */}
          <polygon points="36,52 20,72 36,68" fill="#E9D5FF" />
          <polygon points="64,52 80,72 64,68" fill="#E9D5FF" />
          {/* Center window */}
          <circle cx="50" cy="40" r="9" fill="#8C3494" />
          <circle cx="50" cy="40" r="4.5" fill="#F0ABFC" />
          {/* Exhaust flame */}
          <path d="M40 72 L50 92 L60 72 Z" fill="#FDE047" />
        </svg>
      </span>
    );
  }

  return (
    <span
      className={`${dim} rounded-full flex items-center justify-center text-white font-black text-xs shrink-0 shadow-xs`}
      style={{ backgroundColor: accentColor || '#E50914' }}
      aria-hidden="true"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
