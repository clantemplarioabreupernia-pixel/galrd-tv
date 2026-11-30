import React from 'react';

interface GaldrTvLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const GaldrTvLogo: React.FC<GaldrTvLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const titleSize = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm';
  const subSize = size === 'sm' ? 'text-[8px]' : size === 'lg' ? 'text-[10px]' : 'text-[9px]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Emblema Rúnico Nórdico P₃₃ */}
      <div
        className={`${iconDim} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#082f49] border border-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.35)] shrink-0`}
      >
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]" fill="none" aria-label="GALDR TV Logo">
          <defs>
            <linearGradient id="galdrGoldGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          {/* Rombo Futhark exterior */}
          <polygon
            points="32,4 58,32 32,60 6,32"
            stroke="url(#galdrGoldGrad)"
            strokeWidth="2.5"
            fill="rgba(15,23,42,0.75)"
          />
          {/* Runa central estilizada (Othala / Algiz Nordic Core) */}
          <path
            d="M32 14 L44 26 L32 38 L20 26 Z"
            stroke="#fbbf24"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M32 38 L22 50 M32 38 L42 50 M32 14 L32 52"
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="26" r="3" fill="#fef08a" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none text-left">
          <div className="flex items-center gap-1.5">
            <span className={`font-nordic font-extrabold tracking-wider text-amber-300 ${titleSize}`}>
              GALDR <span className="text-sky-300">TV</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono text-[8px] font-bold">
              P₃₃
            </span>
          </div>
          <span className={`font-mono text-slate-400 tracking-widest uppercase mt-0.5 ${subSize}`}>
            NORDIC BROADCAST · CRISTAL CORE
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Mosca oficial de GALDR TV Nordic para renderizado directo en el Canvas 1080p (PGM / PVW / OBS).
 */
export function dibujarMoscaGaldrTV(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isLive = true,
  tSec = 0
) {
  ctx.save();
  const w = 186;
  const h = 54;

  // Contenedor Glassmorphic Nórdico
  ctx.fillStyle = 'rgba(5, 10, 22, 0.84)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  borderGrad.addColorStop(0, 'rgba(245, 158, 11, 0.8)');
  borderGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.7)');
  borderGrad.addColorStop(1, 'rgba(245, 158, 11, 0.8)');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Runa geométrica izquierda
  const rx = x + 26;
  const ry = y + 27;
  const pulse = 0.85 + Math.sin(tSec * 3.2) * 0.12;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.scale(pulse, pulse);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 16);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, 11);
  ctx.moveTo(-7, -4);
  ctx.lineTo(0, 3);
  ctx.lineTo(7, -4);
  ctx.stroke();
  ctx.restore();

  // Tipografía GALDR TV
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const txtGrad = ctx.createLinearGradient(x + 48, y + 18, x + w - 12, y + 18);
  txtGrad.addColorStop(0, '#fde68a');
  txtGrad.addColorStop(0.6, '#f59e0b');
  txtGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = txtGrad;
  ctx.font = '900 15px "Cinzel", Georgia, serif';
  ctx.fillText('GALDR TV', x + 48, y + 20);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '800 8.5px monospace';
  ctx.fillText('NORDIC P₃₃ • 60FPS', x + 49, y + 37);

  // Indicador ON AIR pulsante
  if (isLive) {
    const blink = Math.floor(tSec * 2) % 2 === 0;
    ctx.fillStyle = blink ? '#ef4444' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(x + w - 12, y + 13, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
