import React, { useEffect, useState } from 'react';
import { CristalDiamondEmblem } from './CristalLogo';

interface LivingDiamondBugProps {
  className?: string;
  size?: 'micro' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  showText?: boolean;
}

export const LivingDiamondBug: React.FC<LivingDiamondBugProps> = ({
  className = '',
  size = 'micro',
  interactive = true,
  showText = true,
}) => {
  const [shimmerOffset, setShimmerOffset] = useState(0);

  // Subtle crystal light shimmer loop
  useEffect(() => {
    let animId: number;
    let start = performance.now();
    const animate = (now: number) => {
      const elapsed = (now - start) / 1000;
      setShimmerOffset((elapsed % 4) / 4);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, []);

  const config = {
    micro: { emblemPx: 38, textSize: 'text-sm', subSize: 'text-[7.5px]', padding: 'px-2 py-1', gap: 'gap-1.5' },
    sm: { emblemPx: 46, textSize: 'text-base', subSize: 'text-[8.5px]', padding: 'px-2.5 py-1.5', gap: 'gap-2' },
    md: { emblemPx: 56, textSize: 'text-xl', subSize: 'text-[10px]', padding: 'px-3 py-2', gap: 'gap-2.5' },
    lg: { emblemPx: 72, textSize: 'text-2xl', subSize: 'text-xs', padding: 'px-4 py-2.5', gap: 'gap-3' },
  }[size];

  return (
    <div
      className={`relative inline-flex items-center ${config.gap} ${config.padding} rounded-xl bg-[#020914]/80 backdrop-blur-md border border-cyan-400/50 shadow-[0_0_20px_rgba(0,210,255,0.3)] select-none transition-all opacity-85 hover:opacity-100 ${
        interactive ? 'hover:scale-105 hover:border-cyan-300' : ''
      } ${className}`}
    >
      {/* Dynamic light reflection line */}
      <div
        className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none opacity-25"
        style={{
          background: `linear-gradient(${115}deg, transparent ${shimmerOffset * 100 - 20}%, rgba(255,255,255,0.7) ${shimmerOffset * 100}%, transparent ${shimmerOffset * 100 + 20}%)`,
        }}
      />

      {/* Official Faceted Diamond with TV Screen Inside */}
      <div className="relative shrink-0 flex items-center justify-center">
        <div className="absolute -inset-1 bg-cyan-400/40 rounded-full blur-sm animate-pulse pointer-events-none" />
        <CristalDiamondEmblem sizePx={config.emblemPx} />
      </div>

      {/* Official CRISTAL TV Typography */}
      {showText && (
        <div className="flex flex-col text-left leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-black tracking-tight ${config.textSize} text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] via-[#48cae4] to-white drop-shadow-[0_0_10px_rgba(0,210,255,0.8)]`}
              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
            >
              CRISTAL TV
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping shrink-0" />
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`font-mono font-bold tracking-widest text-cyan-300 ${config.subSize}`}>
              NODO CIENTÍFICO 2.5
            </span>
            <span className="text-[7px] font-mono bg-cyan-950/80 text-cyan-400 px-1 py-0.2 rounded border border-cyan-700/50">
              HD
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
