'use client';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'full' | 'icon';
}

export function BrandLogo({ size = 'md', variant = 'full' }: BrandLogoProps) {
  const iconSizes = { sm: 32, md: 40, lg: 52 };
  const iconSize = iconSizes[size];
  const radius = Math.round(iconSize * 0.26);

  const textSizes = { sm: 'text-lg', md: 'text-2xl', lg: 'text-3xl' };
  const textSize = textSizes[size];

  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Icon mark */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 52 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ borderRadius: radius, flexShrink: 0 }}
      >
        {/* Gradient background */}
        <defs>
          <linearGradient id="cf-grad" x1="0" y1="0" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
          <linearGradient id="cf-line" x1="10" y1="38" x2="42" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a5f3fc" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>

        {/* Background rounded square */}
        <rect width="52" height="52" rx="13" fill="url(#cf-grad)" />

        {/* Subtle inner shine */}
        <rect width="52" height="26" rx="13" fill="white" fillOpacity="0.06" />

        {/* Bar chart bars */}
        <rect x="10" y="30" width="6" height="10" rx="2" fill="white" fillOpacity="0.45" />
        <rect x="19" y="22" width="6" height="18" rx="2" fill="white" fillOpacity="0.65" />
        <rect x="28" y="26" width="6" height="14" rx="2" fill="white" fillOpacity="0.45" />

        {/* Trend line over bars */}
        <polyline
          points="13,29 22,20 31,24 42,13"
          stroke="url(#cf-line)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Arrow tip */}
        <polyline
          points="38,13 42,13 42,17"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      {/* Brand wordmark */}
      {variant === 'full' && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-extrabold tracking-tight ${textSize} bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500 bg-clip-text text-transparent`}
            style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", letterSpacing: '-0.02em' }}
          >
            Cash<span className="text-violet-500">Flow</span>
          </span>
          {size !== 'sm' && (
            <span className="text-[10px] font-semibold tracking-widest text-slate-400 dark:text-slate-500 uppercase mt-0.5">
              Personal Finance
            </span>
          )}
        </div>
      )}
    </div>
  );
}
