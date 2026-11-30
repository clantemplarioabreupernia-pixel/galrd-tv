import React, { useRef, useState, useEffect } from 'react';
import { Monitor, Video, Disc, Download, X, Maximize2, Radio, Volume2, VolumeX, ExternalLink, Eye, EyeOff, Sparkles, Tv, Bell, BellOff } from 'lucide-react';
import { LayoutMode, LowerThirdConfig, SourceId } from '../types';
import { renderProgramCanvas } from '../utils/canvasRenderer';
import { getAcousticAudioEnabled, toggleAcousticAudio, subscribeAcousticAudioState } from '../utils/cristalAcousticPulse';

interface ProgramOutputModalProps {
  isOpen: boolean;
  onClose: () => void;
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo?: boolean;
  isAudioUnmuted?: boolean;
  onToggleAudioUnmute?: () => void;
}

export const ProgramOutputModal: React.FC<ProgramOutputModalProps> = ({
  isOpen,
  onClose,
  pgmSourceId,
  pvwSourceId,
  layoutMode,
  pipSourceId,
  sourcesMap,
  lowerThird,
  tickerText,
  tickerOffset,
  showBugLogo = true,
  isAudioUnmuted = false,
  onToggleAudioUnmute,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [localBugLogo, setLocalBugLogo] = useState(showBugLogo);
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  // Dedicated 60FPS Render Loop for clean Program Broadcast output
  useEffect(() => {
    if (!isOpen) return;
    let animationFrameId: number;

    const renderLoop = () => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          renderProgramCanvas({
            canvas: canvasRef.current,
            ctx,
            pgmSourceId,
            pvwSourceId,
            layoutMode,
            pipSourceId,
            sourcesMap,
            lowerThird,
            tickerText,
            tickerOffset,
            showBugLogo: localBugLogo,
            stationName: 'GALDR TV NORDIC',
          });
        }
      }
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    renderLoop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    isOpen,
    pgmSourceId,
    pvwSourceId,
    layoutMode,
    pipSourceId,
    sourcesMap,
    lowerThird,
    tickerText,
    tickerOffset,
    localBugLogo,
  ]);

  if (!isOpen) return null;

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });

      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `PROGRAMA_GALDR_TV_${new Date().toISOString().substring(0, 10)}.webm`;
        a.click();
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (e) {
      console.error(e);
      alert('Error al iniciar la grabación local.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const toggleFullscreen = () => {
    const el = document.getElementById('program-modal-container');
    if (!document.fullscreenElement) {
      el?.requestFullscreen().catch((err) => console.log(err));
    } else {
      document.exitFullscreen().catch((err) => console.log(err));
    }
  };

  const openCleanPopoutWindow = () => {
    const u = new URL(window.location.href);
    u.searchParams.set('mode', 'broadcast');
    window.open(
      u.toString(),
      'GaldrBroadcastPGM',
      'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
    );
  };

  const openObsLivingOverlay = () => {
    const u = new URL(window.location.href);
    u.searchParams.set('mode', 'obs');
    window.open(
      u.toString(),
      'OBSLivingOverlay',
      'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
    );
  };

  return (
    <div
      id="program-modal-container"
      className="fixed inset-0 bg-black/98 z-50 flex flex-col p-2 sm:p-4 font-mono select-none"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between bg-[#030611] p-2.5 sm:p-3 rounded-xl border border-[#00d2ff]/40 mb-2 shadow-[0_0_25px_rgba(0,210,255,0.2)] gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-pink-950/60 border border-pink-500/40 text-pink-400">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
              <h2 className="text-white font-black text-xs sm:text-sm uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-sky-300">
                GALDR TV NORDIC // SALIDA MASTER AL AIRE (1080p 60FPS)
              </h2>
            </div>
            <p className="text-[10px] text-amber-300 font-bold">
              CADENA PROCEDURAL P₃₃ &bull; DISPERSIÓN CAUCHY CRISTAL CORE
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Popout OBS Living Overlay Button */}
          <button
            onClick={openObsLivingOverlay}
            className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-xs px-3 py-1.5 rounded-lg border border-cyan-300 flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,255,255,0.5)] transition-all"
            title="Abrir la Pantalla Viva (Living Screen) para Browser Source"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>OBS LIVING OVERLAY</span>
          </button>

          {/* Popout Clean OBS Window Button */}
          <button
            onClick={openCleanPopoutWindow}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs px-3 py-1.5 rounded-lg border border-purple-300 flex items-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all"
            title="Abrir ventana flotante 100% limpia para capturar directo en OBS sin recortes"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>VENTANA LIMPIA OBS (SIN BORDES)</span>
          </button>

          {/* Sonido Jingle Animado ON/OFF */}
          <button
            onClick={() => toggleAcousticAudio()}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition-all ${
              isAcousticOn
                ? 'bg-pink-950/90 text-pink-300 border-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.4)]'
                : 'bg-gray-900 text-gray-400 border-gray-700'
            }`}
            title={isAcousticOn ? 'Apagar sonido del logotipo animado' : 'Activar sonido del logotipo animado'}
          >
            {isAcousticOn ? <Bell className="w-3.5 h-3.5 text-pink-400" /> : <BellOff className="w-3.5 h-3.5 text-gray-500" />}
            <span>{isAcousticOn ? 'JINGLE ON' : 'JINGLE OFF'}</span>
          </button>

          {/* Toggle Logo Bug */}
          <button
            onClick={() => setLocalBugLogo(!localBugLogo)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition-all ${
              localBugLogo
                ? 'bg-cyan-950/90 text-cyan-300 border-cyan-500'
                : 'bg-gray-900 text-gray-400 border-gray-700'
            }`}
            title="Ocultar o mostrar el logo de mosca superior en la salida master"
          >
            {localBugLogo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{localBugLogo ? 'MOSCA ON' : 'MOSCA OFF'}</span>
          </button>

          {/* Audio toggle */}
          {onToggleAudioUnmute && (
            <button
              onClick={onToggleAudioUnmute}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all ${
                isAudioUnmuted
                  ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                  : 'bg-red-950/90 text-red-300 border-red-600 hover:bg-red-900 animate-pulse'
              }`}
            >
              {isAudioUnmuted ? <Volume2 className="w-3.5 h-3.5 text-[#00ff88]" /> : <VolumeX className="w-3.5 h-3.5 text-red-400" />}
              <span>{isAudioUnmuted ? 'AUDIO ON' : 'ACTIVAR AUDIO'}</span>
            </button>
          )}

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="bg-[#0c2242] hover:bg-[#12315e] text-[#00d2ff] font-bold text-xs px-3 py-1.5 rounded-lg border border-[#00d2ff]/40 flex items-center gap-1.5 transition-all"
            title="Pantalla Completa"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PANTALLA COMPLETA</span>
          </button>

          {/* Record Button */}
          {!isRecording ? (
            <button
              onClick={startRecording}
              className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.5)] border border-red-400 transition-all"
            >
              <Disc className="w-4 h-4 animate-spin" />
              <span>GRABAR MASTER</span>
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="bg-amber-500 hover:bg-amber-400 text-black font-black text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.7)] animate-pulse"
            >
              <Download className="w-4 h-4" />
              <span>DETENER Y DESCARGAR</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg bg-[#0c182a] border border-gray-700 hover:border-gray-500 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main 16:9 Canvas Area */}
      <div className="flex-1 bg-black rounded-xl border border-[#00d2ff]/30 overflow-hidden flex items-center justify-center relative shadow-[0_0_40px_rgba(0,0,0,0.9)]">
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full object-contain max-h-full aspect-video"
        />

        {/* On Air Indicator Tag */}
        <div className="absolute top-3 left-3 bg-[#030611]/85 backdrop-blur-sm border border-[#00ff88]/50 text-[#00ff88] text-[10px] font-black px-2.5 py-1 rounded shadow flex items-center gap-1.5 pointer-events-none">
          <Radio className="w-3 h-3 text-red-500 animate-pulse" />
          <span>AL AIRE // PGM 1080p MASTER</span>
        </div>

        {/* OBS Direct Capture Tip Banner */}
        <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-md border border-cyan-500/30 text-cyan-300 text-[10px] font-bold px-3 py-1.5 rounded-lg shadow hidden sm:flex items-center gap-2 pointer-events-none">
          <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
          <span>Captura en OBS con <strong>"Captura de Ventana"</strong> o abre <strong>"VENTANA LIMPIA OBS"</strong> para 1080p exacto sin recortar.</span>
        </div>
      </div>
    </div>
  );
};



