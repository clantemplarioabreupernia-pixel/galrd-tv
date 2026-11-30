import React, { useRef, useEffect } from 'react';
import { Volume2, VolumeX, Headphones, ExternalLink, Scissors, Radio, Sparkles } from 'lucide-react';
import { SourceId, LayoutMode, LowerThirdConfig } from '../types';
import { renderProgramCanvas, spawnCristabelHearts } from '../utils/canvasRenderer';

interface FloatingMcrDockProps {
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo: boolean;
  audioMonitorSource?: 'pgm' | 'pvw' | SourceId;
  onSelectAudioMonitorSource?: (mode: 'pgm' | 'pvw' | SourceId) => void;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
  onExecuteCut?: () => void;
}

export const FloatingMcrDock: React.FC<FloatingMcrDockProps> = ({
  pgmSourceId,
  pvwSourceId,
  layoutMode,
  pipSourceId,
  sourcesMap,
  lowerThird,
  tickerText,
  tickerOffset,
  showBugLogo,
  audioMonitorSource = 'pgm',
  onSelectAudioMonitorSource,
  isAudioUnmuted = true,
  onToggleAudioUnmute,
  onExecuteCut,
}) => {
  const pgmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pvwCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // High-performance 60fps render loop for both PGM and PVW canvases
  useEffect(() => {
    let animId: number;

    const renderLoop = () => {
      // 1. Render PGM Canvas (Master On Air)
      if (pgmCanvasRef.current) {
        const ctx = pgmCanvasRef.current.getContext('2d');
        if (ctx) {
          renderProgramCanvas({
            canvas: pgmCanvasRef.current,
            ctx,
            pgmSourceId,
            pvwSourceId,
            layoutMode,
            pipSourceId,
            sourcesMap,
            lowerThird,
            tickerText,
            tickerOffset,
            showBugLogo,
            stationName: 'GALDR TV NORDIC',
          });
        }
      }

      // 2. Render PVW Canvas (Preview)
      if (pvwCanvasRef.current) {
        const ctx = pvwCanvasRef.current.getContext('2d');
        if (ctx) {
          renderProgramCanvas({
            canvas: pvwCanvasRef.current,
            ctx,
            pgmSourceId: pvwSourceId,
            pvwSourceId,
            layoutMode,
            pipSourceId,
            sourcesMap,
            lowerThird,
            tickerText,
            tickerOffset,
            showBugLogo,
            stationName: 'PREVIEW NORDIC',
          });
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    sourcesMap,
    lowerThird,
    tickerText,
    tickerOffset,
    showBugLogo,
  ]);

  return (
    <div className="flex flex-col gap-2 font-mono select-none w-full max-w-[620px] mx-auto">
      
      {/* ------------------------------------------------------------- */}
      {/* 1. PGM (MASTER ON AIR) - COMPACT MONITOR                      */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col bg-[#07070f] border-2 border-red-600 rounded-xl p-1.5 sm:p-2 shadow-[0_0_25px_rgba(239,68,68,0.4)] relative">
        {/* Tally Bar */}
        <div className="flex items-center justify-between bg-[#0b0b18] px-2 py-0.5 mb-1 rounded text-[10px] border border-red-950">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
            <span className="text-red-500 font-black tracking-wider uppercase">
              PGM // AL AIRE
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                const u = new URL(window.location.href);
                u.searchParams.set('mode', 'broadcast');
                window.open(
                  u.toString(),
                  'GaldrBroadcastPGM',
                  'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
                );
              }}
              className="bg-purple-800 hover:bg-purple-600 text-white px-1.5 py-0.5 rounded text-[8.5px] font-black flex items-center gap-1 border border-purple-400 shadow transition-all"
              title="Ventana limpia 100% 16:9 para OBS Studio"
            >
              <ExternalLink className="w-2.5 h-2.5" />
              <span>OBS</span>
            </button>

            {onSelectAudioMonitorSource && (
              <button
                onClick={() => onSelectAudioMonitorSource('pgm')}
                className={`px-1.5 py-0.5 rounded text-[8.5px] font-black flex items-center gap-1 transition-all border ${
                  audioMonitorSource === 'pgm' && isAudioUnmuted
                    ? 'bg-red-600 text-white border-red-300 shadow-[0_0_8px_rgba(239,68,68,0.8)]'
                    : 'bg-red-950/60 text-red-300 border-red-800 hover:bg-red-800'
                }`}
                title="Escuchar audio de la señal al aire"
              >
                <Volume2 className="w-2.5 h-2.5" />
                <span>{audioMonitorSource === 'pgm' && isAudioUnmuted ? 'AUDIO ON' : 'AUDIO'}</span>
              </button>
            )}

            <span className="bg-red-600 text-white font-black text-[8.5px] px-1.5 py-0.5 rounded animate-pulse">
              ON AIR
            </span>
          </div>
        </div>

        {/* Video Canvas Container with Living Diamond Bug */}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = ((e.clientX - rect.left) / rect.width) * 1920;
            const clickY = ((e.clientY - rect.top) / rect.height) * 1080;
            spawnCristabelHearts(8, clickX, clickY);
          }}
          className="relative aspect-video w-full max-h-[36vh] bg-black rounded-lg overflow-hidden border border-red-900/60 cursor-pointer group shadow-inner mx-auto"
          title="Haz clic sobre la pantalla para emitir corazones al aire"
        >
          <canvas
            ref={pgmCanvasRef}
            width={1920}
            height={1080}
            className="w-full h-full object-contain bg-black"
          />

          {/* Interaction Cue */}
          <div className="absolute bottom-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/85 border border-pink-500/50 text-pink-300 text-[8.5px] px-1.5 py-0.5 rounded pointer-events-none">
            ❤️ Clic: corazones
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. PVW (PREVIEW) - COMPACT MONITOR                            */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col bg-[#07070f] border-2 border-emerald-500 rounded-xl p-1.5 sm:p-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] relative">
        {/* Tally Bar */}
        <div className="flex items-center justify-between bg-[#0b0b18] px-2 py-0.5 mb-1 rounded text-[10px] border border-emerald-950">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-emerald-400 font-black tracking-wider uppercase">
              PVW // PREVIA
            </span>
          </div>

          <div className="flex items-center gap-1">
            {onSelectAudioMonitorSource && (
              <button
                onClick={() => onSelectAudioMonitorSource('pvw')}
                className={`px-1.5 py-0.5 rounded text-[8.5px] font-black flex items-center gap-1 transition-all border ${
                  audioMonitorSource === 'pvw' && isAudioUnmuted
                    ? 'bg-emerald-500 text-black border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                    : 'bg-emerald-950/60 text-emerald-300 border-emerald-800 hover:bg-emerald-800'
                }`}
                title="Escuchar audio de la señal en Previa"
              >
                <Headphones className="w-2.5 h-2.5" />
                <span>{audioMonitorSource === 'pvw' && isAudioUnmuted ? 'AUDÍFONOS' : 'AUDÍFONOS'}</span>
              </button>
            )}

            <span className="text-gray-400 text-[8.5px] uppercase font-bold bg-[#141422] px-1.5 py-0.5 rounded border border-gray-800">
              CANAL: <strong className="text-white">{pvwSourceId.toUpperCase()}</strong>
            </span>
          </div>
        </div>

        {/* Video Canvas Container with Living Diamond Bug */}
        <div className="relative aspect-video w-full max-h-[36vh] bg-black rounded-lg overflow-hidden border border-emerald-900/60 shadow-inner mx-auto">
          <canvas
            ref={pvwCanvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain bg-black"
          />
        </div>
      </div>

      {/* Quick Cut Bar under Sticky Dock */}
      {onExecuteCut && (
        <div className="flex items-center gap-2">
          <button
            onClick={onExecuteCut}
            className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-black py-1.5 px-3 rounded-lg text-[11px] flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.5)] border border-red-400 transition-all active:scale-95 uppercase tracking-wider"
            title="Conmutar Preview directamente a Programa (Corte Directo)"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>CORTE RÁPIDO (CUT DIRECTO A PGM)</span>
          </button>
        </div>
      )}

    </div>
  );
};
