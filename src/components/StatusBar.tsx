import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, Wifi } from 'lucide-react';
import { GaldrTvLogo } from './GaldrTvLogo';

interface StatusBarProps {
  nodeName?: string;
  isLive?: boolean;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
  isCameraActive?: boolean;
  onToggleCamera?: () => void;
  isMicActive?: boolean;
  onToggleMic?: () => void;
  onRefreshSignals?: () => void;
  isPhoneConnected?: boolean;
  onOpenMobileModal?: () => void;
  onSwitchToReporter?: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  nodeName = 'NORDIC MCR · SEÑAL PROCEDURAL P₃₃ // PAUTA ABIERTA',
  isPhoneConnected = false,
}) => {
  const [nordicTimeStr, setNordicTimeStr] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setNordicTimeStr(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-[#05080f] text-amber-300 text-xs py-1.5 px-3 sm:px-5 border-b border-amber-500/30 flex flex-wrap items-center justify-between tracking-wider font-mono select-none shadow-[0_2px_18px_rgba(0,0,0,0.85)] gap-2">
      {/* Station Badge & Region */}
      <div className="flex items-center gap-2.5">
        <GaldrTvLogo size="sm" showText={true} />

        <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-amber-500/30">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
          <span className="text-amber-200 text-[11px] font-bold">{nodeName}</span>
        </div>
      </div>

      {/* Telemetry Status Indicators */}
      <div className="flex items-center gap-2 sm:gap-3 text-[11px]">
        {/* Signal Matriz Badge */}
        <div className="flex items-center gap-1.5 text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded text-[10px] font-bold">
          <Wifi className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span>SEÑAL MATRIZ 1080P 60FPS</span>
        </div>

        {/* Mobile Link indicator if connected */}
        {isPhoneConnected && (
          <div className="flex items-center gap-1 bg-emerald-950/60 text-emerald-300 border border-emerald-500/50 px-2 py-0.5 rounded text-[10px] font-bold">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>MÓVIL ENLAZADO</span>
          </div>
        )}

        {/* Official MCR Clock */}
        <div className="flex items-center gap-1.5 font-mono text-amber-200 bg-[#0b1324] border border-sky-400/30 px-2 py-0.5 rounded text-[11px] tabular-nums">
          <Clock className="w-3 h-3 text-sky-400" />
          <span>🕒 NORDIC MCR: <strong>{nordicTimeStr}</strong></span>
        </div>
      </div>
    </div>
  );
};


