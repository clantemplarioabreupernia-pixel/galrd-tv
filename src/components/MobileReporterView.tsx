import React, { useState, useEffect, useRef } from 'react';
import Peer, { MediaConnection, DataConnection } from 'peerjs';
import {
  Camera,
  Mic,
  MicOff,
  Video,
  VideoOff,
  RotateCcw,
  Zap,
  Radio,
  Volume2,
  VolumeX,
  Tv,
  Wifi,
  RefreshCw,
  Sliders,
  Play,
  Film,
  Sparkles,
  Layers,
  ShoppingBag,
  Clock,
  ArrowRight,
  Shield,
  HelpCircle,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { GaldrTvLogo } from './GaldrTvLogo';
import { GALDR_TV_OWNER_PROFILE } from '../config/stationOwnerConfig';
import { ScheduleItem, LowerThirdConfig } from '../types';

interface MobileReporterViewProps {
  roomId?: string;
  onSwitchToStudio?: () => void;
}

export const MobileReporterView: React.FC<MobileReporterViewProps> = ({
  roomId: propRoomId,
  onSwitchToStudio,
}) => {
  // Extract room ID from URL query param or props or fallback
  const [currentRoomId, setCurrentRoomId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const urlRoom = p.get('room');
      if (urlRoom) return urlRoom;
    }
    return propRoomId || (typeof window !== 'undefined' ? localStorage.getItem('galdr_studio_room_id_v1') || 'galdr-tv-nordic' : 'galdr-tv-nordic');
  });

  // Mode Selector: 'reporter' (Transmisor a PC Máster) vs 'pocket_master' (Consola de Bolsillo Autónoma)
  const [mobileMode, setMobileMode] = useState<'reporter' | 'pocket_master'>('reporter');

  // Camera & Device hardware states
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('user');
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [cameraPermissionError, setCameraPermissionError] = useState<string | null>(null);

  // WebRTC Connection State
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
  const [peerId, setPeerId] = useState<string>('');
  const [tallyState, setTallyState] = useState<'pgm' | 'pvw' | 'standby'>('pgm');
  const [studioMessage, setStudioMessage] = useState<string>('');
  const [masterOnline, setMasterOnline] = useState<boolean>(false);
  const [targetMasterPeerId, setTargetMasterPeerId] = useState<string>(`omega-master-${currentRoomId}`);

  // Return Video from Master PC (IFB / Señal de Retorno de la Emisión)
  const [returnStream, setReturnStream] = useState<MediaStream | null>(null);
  const [showReturnPip, setShowReturnPip] = useState(true);
  const [returnAudioMuted, setReturnAudioMuted] = useState(false);

  // Reporter / Presenter Identity
  const [reporterName, setReporterName] = useState('MÓVIL NORDIC MCR');
  const [reporterLocation, setReporterLocation] = useState('NORDIC MCR · EN VIVO');
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [isEditingRoom, setIsEditingRoom] = useState(false);
  const [tempRoomInput, setTempRoomInput] = useState(currentRoomId);

  // Pocket TV Master state
  const [pocketActiveSource, setPocketActiveSource] = useState<'live_cam' | 'programming' | 'commercial' | 'pc_studio'>('live_cam');
  const [pocketLowerThird, setPocketLowerThird] = useState<LowerThirdConfig>(GALDR_TV_OWNER_PROFILE.defaultLowerThird);
  const [pocketLogoActive, setPocketLogoActive] = useState(true);
  const [pocketActiveVideoTitle, setPocketActiveVideoTitle] = useState('EDDA MENOR · BIOPIXELES P₃₃');
  const [pocketActiveVideoUrl, setPocketActiveVideoUrl] = useState(
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
  );
  const [spotCountdown, setSpotCountdown] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const programVideoRef = useRef<HTMLVideoElement | null>(null);
  const returnVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // 1. Initialize Local Camera & Microphone
  const startCamera = async (facing: 'environment' | 'user') => {
    try {
      setCameraPermissionError(null);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facing,
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      };

      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = newStream;
        localVideoRef.current.play().catch(() => {});
      }

      // Torch capability check
      const videoTrack = newStream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities: any = videoTrack.getCapabilities ? videoTrack.getCapabilities() : {};
        setHasTorch(!!capabilities.torch);
      }

      setupAudioMeter(newStream);

      // If call is already active, replace outgoing tracks
      if (callRef.current && callRef.current.peerConnection) {
        const senders = callRef.current.peerConnection.getSenders();
        const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
        const audioSender = senders.find((s) => s.track && s.track.kind === 'audio');

        if (videoSender && newStream.getVideoTracks()[0]) {
          videoSender.replaceTrack(newStream.getVideoTracks()[0]);
        }
        if (audioSender && newStream.getAudioTracks()[0]) {
          audioSender.replaceTrack(newStream.getAudioTracks()[0]);
        }
      }

      return newStream;
    } catch (err: any) {
      console.warn('Error al acceder a la cámara del celular:', err);
      setCameraPermissionError(
        err?.name === 'NotAllowedError'
          ? 'Permiso de cámara o micrófono denegado en el navegador. Por favor permite el acceso en la barra de direcciones.'
          : 'No se pudo iniciar la cámara en este dispositivo. Intenta recargar la página o presiona activar cámara.'
      );
      return null;
    }
  };

  const setupAudioMeter = (mediaStream: MediaStream) => {
    try {
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(mediaStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        setAudioLevel(normalized);
        animFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (e) {
      console.warn('VU meter skipped:', e);
    }
  };

  // 2. Setup WebRTC connection and server registration
  useEffect(() => {
    let currentStream: MediaStream | null = null;
    let peer: Peer | null = null;
    let heartbeatInterval: any = null;
    let retryTimeout: any = null;
    let isCancelled = false;

    const initReporter = async () => {
      currentStream = await startCamera(facingMode);

      // Check server room state first
      try {
        const res = await fetch(`/api/webrtc/room/${encodeURIComponent(currentRoomId)}`);
        const roomData = await res.json();
        if (roomData && roomData.masterPeerId) {
          setTargetMasterPeerId(roomData.masterPeerId);
          setMasterOnline(roomData.masterOnline);
        }
      } catch (_) {}

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const myReporterId = `omega-reporter-${currentRoomId}-${randomSuffix}`;
      setPeerId(myReporterId);

      peer = new Peer(myReporterId, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' },
          ],
        },
      });

      peerRef.current = peer;

      peer.on('open', (id) => {
        if (isCancelled) return;
        console.log('[Móvil Reportero] Peer abierto con ID:', id);
        setConnectionStatus('connecting');
        if (currentStream) {
          connectToStudio(peer!, currentStream);
        }
      });

      peer.on('error', (err: any) => {
        console.warn('[Móvil Reportero] PeerJS advertencia/error:', err?.type || err);
        if (isCancelled) return;
        
        if (err?.type === 'peer-unavailable') {
          setConnectionStatus('connecting');
        } else {
          setConnectionStatus('error');
        }

        if (retryTimeout) clearTimeout(retryTimeout);
        retryTimeout = setTimeout(() => {
          if (!isCancelled && peer && currentStream && !peer.destroyed) {
            connectToStudio(peer, currentStream);
          }
        }, 3500);
      });

      peer.on('disconnected', () => {
        if (isCancelled) return;
        setConnectionStatus('disconnected');
        if (retryTimeout) clearTimeout(retryTimeout);
        retryTimeout = setTimeout(() => {
          if (!isCancelled && peer && !peer.destroyed) {
            peer.reconnect();
          }
        }, 2000);
      });

      // Server heartbeat interval
      heartbeatInterval = setInterval(async () => {
        try {
          const res = await fetch('/api/webrtc/reporter-heartbeat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              roomId: currentRoomId,
              reporterPeerId: myReporterId,
              reporterName,
              reporterLocation,
              isTransmitting: !!currentStream,
            }),
          });
          const data = await res.json();
          if (data && data.masterOnline !== undefined) {
            setMasterOnline(data.masterOnline);
          }
        } catch (_) {}

        // Send PING over data connection
        if (dataConnRef.current && dataConnRef.current.open) {
          try {
            dataConnRef.current.send({ type: 'PING' });
          } catch (_) {}
        }
      }, 5000);
    };

    initReporter();

    return () => {
      isCancelled = true;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (retryTimeout) clearTimeout(retryTimeout);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      if (currentStream) currentStream.getTracks().forEach((t) => t.stop());
      if (peer) {
        try {
          peer.destroy();
        } catch (_) {}
      }
    };
  }, [currentRoomId]);

  const connectToStudio = (peerInstance: Peer, localStream: MediaStream) => {
    try {
      const masterTargetId = `omega-master-${currentRoomId}`;
      setConnectionStatus('connecting');

      // 1. Initiate Outgoing Audio/Video Call to Master PC
      const outgoingCall = peerInstance.call(masterTargetId, localStream, {
        metadata: {
          name: reporterName,
          location: reporterLocation,
          type: 'reporter_cam',
        },
      });

      callRef.current = outgoingCall;

      outgoingCall.on('stream', (remoteStudioStream) => {
        console.log('[Móvil Reportero] Retorno de video y audio recibido del Master PC:', remoteStudioStream);
        setReturnStream(remoteStudioStream);
        if (returnVideoRef.current) {
          returnVideoRef.current.srcObject = remoteStudioStream;
          returnVideoRef.current.muted = returnAudioMuted;
          returnVideoRef.current.play().catch(() => {});
        }
      });

      outgoingCall.on('close', () => {
        setConnectionStatus('disconnected');
      });

      outgoingCall.on('error', (e) => {
        console.warn('[Móvil Reportero] Error en llamada WebRTC:', e);
        setConnectionStatus('error');
      });

      // 2. Open Bidirectional Data Connection with Master PC
      const dataConn = peerInstance.connect(masterTargetId, {
        metadata: { name: reporterName, location: reporterLocation },
        reliable: true,
      });

      dataConnRef.current = dataConn;

      dataConn.on('open', () => {
        setConnectionStatus('connected');
        dataConn.send({
          type: 'IDENTITY_UPDATE',
          name: reporterName,
          location: reporterLocation,
        });
        dataConn.send({ type: 'REQUEST_STATE_SYNC' });
      });

      dataConn.on('data', (data: any) => {
        if (typeof data === 'object' && data !== null) {
          if (data.type === 'TALLY_UPDATE') {
            setTallyState(data.state);
          } else if (data.type === 'MASTER_STATE_SYNC') {
            if (data.tallyState) setTallyState(data.tallyState);
            if (data.lowerThird) setPocketLowerThird(data.lowerThird);
          } else if (data.type === 'STUDIO_MESSAGE') {
            setStudioMessage(data.text);
            setTimeout(() => setStudioMessage(''), 8000);
          }
        }
      });

      dataConn.on('close', () => {
        setConnectionStatus('disconnected');
      });
    } catch (err) {
      console.warn('Error connecting to master PC studio:', err);
      setConnectionStatus('error');
    }
  };

  const sendCommandToMaster = (payload: any) => {
    if (dataConnRef.current && dataConnRef.current.open) {
      try {
        dataConnRef.current.send(payload);
      } catch (_) {}
    } else {
      // Fallback via HTTP relay
      fetch('/api/webrtc/relay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: currentRoomId, payload }),
      }).catch(() => {});
    }
  };

  const handleReconnect = () => {
    if (peerRef.current && stream) {
      connectToStudio(peerRef.current, stream);
    } else {
      startCamera(facingMode);
    }
  };

  const handleToggleFacingMode = async () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    await startCamera(nextMode);
  };

  const handleToggleTorch = async () => {
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      try {
        const nextTorch = !isTorchOn;
        await (videoTrack as any).applyConstraints({
          advanced: [{ torch: nextTorch }],
        });
        setIsTorchOn(nextTorch);
      } catch (err) {
        console.warn('Torch no soportada en esta cámara:', err);
      }
    }
  };

  const handleToggleAudioMute = () => {
    if (!stream) return;
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsAudioMuted(!audioTrack.enabled);
    }
  };

  const handleToggleVideoDisable = () => {
    if (!stream) return;
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsVideoDisabled(!videoTrack.enabled);
    }
  };

  const handleApplyNewRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempRoomInput.trim()) {
      const cleanRoom = tempRoomInput.trim().toLowerCase().replace(/\s+/g, '-');
      setCurrentRoomId(cleanRoom);
      setIsEditingRoom(false);
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('room', cleanRoom);
        window.history.pushState({}, '', u.toString());
      } catch (_) {}
    }
  };

  return (
    <div className="fixed inset-0 bg-black text-white font-sans flex flex-col justify-between overflow-hidden select-none z-50">
      {/* 1. TALLY BORDER GLOW (Red when On-Air in PC Program, Green when in Preview) */}
      <div
        className={`absolute inset-0 pointer-events-none transition-all duration-300 z-30 border-[6px] ${
          connectionStatus !== 'connected'
            ? 'border-yellow-500/40 shadow-[inset_0_0_20px_rgba(234,179,8,0.25)]'
            : tallyState === 'pgm'
            ? 'border-red-600 shadow-[inset_0_0_50px_rgba(239,68,68,0.85)]'
            : tallyState === 'pvw'
            ? 'border-emerald-500 shadow-[inset_0_0_35px_rgba(16,185,129,0.6)]'
            : 'border-cyan-500/50 shadow-[inset_0_0_20px_rgba(6,182,212,0.3)]'
        }`}
      />

      {/* 2. MAIN VIDEO VIEWFINDER (LOCAL CAMERA STREAM) */}
      <div className="absolute inset-0 z-0 bg-black flex items-center justify-center">
        {mobileMode === 'pocket_master' && pocketActiveSource !== 'live_cam' ? (
          <video
            ref={programVideoRef}
            src={pocketActiveVideoUrl}
            autoPlay
            playsInline
            loop={pocketActiveSource === 'programming'}
            className="w-full h-full object-cover"
          />
        ) : (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />
        )}

        {/* Camera Permission or Blocked State Overlay */}
        {cameraPermissionError && (
          <div className="absolute inset-0 bg-black/95 z-20 flex flex-col items-center justify-center p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-400 mb-3 animate-bounce" />
            <h3 className="text-white font-bold text-base uppercase mb-2">Acceso a Cámara y Micrófono Requerido</h3>
            <p className="text-xs text-gray-300 leading-relaxed mb-4 max-w-sm">
              {cameraPermissionError}
            </p>
            <button
              onClick={() => startCamera(facingMode)}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-black px-6 py-3 rounded-xl text-sm shadow-xl flex items-center gap-2 uppercase tracking-wider"
            >
              <Camera className="w-5 h-5" />
              <span>ACTIVAR CÁMARA AHORA</span>
            </button>
          </div>
        )}

        {isVideoDisabled && !cameraPermissionError && (
          <div className="absolute inset-0 bg-gray-950/95 flex flex-col items-center justify-center gap-3">
            <VideoOff className="w-12 h-12 text-gray-500" />
            <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">
              VIDEO PAUSADO (SOLO AUDIO ACTIVO)
            </span>
          </div>
        )}

        {/* ON-SCREEN GRAPHICS OVERLAY */}
        {pocketLogoActive && (
          <div className="absolute top-14 left-3 z-20 pointer-events-none drop-shadow-2xl">
            <GaldrTvLogo size="sm" showText={true} />
          </div>
        )}

        {pocketLowerThird.enabled && (
          <div className="absolute bottom-28 left-2 right-2 z-20 pointer-events-none animate-fadeIn">
            <div className="bg-gradient-to-r from-black/95 via-slate-950/90 to-black/95 border-l-4 border-amber-500 p-2.5 rounded-xl shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[10px] uppercase">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                <span>{pocketLowerThird.location || 'GALDR TV EN VIVO'}</span>
                {pocketLowerThird.priceTag && (
                  <span className="ml-auto bg-amber-400 text-black font-black px-2 py-0.5 rounded text-[10px]">
                    {pocketLowerThird.priceTag}
                  </span>
                )}
              </div>
              <div className="font-black text-sm text-white leading-tight uppercase mt-0.5">
                {pocketLowerThird.title}
              </div>
              {pocketLowerThird.subtitle && (
                <div className="text-[11px] text-gray-300 font-medium leading-tight mt-0.5">
                  {pocketLowerThird.subtitle}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. TOP DOCK: HEADER, STATUS, RETURN VIDEO & ROOM CODE */}
      <header className="relative z-40 bg-gradient-to-b from-black/95 via-black/80 to-transparent p-2.5 pt-safe flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          {/* Function Mode Selector */}
          <div className="flex items-center bg-gray-900/90 p-1 rounded-xl border border-gray-700 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMode('reporter')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                mobileMode === 'reporter'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/50'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>1. ENLACE A PC (CAM 2)</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMode('pocket_master')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                mobileMode === 'pocket_master'
                  ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg shadow-pink-600/50'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>2. MÁSTER BOLSILLO</span>
            </button>
          </div>

          {/* Return Studio PC button */}
          {onSwitchToStudio && (
            <button
              onClick={onSwitchToStudio}
              className="bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs px-2.5 py-1.5 rounded-lg border border-gray-600 font-bold flex items-center gap-1"
            >
              <span>🖥️ PC MÁSTER</span>
            </button>
          )}
        </div>

        {/* Room PIN & Connection Telemetry Row */}
        <div className="flex items-center justify-between text-[11px] font-mono px-1">
          <div className="flex items-center gap-2">
            {connectionStatus === 'connected' ? (
              tallyState === 'pgm' ? (
                <span className="bg-red-600 text-white px-2 py-0.5 rounded font-black text-[10px] animate-pulse flex items-center gap-1 shadow-[0_0_10px_rgba(239,68,68,0.8)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                  🔴 AL AIRE EN PC
                </span>
              ) : (
                <span className="bg-emerald-950 text-emerald-300 border border-emerald-600 px-2 py-0.5 rounded font-bold text-[10px] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  🟢 ENLACE ACTIVO (PREVIO)
                </span>
              )
            ) : (
              <button
                onClick={handleReconnect}
                className="bg-amber-600 hover:bg-amber-500 text-white px-2 py-0.5 rounded text-[10px] font-bold animate-pulse flex items-center gap-1"
              >
                <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                CONECTANDO A PC...
              </button>
            )}

            <button
              onClick={() => setIsEditingRoom(!isEditingRoom)}
              className="text-cyan-300 bg-cyan-950/60 border border-cyan-800/80 px-2 py-0.5 rounded text-[10px] font-bold"
            >
              PIN: {currentRoomId}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] font-bold ${masterOnline ? 'text-emerald-400' : 'text-amber-400'}`}>
              {masterOnline ? 'PC MÁSTER LISTA' : 'BUSCANDO PC...'}
            </span>
          </div>
        </div>

        {/* Room PIN Edit Bar */}
        {isEditingRoom && (
          <form onSubmit={handleApplyNewRoom} className="bg-gray-900/95 border border-cyan-500 p-2 rounded-xl flex gap-2">
            <input
              type="text"
              value={tempRoomInput}
              onChange={(e) => setTempRoomInput(e.target.value)}
              placeholder="Código PIN (ej: galdr-tv-nordic)"
              className="flex-1 bg-black border border-gray-700 text-cyan-300 text-xs p-1.5 rounded outline-none font-mono"
            />
            <button
              type="submit"
              className="bg-cyan-500 text-black font-black text-xs px-3 py-1.5 rounded uppercase"
            >
              ENLAZAR
            </button>
          </form>
        )}
      </header>

      {/* 4. NOTIFICATION PROMPTER MESSAGE (IF ANY) */}
      {studioMessage && (
        <div className="relative z-40 mx-3 bg-amber-500 text-black font-black text-xs p-2.5 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
          <Radio className="w-5 h-5 shrink-0" />
          <div className="flex-1">
            <span className="text-[9px] uppercase block tracking-wider text-black/70">
              MENSAJE DEL CONTROL MASTER:
            </span>
            <span className="text-sm">{studioMessage}</span>
          </div>
        </div>
      )}

      {/* 5. RETURN STUDIO VIDEO PIP (RETORNO DE ESTUDIO / IFB DESDE LA PC) */}
      {showReturnPip && (
        <div className="absolute top-24 right-3 z-40 w-36 aspect-video bg-black/90 rounded-xl overflow-hidden border-2 border-cyan-400 shadow-2xl">
          {returnStream ? (
            <video
              ref={returnVideoRef}
              autoPlay
              playsInline
              muted={returnAudioMuted}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900/90 text-center p-1">
              <Tv className="w-4 h-4 text-cyan-400 mb-1 animate-pulse" />
              <span className="text-[8px] text-gray-400 font-mono">ESPERANDO RETORNO PC</span>
            </div>
          )}
          <div className="absolute top-1 left-1 bg-cyan-600 text-white font-black text-[8px] px-1 py-0.5 rounded flex items-center gap-1">
            <Tv className="w-2.5 h-2.5" />
            <span>RETORNO PC</span>
          </div>
          <button
            onClick={() => setReturnAudioMuted(!returnAudioMuted)}
            className="absolute bottom-1 right-1 bg-black/80 text-white p-1 rounded-full hover:bg-cyan-600"
          >
            {returnAudioMuted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
          </button>
        </div>
      )}

      {/* 6. BOTTOM CONTROL DECK */}
      <div className="relative z-40 bg-gradient-to-t from-black/95 via-black/85 to-transparent p-3 pb-safe flex flex-col gap-2.5">
        
        {/* ========================================================================= */}
        {/* CASO 1: CONTROLES DEL MÓVIL ENLAZADO A PC (CAM 2 REPORTERO DE CALLE)       */}
        {/* ========================================================================= */}
        {mobileMode === 'reporter' && (
          <div className="flex flex-col gap-2 bg-gray-950/90 border border-emerald-500/40 p-2.5 rounded-2xl backdrop-blur-md shadow-2xl">
            {/* Audio VU Bar & Zócalo info */}
            <div className="flex items-center justify-between gap-3 bg-black/70 p-2 rounded-xl border border-gray-800">
              <div className="flex-1 flex items-center gap-2">
                <button
                  onClick={handleToggleAudioMute}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    isAudioMuted
                      ? 'bg-red-600 text-white'
                      : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  }`}
                >
                  {isAudioMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <div className="flex-1 bg-gray-900 h-3 rounded-full overflow-hidden border border-gray-700 flex p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-75 ${
                      audioLevel > 80
                        ? 'bg-red-500'
                        : audioLevel > 50
                        ? 'bg-yellow-400'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${isAudioMuted ? 0 : audioLevel}%` }}
                  />
                </div>
                <span className="text-[10px] text-gray-400 w-8 text-right font-mono">
                  {isAudioMuted ? 'MUTE' : `${audioLevel}%`}
                </span>
              </div>

              <button
                onClick={() => setIsEditingMeta(!isEditingMeta)}
                className="p-1.5 bg-gray-800 hover:bg-gray-700 text-cyan-300 rounded-lg text-xs font-bold flex items-center gap-1 border border-gray-700"
              >
                <Sliders className="w-4 h-4" />
                <span className="text-[10px]">NOMBRE</span>
              </button>
            </div>

            {/* Reporter Meta Edit Form */}
            {isEditingMeta && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setIsEditingMeta(false);
                  sendCommandToMaster({
                    type: 'IDENTITY_UPDATE',
                    name: reporterName,
                    location: reporterLocation,
                  });
                }}
                className="bg-[#0c0c14] border border-cyan-500/50 p-2.5 rounded-xl flex flex-col gap-2"
              >
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Nombre del reportero"
                  className="bg-black border border-gray-700 text-white text-xs p-2 rounded outline-none"
                />
                <input
                  type="text"
                  value={reporterLocation}
                  onChange={(e) => setReporterLocation(e.target.value)}
                  placeholder="Ubicación (ej: Cuenca - Parque Calderón)"
                  className="bg-black border border-gray-700 text-white text-xs p-2 rounded outline-none"
                />
                <button
                  type="submit"
                  className="py-1.5 bg-cyan-600 hover:bg-cyan-500 text-black font-black text-xs rounded uppercase"
                >
                  ACTUALIZAR EN PC MÁSTER
                </button>
              </form>
            )}

            {/* Direct Master Control from Mobile (Ponerme al aire en la PC) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sendCommandToMaster({ type: 'SWITCH_PGM', sourceId: 'cam2' });
                  sendCommandToMaster({
                    type: 'SET_LOWER_THIRD',
                    lowerThird: {
                      enabled: true,
                      title: reporterName.toUpperCase(),
                      subtitle: 'REPORTERO DE EXTERIORES // TRANSMISIÓN EN DIRECTO',
                      location: reporterLocation.toUpperCase(),
                      theme: 'omega',
                      maskHeight: 'tall_broadcast',
                    },
                  });
                }}
                className="py-2.5 px-2 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-500 hover:to-pink-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.6)] active:scale-95 transition-all uppercase"
              >
                <Radio className="w-4 h-4 animate-ping" />
                <span>PONERME AL AIRE EN PC</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sendCommandToMaster({ type: 'TRIGGER_SPOT' });
                }}
                className="py-2.5 px-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all uppercase"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>LANZAR COMERCIAL (30S)</span>
              </button>
            </div>

            {/* Main Camera Hardware Actions */}
            <div className="flex items-center justify-around gap-2 pt-1">
              <button
                onClick={handleToggleFacingMode}
                className="flex flex-col items-center gap-1 p-2 rounded-xl bg-gray-900 border border-gray-700 text-cyan-300 active:scale-95 transition-transform flex-1"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase">GIRAR</span>
              </button>

              {hasTorch && (
                <button
                  onClick={handleToggleTorch}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border active:scale-95 transition-all flex-1 ${
                    isTorchOn
                      ? 'bg-yellow-400 text-black border-yellow-300 font-black'
                      : 'bg-gray-900 border-gray-700 text-yellow-400'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span className="text-[9px] font-bold uppercase">{isTorchOn ? 'LUZ ON' : 'LINTERNA'}</span>
                </button>
              )}

              <button
                onClick={handleToggleVideoDisable}
                className={`flex flex-col items-center gap-1 p-2 rounded-xl border active:scale-95 transition-all flex-1 ${
                  isVideoDisabled
                    ? 'bg-red-600 text-white border-red-400'
                    : 'bg-gray-900 border-gray-700 text-emerald-400'
                }`}
              >
                {isVideoDisabled ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                <span className="text-[9px] font-bold uppercase">{isVideoDisabled ? 'VIDEO OFF' : 'VIDEO ON'}</span>
              </button>

              <button
                onClick={() => setShowReturnPip(!showReturnPip)}
                className={`flex flex-col items-center gap-1 p-2 rounded-xl border active:scale-95 transition-all flex-1 ${
                  showReturnPip
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500'
                    : 'bg-gray-900 border-gray-700 text-gray-400'
                }`}
              >
                <Tv className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase">{showReturnPip ? 'RETORNO' : 'SIN RET'}</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CASO 2: CONTROLES DEL MÁSTER DE BOLSILLO (CONSOLA AUTÓNOMA)                */}
        {/* ========================================================================= */}
        {mobileMode === 'pocket_master' && (
          <div className="flex flex-col gap-2 bg-gray-950/90 border border-purple-500/40 p-2.5 rounded-2xl backdrop-blur-md shadow-2xl">
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => setPocketActiveSource('live_cam')}
                className={`py-2 px-1 rounded-xl text-[11px] font-black flex flex-col items-center gap-1 transition-all ${
                  pocketActiveSource === 'live_cam'
                    ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.9)] animate-pulse'
                    : 'bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>1. MÓVIL</span>
              </button>

              <button
                type="button"
                onClick={() => setPocketActiveSource('programming')}
                className={`py-2 px-1 rounded-xl text-[11px] font-black flex flex-col items-center gap-1 transition-all ${
                  pocketActiveSource === 'programming'
                    ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.9)]'
                    : 'bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800'
                }`}
              >
                <Film className="w-4 h-4" />
                <span>2. CINE</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPocketActiveSource('commercial');
                  setSpotCountdown(30);
                  const timer = setInterval(() => {
                    setSpotCountdown((prev) => {
                      if (prev <= 1) {
                        clearInterval(timer);
                        setPocketActiveSource('live_cam');
                        return 0;
                      }
                      return prev - 1;
                    });
                  }, 1000);
                }}
                className={`py-2 px-1 rounded-xl text-[11px] font-black flex flex-col items-center gap-1 transition-all ${
                  pocketActiveSource === 'commercial'
                    ? 'bg-amber-500 text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.9)]'
                    : 'bg-gray-900 hover:bg-gray-800 text-yellow-400 border border-yellow-500/30'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{spotCountdown > 0 ? `${spotCountdown}s` : '3. SPOT'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPocketActiveSource('pc_studio');
                  sendCommandToMaster({ type: 'SWITCH_PGM', sourceId: 'cam1' });
                }}
                className={`py-2 px-1 rounded-xl text-[11px] font-black flex flex-col items-center gap-1 transition-all ${
                  pocketActiveSource === 'pc_studio'
                    ? 'bg-cyan-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.9)]'
                    : 'bg-gray-900 hover:bg-gray-800 text-cyan-300 border border-gray-800'
                }`}
              >
                <Tv className="w-4 h-4" />
                <span>4. PC ESTUDIO</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
