import React, { useState } from 'react';
import { Sliders, Zap, Film, Layers, Play, Split, Maximize2, ShieldAlert, AlertTriangle, Clock, Radio, RotateCcw } from 'lucide-react';
import { SourceId, LayoutMode, PlayoutMode } from '../types';

interface TBarSwitcherProps {
  pvwSourceId: SourceId;
  pgmSourceId: SourceId;
  pipSourceId: SourceId;
  layoutMode: LayoutMode;
  isPanicMode?: boolean;
  commercialCountdown?: number;
  playoutMode?: PlayoutMode;
  autoReturnToStudio?: boolean;
  isPhoneConnected?: boolean;
  reporterName?: string;
  onSelectPvw: (id: SourceId) => void;
  onSelectPgm: (id: SourceId) => void;
  onSelectPip: (id: SourceId) => void;
  onSetLayoutMode: (mode: LayoutMode) => void;
  onExecuteCut: () => void;
  onExecuteAuto: () => void;
  onTriggerCommercialBreak: () => void;
  onTogglePanicMode?: () => void;
  onTogglePlayoutMode?: () => void;
  onToggleAutoReturn?: () => void;
  onOpenMobileModal?: () => void;
}

export const TBarSwitcher: React.FC<TBarSwitcherProps> = ({
  pvwSourceId,
  pgmSourceId,
  pipSourceId,
  layoutMode,
  isPanicMode = false,
  commercialCountdown = 0,
  playoutMode = 'manual',
  autoReturnToStudio = true,
  isPhoneConnected = false,
  reporterName = 'REPORTERO MÓVIL (CALLE)',
  onSelectPvw,
  onSelectPgm,
  onSelectPip,
  onSetLayoutMode,
  onExecuteCut,
  onExecuteAuto,
  onTriggerCommercialBreak,
  onTogglePanicMode,
  onTogglePlayoutMode,
  onToggleAutoReturn,
  onOpenMobileModal,
}) => {
  const [tbarPos, setTbarPos] = useState(0); // 0 = PVW, 100 = PGM

  const handleTBarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setTbarPos(val);
    if (val === 100) {
      onExecuteCut(); // Swap on reach top
      setTimeout(() => setTbarPos(0), 200); // Reset T-bar lever
    }
  };

  const sourcesList: { id: SourceId; label: string; short: string; keyNum: string }[] = [
    { id: 'cam1', label: 'CAM 1 ESTUDIO', short: 'CAM 1', keyNum: '1' },
    { id: 'cam2', label: 'CAM 2 MÓVIL', short: 'CAM 2', keyNum: '2' },
    { id: 'external', label: 'PROGRAMACIÓN / CINE', short: 'CINE', keyNum: '3' },
    { id: 'media', label: 'COMERCIALES / ADS', short: 'ADS', keyNum: '4' },
  ];

  return (
    <div className="w-full bg-[#0a0a0f] border-2 border-[#1c1c2b] rounded-xl p-4 sm:p-5 my-4 shadow-[0_0_30px_rgba(0,0,0,0.8)] font-mono select-none">
      <div className="flex flex-wrap items-center justify-between pb-3 mb-4 border-b border-gray-900 gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-red-500 animate-pulse" />
          <h2 className="text-white font-black text-sm uppercase tracking-widest flex items-center gap-2">
            <span>BANCOS DE MEZCLA Y PALANCA T-BAR (SWITCHER MCR)</span>
            <span className="text-[10px] text-gray-500 hidden sm:inline">[TECLADO 1-4 &bull; ESPACIO]</span>
          </h2>
        </div>

        {/* Top Action Quick Buttons: Playout Mode, Commercial Break, Emergency Panic & Direct Live Handoff */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Direct Mobile Live Pass / Return Studio Handoff Button */}
          {isPhoneConnected ? (
            <div className="flex items-center gap-1.5 bg-black/60 p-1 rounded-lg border border-emerald-500/50">
              <button
                type="button"
                onClick={() => {
                  onSelectPgm('cam2');
                  onSetLayoutMode('full');
                }}
                className={`px-3 py-1.5 rounded text-xs font-black transition-all flex items-center gap-1.5 ${
                  pgmSourceId === 'cam2'
                    ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.9)] animate-pulse'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-black font-black'
                }`}
                title="Conmutar instantáneamente la señal del celular al aire"
              >
                <span>📱 {pgmSourceId === 'cam2' ? '🔴 MÓVIL AL AIRE' : '🎙️ DAR PASE AL MÓVIL'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPgm('cam1');
                  onSetLayoutMode('full');
                }}
                className={`px-2.5 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1 ${
                  pgmSourceId === 'cam1'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 hover:bg-gray-700 text-gray-200'
                }`}
                title="Volver a la cámara de la PC sin cortar la conexión con el celular"
              >
                <span>🏠 VOLVER A ESTUDIO</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPgm('media');
                  onSetLayoutMode('full');
                }}
                className={`px-2.5 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1 ${
                  pgmSourceId === 'media'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 hover:bg-gray-700 text-gray-200'
                }`}
                title="Conmutar a la programación/videos sin cortar el teléfono"
              >
                <span>🎬 A PROGRAMA</span>
              </button>
            </div>
          ) : (
            onOpenMobileModal && (
              <button
                type="button"
                onClick={onOpenMobileModal}
                className="bg-yellow-950/80 hover:bg-yellow-900 border border-yellow-500/60 text-yellow-300 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all animate-pulse"
                title="Vincular teléfono mediante código QR para móviles de exteriores"
              >
                <span>📱 VINCULAR MÓVIL (QR)</span>
              </button>
            )
          )}

          {/* Autopilot Playout Switch */}
          {onTogglePlayoutMode && (
            <button
              onClick={onTogglePlayoutMode}
              className={`px-3 py-1.5 rounded-lg text-xs font-black border transition-all flex items-center gap-1.5 ${
                playoutMode === 'autopilot'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-[0_0_12px_rgba(0,85,255,0.6)] animate-pulse'
                  : 'bg-[#12121e] text-cyan-400 border-cyan-800/60 hover:bg-cyan-900 hover:text-white'
              }`}
              title="Alternar entre Piloto Automático y Control Manual"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{playoutMode === 'autopilot' ? '🤖 PILOTO AUTOMÁTICO (ON)' : '🕹️ CONTROL MANUAL'}</span>
            </button>
          )}

          {/* Commercial Break Quick Button */}
          <button
            onClick={onTriggerCommercialBreak}
            className="bg-purple-600 hover:bg-purple-500 text-white font-black text-xs px-3 py-1.5 rounded-lg shadow-[0_0_15px_rgba(168,85,247,0.5)] border border-purple-400 flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
            title="Lanzar tanda publicitaria con tecla [C]"
          >
            <Film className="w-4 h-4" />
            <span>📺 PAUSA COMERCIAL [C]</span>
          </button>

          {/* Emergency Panic Button */}
          {onTogglePanicMode && (
            <button
              onClick={onTogglePanicMode}
              className={`px-3 py-1.5 rounded-lg text-xs font-black border flex items-center gap-1.5 transition-all active:scale-95 ${
                isPanicMode
                  ? 'bg-red-600 text-white border-red-300 animate-bounce shadow-[0_0_20px_rgba(239,68,68,0.9)]'
                  : 'bg-red-950/70 text-red-400 border-red-700 hover:bg-red-700 hover:text-white'
              }`}
              title="Placa institucional de espera de emergencia con tecla [P]"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{isPanicMode ? '🔴 PLACA EN AIRE (DESACTIVAR)' : '🚨 PLACA EMERGENCIA [P]'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Commercial Countdown Notice Banner if Active */}
      {commercialCountdown > 0 && (
        <div className="mb-4 bg-amber-950/50 border border-amber-500/70 p-2.5 rounded-lg flex items-center justify-between text-xs text-amber-300 animate-pulse">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>
              PAUSA COMERCIAL EN CURSO: <strong className="text-white text-sm">00:{commercialCountdown < 10 ? '0' + commercialCountdown : commercialCountdown} seg</strong> restantes
            </span>
          </div>
          {onToggleAutoReturn && (
            <button
              onClick={onToggleAutoReturn}
              className={`text-[10px] font-bold px-2 py-1 rounded border ${
                autoReturnToStudio
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                  : 'bg-gray-800 text-gray-400 border-gray-700'
              }`}
            >
              <RotateCcw className="w-3 h-3 inline mr-1" />
              {autoReturnToStudio ? 'AUTO-RETORNO A ESTUDIO: ACTIVO' : 'AUTO-RETORNO: INACTIVO'}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        {/* BUS SELECTORS (PVW and PGM Rows) */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* PGM BUS (RED) */}
          <div className="bg-[#050508] p-3 rounded-lg border border-red-900/60 shadow-inner">
            <div className="text-red-500 font-bold text-xs uppercase mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
                <span>BANCO PGM (PROGRAMA AL AIRE)</span>
              </div>
              <span className="text-[10px] text-gray-500">ATAJOS: [1] [2] [3] [4]</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {sourcesList.map((src) => {
                const isActive = pgmSourceId === src.id;
                return (
                  <button
                    key={`pgm-${src.id}`}
                    onClick={() => onSelectPgm(src.id)}
                    className={`py-3 px-2 text-xs font-black rounded-lg transition-all border flex flex-col items-center justify-center gap-1 shadow-md ${
                      isActive
                        ? 'bg-red-600 text-white border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.8)] scale-105'
                        : 'bg-[#12121c] text-gray-400 border-gray-800 hover:text-white hover:border-red-900'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full px-1 text-[10px]">
                      <span className="opacity-75">{src.short}</span>
                      <span className="bg-black/50 text-gray-300 px-1 rounded text-[9px]">[{src.keyNum}]</span>
                    </div>
                    <span className="truncate w-full text-center">{src.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PVW BUS (AMBER/GREEN) */}
          <div className="bg-[#050508] p-3 rounded-lg border border-emerald-900/60 shadow-inner">
            <div className="text-emerald-400 font-bold text-xs uppercase mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>BANCO PVW (PREVISIÓN / PREVIEW)</span>
              </div>
              <span className="text-[10px] text-gray-500">ATAJOS: [Shift + 1-4]</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {sourcesList.map((src) => {
                const isActive = pvwSourceId === src.id;
                return (
                  <button
                    key={`pvw-${src.id}`}
                    onClick={() => onSelectPvw(src.id)}
                    className={`py-3 px-2 text-xs font-black rounded-lg transition-all border flex flex-col items-center justify-center gap-1 shadow-md ${
                      isActive
                        ? 'bg-emerald-600 text-white border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.7)] scale-105'
                        : 'bg-[#12121c] text-gray-400 border-gray-800 hover:text-white hover:border-emerald-900'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full px-1 text-[10px]">
                      <span className="opacity-75">{src.short}</span>
                      <span className="bg-black/50 text-gray-300 px-1 rounded text-[9px]">[⇧{src.keyNum}]</span>
                    </div>
                    <span className="truncate w-full text-center">{src.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LAYOUT MODES (Full, Split 50/50, PIP) */}
          <div className="bg-[#050508] p-3 rounded-lg border border-gray-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-gray-400 text-xs font-bold uppercase flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#0055ff]" />
              COMPOSICIÓN DE VIDEO (LAYOUT):
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onSetLayoutMode('full')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all border flex items-center gap-1 ${
                  layoutMode === 'full'
                    ? 'bg-[#0055ff] text-white border-blue-400 shadow-[0_0_12px_rgba(0,85,255,0.6)]'
                    : 'bg-[#12121c] text-gray-400 border-gray-800 hover:text-white'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                PANTALLA COMPLETA
              </button>

              <button
                onClick={() => onSetLayoutMode('split')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all border flex items-center gap-1 ${
                  layoutMode === 'split'
                    ? 'bg-[#0055ff] text-white border-blue-400 shadow-[0_0_12px_rgba(0,85,255,0.6)]'
                    : 'bg-[#12121c] text-gray-400 border-gray-800 hover:text-white'
                }`}
              >
                <Split className="w-3.5 h-3.5" />
                PANTALLA DIVIDIDA (50/50)
              </button>

              <button
                onClick={() => onSetLayoutMode('pip')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all border flex items-center gap-1 ${
                  layoutMode === 'pip'
                    ? 'bg-[#0055ff] text-white border-blue-400 shadow-[0_0_12px_rgba(0,85,255,0.6)]'
                    : 'bg-[#12121c] text-gray-400 border-gray-800 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                PIP (RECUADRO)
              </button>
            </div>
          </div>
        </div>

        {/* T-BAR LEVER & TRANSITION ENGINE */}
        <div className="bg-[#050508] p-4 rounded-xl border border-gray-800 flex flex-col items-center justify-between h-full shadow-inner">
          <span className="text-cyan-400 font-bold text-xs uppercase tracking-wider mb-2 text-center">
            PALANCA T-BAR // TRANSICIÓN
          </span>

          {/* Interactive Mechanical T-Bar Slider */}
          <div className="flex items-center gap-4 my-3 h-40">
            <div className="flex flex-col justify-between h-full text-[10px] text-gray-500 font-bold">
              <span className="text-red-500">PGM</span>
              <span>50%</span>
              <span className="text-emerald-400">PVW</span>
            </div>

            {/* Vertical Range Lever */}
            <div className="relative h-full flex items-center">
              <input
                type="range"
                min="0"
                max="100"
                value={tbarPos}
                onChange={handleTBarChange}
                className="h-36 w-6 accent-red-600 cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs text-amber-400 font-mono font-bold bg-black p-1.5 rounded border border-gray-800">
                {tbarPos}%
              </span>
            </div>
          </div>

          {/* Quick Action Take & Auto Buttons */}
          <div className="grid grid-cols-2 gap-2 w-full mt-2">
            <button
              onClick={onExecuteCut}
              className="py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs rounded-lg shadow-[0_0_15px_rgba(239,68,68,0.6)] border border-red-400 transition-all uppercase tracking-wider active:scale-95 flex items-center justify-center gap-1"
              title="Atajo de teclado: [BARRA ESPACIADORA] o [ENTER]"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>CORTE [SPACE]</span>
            </button>

            <button
              onClick={onExecuteAuto}
              className="py-2.5 bg-[#0055ff] hover:bg-blue-500 text-white font-black text-xs rounded-lg shadow-[0_0_15px_rgba(0,85,255,0.6)] border border-blue-400 transition-all uppercase tracking-wider active:scale-95 flex items-center justify-center gap-1"
              title="Atajo de teclado: Tecla [A]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>AUTO [A]</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
