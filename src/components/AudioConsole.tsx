import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Headphones, Sliders, Shield, Sparkles, Wand2, Radio } from 'lucide-react';
import { AudioChannelState, SourceId, AudioDuckingConfig } from '../types';

interface AudioConsoleProps {
  channels?: AudioChannelState[];
  duckingConfig?: AudioDuckingConfig;
  audioMonitorSource?: 'pgm' | 'pvw' | SourceId;
  onChangeMonitorSource?: (mode: 'pgm' | 'pvw' | SourceId) => void;
  onVolumeChange: (id: SourceId | 'master', volume: number) => void;
  onToggleMute: (id: SourceId | 'master') => void;
  onToggleSolo?: (id: SourceId) => void;
  onToggleDucking?: () => void;
}

export const AudioConsole: React.FC<AudioConsoleProps> = ({
  channels = [],
  duckingConfig,
  audioMonitorSource = 'pvw',
  onChangeMonitorSource,
  onVolumeChange,
  onToggleMute,
  onToggleSolo,
  onToggleDucking,
}) => {
  // Animated Needle VU Meter Values
  const [vuLeft, setVuLeft] = useState(45);
  const [vuRight, setVuRight] = useState(52);

  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate real-time audio movement based on master volume
      const masterCh = channels.find((c) => c.id === 'master');
      const mult = masterCh && !masterCh.muted ? masterCh.volume : 0;

      const randomL = Math.floor(Math.random() * 30 + 40) * mult;
      const randomR = Math.floor(Math.random() * 30 + 45) * mult;

      setVuLeft(Math.min(95, Math.max(5, randomL)));
      setVuRight(Math.min(95, Math.max(5, randomR)));
    }, 150);

    return () => clearInterval(interval);
  }, [channels]);

  return (
    <div className="w-full bg-[#0a0a0f] border-2 border-[#1c1c2b] rounded-xl p-4 sm:p-5 my-4 shadow-[0_0_30px_rgba(0,0,0,0.8)] font-mono select-none">
      <div className="flex flex-wrap items-center justify-between pb-3 mb-4 border-b border-gray-900 gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-emerald-400 animate-pulse" />
          <h2 className="text-white font-black text-sm uppercase tracking-widest flex items-center gap-2">
            <span>MÓDULO DE AUDIO & MONITOREO DE AUDÍFONOS (MCR MEZCLADOR)</span>
          </h2>
        </div>

        {/* Headphone Monitor Selector: Listen to PVW vs PGM */}
        <div className="flex flex-wrap items-center gap-2">
          {onChangeMonitorSource && (
            <div className="flex items-center gap-1 bg-[#101018] p-1 rounded-lg border border-gray-800 text-xs">
              <Headphones className="w-3.5 h-3.5 text-cyan-400 ml-1" />
              <span className="text-[10px] text-gray-400 font-bold px-1">ESCUCHAR:</span>
              <button
                onClick={() => onChangeMonitorSource('pvw')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                  audioMonitorSource === 'pvw'
                    ? 'bg-emerald-500 text-black font-black shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    : 'text-gray-400 hover:text-white'
                }`}
                title="Escuchar la señal seleccionada en Preview (Previa)"
              >
                🟢 PREVIA (CUE)
              </button>
              <button
                onClick={() => onChangeMonitorSource('pgm')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                  audioMonitorSource === 'pgm'
                    ? 'bg-red-600 text-white font-black shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                    : 'text-gray-400 hover:text-white'
                }`}
                title="Escuchar la señal que está transmitiendo al aire (Programa)"
              >
                🔴 PROGRAMA (PGM)
              </button>
            </div>
          )}

          {/* Ducking Toggle & Status */}
          {onToggleDucking && duckingConfig && (
            <button
              onClick={onToggleDucking}
              className={`px-3 py-1 rounded-lg text-xs font-black border transition-all flex items-center gap-1.5 ${
                duckingConfig.enabled
                  ? duckingConfig.isDuckingActive
                    ? 'bg-yellow-500 text-black border-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.7)] animate-pulse'
                    : 'bg-emerald-950 text-emerald-300 border-emerald-500'
                  : 'bg-[#12121c] text-gray-400 border-gray-800 hover:text-white'
              }`}
              title="Atenúa automáticamente la música y señal externa cuando habla el presentador"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>
                {duckingConfig.enabled
                  ? duckingConfig.isDuckingActive
                    ? '🎙️ DUCKING: ATENUANDO FONDO (-45%)'
                    : '🎙️ AUTO-DUCKING: ACTIVO'
                  : 'AUTO-DUCKING: APAGADO'}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
        {/* DUAL ANALOG NEEDLE VU METERS */}
        <div className="bg-[#050508] p-4 rounded-xl border border-gray-800 flex flex-col items-center justify-between shadow-inner">
          <span className="text-amber-400 font-bold text-xs uppercase tracking-wider mb-2">
            VÚMETROS DE AGUJA ANALÓGICOS (L / R)
          </span>

          <div className="grid grid-cols-2 gap-3 w-full my-2">
            {/* Left Channel VU Meter */}
            <VUMeterDial label="IZQUIERDO (L)" level={vuLeft} />
            {/* Right Channel VU Meter */}
            <VUMeterDial label="DERECHO (R)" level={vuRight} />
          </div>

          <div className="flex items-center justify-between w-full text-[10px] text-gray-500 font-bold mt-2">
            <span>-20dB</span>
            <span className="text-emerald-400">0dB</span>
            <span className="text-red-500">+3dB CLIP</span>
          </div>
        </div>

        {/* INDIVIDUAL CHANNEL AUDIO SLIDERS & KNOBS */}
        <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {channels.map((ch) => {
            const isMaster = ch.id === 'master';
            const isAudibleNow =
              !ch.muted &&
              (isMaster ||
                (audioMonitorSource === 'pvw' && ch.id === 'external') ||
                ch.solo);

            return (
              <div
                key={ch.id}
                className={`bg-[#050508] p-3 rounded-lg border flex flex-col items-center justify-between transition-all ${
                  isMaster
                    ? 'border-red-900/80 bg-red-950/10'
                    : ch.solo
                    ? 'border-yellow-500 bg-yellow-950/20 shadow-[0_0_15px_rgba(234,179,8,0.3)]'
                    : ch.muted
                    ? 'border-gray-900 opacity-60'
                    : 'border-gray-800'
                }`}
              >
                <div className="text-center mb-1">
                  <span className="text-[10px] text-gray-500 font-bold block uppercase">
                    {isMaster ? 'SALIDA MASTER' : 'CANAL'}
                  </span>
                  <span
                    className={`text-xs font-black uppercase truncate block ${
                      isMaster ? 'text-red-500' : 'text-cyan-400'
                    }`}
                  >
                    {ch.name}
                  </span>
                </div>

                {/* Vertical Fader Slider */}
                <div className="h-24 flex items-center my-1">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={ch.muted ? 0 : ch.volume}
                    onChange={(e) => onVolumeChange(ch.id, parseFloat(e.target.value))}
                    className="h-20 w-5 accent-emerald-500 cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
                  />
                </div>

                <div className="flex items-center justify-between w-full px-1 text-[9px] font-bold my-0.5">
                  <span className="text-amber-400">{Math.round(ch.volume * 100)}%</span>
                  <span className={`text-[8.5px] px-1 py-0.2 rounded font-mono ${
                    isMaster
                      ? 'bg-red-950 text-red-400 border border-red-800/40'
                      : ch.id === 'cam1' || ch.id === 'cam2'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                      : 'bg-cyan-950 text-cyan-400 border border-cyan-800/40'
                  }`}>
                    {isMaster
                      ? '0 dB LIMIT'
                      : ch.id === 'cam1' || ch.id === 'cam2'
                      ? '-9 dB VOZ'
                      : '-22 dB CLIP'}
                  </span>
                </div>

                <div className="w-full flex flex-col gap-1 mt-1">
                  {/* Solo CUE Button (Not on master) */}
                  {!isMaster && onToggleSolo && (
                    <button
                      onClick={() => onToggleSolo(ch.id as SourceId)}
                      className={`w-full py-1 text-[9px] font-black rounded border transition-colors ${
                        ch.solo
                          ? 'bg-yellow-500 text-black border-yellow-300 animate-pulse'
                          : 'bg-[#101018] text-gray-400 border-gray-800 hover:text-yellow-400'
                      }`}
                      title="Escuchar únicamente este canal en los audífonos (SOLO)"
                    >
                      {ch.solo ? '⭐ SOLO ACTIVO' : 'SOLO (CUE)'}
                    </button>
                  )}

                  {/* Mute Button */}
                  <button
                    onClick={() => onToggleMute(ch.id)}
                    className={`w-full py-1 text-[10px] font-bold rounded flex items-center justify-center gap-1 border transition-colors ${
                      ch.muted
                        ? 'bg-red-600 text-white border-red-400'
                        : 'bg-[#12121c] text-emerald-400 border-gray-800 hover:text-white'
                    }`}
                  >
                    {ch.muted ? (
                      <>
                        <VolumeX className="w-3 h-3" /> MUTE
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" /> ON
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Vintage Needle Meter Subcomponent
const VUMeterDial: React.FC<{ label: string; level: number }> = ({ label, level }) => {
  // Angle rotation range: -45 deg to +45 deg based on level 0..100
  const angle = -45 + (level / 100) * 90;
  const isClipping = level > 85;

  return (
    <div className="bg-[#111118] border border-amber-900/60 p-2 rounded flex flex-col items-center relative overflow-hidden">
      <div className="text-[9px] text-amber-500 font-bold mb-1">{label}</div>

      {/* Meter Face Canvas */}
      <div className="relative w-24 h-14 bg-gradient-to-b from-[#fef3c7] to-[#d97706] rounded-t-full border border-amber-700 flex items-end justify-center overflow-hidden shadow-inner">
        {/* Dial Scale */}
        <div className="absolute inset-0 flex items-center justify-between px-2 text-[7px] text-black font-mono font-bold pt-1">
          <span>0</span>
          <span>50</span>
          <span className="text-red-700">100</span>
        </div>

        {/* Moving Needle */}
        <div
          className="absolute bottom-0 w-0.5 h-12 bg-black origin-bottom transition-transform duration-100 shadow"
          style={{ transform: `rotate(${angle}deg)` }}
        ></div>

        {/* Pivot Hub */}
        <div className="w-3 h-3 rounded-full bg-stone-900 border border-stone-600 absolute bottom-0"></div>
      </div>

      {/* Clip Warning LED */}
      <div className="flex items-center gap-1 mt-1 text-[9px]">
        <span
          className={`w-2 h-2 rounded-full ${
            isClipping ? 'bg-red-600 animate-ping' : 'bg-gray-800'
          }`}
        ></span>
        <span className={isClipping ? 'text-red-500 font-bold' : 'text-gray-600'}>
          {isClipping ? 'CLIP' : 'OK'}
        </span>
      </div>
    </div>
  );
};
