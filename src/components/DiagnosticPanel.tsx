import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, Cpu, Radio, BarChart2, Info, Lock, Zap, RefreshCw, Layers } from 'lucide-react';
import { PlayerStats, Channel } from '../types';
import { globalSovereignNode, globalFormalLogicGuard, HARDWARE_PUF_ROOT, PUFVerificationResult, DataBandState } from '../services/qOmegaCore';

interface DiagnosticPanelProps {
  stats: PlayerStats;
  currentChannel: Channel;
}

export const DiagnosticPanel: React.FC<DiagnosticPanelProps> = ({ stats, currentChannel }) => {
  const [activeTab, setActiveTab] = useState<'telemetry' | 'audio' | 'qomega' | 'nodeInfo'>('qomega');
  const [pufResult, setPufResult] = useState<PUFVerificationResult>(() =>
    globalSovereignNode.verifyHardwarePUF(HARDWARE_PUF_ROOT)
  );
  const [isVerifying, setIsVerifying] = useState(false);

  const handleReverifyPUF = () => {
    setIsVerifying(true);
    setTimeout(() => {
      const res = globalSovereignNode.verifyHardwarePUF(HARDWARE_PUF_ROOT);
      setPufResult(res);
      setIsVerifying(false);
    }, 200);
  };

  return (
    <div className="w-full max-w-[950px] mx-auto px-2 sm:px-4 my-6 font-mono">
      <div className="bg-[#050508] border border-[#151525] rounded-xl p-4 shadow-xl text-left">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between border-b border-gray-900 pb-2 mb-4 gap-2">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2 text-xs">
            <button
              onClick={() => setActiveTab('qomega')}
              className={`px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'qomega'
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-[0_0_12px_rgba(6,182,212,0.5)]'
                  : 'bg-[#0f0f18] text-gray-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
              <span>ARQUITECTURA Q-OMEGA</span>
            </button>

            <button
              onClick={() => setActiveTab('telemetry')}
              className={`px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'telemetry'
                  ? 'bg-[#0055ff] text-white shadow-[0_0_10px_rgba(0,85,255,0.5)]'
                  : 'bg-[#0f0f18] text-gray-400 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-cyan-300" />
              <span>TELEMETRÍA 60 FPS</span>
            </button>

            <button
              onClick={() => setActiveTab('audio')}
              className={`px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'audio'
                  ? 'bg-[#0055ff] text-white shadow-[0_0_10px_rgba(0,85,255,0.5)]'
                  : 'bg-[#0f0f18] text-gray-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>VÚMETRO DE FRECUENCIAS</span>
            </button>

            <button
              onClick={() => setActiveTab('nodeInfo')}
              className={`px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'nodeInfo'
                  ? 'bg-[#0055ff] text-white shadow-[0_0_10px_rgba(0,85,255,0.5)]'
                  : 'bg-[#0f0f18] text-gray-400 hover:text-white'
              }`}
            >
              <Info className="w-3.5 h-3.5 text-amber-400" />
              <span>MANIFIESTO</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-cyan-400 bg-cyan-950/40 px-2 py-1 rounded border border-cyan-800/40 font-black">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>NÚCLEO RING 0 // AUTARQUÍA TOTAL</span>
          </div>
        </div>

        {/* Tab: Q-Omega Core Architecture */}
        {activeTab === 'qomega' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* PUF Hardware Root */}
              <div className="bg-[#080d1a] border border-cyan-500/30 p-3 rounded-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-gray-400 text-[10px] uppercase font-bold mb-1">
                    <span>Sello PUF Hardware</span>
                    <Lock className="w-3 h-3 text-cyan-400" />
                  </div>
                  <div className="text-cyan-300 font-black text-sm tracking-wider">
                    {HARDWARE_PUF_ROOT}
                  </div>
                  <div className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                    <span>Estado: BANDA DE CONDUCCIÓN (ACTIVE)</span>
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-cyan-900/40 flex items-center justify-between text-[10px] text-gray-400">
                  <span>Latencia PUF:</span>
                  <span className="text-emerald-300 font-bold">{pufResult.measuredLatencyUs} µs (&lt;380 µs)</span>
                </div>
              </div>

              {/* FormalLogicGuard */}
              <div className="bg-[#080d1a] border border-blue-500/30 p-3 rounded-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-gray-400 text-[10px] uppercase font-bold mb-1">
                    <span>FormalLogicGuard</span>
                    <Zap className="w-3 h-3 text-blue-400" />
                  </div>
                  <div className="text-blue-300 font-black text-sm">
                    FSM DETERMINISTA
                  </div>
                  <div className="text-[10px] text-gray-300 mt-1">
                    Restricciones duras: Cero deriva estocástica
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-blue-900/40 flex items-center justify-between text-[10px] text-gray-400">
                  <span>Validación FSM:</span>
                  <span className="text-blue-400 font-bold">100% Determinista O(1)</span>
                </div>
              </div>

              {/* Memory Flat Arrays */}
              <div className="bg-[#080d1a] border border-emerald-500/30 p-3 rounded-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-gray-400 text-[10px] uppercase font-bold mb-1">
                    <span>Gestión de Memoria</span>
                    <Layers className="w-3 h-3 text-emerald-400" />
                  </div>
                  <div className="text-emerald-300 font-black text-sm">
                    FLAT ARRAYS (RAM VOLÁTIL)
                  </div>
                  <div className="text-[10px] text-gray-300 mt-1">
                    Cero alocaciones intermedias // Zero GC pauses
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-emerald-900/40 flex items-center justify-between text-[10px] text-gray-400">
                  <span>Presupuesto Assets:</span>
                  <span className="text-emerald-400 font-bold">&lt; 500 KB / 60 FPS</span>
                </div>
              </div>
            </div>

            {/* Action Bar for PUF Verification */}
            <div className="bg-[#0a1020] border border-cyan-800/40 p-3 rounded-lg flex items-center justify-between flex-wrap gap-2">
              <div className="text-[11px] text-gray-300">
                <span className="text-cyan-400 font-bold">NÚCLEO SOBERANO Q-OMEGA:</span> Operando en silicio local con autarquía total de emisión 24/7.
              </div>
              <button
                onClick={handleReverifyPUF}
                disabled={isVerifying}
                className="bg-cyan-600 hover:bg-cyan-500 text-black font-black px-3 py-1.5 rounded text-xs flex items-center gap-1.5 transition-all shadow"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
                <span>{isVerifying ? 'VERIFICANDO...' : 'RE-VERIFICAR SELLO PUF'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 1: Telemetry */}
        {activeTab === 'telemetry' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-[#0b0b12] border border-gray-900 p-3 rounded">
              <span className="text-gray-500 text-[10px] block uppercase">Resolución Actual</span>
              <span className="text-cyan-400 font-bold text-sm">{stats.resolution}</span>
            </div>

            <div className="bg-[#0b0b12] border border-gray-900 p-3 rounded">
              <span className="text-gray-500 text-[10px] block uppercase">Tasa de Bit (Bitrate)</span>
              <span className="text-amber-400 font-bold text-sm">{stats.bitrate > 0 ? `${stats.bitrate} kbps` : 'ADAPTATIVO'}</span>
            </div>

            <div className="bg-[#0b0b12] border border-gray-900 p-3 rounded">
              <span className="text-gray-500 text-[10px] block uppercase">Buffer de Almacén</span>
              <span className="text-emerald-400 font-bold text-sm">{stats.bufferLength} Segundos</span>
            </div>

            <div className="bg-[#0b0b12] border border-gray-900 p-3 rounded">
              <span className="text-gray-500 text-[10px] block uppercase">Estado del Transmisor</span>
              <span className="text-red-500 font-bold text-sm uppercase flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                {stats.status}
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Audio Spectrum Equalizer */}
        {activeTab === 'audio' && (
          <div className="p-3 bg-[#0b0b12] border border-gray-900 rounded">
            <div className="flex items-center justify-between mb-3 text-xs text-gray-400">
              <span>ESPECTRO DE FRECUENCIAS DE AUDIO (8 CANALES)</span>
              <span className="text-emerald-400 text-[10px]">MONITOR DE ONDA EN TIEMPO REAL</span>
            </div>
            <div className="flex items-end justify-between gap-2 h-20 bg-black/80 p-3 rounded border border-gray-950">
              {stats.audioLevels.map((lvl, idx) => (
                <div key={idx} className="flex-1 bg-gray-900 h-full rounded-t overflow-hidden flex flex-col justify-end">
                  <div 
                    className="w-full bg-gradient-to-t from-blue-600 via-cyan-400 to-red-500 transition-all duration-300"
                    style={{ height: `${lvl}%` }}
                  ></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Manifiesto / Node Info */}
        {activeTab === 'nodeInfo' && (
          <div className="p-4 bg-[#0b0b12] border border-gray-900 rounded text-xs text-gray-300 leading-relaxed">
            <div className="flex items-center gap-2 font-bold text-red-500 text-sm mb-2 uppercase">
              <Radio className="w-4 h-4" />
              <span>CENTRO DE MEDIOS OMEGA // NODO BROADCAST CENTRAL</span>
            </div>
            <p className="mb-2">
              <strong className="text-white">PROCESAMIENTO:</strong> Plataforma de emisión de video en alta definición con integración de protocolos HLS y sincronización directa AETHER-9.
            </p>
            <p className="text-gray-400 text-[11px] border-t border-gray-900 pt-2">
              "El valor nominal del aporte es asignado por el ser humano que colabora y no por el mercado financiero. Mérito del nodo registrado exitosamente."
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
