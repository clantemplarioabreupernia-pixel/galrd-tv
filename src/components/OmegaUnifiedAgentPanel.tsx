import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Cpu,
  Layers,
  ShieldCheck,
  Zap,
  Play,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Radio,
  Clock,
  Tv,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sliders,
  Flame,
  FileVideo,
  Copy,
  MessageSquare
} from 'lucide-react';
import { ScheduleItem, SourceId, LowerThirdConfig } from '../types';

interface RawBatchVideo {
  id: string;
  title: string;
  durationMinutes: number;
  sponsor: string;
  mediaUrl?: string;
  type?: ScheduleItem['type'];
}

interface OmegaUnifiedAgentPanelProps {
  onSwitchPgmSource?: (source: SourceId) => void;
  onTriggerCommercialBreak?: (durationSeconds?: number) => void;
  onApplyGeneratedSchedule?: (newItems: ScheduleItem[], replaceAllDays?: boolean) => void;
  onUpdateLowerThird?: (config: LowerThirdConfig) => void;
  activePgmSource?: SourceId;
  currentScheduleItems?: ScheduleItem[];
  isPhoneConnected?: boolean;
}

export const OmegaUnifiedAgentPanel: React.FC<OmegaUnifiedAgentPanelProps> = ({
  onSwitchPgmSource,
  onTriggerCommercialBreak,
  onApplyGeneratedSchedule,
  onUpdateLowerThird,
  activePgmSource = 'external',
  currentScheduleItems = [],
  isPhoneConnected = false,
}) => {
  // Essence tab selection
  const [activeTab, setActiveTab] = useState<'omega1' | 'architect' | 'l2'>('omega1');

  // Voice Interaction State
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceSupported, setVoiceSupported] = useState<boolean>(true);
  const [speechSynthesisEnabled, setSpeechSynthesisEnabled] = useState<boolean>(true);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const recognitionRef = useRef<any>(null);

  // Chat message history
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; sender: 'user' | 'agent'; text: string; actionApplied?: string; time: string }>
  >([
    {
      id: 'init-1',
      sender: 'agent',
      text: '¡Saludos desde el Máster Nórdico! Soy OMEGA-1, copiloto de producción de GALDR TV Nordic sobre el motor CRISTAL TV Commercial Core. Puedo conmutar cámaras, lanzar pautas comerciales de 30s, activar zócalos de Skald Records, Sagas Eddas P₃₃ y sesiones en Old English (Ænglisc) con las 33 runas Futhorc.',
      time: '08:00',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Audio wave animation state for the interactive orb
  const [orbPulse, setOrbPulse] = useState(0);

  // =========================================================================
  // EL ARQUITECTO: BATCH INGEST & TIME SEQUENCER STATE
  // =========================================================================
  const [startTime, setStartTime] = useState<string>('06:00');
  const [insertCommercials, setInsertCommercials] = useState<boolean>(true);
  const [commercialDurationSec, setCommercialDurationSec] = useState<number>(30);
  const [batchVideos, setBatchVideos] = useState<RawBatchVideo[]>([
    {
      id: 'bv-1',
      title: 'APERTURA GALDR TV NORDIC · IDENT ACÚSTICO P₃₃',
      durationMinutes: 15,
      sponsor: 'GALDR TV Nordic Core',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      type: 'ESPECIAL',
    },
    {
      id: 'bv-2',
      title: 'BLOQUE PUBLICITARIO · PAUTA COMERCIAL NORDIC 30s',
      durationMinutes: 10,
      sponsor: 'Departamento Comercial GALDR TV',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      type: 'PUBLICIDAD',
    },
    {
      id: 'bv-3',
      title: 'EDDA MENOR · BIOPIXELES PROCEDURALES P₃₃',
      durationMinutes: 45,
      sponsor: 'Skald Records & Edda Archive',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      type: 'CULTURA',
    },
    {
      id: 'bv-4',
      title: 'SKALD RECORDS · VALS HRINGWEGAS & BALDUR’S FALL',
      durationMinutes: 45,
      sponsor: 'Skald Records Nordic (Máster 24-bit)',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      type: 'MUSICAL',
    },
    {
      id: 'bv-5',
      title: 'OLD ENGLISH (ÆNGLISC) & 33 RUNAS FUTHORC P₃₃',
      durationMinutes: 60,
      sponsor: 'GALDR TV Cultura & Rock Nórdico',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      type: 'DOCUMENTAL',
    },
  ]);

  // Fast text-paste modal state
  const [isBulkPasteOpen, setIsBulkPasteOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // =========================================================================
  // PROTOCOLO L2 TELEMETRY STATE
  // =========================================================================
  const [l2Status, setL2Status] = useState({
    status: 'INEXPUGNABLE',
    pufHardware: '0x7FEE26DBFF29',
    latencyUs: 14,
    fps: 60,
    memoryPurges: 0,
    bandState: 'Conducción (Ring 0)',
  });

  // Setup Web Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'es-ES';

    rec.onresult = (event: any) => {
      let current = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        current += event.results[i][0].transcript;
      }
      setInterimTranscript(current);

      if (event.results[0].isFinal) {
        handleUserSubmitMessage(current);
        setInterimTranscript('');
        setIsListening(false);
      }
    };

    rec.onerror = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
  }, []);

  // Smooth scroll chat on new message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, isAiLoading]);

  // Voice Pulse Visualizer Loop
  useEffect(() => {
    const interval = setInterval(() => {
      setOrbPulse((prev) => (prev + 0.05) % (Math.PI * 2));
    }, 40);
    return () => clearInterval(interval);
  }, []);

  // Text-To-Speech Output
  const speakText = (text: string) => {
    if (!speechSynthesisEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const cleanText = text
      .replace(/\[.*?\]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'es-ES';
    utterance.rate = 1.05;
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const spanishVoice = voices.find(
      (v) => v.lang.startsWith('es') && (v.name.includes('Female') || v.name.includes('Monica') || v.name.includes('Paulina') || v.name.includes('Google español'))
    ) || voices.find((v) => v.lang.startsWith('es'));

    if (spanishVoice) utterance.voice = spanishVoice;
    window.speechSynthesis.speak(utterance);
  };

  // Toggle Voice Recognition
  const handleToggleListening = () => {
    if (!voiceSupported) {
      alert('Tu navegador no soporta reconocimiento de voz nativo. Puedes escribir en el chat.');
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (_) {}
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (_) {}
    }
  };

  // Execute an action on the TV Master Switcher
  const executeMasterAction = (action: any): string => {
    if (!action) return '';

    if (action.type === 'SWITCH_PGM' && onSwitchPgmSource) {
      onSwitchPgmSource(action.source);
      return `Conmutado a ${action.source.toUpperCase()} en PGM`;
    }

    if (action.type === 'TRIGGER_SPOT' && onTriggerCommercialBreak) {
      onTriggerCommercialBreak(action.durationSeconds || 30);
      return `Lanzado spot comercial de ${action.durationSeconds || 30}s`;
    }

    if (action.type === 'SET_LOWER_THIRD' && onUpdateLowerThird) {
      onUpdateLowerThird({
        enabled: true,
        title: action.title || 'GALDR TV NORDIC · SEÑAL COMERCIAL',
        subtitle: action.subtitle || 'BIOPIXELES P₃₃ & SAGAS EDDAS EN VIVO',
        location: action.location || 'NORDIC MCR · EN VIVO',
        theme: 'gold',
        maskHeight: 'tall_broadcast',
      });
      return `Zócalo al aire: "${action.title}"`;
    }

    return '';
  };

  // Handle user input message (voice or text)
  const handleUserSubmitMessage = async (msgText: string) => {
    const text = msgText.trim();
    if (!text) return;

    const userMsgObj = {
      id: `u-${Date.now()}`,
      sender: 'user' as const,
      text,
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsgObj]);
    setInputMessage('');
    setIsAiLoading(true);

    try {
      // Call server backend endpoint for OMEGA-1
      const res = await fetch('/api/agent/omega-1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          context: {
            activePgmSource,
            isPhoneConnected,
            totalScheduleItems: currentScheduleItems.length,
          },
        }),
      });

      let agentText = '';
      let actionApplied = '';

      if (res.ok) {
        const data = await res.json();
        agentText = data.response || 'Comando procesado por OMEGA-1.';
        if (data.action) {
          actionApplied = executeMasterAction(data.action);
        }
      } else {
        throw new Error('Fallback to local logic');
      }

      const agentMsgObj = {
        id: `a-${Date.now()}`,
        sender: 'agent' as const,
        text: agentText,
        actionApplied: actionApplied || undefined,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, agentMsgObj]);
      speakText(agentText);
    } catch (err) {
      // Offline fallback handling
      const lower = text.toLowerCase();
      let fallbackText = `[OMEGA-1]: Recibido operador. `;
      let actionApplied = '';

      if (lower.includes('móvil') || lower.includes('celular') || lower.includes('reportero')) {
        if (onSwitchPgmSource) onSwitchPgmSource('cam2');
        fallbackText += `Cambiando a Cámara 2 (Reportero Móvil Nordic).`;
        actionApplied = 'CÁMARA 2 (MÓVIL) AL AIRE';
      } else if (lower.includes('estudio') || lower.includes('cámara 1') || lower.includes('pc') || lower.includes('central')) {
        if (onSwitchPgmSource) onSwitchPgmSource('cam1');
        fallbackText += `Cambiando a Cámara 1 (Estudio Nordic MCR).`;
        actionApplied = 'CÁMARA 1 (ESTUDIO NORDIC) AL AIRE';
      } else if (lower.includes('edda') || lower.includes('galdr') || lower.includes('skald') || lower.includes('p33') || lower.includes('p₃₃') || lower.includes('runa')) {
        if (onSwitchPgmSource) onSwitchPgmSource('external');
        if (onUpdateLowerThird) {
          onUpdateLowerThird({
            enabled: true,
            title: 'GALDR TV NORDIC · BIOPIXELES P₃₃ & SKALD RECORDS',
            subtitle: 'SAGAS EDDAS, HEIMSKRINGLA Y VALS HRINGWEGAS EN SYNCRONÍA GOERTZEL',
            location: 'NORDIC MCR · PAUTA ABIERTA',
            theme: 'gold',
            maskHeight: 'tall_broadcast',
            productBadge: 'P₃₃ LIVE',
          });
        }
        fallbackText += `Activando señal y zócalo oficial de GALDR TV Nordic P₃₃ con Skald Records y Sagas Eddas.`;
        actionApplied = 'GALDR TV P₃₃ AL AIRE';
      } else if (lower.includes('spot') || lower.includes('comercial') || lower.includes('pauta') || lower.includes('publicidad') || lower.includes('anuncio')) {
        if (onTriggerCommercialBreak) onTriggerCommercialBreak(30);
        if (onUpdateLowerThird) {
          onUpdateLowerThird({
            enabled: true,
            title: 'PAUTA SPOT PRIME 30s · GALDR TV NORDIC',
            subtitle: 'ESPACIOS PUBLICITARIOS, TALLER FUTHARK & PATROCINIOS EN VIVO 24/7',
            location: 'DEPARTAMENTO COMERCIAL · GALDR TV',
            theme: 'gold',
            maskHeight: 'tall_broadcast',
            productBadge: 'PAUTA 30S',
          });
        }
        fallbackText += `Lanzando bloque de pauta comercial de 30 segundos y zócalo patrocinado en vivo.`;
        actionApplied = 'PAUTA SPOT PRIME 30S AL AIRE';
      } else if (lower.includes('futhorc') || lower.includes('aenglisc') || lower.includes('rock') || lower.includes('runas')) {
        if (onSwitchPgmSource) onSwitchPgmSource('external');
        if (onUpdateLowerThird) {
          onUpdateLowerThird({
            enabled: true,
            title: 'OLD ENGLISH (ÆNGLISC) & 33 RUNAS FUTHORC',
            subtitle: '29 CICADA 3301 + ᛢ ᛣ ᛤ ᚸ · ROCK TAGELHARPA P₃₃ (261.6256 HZ)',
            location: 'PANTALLA LÍQUIDA 10D · GALDR TV NORDIC',
            theme: 'omega',
            maskHeight: 'tall_broadcast',
          });
        }
        fallbackText += `Sintonizando bloque de Rock Nórdico P₃₃ y Old English con las 33 Runas Futhorc.`;
        actionApplied = 'FUTHORC 33 & ROCK AL AIRE';
      } else if (lower.includes('cine') || lower.includes('programación') || lower.includes('señal 3')) {
        if (onSwitchPgmSource) onSwitchPgmSource('external');
        fallbackText += `Sintonizando Programación Continua de GALDR TV Nordic.`;
        actionApplied = 'SEÑAL 3 (PARRILLA NORDIC) AL AIRE';
      } else {
        fallbackText += `Operando a 60 FPS en GALDR TV Nordic sobre motor CRISTAL Core. Lista para alternar cámaras, disparar spots de 30s o activar zócalos de Skald Records y Sagas Eddas.`;
      }

      const agentMsgObj = {
        id: `a-${Date.now()}`,
        sender: 'agent' as const,
        text: fallbackText,
        actionApplied: actionApplied || undefined,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, agentMsgObj]);
      speakText(fallbackText);
    } finally {
      setIsAiLoading(false);
    }
  };

  // =========================================================================
  // EL ARQUITECTO: AUTO-GRID CALCULATION ENGINE
  // =========================================================================
  const calculateCascadingSchedule = (): ScheduleItem[] => {
    let currentH = parseInt(startTime.split(':')[0]) || 6;
    let currentM = parseInt(startTime.split(':')[1]) || 0;

    const result: ScheduleItem[] = [];

    batchVideos.forEach((v, idx) => {
      const timeStr = `${String(currentH).padStart(2, '0')}:${String(currentM).padStart(2, '0')}`;
      const durSec = (v.durationMinutes || 30) * 60;

      const programClip = {
        id: `clip-arch-${idx}-prog`,
        title: v.title,
        type: 'PROGRAMA' as const,
        duration: `${v.durationMinutes}:00`,
        durationSeconds: durSec,
        mediaUrl: v.mediaUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        sponsor: v.sponsor || 'GALDR TV Nordic',
      };

      const spotClip = insertCommercials
        ? {
            id: `clip-arch-${idx}-spot`,
            title: `SPOT PUBLICITARIO // ${v.sponsor.toUpperCase()} (${commercialDurationSec}S)`,
            type: 'SPOT' as const,
            duration: `00:${String(commercialDurationSec).padStart(2, '0')}`,
            durationSeconds: commercialDurationSec,
            mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
            sponsor: v.sponsor || 'GALDR TV Nordic',
          }
        : null;

      result.push({
        id: `auto-item-${idx}-${Date.now()}`,
        dayOffset: 0,
        dateStr: new Date().toISOString().split('T')[0],
        time: timeStr,
        title: v.title,
        type: v.type || 'CULTURA',
        description: `Emisión de ${v.title} con pauta comercial de ${v.sponsor}.`,
        sponsor: v.sponsor || 'GALDR TV Nordic',
        mediaUrl: v.mediaUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        videoDuration: `${v.durationMinutes}:00`,
        videoDurationSeconds: durSec,
        items: spotClip ? [programClip, spotClip] : [programClip],
      });

      // Advance timecode
      currentM += v.durationMinutes + (insertCommercials ? 1 : 0);
      while (currentM >= 60) {
        currentM -= 60;
        currentH = (currentH + 1) % 24;
      }
    });

    return result;
  };

  const calculatedItems = calculateCascadingSchedule();

  // Reorder batch items
  const moveVideoItem = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= batchVideos.length) return;

    const copy = [...batchVideos];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    setBatchVideos(copy);
  };

  const removeBatchItem = (id: string) => {
    setBatchVideos((prev) => prev.filter((b) => b.id !== id));
  };

  const addNewBatchVideo = () => {
    setBatchVideos((prev) => [
      ...prev,
      {
        id: `bv-${Date.now()}`,
        title: 'NUEVO BLOQUE // SAGA NORDIC O PAUTA COMERCIAL',
        durationMinutes: 30,
        sponsor: 'GALDR TV Nordic',
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        type: 'CULTURA',
      },
    ]);
  };

  // Bulk parse text input
  const handleApplyBulkText = () => {
    const lines = bulkText.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length === 0) return;

    const parsed: RawBatchVideo[] = lines.map((line, idx) => {
      // Format: "Title | 45 | Sponsor | url"
      const parts = line.split('|').map((p) => p.trim());
      const title = parts[0] || `VIDEO PROGRAMADO #${idx + 1}`;
      const dur = parseInt(parts[1]) || 30;
      const sponsor = parts[2] || 'GALDR TV Nordic';
      const url = parts[3] || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4';

      return {
        id: `bv-bulk-${Date.now()}-${idx}`,
        title,
        durationMinutes: dur,
        sponsor,
        mediaUrl: url,
        type: title.toLowerCase().includes('noticia') ? 'NOTICIAS' : 'CULTURA',
      };
    });

    setBatchVideos(parsed);
    setIsBulkPasteOpen(false);
    setBulkText('');
  };

  // Apply to actual Schedule in App.tsx
  const handleApplyToMasterSchedule = (allDays: boolean = false) => {
    const newItems = calculateCascadingSchedule();
    if (onApplyGeneratedSchedule) {
      onApplyGeneratedSchedule(newItems, allDays);
      alert(
        allDays
          ? `✅ ¡ÉXITO! La parrilla ha sido generada y sincronizada para los 15 DÍAS de emisión continua en GALDR TV Nordic.`
          : `✅ ¡ÉXITO! La parrilla ha sido aplicada al DÍA DE HOY en el Máster de GALDR TV Nordic.`
      );
    }
  };

  return (
    <div className="w-full bg-[#050711] border-2 border-[#1c223c] rounded-2xl p-3 sm:p-5 shadow-[0_0_35px_rgba(6,182,212,0.15)] text-left font-sans my-3">
      {/* 1. TOP DEDOS: HEADER, IDENTITY & LIVE HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1c2445]">
        <div className="flex items-center gap-3">
          {/* Animated Resonator Orb Icon */}
          <div
            onClick={handleToggleListening}
            className={`relative w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-all shadow-lg ${
              isListening
                ? 'bg-gradient-to-r from-red-600 via-pink-600 to-amber-500 scale-110 ring-4 ring-pink-500/50 animate-pulse'
                : 'bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 hover:scale-105 ring-2 ring-cyan-400/40'
            }`}
            title="Presiona para hablar con OMEGA-1 y Cristabel"
          >
            {isListening ? (
              <Mic className="w-5 h-5 text-white animate-bounce" />
            ) : (
              <Sparkles className="w-5 h-5 text-cyan-200" />
            )}

            {/* Orbital waves */}
            <span
              className="absolute inset-0 rounded-full border border-cyan-400/40"
              style={{
                transform: `scale(${1.2 + Math.sin(orbPulse) * 0.15})`,
                opacity: 0.7 + Math.sin(orbPulse) * 0.3,
              }}
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-black tracking-wider text-white uppercase">
                EL TELAR CRISTABEL <span className="text-cyan-400">// CUADRO DE MANDO</span>
              </span>
              <span className="bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-[10px] px-2 py-0.5 rounded font-mono font-black tracking-widest uppercase">
                AUTARQUÍA TOTAL
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              Orquestador de Tráfico de Emisión, Control por Voz & Diagnóstico L2 de Hardware
            </p>
          </div>
        </div>

        {/* L2 Physical HUD Metrics */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <div className="bg-[#0b1022] border border-[#1e294b] px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-cyan-300">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>SELLO: <strong className="text-white">{l2Status.pufHardware}</strong></span>
          </div>

          <div className="bg-[#0b1022] border border-[#1e294b] px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-emerald-400">
            <Zap className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>LATENCIA: <strong>{l2Status.latencyUs} µs</strong> (60 FPS)</span>
          </div>

          <div className="bg-[#0b1022] border border-purple-800/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-purple-300">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <span>ESTADO: <strong className="text-white">{l2Status.status}</strong></span>
          </div>
        </div>
      </div>

      {/* 2. ESSENCE SELECTOR (PESTAÑAS DE AGENTES) */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 mb-3 bg-[#080d1d] p-1.5 rounded-xl border border-[#182240]">
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {/* Tab 1: OMEGA-1 & Cristabel */}
          <button
            onClick={() => setActiveTab('omega1')}
            className={`px-3 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-2 transition-all ${
              activeTab === 'omega1'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span>1. CRISTABEL & OMEGA-1 (VOZ Y CONTROL)</span>
          </button>

          {/* Tab 2: El Arquitecto (Batch Ingest & Grid Sequencer) */}
          <button
            onClick={() => setActiveTab('architect')}
            className={`px-3 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-2 transition-all ${
              activeTab === 'architect'
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <Layers className="w-4 h-4 text-amber-300" />
            <span>2. EL ARQUITECTO (INGESTA RÁPIDA & PARRILLA)</span>
          </button>

          {/* Tab 3: Protocolo L2 */}
          <button
            onClick={() => setActiveTab('l2')}
            className={`px-3 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-2 transition-all ${
              activeTab === 'l2'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-purple-300" />
            <span>3. PROTOCOLO L2 (MÉTRICAS Y SALUD)</span>
          </button>
        </div>

        {/* Text-to-Speech Output Mute Toggle */}
        <button
          onClick={() => setSpeechSynthesisEnabled(!speechSynthesisEnabled)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
            speechSynthesisEnabled
              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
              : 'bg-red-950/60 text-red-300 border border-red-700/50'
          }`}
          title="Activar / Desactivar la voz hablada de la Asistente"
        >
          {speechSynthesisEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>VOZ HABLADA: ACTIVA</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-red-400" />
              <span>VOZ HABLADA: MUTED</span>
            </>
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* PESTAÑA 1: CRISTABEL & OMEGA-1 (DIÁLOGO POR VOZ Y CONSOLA DE EMISIÓN)     */}
      {/* ========================================================================= */}
      {activeTab === 'omega1' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Left Column: Quick TV Command Chips */}
          <div className="lg:col-span-4 bg-[#080d1d] border border-[#1a2548] p-3 rounded-xl flex flex-col gap-2">
            <span className="text-[11px] font-mono uppercase text-cyan-400 font-bold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Órdenes Rápidas al Máster
            </span>
            <p className="text-[11px] text-gray-400">
              Haz clic o pídele por voz a OMEGA-1 cualquiera de estas acciones:
            </p>

            <div className="grid grid-cols-1 gap-1.5 mt-1">
              <button
                onClick={() => handleUserSubmitMessage('Pasa a la Cámara 1 del Estudio Nordic')}
                className="w-full text-left bg-[#101830] hover:bg-blue-900/40 border border-blue-800/40 hover:border-blue-400 p-2 rounded-lg text-xs font-semibold text-gray-200 hover:text-white transition-all flex items-center justify-between"
              >
                <span>🎙️ Poner Cámara 1 (Estudio Nordic)</span>
                <span className="text-[10px] text-blue-400 font-mono">PGM CAM1</span>
              </button>

              <button
                onClick={() => handleUserSubmitMessage('Sintonizar GALDR TV P33 y Sagas Eddas')}
                className="w-full text-left bg-[#101830] hover:bg-amber-900/40 border border-amber-800/40 hover:border-amber-400 p-2 rounded-lg text-xs font-semibold text-gray-200 hover:text-white transition-all flex items-center justify-between"
              >
                <span>⚡ Sintonizar GALDR TV P₃₃ & Eddas</span>
                <span className="text-[10px] text-amber-400 font-mono">NORDIC P₃₃</span>
              </button>

              <button
                onClick={() => handleUserSubmitMessage('Sintonizar Rock Nórdico P33 y 33 Runas Futhorc Ænglisc')}
                className="w-full text-left bg-[#101830] hover:bg-emerald-900/40 border border-emerald-800/40 hover:border-emerald-400 p-2 rounded-lg text-xs font-semibold text-gray-200 hover:text-white transition-all flex items-center justify-between"
              >
                <span>ᚸ Sintonizar Futhorc 33 & Nordic Rock</span>
                <span className="text-[10px] text-emerald-400 font-mono">ÆNGLISC P₃₃</span>
              </button>

              <button
                onClick={() => handleUserSubmitMessage('Activar zócalo Skald Records y Sagas Eddas P33')}
                className="w-full text-left bg-[#101830] hover:bg-sky-900/40 border border-sky-800/40 hover:border-sky-400 p-2 rounded-lg text-xs font-semibold text-gray-200 hover:text-white transition-all flex items-center justify-between"
              >
                <span>🎵 Zócalo: Skald Records P₃₃</span>
                <span className="text-[10px] text-sky-400 font-mono">SKALD P₃₃</span>
              </button>

              <button
                onClick={() => handleUserSubmitMessage('Pasa a Cámara 2 del Reportero Móvil')}
                className="w-full text-left bg-[#101830] hover:bg-purple-900/40 border border-purple-800/40 hover:border-purple-400 p-2 rounded-lg text-xs font-semibold text-gray-200 hover:text-white transition-all flex items-center justify-between"
              >
                <span>📱 Poner Cámara 2 (Móvil Exterior)</span>
                <span className="text-[10px] text-purple-400 font-mono">PGM CAM2</span>
              </button>

              <button
                onClick={() => handleUserSubmitMessage('Disparar pauta comercial Spot Prime 30 segundos')}
                className="w-full text-left bg-[#101830] hover:bg-rose-900/40 border border-rose-800/40 hover:border-rose-400 p-2 rounded-lg text-xs font-semibold text-gray-200 hover:text-white transition-all flex items-center justify-between"
              >
                <span>📢 Disparar Pauta Spot Prime (30s)</span>
                <span className="text-[10px] text-rose-400 font-mono">PAUTA 30S</span>
              </button>
            </div>
          </div>

          {/* Right Column: Interactive Chat & Voice Feed */}
          <div className="lg:col-span-8 bg-[#080d1d] border border-[#1a2548] rounded-xl flex flex-col h-[380px]">
            {/* Chat Feed */}
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5 font-sans">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-mono mb-0.5">
                    <span>{msg.sender === 'user' ? 'OPERADOR' : 'CRISTABEL & OMEGA-1'}</span>
                    <span>• {msg.time}</span>
                  </div>

                  <div
                    className={`max-w-[85%] p-3 rounded-xl text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none shadow-md'
                        : 'bg-[#121b36] border border-[#24335e] text-gray-100 rounded-bl-none shadow-lg'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Action Execution Pill */}
                    {msg.actionApplied && (
                      <div className="mt-2 pt-2 border-t border-cyan-800/40 flex items-center gap-1.5 text-xs text-cyan-300 font-mono font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                        <span>ACCIÓN EJECUTADA: {msg.actionApplied}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isAiLoading && (
                <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono p-2 bg-[#121b36] rounded-lg max-w-[200px] animate-pulse">
                  <Sparkles className="w-4 h-4 text-cyan-300 animate-spin" />
                  <span>Procesando orden...</span>
                </div>
              )}

              {interimTranscript && (
                <div className="p-2 bg-pink-950/60 border border-pink-600/40 rounded-lg text-xs text-pink-300 font-mono italic">
                  Escuchando: "{interimTranscript}..."
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className="p-2 border-t border-[#1a2548] bg-[#060a16] rounded-b-xl flex items-center gap-2">
              <button
                onClick={handleToggleListening}
                className={`p-2.5 rounded-lg transition-all ${
                  isListening
                    ? 'bg-red-600 text-white animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.6)]'
                    : 'bg-[#15203f] hover:bg-cyan-600 text-cyan-300 hover:text-white'
                }`}
                title={isListening ? 'Detener escucha' : 'Hablar por micrófono'}
              >
                {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleUserSubmitMessage(inputMessage);
                  }
                }}
                placeholder="Escribe o habla: 'Pasa a cámara móvil', 'Lanza comercial 30s', '¿Qué sigue?'..."
                className="flex-1 bg-[#101830] border border-[#1e2d54] text-white text-xs sm:text-sm px-3 py-2 rounded-lg focus:outline-none focus:border-cyan-500 font-sans"
              />

              <button
                onClick={() => handleUserSubmitMessage(inputMessage)}
                disabled={!inputMessage.trim()}
                className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-black font-black p-2.5 rounded-lg text-xs flex items-center gap-1 transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PESTAÑA 2: EL ARQUITECTO (BATCH INGEST & TIME SEQUENCER)                  */}
      {/* ========================================================================= */}
      {activeTab === 'architect' && (
        <div className="space-y-4">
          {/* Configuration Toolbar */}
          <div className="bg-[#080d1d] border border-[#1a2548] p-3 rounded-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="text-gray-300">HORA DE INICIO:</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="bg-[#121c38] border border-amber-500/40 text-amber-300 font-bold px-2 py-1 rounded text-xs"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer bg-[#121c38] px-2.5 py-1 rounded border border-[#1e2d54]">
                <input
                  type="checkbox"
                  checked={insertCommercials}
                  onChange={(e) => setInsertCommercials(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                <span className="text-gray-200">Auto-Insertar Spot Comercial ({commercialDurationSec}s)</span>
              </label>

              {insertCommercials && (
                <select
                  value={commercialDurationSec}
                  onChange={(e) => setCommercialDurationSec(Number(e.target.value))}
                  className="bg-[#121c38] border border-[#1e2d54] text-white px-2 py-1 rounded text-xs"
                >
                  <option value={15}>15 segundos</option>
                  <option value={30}>30 segundos</option>
                  <option value={60}>60 segundos (1 min)</option>
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsBulkPasteOpen(!isBulkPasteOpen)}
                className="bg-[#15203f] hover:bg-amber-700 text-amber-300 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5"
              >
                <FileVideo className="w-3.5 h-3.5" />
                <span>PEGAR LISTA DE TEXTO (BULK)</span>
              </button>

              <button
                onClick={addNewBatchVideo}
                className="bg-amber-600 hover:bg-amber-500 text-black px-3 py-1.5 rounded-lg text-xs font-black font-mono transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>AÑADIR VIDEO</span>
              </button>
            </div>
          </div>

          {/* Bulk Paste Box (Collapsible) */}
          {isBulkPasteOpen && (
            <div className="bg-[#0b1022] border-2 border-amber-500/40 p-3 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs text-amber-300 font-mono font-bold">
                <span>FORMATO: TÍTULO | DURACIÓN_MINUTOS | PATROCINADOR | URL_VIDEO</span>
                <span className="text-gray-400">Pega un video por línea</span>
              </div>
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`APERTURA GALDR TV P33 | 15 | GALDR TV Nordic | https://.../ident.mp4\nEDDA MENOR BIOPIXELES | 45 | Skald Records | https://.../edda.mp4\nPAUTA SPOT PRIME 30s | 10 | Taller Futhark | https://.../spot.mp4`}
                rows={4}
                className="w-full bg-[#060a16] border border-[#1e2d54] text-white text-xs font-mono p-2.5 rounded-lg focus:outline-none focus:border-amber-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setIsBulkPasteOpen(false)}
                  className="px-3 py-1 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleApplyBulkText}
                  className="px-4 py-1 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded"
                >
                  Procesar Lista en la Grilla
                </button>
              </div>
            </div>
          )}

          {/* Batch Video Table with Magnetic Time Recalculation */}
          <div className="bg-[#080d1d] border border-[#1a2548] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#0f1730] text-gray-400 border-b border-[#1c2a50]">
                  <tr>
                    <th className="p-2.5">ORDEN</th>
                    <th className="p-2.5">HORA CALCULADA</th>
                    <th className="p-2.5">TÍTULO DEL CONTENIDO</th>
                    <th className="p-2.5">DURACIÓN (MIN)</th>
                    <th className="p-2.5">PATROCINADOR / AUSPICIANTE</th>
                    <th className="p-2.5 text-center">REORDENAR</th>
                    <th className="p-2.5 text-center">ELIMINAR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141e3a]">
                  {batchVideos.map((video, idx) => {
                    const calcItem = calculatedItems[idx];
                    return (
                      <tr key={video.id} className="hover:bg-[#0e162f] transition-colors">
                        <td className="p-2.5 font-bold text-gray-400">#{idx + 1}</td>
                        <td className="p-2.5">
                          <span className="bg-amber-950/80 border border-amber-600/40 text-amber-300 font-black px-2 py-0.5 rounded text-xs">
                            {calcItem?.time || '--:--'}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={video.title}
                            onChange={(e) => {
                              const copy = [...batchVideos];
                              copy[idx].title = e.target.value;
                              setBatchVideos(copy);
                            }}
                            className="w-full bg-[#121c38] border border-[#1e2d54] text-white px-2 py-1 rounded text-xs font-sans focus:outline-none focus:border-amber-500"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="number"
                            min={1}
                            max={300}
                            value={video.durationMinutes}
                            onChange={(e) => {
                              const copy = [...batchVideos];
                              copy[idx].durationMinutes = parseInt(e.target.value) || 30;
                              setBatchVideos(copy);
                            }}
                            className="w-16 bg-[#121c38] border border-[#1e2d54] text-amber-300 font-bold px-2 py-1 rounded text-xs text-center focus:outline-none"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={video.sponsor}
                            onChange={(e) => {
                              const copy = [...batchVideos];
                              copy[idx].sponsor = e.target.value;
                              setBatchVideos(copy);
                            }}
                            className="w-full bg-[#121c38] border border-[#1e2d54] text-gray-300 px-2 py-1 rounded text-xs font-sans focus:outline-none"
                          />
                        </td>
                        <td className="p-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => moveVideoItem(idx, 'up')}
                              disabled={idx === 0}
                              className="p-1 bg-[#15203f] hover:bg-amber-600 disabled:opacity-30 text-white rounded"
                              title="Subir bloque"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => moveVideoItem(idx, 'down')}
                              disabled={idx === batchVideos.length - 1}
                              className="p-1 bg-[#15203f] hover:bg-amber-600 disabled:opacity-30 text-white rounded"
                              title="Bajar bloque"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="p-2.5 text-center">
                          <button
                            onClick={() => removeBatchItem(video.id)}
                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded transition-all"
                            title="Eliminar de la lista"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Buttons: Apply to Master */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0b1024] p-3.5 rounded-xl border-2 border-amber-500/30">
            <div>
              <strong className="text-sm text-white font-bold block">
                ⚡ SECUENCIA CALCULADA: {calculatedItems.length} BLOQUES CONTINUOS
              </strong>
              <span className="text-xs text-gray-400">
                Horarios recalculados en cascada desde las {startTime} hasta{' '}
                {calculatedItems[calculatedItems.length - 1]?.time || '23:59'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleApplyToMasterSchedule(false)}
                className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-black font-black px-4 py-2 rounded-lg text-xs font-mono uppercase shadow-lg flex items-center gap-2 transition-all"
              >
                <Zap className="w-4 h-4 fill-black" />
                <span>APLICAR AL DÍA DE HOY</span>
              </button>

              <button
                onClick={() => handleApplyToMasterSchedule(true)}
                className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black px-4 py-2 rounded-lg text-xs font-mono uppercase shadow-lg flex items-center gap-2 transition-all"
              >
                <Copy className="w-4 h-4" />
                <span>REPLICAR A LOS 15 DÍAS</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PESTAÑA 3: PROTOCOLO L2 (TELEMETRÍA, RENDIMIENTO Y SEGURIDAD)            */}
      {/* ========================================================================= */}
      {activeTab === 'l2' && (
        <div className="space-y-3 font-mono text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#080d1d] border border-purple-600/30 p-3 rounded-xl">
              <span className="text-[10px] text-gray-400 block mb-1">RAÍZ DE CONFIANZA PUF</span>
              <strong className="text-purple-300 text-base">{l2Status.pufHardware}</strong>
              <span className="text-[10px] text-emerald-400 block mt-1">✓ Paridad de silicio inmutable</span>
            </div>

            <div className="bg-[#080d1d] border border-cyan-600/30 p-3 rounded-xl">
              <span className="text-[10px] text-gray-400 block mb-1">LATENCIA DE CONDUCCIÓN</span>
              <strong className="text-cyan-300 text-base">{l2Status.latencyUs} Microsegundos</strong>
              <span className="text-[10px] text-cyan-400 block mt-1">Umbral crítico: &lt; 380 µs</span>
            </div>

            <div className="bg-[#080d1d] border border-emerald-600/30 p-3 rounded-xl">
              <span className="text-[10px] text-gray-400 block mb-1">RENDER DETERMINISTA</span>
              <strong className="text-emerald-300 text-base">60.0 FPS CONTINUOS</strong>
              <span className="text-[10px] text-emerald-400 block mt-1">16.667 ms por fotograma</span>
            </div>
          </div>

          <div className="bg-[#080d1d] border border-[#1a2548] p-3.5 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-gray-300 font-bold">ESTADO DE INTEGRIDAD DE NÚCLEO:</span>
              <span className="bg-purple-950 text-purple-300 border border-purple-500/40 px-2.5 py-0.5 rounded font-black">
                {l2Status.status}
              </span>
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
              La arquitectura opera sobre arrays tipados planos en memoria (Float32Array) y Web Audio API sin
              interrupciones del recolector de basura (GC-Proof). Los zócalos de Live Reality Shopping, el T-Bar Switcher
              y el enlace WebRTC móvil están anclados a la raíz criptográfica de GALDR TV sobre motor CRISTAL Core.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
