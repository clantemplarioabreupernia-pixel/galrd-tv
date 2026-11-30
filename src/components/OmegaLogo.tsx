import React from 'react';
import omegaLogoImg from '../assets/images/omega_logo_1786769454829.jpg';

interface OmegaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const OmegaLogo: React.FC<OmegaLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const sizeMap = {
    sm: { img: 'w-7 h-7', text: 'text-xs', sub: 'text-[9px]' },
    md: { img: 'w-10 h-10', text: 'text-sm', sub: 'text-[10px]' },
    lg: { img: 'w-14 h-14', text: 'text-base', sub: 'text-xs' },
    xl: { img: 'w-20 h-20', text: 'text-xl', sub: 'text-sm' },
  };

  const selected = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Cristal Gem & Eye Logo with Cyan/Sapphire Glow */}
      <div className="relative group shrink-0">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-[#00f0ff] via-[#0099ff] to-[#00ff88] rounded-full blur-[4px] opacity-80 group-hover:opacity-100 transition duration-500 animate-pulse"></div>
        <img
          src={omegaLogoImg}
          alt="Cristal TV - La emisora que une a la familia"
          className={`relative ${selected.img} rounded-full object-cover border border-[#00f0ff] shadow-[0_0_15px_rgba(0,240,255,0.7)]`}
        />
      </div>

      {showText && (
        <div className="flex flex-col tracking-wider">
          <div className="flex items-center gap-1.5 leading-tight">
            <span className={`font-black uppercase text-transparent bg-clip-text bg-gradient-to-r from-white via-[#00f0ff] to-[#00ff88] ${selected.text} drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]`}>
              CRISTAL TV
            </span>
          </div>
          <span className={`font-mono font-bold tracking-widest text-cyan-300 ${selected.sub}`}>
            NODO CIENTÍFICO & AEROESPACIAL
          </span>
          <span className="text-[8px] text-cyan-400/80 font-mono tracking-normal">
            UNA PRODUCCIÓN DEL GRUPO FAMILIAR OMEGA VISIÓN
          </span>
        </div>
      )}
    </div>
  );
};

