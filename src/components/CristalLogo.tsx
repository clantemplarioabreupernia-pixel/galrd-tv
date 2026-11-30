import React from 'react';

interface CristalLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showText?: boolean;
  className?: string;
  variant?: 'full' | 'emblem-only' | 'glow';
}

export const CristalDiamondEmblem: React.FC<{ className?: string; sizePx?: number }> = ({
  className = '',
  sizePx = 48,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: sizePx, height: sizePx * 0.72 }}
    >
      <svg
        viewBox="0 0 100 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_0_12px_rgba(0,210,255,0.7)]"
      >
        <defs>
          {/* Main Diamond Facet Gradients */}
          <linearGradient id="diamondTopLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00b4d8" />
            <stop offset="100%" stopColor="#0077b6" />
          </linearGradient>
          <linearGradient id="diamondTopCenter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#90e0ef" />
            <stop offset="50%" stopColor="#00b4d8" />
            <stop offset="100%" stopColor="#caf0f8" />
          </linearGradient>
          <linearGradient id="diamondTopRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#48cae4" />
            <stop offset="100%" stopColor="#0096c7" />
          </linearGradient>
          <linearGradient id="diamondBottomLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0077b6" />
            <stop offset="100%" stopColor="#03045e" />
          </linearGradient>
          <linearGradient id="diamondBottomCenter" x1="0%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#caf0f8" />
            <stop offset="40%" stopColor="#90e0ef" />
            <stop offset="100%" stopColor="#0077b6" />
          </linearGradient>
          <linearGradient id="diamondBottomRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0096c7" />
            <stop offset="100%" stopColor="#023e8a" />
          </linearGradient>
          <linearGradient id="screenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00ffff" />
            <stop offset="100%" stopColor="#0077b6" />
          </linearGradient>
        </defs>

        {/* Outer Facets */}
        {/* Top Left Facet */}
        <polygon points="25,2 50,2 35,26 0,26" fill="url(#diamondTopLeft)" opacity="0.95" />
        {/* Top Center Table */}
        <polygon points="25,2 75,2 65,26 35,26" fill="url(#diamondTopCenter)" />
        {/* Top Right Facet */}
        <polygon points="75,2 100,26 65,26 50,2" fill="url(#diamondTopRight)" opacity="0.95" />

        {/* Lower Pavilion Facets */}
        {/* Bottom Left Pavilion */}
        <polygon points="0,26 35,26 50,70" fill="url(#diamondBottomLeft)" />
        {/* Bottom Center Pavilion */}
        <polygon points="35,26 65,26 50,70" fill="url(#diamondBottomCenter)" />
        {/* Bottom Right Pavilion */}
        <polygon points="65,26 100,26 50,70" fill="url(#diamondBottomRight)" />

        {/* Inner Facet Crystal Lines */}
        <line x1="25" y1="2" x2="35" y2="26" stroke="#ffffff" strokeWidth="0.8" opacity="0.8" />
        <line x1="75" y1="2" x2="65" y2="26" stroke="#ffffff" strokeWidth="0.8" opacity="0.8" />
        <line x1="35" y1="26" x2="50" y2="70" stroke="#ffffff" strokeWidth="0.9" opacity="0.9" />
        <line x1="65" y1="26" x2="50" y2="70" stroke="#ffffff" strokeWidth="0.9" opacity="0.9" />
        <line x1="0" y1="26" x2="100" y2="26" stroke="#ffffff" strokeWidth="0.8" opacity="0.7" />

        {/* Central Screen Inset (TV Monitor icon inside diamond) */}
        <rect
          x="28"
          y="18"
          width="44"
          height="28"
          rx="5"
          ry="5"
          fill="none"
          stroke="#00ffff"
          strokeWidth="3.2"
          filter="drop-shadow(0 0 6px #00ffff)"
        />
        {/* Screen Stand / Corner Notch */}
        <path
          d="M 66 38 L 72 38"
          stroke="#00ffff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

export const CristalLogo: React.FC<CristalLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
  variant = 'full',
}) => {
  const sizeMap = {
    xs: { px: 24, text: 'text-xs', sub: 'text-[7px]', gap: 'gap-1.5' },
    sm: { px: 32, text: 'text-sm', sub: 'text-[8px]', gap: 'gap-2' },
    md: { px: 42, text: 'text-lg', sub: 'text-[9px]', gap: 'gap-2.5' },
    lg: { px: 56, text: 'text-2xl', sub: 'text-[11px]', gap: 'gap-3' },
    xl: { px: 72, text: 'text-3xl', sub: 'text-xs', gap: 'gap-3.5' },
    '2xl': { px: 96, text: 'text-5xl', sub: 'text-sm', gap: 'gap-4' },
  };

  const selected = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center ${selected.gap} select-none ${className}`}>
      {/* Emblem with glow */}
      <div className="relative group shrink-0">
        <div className="absolute -inset-1 bg-cyan-400/30 rounded-xl blur-md opacity-70 group-hover:opacity-100 transition duration-300 pointer-events-none" />
        <CristalDiamondEmblem sizePx={selected.px} />
      </div>

      {showText && (
        <div className="flex flex-col tracking-wider text-left font-sans leading-none">
          <div className="flex items-center gap-1">
            <span
              className={`font-black uppercase tracking-tight ${selected.text} text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] via-[#48cae4] to-white drop-shadow-[0_0_12px_rgba(0,210,255,0.6)]`}
              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
            >
              CRISTAL TV
            </span>
          </div>
          <span className={`font-mono font-bold tracking-widest text-cyan-300/90 uppercase mt-0.5 ${selected.sub}`}>
            NODO CIENTÍFICO // OMEGA VISIÓN
          </span>
        </div>
      )}
    </div>
  );
};
