import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Activity,
  Tv,
  Volume2,
  VolumeX,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  RefreshCw,
  Sliders,
  Sparkles,
  Layers,
  Bell,
  BellOff,
} from 'lucide-react';
import { getAcousticAudioEnabled, toggleAcousticAudio, subscribeAcousticAudioState } from '../utils/cristalAcousticPulse';

interface MasterControlBarProps {
  isPhoneConnected: boolean;
  onOpenMobileModal: () => void;
  isDiagnosticOpen: boolean;
  onToggleDiagnostic: () => void;
  onOpenProgramModal: () => void;
  isAudioUnmuted: boolean;
  onToggleAudioUnmute: () => void;
  isCameraActive: boolean;
  onToggleCamera: () => void;
  isMicActive: boolean;
  onToggleMic: () => void;
  onRefreshSignals: () => void;
  onSwitchToReporter: () => void;
  isGraphicsActive?: boolean;
  onToggleGraphics?: () => void;
}

export const MasterControlBar: React.FC<MasterControlBarProps> = ({
  isPhoneConnected,
  onOpenMobileModal,
  isDiagnosticOpen,
  onToggleDiagnostic,
  onOpenProgramModal,
  isAudioUnmuted,
  onToggleAudioUnmute,
  isCameraActive,
  onToggleCamera,
  isMicActive,
  onToggleMic,
  onRefreshSignals,
  onSwitchToReporter,
  isGraphicsActive = true,
  onToggleGraphics,
}) => {
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  return (
    <div className="w-full bg-[#060a17] border border-slate-800 rounded-xl p-3 sm:p-4 my-4 shadow-[0_8px_30px_rgba(0,0,0,0.8)]">
      <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
        {/* Header Label */}
        <div className="flex items-center gap-3 self-start xl:self-center font-mono">
          <div className="p-2 rounded-lg bg-pink-950/40 border border-pink-500/30 text-pink-400">
            <Sliders className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-pink-400 font-extrabold tracking-widest uppercase">
                CONSOLA DE CONTROL OPERATIVO
              </span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </div>
            <span className="text-xs text-slate-300 font-medium tracking-wide">
              Comandos de Ingesta, Monitoreo & Conmutación PGM
            </span>
          </div>
        </div>

        {/* Functional Control Groups */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs w-full xl:w-auto justify-start xl:justify-end">
          
          {/* GROUP 1: FUENTES & PERIFÉRICOS */}
          <div className="flex items-center gap-1.5 bg-[#0b1022] p-1.5 rounded-lg border border-slate-800">
            <span className="text-[9px] text-slate-500 font-bold uppercase px-1.5 hidden sm:inline">
              INGESTA
            </span>

            {/* Cámara PC */}
            <button
              type="button"
              onClick={onToggleCamera}
              className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                isCameraActive
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                  : 'bg-red-950/60 text-red-300 border-red-800/80 hover:bg-red-900/60'
              }`}
              title={isCameraActive ? 'Desactivar cámara de estudio' : 'Activar cámara de estudio'}
            >
              {isCameraActive ? <Camera className="w-3.5 h-3.5 text-emerald-400" /> : <CameraOff className="w-3.5 h-3.5 text-red-400" />}
              <span>{isCameraActive ? 'CÁM ON' : 'CÁM OFF'}</span>
            </button>

            {/* Micrófono PC */}
            <button
              type="button"
              onClick={onToggleMic}
              className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                isMicActive
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                  : 'bg-red-950/60 text-red-300 border-red-800/80 hover:bg-red-900/60'
              }`}
              title={isMicActive ? 'Silenciar micrófono de cabina' : 'Activar micrófono de cabina'}
            >
              {isMicActive ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
              <span>{isMicActive ? 'MIC ON' : 'MIC MUTE'}</span>
            </button>

            {/* Móvil QR */}
            <button
              type="button"
              onClick={onOpenMobileModal}
              className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                isPhoneConnected
                  ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                  : 'bg-[#18112b] hover:bg-[#251a42] text-pink-200 border-pink-500/50 hover:border-pink-400'
              }`}
              title="Vincular teléfono por código QR para enlaces en vivo"
            >
              <Smartphone className="w-3.5 h-3.5 text-pink-400" />
              <span>{isPhoneConnected ? '📱 MÓVIL OK' : '📱 MÓVIL (QR)'}</span>
            </button>
          </div>

          {/* GROUP 2: AUDIO & DIAGNÓSTICO */}
          <div className="flex items-center gap-1.5 bg-[#0b1022] p-1.5 rounded-lg border border-slate-800">
            <span className="text-[9px] text-slate-500 font-bold uppercase px-1.5 hidden sm:inline">
              AUDIO & RED
            </span>

            {/* Audio Master */}
            <button
              type="button"
              onClick={onToggleAudioUnmute}
              className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                isAudioUnmuted
                  ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                  : 'bg-yellow-950/90 text-yellow-200 border-yellow-600 hover:bg-yellow-900 animate-pulse'
              }`}
              title="Habilitar o silenciar salida de audio en el navegador"
            >
              {isAudioUnmuted ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-yellow-400" />}
              <span>{isAudioUnmuted ? 'AUDIO ON' : 'ACTIVAR AUDIO'}</span>
            </button>

            {/* Sonido Jingle Acústico Diamante ON/OFF */}
            <button
              type="button"
              onClick={() => toggleAcousticAudio()}
              className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                isAcousticOn
                  ? 'bg-pink-950/80 text-pink-300 border-pink-500/80 shadow-[0_0_8px_rgba(236,72,153,0.3)]'
                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800'
              }`}
              title={isAcousticOn ? 'Apagar sonido de los efectos y logotipo animado' : 'Activar sonido de los efectos y logotipo animado'}
            >
              {isAcousticOn ? <Bell className="w-3.5 h-3.5 text-pink-400" /> : <BellOff className="w-3.5 h-3.5 text-slate-500" />}
              <span>{isAcousticOn ? 'JINGLE ON' : 'JINGLE MUTE'}</span>
            </button>

            {/* Telemetría */}
            <button
              type="button"
              onClick={onToggleDiagnostic}
              className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                isDiagnosticOpen
                  ? 'bg-cyan-950 text-cyan-200 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                  : 'bg-[#0e162e] hover:bg-[#152349] text-cyan-300 border-cyan-500/40'
              }`}
              title="Panel de telemetría de stream y latencia"
            >
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>TELEMETRÍA</span>
            </button>

            {/* Reconectar */}
            <button
              type="button"
              onClick={onRefreshSignals}
              className="px-2 py-1.5 bg-[#0e172a] hover:bg-[#182645] text-amber-300 hover:text-white rounded border border-amber-500/40 font-bold flex items-center gap-1 transition-all text-xs"
              title="Refrescar y reconectar todas las fuentes de video"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">RECONECTAR</span>
            </button>
          </div>

          {/* GROUP 3: SALIDA MAESTRA (PGM OUT) */}
          <div className="flex items-center gap-1.5 bg-[#0b1022] p-1.5 rounded-lg border border-slate-800">
            {onToggleGraphics && (
              <button
                type="button"
                onClick={onToggleGraphics}
                className={`px-2.5 py-1.5 rounded border font-bold flex items-center gap-1.5 transition-all text-xs ${
                  isGraphicsActive
                    ? 'bg-purple-950 text-purple-200 border-purple-500/60'
                    : 'bg-slate-900 text-slate-400 border-slate-700'
                }`}
                title="Conmutar entre señal con grafismo completo o señal limpia (Clean Feed)"
              >
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden sm:inline">{isGraphicsActive ? 'CG ON' : 'CLEAN'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenProgramModal}
              className="bg-gradient-to-r from-pink-600 via-purple-600 to-cyan-600 hover:from-pink-500 hover:to-cyan-500 text-white font-black px-3.5 py-1.5 rounded border border-pink-400/60 shadow-[0_0_15px_rgba(236,72,153,0.35)] flex items-center gap-1.5 transition-all active:scale-95 text-xs"
              title="Abrir ventana limpia de salida de programa en Full HD (Pop-out)"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>SALIDA DE PROGRAMA</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
