import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Split,
  Layers,
  Maximize2,
  Zap,
  Radio,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  Sparkles,
  RefreshCw,
  Sliders,
  Headphones,
  Wrench,
  HelpCircle,
} from 'lucide-react';
import { SourceId, LayoutMode } from '../types';

interface StudioCamNarrationBarProps {
  onAttachStreamToCam1: (stream: MediaStream) => void;
  pvwSourceId: SourceId;
  pgmSourceId: SourceId;
  pipSourceId: SourceId;
  layoutMode: LayoutMode;
  onSelectPvw: (id: SourceId) => void;
  onSelectPgm: (id: SourceId) => void;
  onSelectPip: (id: SourceId) => void;
  onSetLayoutMode: (mode: LayoutMode) => void;
  onExecuteCut: () => void;
  isAudioUnmuted: boolean;
  onToggleAudioUnmute: () => void;
}

export const StudioCamNarrationBar: React.FC<StudioCamNarrationBarProps> = ({
  onAttachStreamToCam1,
  pvwSourceId,
  pgmSourceId,
  pipSourceId,
  layoutMode,
  onSelectPvw,
  onSelectPgm,
  onSelectPip,
  onSetLayoutMode,
  onExecuteCut,
  isAudioUnmuted,
  onToggleAudioUnmute,
}) => {
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100
  const [peakLevel, setPeakLevel] = useState(0);
  const [freqBands, setFreqBands] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [micError, setMicError] = useState<string | null>(null);
  const [availableMics, setAvailableMics] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [activeMicLabel, setActiveMicLabel] = useState<string>('');
  const [micSampleRate, setMicSampleRate] = useState<number>(48000);
  const [isLoopbackListening, setIsLoopbackListening] = useState(false);
  const [isTestTonePlaying, setIsTestTonePlaying] = useState(false);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [silenceWarning, setSilenceWarning] = useState(false);

  const activeStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const loopbackGainRef = useRef<GainNode | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Scan and Enumerate Available Audio Input Devices
  const scanAudioDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        setMicError('Tu navegador no soporta enumeración de dispositivos de audio.');
        return;
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter((d) => d.kind === 'audioinput');
      setAvailableMics(audioInputs);
      if (audioInputs.length > 0 && !selectedMicId) {
        setSelectedMicId(audioInputs[0].deviceId);
      }
    } catch (err) {
      console.warn('No se pudieron listar los dispositivos de audio:', err);
    }
  }, [selectedMicId]);

  useEffect(() => {
    scanAudioDevices();
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', scanAudioDevices);
    }
    return () => {
      if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', scanAudioDevices);
      }
    };
  }, [scanAudioDevices]);

  // Clean up current active audio nodes & streams
  const cleanupAudio = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (oscillatorRef.current) {
      try {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
      } catch {
        // ignore
      }
      oscillatorRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((t) => t.stop());
      activeStreamRef.current = null;
    }
    setIsLoopbackListening(false);
    setIsTestTonePlaying(false);
    setAudioLevel(0);
    setPeakLevel(0);
    setFreqBands([0, 0, 0, 0, 0, 0, 0, 0]);
    setSilenceWarning(false);
  };

  // Start Audio Analyzer & Monitoring
  const setupAudioAnalyzer = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx({ latencyHint: 'interactive' });
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32; // Smallest buffer for instant real-time response
      analyser.smoothingTimeConstant = 0.3; // Low smoothing prevents lag
      source.connect(analyser);

      // Loopback gain node for headphone self-test
      const loopGain = ctx.createGain();
      loopGain.gain.value = 0; // muted by default to prevent howling
      source.connect(loopGain);
      loopGain.connect(ctx.destination);

      audioContextRef.current = ctx;
      analyserRef.current = analyser;
      loopbackGainRef.current = loopGain;
      setMicSampleRate(ctx.sampleRate || 48000);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let localPeak = 0;
      let consecutiveZeroCount = 0;

      const updateAudioLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        const bands: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
        const step = Math.floor(dataArray.length / 8);

        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
          const bIdx = Math.min(7, Math.floor(i / (step || 1)));
          bands[bIdx] = Math.max(bands[bIdx], dataArray[i]);
        }

        const avg = sum / dataArray.length;
        const currentLvl = Math.min(100, Math.round((avg / 128) * 100));

        if (currentLvl > localPeak) {
          localPeak = currentLvl;
        } else {
          localPeak = Math.max(0, localPeak - 1.5);
        }

        // Silence check
        if (currentLvl === 0) {
          consecutiveZeroCount++;
          if (consecutiveZeroCount > 180) {
            // ~3 seconds of absolute silence
            setSilenceWarning(true);
          }
        } else {
          consecutiveZeroCount = 0;
          setSilenceWarning(false);
        }

        setAudioLevel(currentLvl);
        setPeakLevel(Math.round(localPeak));
        setFreqBands(bands.map((b) => Math.round((b / 255) * 100)));

        animFrameRef.current = requestAnimationFrame(updateAudioLevel);
      };

      updateAudioLevel();
    } catch (err) {
      console.warn('Audio analyser notice:', err);
    }
  };

  // Connect Microphone (Audio Only or with Camera)
  const handleConnectHardware = async (withVideo: boolean) => {
    setMicError(null);
    cleanupAudio();

    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedMicId
          ? {
              deviceId: { exact: selectedMicId },
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
        video: withVideo
          ? {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            }
          : false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      activeStreamRef.current = stream;

      // Extract Track Label
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        setActiveMicLabel(audioTrack.label || 'Micrófono Predeterminado del Sistema');
      }

      onAttachStreamToCam1(stream);
      setIsMicActive(true);
      setIsWebcamActive(withVideo);

      setupAudioAnalyzer(stream);
      await scanAudioDevices();
    } catch (err: unknown) {
      console.error('Error al conectar hardware:', err);
      const errorMsg = err instanceof Error ? err.name : 'UnknownError';

      if (errorMsg === 'NotAllowedError' || errorMsg === 'PermissionDeniedError') {
        setMicError(
          '❌ Permiso denegado: El navegador bloqueó el acceso al micrófono. Haz clic en el ícono del candado o cámara en la barra de direcciones de tu navegador y selecciona "Permitir".'
        );
      } else if (errorMsg === 'NotFoundError' || errorMsg === 'DevicesNotFoundError') {
        setMicError(
          '⚠️ Micrófono no encontrado: No se detectó ningún micrófono conectado a tu computadora o está desconectado físicamente.'
        );
      } else if (errorMsg === 'NotReadableError' || errorMsg === 'TrackStartError') {
        setMicError(
          '🔒 Micrófono ocupado: Otra aplicación (Zoom, Meet, Teams o Discord) está usando el micrófono en este momento. Ciérrala y reintenta.'
        );
      } else {
        // If video failed, attempt fallback to audio only
        if (withVideo) {
          handleConnectHardware(false);
          return;
        }
        setMicError('Error al inicializar el micrófono. Revisa que esté bien conectado a tu PC.');
      }
    }
  };

  // Toggle Loopback (Hear own voice in headphones)
  const handleToggleLoopback = () => {
    if (!loopbackGainRef.current || !audioContextRef.current) return;
    if (isLoopbackListening) {
      loopbackGainRef.current.gain.setValueAtTime(0, audioContextRef.current.currentTime);
      setIsLoopbackListening(false);
    } else {
      // Unmute loopback with safe volume
      loopbackGainRef.current.gain.setValueAtTime(0.85, audioContextRef.current.currentTime);
      setIsLoopbackListening(true);
    }
  };

  // Test Tone (1kHz Broadcast Standard Tone)
  const handleToggleTestTone = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;

      if (isTestTonePlaying) {
        if (oscillatorRef.current) {
          oscillatorRef.current.stop();
          oscillatorRef.current.disconnect();
          oscillatorRef.current = null;
        }
        setIsTestTonePlaying(false);
      } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1000, ctx.currentTime); // 1 kHz Standard Test Tone
        gain.gain.setValueAtTime(0.15, ctx.currentTime); // Safe Volume

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        oscillatorRef.current = osc;
        setIsTestTonePlaying(true);
      }
    } catch (err) {
      console.warn('Error test tone:', err);
    }
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, []);

  // Quick Preset Handlers
  const handleActivateNewsNarrationSplit = () => {
    onSelectPvw('external');
    onSelectPip('cam1');
    onSetLayoutMode('split');
    if (!isAudioUnmuted) onToggleAudioUnmute();
  };

  const handleActivateNewsNarrationPip = () => {
    onSelectPvw('external');
    onSelectPip('cam1');
    onSetLayoutMode('pip');
    if (!isAudioUnmuted) onToggleAudioUnmute();
  };

  const handleActivateReporterFullScreen = () => {
    onSelectPvw('cam1');
    onSetLayoutMode('full');
    if (!isAudioUnmuted) onToggleAudioUnmute();
  };

  return (
    <div className="w-full bg-[#0a0a12] border-2 border-[#1e1e30] rounded-xl p-4 my-4 font-mono select-none shadow-[0_0_25px_rgba(0,0,0,0.8)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between pb-3 mb-3 border-b border-gray-900 gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
          <h2 className="text-white font-black text-xs sm:text-sm uppercase tracking-widest flex items-center gap-2">
            <span>CONSOLA & DIAGNÓSTICO DE MICRÓFONO (ESTUDIO CENTRAL)</span>
            <span className="bg-emerald-950 text-emerald-400 border border-emerald-700 text-[10px] px-2 py-0.5 rounded font-bold hidden sm:inline">
              NARRADOR / PRESENTADOR
            </span>
          </h2>
        </div>

        {/* Status Indicators & Diagnostic Drawer Button */}
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setIsDiagnosticModalOpen(!isDiagnosticModalOpen)}
            className="flex items-center gap-1 bg-[#151525] hover:bg-[#202035] text-cyan-400 border border-cyan-700/50 px-2.5 py-1 rounded font-bold transition-all text-xs"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>{isDiagnosticModalOpen ? 'OCULTAR PRUEBAS' : '🛠️ PROBADOR DE HARDWARE'}</span>
          </button>

          {isMicActive ? (
            <span className="flex items-center gap-1.5 bg-emerald-900/60 text-emerald-300 border border-emerald-500 px-2.5 py-1 rounded-full font-bold text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>MIC CONECTADO Y ACTIVO</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 bg-yellow-900/50 text-yellow-300 border border-yellow-600/60 px-2.5 py-1 rounded-full font-bold text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 text-yellow-400" />
              <span>MIC EN ESPERA (HAZ CLIC PARA ACTIVAR)</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
        {/* 1. Hardware Connection & Live Signal Meter */}
        <div className="bg-[#050508] p-3.5 rounded-lg border border-gray-800 flex flex-col gap-2.5">
          <div className="text-gray-300 font-bold text-xs uppercase flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <Mic className="w-4 h-4" />
              1. CONEXIÓN DEL MICRÓFONO
            </span>
            {isMicActive && (
              <span
                className={`text-[10px] font-black font-mono px-1.5 py-0.5 rounded ${
                  audioLevel > 75
                    ? 'bg-red-950 text-red-400 border border-red-800'
                    : audioLevel > 20
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : 'bg-gray-900 text-gray-400'
                }`}
              >
                VU: {audioLevel}% | PICO: {peakLevel}%
              </span>
            )}
          </div>

          {/* Device Selector Dropdown if multiple are detected */}
          {availableMics.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-gray-400 font-bold flex items-center justify-between">
                <span>SELECCIONAR DISPOSITIVO DE ENTRADA:</span>
                <button
                  onClick={scanAudioDevices}
                  className="text-cyan-400 hover:underline flex items-center gap-1"
                  title="Volver a buscar micrófonos conectados"
                >
                  <RefreshCw className="w-2.5 h-2.5" /> RE-ESCANEAR
                </button>
              </label>
              <select
                value={selectedMicId}
                onChange={(e) => {
                  setSelectedMicId(e.target.value);
                  if (isMicActive) {
                    // Re-init with newly chosen mic
                    setTimeout(() => handleConnectHardware(isWebcamActive), 50);
                  }
                }}
                className="w-full bg-[#101018] text-white text-xs border border-gray-700 rounded px-2 py-1.5 font-mono focus:border-cyan-400 focus:outline-none"
              >
                {availableMics.map((mic, idx) => (
                  <option key={mic.deviceId || idx} value={mic.deviceId}>
                    {mic.label || `Micrófono ${idx + 1} (${mic.deviceId.slice(0, 8)}...)`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Action Buttons: Microphone Only vs Cam + Mic */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleConnectHardware(false)}
              className={`py-2 px-2 rounded-lg font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow ${
                isMicActive && !isWebcamActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                  : 'bg-[#181828] hover:bg-[#252540] text-cyan-300 hover:text-white border border-cyan-700/60'
              }`}
              title="Activar únicamente el micrófono para narrar sin abrir la cámara web"
            >
              <Mic className="w-3.5 h-3.5 text-cyan-400" />
              <span>🎙️ SOLO MIC</span>
            </button>

            <button
              onClick={() => handleConnectHardware(true)}
              className={`py-2 px-2 rounded-lg font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow ${
                isWebcamActive
                  ? 'bg-blue-600 hover:bg-blue-500 text-white border border-blue-300 shadow-[0_0_15px_rgba(0,85,255,0.5)]'
                  : 'bg-[#181828] hover:bg-[#252540] text-cyan-300 hover:text-white border border-cyan-700/60'
              }`}
              title="Activar cámara web y micrófono juntos para salir en vivo en video"
            >
              <Video className="w-3.5 h-3.5 text-cyan-400" />
              <span>📹 CÁMARA + MIC</span>
            </button>
          </div>

          {/* Dynamic Real-time Audio VU Meter */}
          <div className="flex flex-col gap-1 mt-1">
            <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold">
              <span>NIVEL DE SEÑAL ENTRADA:</span>
              <span className="text-emerald-400">
                {audioLevel === 0 ? 'SIN SEÑAL' : `${audioLevel} dBFS`}
              </span>
            </div>
            <div className="w-full bg-gray-950 h-3 rounded overflow-hidden border border-gray-800 relative flex items-center p-0.5">
              {/* Background gradient scale */}
              <div className="absolute inset-0 flex">
                <div className="w-[65%] bg-emerald-950/40 border-r border-emerald-900"></div>
                <div className="w-[20%] bg-yellow-950/40 border-r border-yellow-900"></div>
                <div className="w-[15%] bg-red-950/40"></div>
              </div>

              {/* Dynamic Level Bar */}
              <div
                className={`h-full rounded transition-all duration-75 relative z-10 ${
                  audioLevel > 80
                    ? 'bg-gradient-to-r from-emerald-500 via-yellow-400 to-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]'
                    : audioLevel > 40
                    ? 'bg-gradient-to-r from-emerald-500 to-yellow-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.max(2, audioLevel)}%` }}
              ></div>

              {/* Peak Indicator line */}
              {peakLevel > 0 && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-white z-20 shadow-[0_0_5px_#fff]"
                  style={{ left: `${Math.min(99, peakLevel)}%` }}
                ></div>
              )}
            </div>
          </div>

          {/* Frequency Spectrum Bars (Visualizer) */}
          <div className="flex items-end justify-between h-7 bg-black/80 rounded p-1 border border-gray-900 gap-1">
            {freqBands.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 bg-gradient-to-t from-emerald-600 via-yellow-500 to-red-500 rounded-xs transition-all duration-75"
                style={{ height: `${Math.max(10, val)}%` }}
              ></div>
            ))}
          </div>

          {/* Physical Silence Alert */}
          {isMicActive && silenceWarning && (
            <div className="text-[10px] text-yellow-300 bg-yellow-950/60 p-2 rounded border border-yellow-700 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
              <span>
                <strong>Micrófono conectado pero en silencio:</strong> Si estás hablando y la barra
                no sube, revisa si el cable tiene un switch de <em>MUTE</em> físico o sube el volumen
                del micrófono en los ajustes de sonido de tu sistema operativo.
              </span>
            </div>
          )}

          {micError && (
            <div className="text-[10px] text-red-300 bg-red-950/80 p-2 rounded border border-red-800 flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{micError}</span>
            </div>
          )}
        </div>

        {/* 2. Breaking News Narration Presets */}
        <div className="bg-[#050508] p-3.5 rounded-lg border border-gray-800 flex flex-col gap-2.5 lg:col-span-2">
          <div className="text-gray-300 font-bold text-xs uppercase flex items-center justify-between">
            <span className="flex items-center gap-1 text-cyan-400">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              2. MODOS DE NARRACIÓN EN VIVO (CONMUTACIÓN DIRECTA)
            </span>
            <span className="text-[10px] text-gray-500">CANAL + VOZ DE ESTUDIO</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* Split 50/50 Preset */}
            <button
              onClick={handleActivateNewsNarrationSplit}
              className={`p-2.5 rounded-lg border text-left flex flex-col justify-between gap-1.5 transition-all ${
                layoutMode === 'split' && pvwSourceId === 'external'
                  ? 'bg-blue-900/60 border-blue-400 text-white shadow-[0_0_15px_rgba(0,85,255,0.5)]'
                  : 'bg-[#12121c] border-gray-800 text-gray-300 hover:border-blue-500 hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-cyan-300 flex items-center gap-1">
                  <Split className="w-3.5 h-3.5" />
                  PANTALLA DIVIDIDA
                </span>
                <span className="text-[9px] bg-red-600 text-white font-bold px-1 rounded">50/50</span>
              </div>
              <p className="text-[10px] text-gray-400 leading-tight">
                Canal de Noticias a un lado + Presentador narrando al otro.
              </p>
            </button>

            {/* PIP Corner Preset */}
            <button
              onClick={handleActivateNewsNarrationPip}
              className={`p-2.5 rounded-lg border text-left flex flex-col justify-between gap-1.5 transition-all ${
                layoutMode === 'pip' && pvwSourceId === 'external'
                  ? 'bg-blue-900/60 border-blue-400 text-white shadow-[0_0_15px_rgba(0,85,255,0.5)]'
                  : 'bg-[#12121c] border-gray-800 text-gray-300 hover:border-blue-500 hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-yellow-300 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  RECUADRO (PIP)
                </span>
                <span className="text-[9px] bg-yellow-600 text-black font-bold px-1 rounded">
                  ESQUINA
                </span>
              </div>
              <p className="text-[10px] text-gray-400 leading-tight">
                Canal en pantalla principal + Ventana flotante del narrador.
              </p>
            </button>

            {/* Full Screen Reporter Preset */}
            <button
              onClick={handleActivateReporterFullScreen}
              className={`p-2.5 rounded-lg border text-left flex flex-col justify-between gap-1.5 transition-all ${
                layoutMode === 'full' && pvwSourceId === 'cam1'
                  ? 'bg-blue-900/60 border-blue-400 text-white shadow-[0_0_15px_rgba(0,85,255,0.5)]'
                  : 'bg-[#12121c] border-gray-800 text-gray-300 hover:border-blue-500 hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-emerald-300 flex items-center gap-1">
                  <Maximize2 className="w-3.5 h-3.5" />
                  ESTUDIO SOLO
                </span>
                <span className="text-[9px] bg-emerald-600 text-white font-bold px-1 rounded">100%</span>
              </div>
              <p className="text-[10px] text-gray-400 leading-tight">
                Estudio central a pantalla completa para declaraciones.
              </p>
            </button>
          </div>

          {/* Quick Hardware Actions Bar: Loopback Headphone Return & Test Tone */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-900">
            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleLoopback}
                disabled={!isMicActive}
                className={`text-[10px] font-bold px-2.5 py-1.5 rounded flex items-center gap-1.5 transition-all border ${
                  isLoopbackListening
                    ? 'bg-emerald-500 text-black border-emerald-300 font-black shadow-[0_0_10px_rgba(16,185,129,0.7)]'
                    : 'bg-[#101018] text-gray-400 border-gray-800 hover:text-white disabled:opacity-40'
                }`}
                title="Escucha el retorno de tu propio micrófono por los audífonos para comprobar nitidez"
              >
                <Headphones className="w-3 h-3" />
                <span>
                  {isLoopbackListening
                    ? '🎧 RETORNO DE VOZ ACTIVO (ESCUCHANDO)'
                    : '🎧 PROBAR RETORNO (AUDÍFONOS)'}
                </span>
              </button>

              <button
                onClick={handleToggleTestTone}
                className={`text-[10px] font-bold px-2.5 py-1.5 rounded flex items-center gap-1.5 transition-all border ${
                  isTestTonePlaying
                    ? 'bg-yellow-500 text-black border-yellow-300 font-black shadow-[0_0_10px_rgba(234,179,8,0.7)] animate-pulse'
                    : 'bg-[#101018] text-gray-400 border-gray-800 hover:text-white'
                }`}
                title="Genera un tono de prueba continuo de 1000 Hz para calibrar bocinas y mezclador"
              >
                <Volume2 className="w-3 h-3" />
                <span>{isTestTonePlaying ? '🔊 TONO 1kHz SONANDO' : '🔊 TONO DE PRUEBA (1kHz)'}</span>
              </button>
            </div>

            {/* Direct Transition Trigger to PGM */}
            <button
              onClick={onExecuteCut}
              className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-3 py-1.5 rounded shadow-[0_0_15px_rgba(239,68,68,0.7)] border border-red-400 flex items-center gap-1.5 transition-all active:scale-95"
            >
              <Zap className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
              <span>PASAR AL AIRE YA (PGM)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hardware Diagnostic & Troubleshooting Drawer */}
      {isDiagnosticModalOpen && (
        <div className="mt-4 p-3 bg-[#070710] border border-cyan-900/50 rounded-lg text-xs flex flex-col gap-3 animate-fadeIn">
          <div className="flex items-center justify-between pb-2 border-b border-gray-800">
            <span className="text-cyan-400 font-bold flex items-center gap-1.5">
              <Wrench className="w-4 h-4" />
              REPORTE DE DIAGNÓSTICO DEL MICRÓFONO & ENTRADAS DE AUDIO
            </span>
            <span className="text-[10px] text-gray-400">Tasa de Muestreo: {micSampleRate} Hz</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-[11px]">
            <div className="bg-[#0f0f1c] p-2.5 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">1. HARDWARE DETECTADO:</span>
              <strong className="text-white block mt-0.5 truncate">
                {activeMicLabel || (availableMics.length > 0 ? availableMics[0].label || 'Dispositivo de Entrada' : 'Ninguno seleccionado')}
              </strong>
              <span className="text-[10px] text-emerald-400 mt-1 block">
                Total Micrófonos en PC: {availableMics.length}
              </span>
            </div>

            <div className="bg-[#0f0f1c] p-2.5 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">2. ESTADO DE SEÑAL FÍSICA:</span>
              <strong className={`block mt-0.5 ${audioLevel > 0 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                {isMicActive ? (audioLevel > 0 ? '✅ Recibiendo Ondas de Voz' : '⚠️ En Silencio (0%)') : '❌ Desconectado / Inactivo'}
              </strong>
              <span className="text-[10px] text-gray-400 mt-1 block">
                Pico Máximo: {peakLevel}%
              </span>
            </div>

            <div className="bg-[#0f0f1c] p-2.5 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">3. GUÍA SI NO SE ESCUCHA:</span>
              <ul className="text-[10px] text-gray-300 list-disc list-inside space-y-0.5 mt-0.5">
                <li>Revisa el conector jack 3.5mm o USB del micrófono.</li>
                <li>Verifica si los auriculares tienen botón o rueda de mute.</li>
                <li>En Windows: Configuración → Privacidad → Micrófono (Permitir).</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
