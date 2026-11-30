import React, { useEffect, useRef, useState } from 'react';
import { SourceId, LayoutMode, LowerThirdConfig, Channel } from '../types';
import { CURATED_CHANNELS } from '../data/curatedChannels';
import { renderProgramCanvas, spawnCristabelHearts } from '../utils/canvasRenderer';
import { Volume2, VolumeX, Maximize2, Minimize2, Disc, Download, Eye, EyeOff, Radio, Heart, Bell, BellOff, Grid } from 'lucide-react';
import Hls from 'hls.js';
import { getAcousticAudioEnabled, toggleAcousticAudio, subscribeAcousticAudioState } from '../utils/cristalAcousticPulse';
import { GALDR_TV_OWNER_PROFILE } from '../config/stationOwnerConfig';

export const CleanBroadcastPopoutView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isAudioUnmuted, setIsAudioUnmuted] = useState(true);
  const [showBugLogo, setShowBugLogo] = useState(true);
  const [showTicker, setShowTicker] = useState(true);
  const [showSafeAreas, setShowSafeAreas] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAcousticOn, setIsAcousticOn] = useState(getAcousticAudioEnabled());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return subscribeAcousticAudioState((enabled) => setIsAcousticOn(enabled));
  }, []);

  // Local state synced from master studio or standalone
  const [pgmSourceId, setPgmSourceId] = useState<SourceId>('media');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>('cam1');
  const [pipSourceId, setPipSourceId] = useState<SourceId>('cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');
  const [activeMediaUrl, setActiveMediaUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('galdr_tv_active_media_url') || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
    } catch (_) {
      return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
    }
  });

  // Character generator
  const [lowerThird, setLowerThird] = useState<LowerThirdConfig>(GALDR_TV_OWNER_PROFILE.defaultLowerThird);

  const [tickerText, setTickerText] = useState(
    'GALDR TV NORDIC // CADENA PROCEDURAL DE BIOPIXELES P₃₃, SAGAS EDDAS, HEIMSKRINGLA, SKALD RECORDS & PAUTA COMERCIAL EN VIVO SOBRE MOTOR CRISTAL TV CORE'
  );
  const [tickerOffset, setTickerOffset] = useState(0);

  // Video references for rendering
  const videoCam1Ref = useRef<HTMLVideoElement | null>(null);
  const videoCam2Ref = useRef<HTMLVideoElement | null>(null);
  const videoExtRef = useRef<HTMLVideoElement | null>(null);
  const videoMediaRef = useRef<HTMLVideoElement | null>(null);
  const sourcesMapRef = useRef<Map<SourceId, HTMLVideoElement | null>>(new Map());

  const [currentChannel, setCurrentChannel] = useState<Channel>(CURATED_CHANNELS[0]);
  const hlsInstanceRef = useRef<Hls | null>(null);

  // Broadcast Channel for zero-latency local tab sync with MCR
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('omega_mcr_sync_channel');
      bc.onmessage = (event) => {
        const data = event.data;
        if (!data) return;
        if (data.type === 'SYNC_STATE') {
          if (data.pgmSourceId) setPgmSourceId(data.pgmSourceId);
          if (data.pvwSourceId) setPvwSourceId(data.pvwSourceId);
          if (data.pipSourceId) setPipSourceId(data.pipSourceId);
          if (data.layoutMode) setLayoutMode(data.layoutMode);
          if (data.lowerThird) setLowerThird(data.lowerThird);
          if (data.tickerText) setTickerText(data.tickerText);
          if (data.showBugLogo !== undefined) setShowBugLogo(data.showBugLogo);
          if (data.currentChannel) setCurrentChannel(data.currentChannel);
          if (data.mediaUrl) {
            setActiveMediaUrl(data.mediaUrl);
            if (videoMediaRef.current && videoMediaRef.current.src !== data.mediaUrl) {
              videoMediaRef.current.src = data.mediaUrl;
              videoMediaRef.current.play().catch(() => {});
            }
          }
        }
      };
      // Request initial state from master console
      bc.postMessage({ type: 'REQUEST_INITIAL_STATE' });
    } catch (_) {}

    return () => {
      if (bc) bc.close();
    };
  }, []);

  // Update sources map
  useEffect(() => {
    sourcesMapRef.current.set('cam1', videoCam1Ref.current);
    sourcesMapRef.current.set('cam2', videoCam2Ref.current);
    sourcesMapRef.current.set('external', videoExtRef.current);
    sourcesMapRef.current.set('media', videoMediaRef.current);
  }, []);

  // Setup Media Playout Video
  useEffect(() => {
    const video = videoMediaRef.current;
    if (!video) return;
    if (activeMediaUrl) {
      video.src = activeMediaUrl;
      video.muted = !isAudioUnmuted;
      video.loop = true;
      video.play().catch(() => {});
    }
  }, [activeMediaUrl, isAudioUnmuted]);

  // Setup HLS Stream for external signal
  useEffect(() => {
    const video = videoExtRef.current;
    if (!video) return;

    const streamUrl = currentChannel.streamUrl || currentChannel.url || '';
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.destroy();
      hlsInstanceRef.current = null;
    }

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hlsInstanceRef.current = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
      video.play().catch(() => {});
    } else {
      video.src = currentChannel.fallbackUrl || streamUrl;
      video.play().catch(() => {});
    }

    return () => {
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };
  }, [currentChannel]);

  // Start local camera 1 only if CAM 1 is explicitly selected
  useEffect(() => {
    if (pgmSourceId !== 'cam1' && pvwSourceId !== 'cam1' && pipSourceId !== 'cam1') return;
    let activeStream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 1280, height: 720 }, audio: true })
      .then((stream) => {
        activeStream = stream;
        if (videoCam1Ref.current) {
          videoCam1Ref.current.srcObject = stream;
          videoCam1Ref.current.play().catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [pgmSourceId, pvwSourceId, pipSourceId]);

  // Continuous 60FPS render loop
  useEffect(() => {
    let animId: number;
    const render = () => {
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
            sourcesMap: sourcesMapRef.current,
            lowerThird: showTicker ? lowerThird : { ...lowerThird, enabled: false },
            tickerText: showTicker ? tickerText : '',
            tickerOffset,
            showBugLogo,
            stationName: 'GALDR TV NORDIC',
            showSafeAreas,
          });
        }
      }
      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [pgmSourceId, pvwSourceId, layoutMode, pipSourceId, lowerThird, tickerText, tickerOffset, showBugLogo, showTicker, showSafeAreas]);

  // Ticker animation offset loop
  useEffect(() => {
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev > 4500 ? 0 : prev + 2.5));
    }, 16);
    return () => clearInterval(interval);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const stream = canvas.captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `GALDR_TV_NORDIC_PGM_${Date.now()}.webm`;
        a.click();
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (_) {}
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden select-none font-mono flex items-center justify-center">
      {/* Hidden Source Feed Players */}
      <video ref={videoCam1Ref} className="hidden" playsInline muted />
      <video ref={videoCam2Ref} className="hidden" playsInline muted />
      <video ref={videoExtRef} className="hidden" playsInline muted={!isAudioUnmuted} autoPlay />
      <video ref={videoMediaRef} className="hidden" playsInline muted />

      {/* PURE 16:9 ASPECT BROADCAST STAGE (Guarantees Title-Safe Inside-Screen Alignment for OBS) */}
      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] aspect-video flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full object-cover cursor-none"
        />
      </div>

      {/* Floating Auto-Hide Minimalist Toolbar for OBS & Director Controls */}
      <div className="absolute top-3 right-3 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center gap-2 bg-[#040814]/90 backdrop-blur-md p-2 rounded-xl border border-cyan-500/40 shadow-[0_0_20px_rgba(0,0,0,0.9)] z-50">
        <div className="flex items-center gap-1.5 px-2 text-[10px] text-red-400 font-black">
          <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
          <span>OBS / PGM CLEAN FEED</span>
        </div>

        {/* Audio Unmute for Stream Audio Capture */}
        <button
          onClick={() => setIsAudioUnmuted(!isAudioUnmuted)}
          className={`px-3 py-1 rounded text-xs font-bold flex items-center gap-1.5 border transition-all ${
            isAudioUnmuted
              ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
              : 'bg-red-950 text-red-300 border-red-700 animate-pulse'
          }`}
          title="Activar audio para captura de OBS"
        >
          {isAudioUnmuted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{isAudioUnmuted ? 'AUDIO ON' : 'ACTIVAR AUDIO'}</span>
        </button>

        {/* Sonido Jingle Acústico ON/OFF */}
        <button
          onClick={() => toggleAcousticAudio()}
          className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 border transition-all ${
            isAcousticOn
              ? 'bg-pink-950 text-pink-300 border-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.4)]'
              : 'bg-gray-900 text-gray-400 border-gray-700'
          }`}
          title={isAcousticOn ? 'Apagar sonido del logotipo animado' : 'Activar sonido del logotipo animado'}
        >
          {isAcousticOn ? <Bell className="w-3.5 h-3.5 text-pink-400" /> : <BellOff className="w-3.5 h-3.5 text-gray-500" />}
          <span>{isAcousticOn ? 'JINGLE ON' : 'JINGLE OFF'}</span>
        </button>

        {/* Logo Bug Toggle */}
        <button
          onClick={() => setShowBugLogo(!showBugLogo)}
          className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 border transition-all ${
            showBugLogo ? 'bg-cyan-950 text-cyan-300 border-cyan-500' : 'bg-gray-900 text-gray-400 border-gray-700'
          }`}
          title="Ocultar o Mostrar Logo de Mosca Superior"
        >
          {showBugLogo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>LOGO MOSCA</span>
        </button>

        {/* Lower Third Ticker Toggle */}
        <button
          onClick={() => setShowTicker(!showTicker)}
          className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 border transition-all ${
            showTicker ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-gray-900 text-gray-400 border-gray-700'
          }`}
          title="Ocultar o Mostrar Cinta de Noticias Inferior"
        >
          {showTicker ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>CINTA INFERIOR</span>
        </button>

        {/* Safe Area 90% Action / 80% Title Guides Toggle */}
        <button
          onClick={() => setShowSafeAreas(!showSafeAreas)}
          className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 border transition-all ${
            showSafeAreas
              ? 'bg-amber-500 text-black border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.6)]'
              : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'
          }`}
          title="Guías de Zona Segura SMPTE (90% Action Safe / 80% Title Safe)"
        >
          <Grid className="w-3.5 h-3.5" />
          <span>SAFE AREA (90/80)</span>
        </button>

        {/* Direct Master Video Recording */}
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-2.5 py-1 rounded flex items-center gap-1 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
          >
            <Disc className="w-3.5 h-3.5 animate-spin" />
            <span>GRABAR</span>
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs px-2.5 py-1 rounded flex items-center gap-1 shadow-[0_0_10px_rgba(245,158,11,0.7)] animate-pulse"
          >
            <Download className="w-3.5 h-3.5" />
            <span>DESCARGAR</span>
          </button>
        )}

        {/* Fullscreen Toggle */}
        <button
          onClick={toggleFullscreen}
          className="bg-[#0b1c36] hover:bg-[#14325e] text-cyan-300 font-bold text-xs p-1.5 rounded border border-cyan-500/40"
          title="Pantalla Completa F11"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
