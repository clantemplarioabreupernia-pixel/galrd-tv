import React, { useState, useEffect, useRef } from 'react';
import Peer, { MediaConnection, DataConnection } from 'peerjs';
import { StatusBar } from './components/StatusBar';
import { Multiviewer } from './components/Multiviewer';
import { TBarSwitcher } from './components/TBarSwitcher';
import { AudioConsole } from './components/AudioConsole';
import { CharacterGenerator } from './components/CharacterGenerator';
import { MediaPoolManager } from './components/MediaPoolManager';
import { UnifiedBroadcastScheduleManager } from './components/UnifiedBroadcastScheduleManager';
import { clearAllStoredVideos } from './utils/localVideoDb';
import { MobileCameraModal } from './components/MobileCameraModal';
import { MobileReporterView } from './components/MobileReporterView';
import { ProgramOutputModal } from './components/ProgramOutputModal';
import { CleanBroadcastPopoutView } from './components/CleanBroadcastPopoutView';
import { ObsLivingOverlay } from './components/ObsLivingOverlay';
import { StudioCamNarrationBar } from './components/StudioCamNarrationBar';
import { DiagnosticPanel } from './components/DiagnosticPanel';
import { CristabelAudioOrb } from './components/CristabelAudioOrb';
import { MasterControlBar } from './components/MasterControlBar';
import { LiveRealityShoppingBar } from './components/LiveRealityShoppingBar';
import { FloatingMcrDock } from './components/FloatingMcrDock';
import { OmegaUnifiedAgentPanel } from './components/OmegaUnifiedAgentPanel';
import { ProceduralCinemaStudioPanel } from './components/ProceduralCinemaStudioPanel';
import GaldrTvPC from './components/GaldrTvPC';
import { fetchLiveNewsApi } from './services/newsService';
import { CURATED_CHANNELS } from './data/curatedChannels';
import { GALDR_TV_OWNER_PROFILE, crearEscaletaInicialGaldrTV } from './config/stationOwnerConfig';

import {
  SourceId,
  ExternalChannelId,
  LayoutMode,
  PlayoutMode,
  LowerThirdConfig,
  TickerItem,
  MediaClip,
  AudioChannelState,
  ScheduleItem,
  ScheduleClipItem,
  Channel,
} from './types';
import Hls from 'hls.js';

const INITIAL_MEDIA_CLIPS: MediaClip[] = [
  {
    id: 'clip-galdr-1',
    title: 'APERTURA GALDR TV P₃₃ · IDENT ACÚSTICO',
    duration: '00:30',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    category: 'INTRO',
    sponsor: 'GALDR TV Nordic Core',
  },
  {
    id: 'clip-galdr-2',
    title: 'SKALD RECORDS · VALS HRINGWEGAS 30s',
    duration: '00:30',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    category: 'DOCUMENTAL',
    sponsor: 'Skald Records Nordic',
  },
  {
    id: 'clip-galdr-3',
    title: 'PAUTA SPOT PRIME NORDIC · 30s',
    duration: '00:15',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    category: 'COMERCIAL',
    sponsor: 'Departamento Comercial GALDR TV',
  },
];

const INITIAL_TICKER_ITEMS: TickerItem[] = GALDR_TV_OWNER_PROFILE.defaultTickers;

const generateDefault15DaySchedule = (): ScheduleItem[] => {
  const items: ScheduleItem[] = [];

  // Parrilla oficial 24h / 15 días de GALDR TV: Rock Nórdico, Old English (Ænglisc), P₃₃ y Cine Clásico
  const baseDayTemplates = [
    {
      time: '06:00',
      title: 'APERTURA GALDR TV NORDIC · IDENT ACÚSTICO P₃₃ (261.6256 HZ)',
      type: 'ESPECIAL' as const,
      desc: 'Secuencia inaugural procedural en pantalla líquida 10D con sincronía FSK y afinación justa P₃₃',
      sponsor: 'GALDR TV - Producción Central',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      videoFileName: 'GALDR_IDENT_P33_OPENING.MP4',
      videoDuration: '03:30',
      videoDurationSeconds: 210,
      items: [
        {
          id: 'clip-ident-1',
          title: 'IDENT GALDR TV // 18,000 BIOPIXTELES EN MORFOGÉNESIS',
          type: 'PROGRAMA' as const,
          duration: '03:00',
          durationSeconds: 180,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          videoFileName: 'GALDR_IDENT_P33_OPENING.MP4',
          sponsor: 'GALDR TV Nordic Core',
        },
        {
          id: 'clip-ident-spot',
          title: 'CORTINILLA: MOTOR CRISTAL CORE & ESTUDIO 10D',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
          videoFileName: 'SPOT_GALDR_10D_30S.MP4',
          sponsor: 'GALDR TV Broadcast',
        },
      ],
    },
    {
      time: '06:15',
      title: 'OLD ENGLISH (ÆNGLISC) // BEOWULF & LAS 33 RUNAS FUTHORC',
      type: 'DOCUMENTAL' as const,
      desc: 'Lectura viva de las 29 runas Cicada 3301 (Gematria Primus) y las 4 runas Northumbrias (ᛢ ᛣ ᛤ ᚸ) con síntesis formante',
      sponsor: 'GALDR TV Lingüística & Edda Archive',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      videoFileName: 'GALDR_AENGLISC_FUTHORC_33.MP4',
      videoDuration: '20:30',
      videoDurationSeconds: 1230,
      items: [
        {
          id: 'clip-aenglisc-1',
          title: 'PARTE 1: FONÉTICA ANGLOSAJONA Y GEMATRIA PRIMUS (p=2..109)',
          type: 'PROGRAMA' as const,
          duration: '10:00',
          durationSeconds: 600,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
          videoFileName: 'FUTHORC_CICADA29_PART1.MP4',
          sponsor: 'Northumbrian Scriptorium',
        },
        {
          id: 'clip-aenglisc-spot',
          title: 'PAUTA COMERCIAL: TALLER FUTHARK & VINILOS P₃₃',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
          videoFileName: 'SPOT_TALLER_FUTHARK_30S.MP4',
          sponsor: 'Departamento Comercial GALDR TV',
        },
        {
          id: 'clip-aenglisc-2',
          title: 'PARTE 2: CWEORTH, CALC, CEALC & GAR (ᛢ ᛣ ᛤ ᚸ · p=113..137)',
          type: 'PROGRAMA' as const,
          duration: '10:00',
          durationSeconds: 600,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackSeeTheWorld.mp4',
          videoFileName: 'FUTHORC_NORTHUMBRIA_4_PART2.MP4',
          sponsor: 'Northumbrian Scriptorium',
        },
      ],
    },
    {
      time: '09:00',
      title: 'SKALD ROCK STAGE // TAGELHARPA INDUSTRIAL & FOLK NÓRDICO',
      type: 'DOCUMENTAL' as const,
      desc: 'Sesiones de Rock Nórdico en inglés e industrial galdr con overdrive armónico tanh y percusión ritual',
      sponsor: 'Skald Records Nordic',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      videoFileName: 'SKALD_NORDIC_ROCK_STAGE.MP4',
      videoDuration: '20:30',
      videoDurationSeconds: 1230,
      items: [
        {
          id: 'clip-rock-1',
          title: 'NORDIC ROCK LIVE // CUERDAS DE CRIN & SUB-BAJO P₃₃',
          type: 'PROGRAMA' as const,
          duration: '20:00',
          durationSeconds: 1200,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
          videoFileName: 'SKALD_TAGELHARPA_SESSION.MP4',
          sponsor: 'Skald Records Nordic',
        },
        {
          id: 'clip-rock-spot',
          title: 'PROMO: ÁLBUM VALS HRINGWEGAS · MÁSTER 24-BIT',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
          videoFileName: 'SPOT_VALS_HRINGWEGAS_30S.MP4',
          sponsor: 'Skald Records',
        },
      ],
    },
    {
      time: '12:00',
      title: 'LABORATORIO P₃₃ // MÓDEM ACÚSTICO FSK & ESTEGANOGRAFÍA SONORA',
      type: 'DOCUMENTAL' as const,
      desc: 'Cómo la señal de audio dirige la pantalla líquida 10D sin temporizadores externos mediante pulsos FSK',
      sponsor: 'GALDR Engineering Lab',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      videoFileName: 'P33_ACOUSTIC_MODEM_FSK.MP4',
      videoDuration: '26:30',
      videoDurationSeconds: 1590,
      items: [
        {
          id: 'clip-fsk-1',
          title: 'SÍNTESIS DETERMINISTA // LIP-SYNC 3 BANDAS & AUTO-DUCKING 45%',
          type: 'PROGRAMA' as const,
          duration: '26:00',
          durationSeconds: 1560,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
          videoFileName: 'P33_LIPSYNC_KERNEL.MP4',
          sponsor: 'GALDR Engineering Lab',
        },
        {
          id: 'clip-fsk-spot',
          title: 'CORTINILLA: AUDIO AUTOSUFICIENTE P₃₃',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          videoFileName: 'SPOT_P33_AUDIO_30S.MP4',
          sponsor: 'GALDR TV Core',
        },
      ],
    },
    {
      time: '15:00',
      title: 'SHADERS 10D & CAUCHY WEBGL // ARQUITECTURA CRISTAL CORE',
      type: 'DOCUMENTAL' as const,
      desc: 'Render PBR con dispersión subsuperficial (SSS), micro-poros locales y 18,000 biopíxeles en curl noise',
      sponsor: 'CRISTAL Broadcast Systems',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
      videoFileName: 'CRISTAL_10D_SHADERS.MP4',
      videoDuration: '20:30',
      videoDurationSeconds: 1230,
      items: [
        {
          id: 'clip-webgl-1',
          title: 'MORFOGÉNESIS 3D // SILUETAS SDF RÚNICAS EN 60 FPS',
          type: 'PROGRAMA' as const,
          duration: '20:00',
          durationSeconds: 1200,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
          videoFileName: 'SDF_BIOPIXEL_MORPHOGENESIS.MP4',
          sponsor: 'CRISTAL Broadcast Systems',
        },
        {
          id: 'clip-webgl-spot',
          title: 'ESPACIO COMERCIAL: PAUTA SPOT PRIME 30s',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
          videoFileName: 'SPOT_PRIME_GALDR_30S.MP4',
          sponsor: 'Departamento Comercial GALDR TV',
        },
      ],
    },
    {
      time: '18:00',
      title: 'EDDA POÉTICA & HEIMSKRINGLA // CUENTO PROCEDURAL EN VIVO',
      type: 'CULTURA' as const,
      desc: 'Relatos míticos del norte narrados en tiempo real sobre la pantalla líquida para audiencia internacional',
      sponsor: 'Edda & Skald Archive',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      videoFileName: 'EDDA_POETICA_CUENTO_VIVO.MP4',
      videoDuration: '45:30',
      videoDurationSeconds: 2730,
      items: [
        {
          id: 'clip-edda-1',
          title: 'VÖLUSPÁ & HÁVAMÁL // CANTOS EN VERSO ALITERATIVO',
          type: 'PROGRAMA' as const,
          duration: '45:00',
          durationSeconds: 2700,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          videoFileName: 'VOLUSPA_HAVAMAL_LIVE.MP4',
          sponsor: 'Edda & Skald Archive',
        },
        {
          id: 'clip-edda-spot',
          title: 'AVANCE: NOCHE DE CULTURA POP & CINE ANGLOSAJÓN',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
          videoFileName: 'SPOT_CULTURA_NOCHE_30S.MP4',
          sponsor: 'GALDR TV Central',
        },
      ],
    },
    {
      time: '20:00',
      title: 'CULTURA POP ANGLOPARLANTE // ROCK, SYNTHWAVE & FOLKLORE',
      type: 'MUSICAL' as const,
      desc: 'Sesión nocturna de música contemporánea, estéticas retro-futuristas y entrevistas en inglés',
      sponsor: 'GALDR Pop & Synth Stage',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      videoFileName: 'BOREAL_POP_SYNTH_LIVE.MP4',
      videoDuration: '45:30',
      videoDurationSeconds: 2730,
      items: [
        {
          id: 'clip-pop-1',
          title: 'ENGLISH POP & NORDIC SYNTH // SESIÓN CONTINUA 24-BIT',
          type: 'PROGRAMA' as const,
          duration: '45:00',
          durationSeconds: 2700,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          videoFileName: 'ENGLISH_POP_SESSION.MP4',
          sponsor: 'GALDR Pop Stage',
        },
        {
          id: 'clip-pop-spot',
          title: 'MICRO-CORTE: CONTRATA TU SPOT COMERCIAL EN GALDR TV',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
          videoFileName: 'SPOT_COMERCIAL_GALDR_30S.MP4',
          sponsor: 'Departamento Comercial GALDR TV',
        },
      ],
    },
    {
      time: '21:00',
      title: 'ARCHIVO HISTÓRICO & FOLKLORE EUROPEO // DOMINIO PÚBLICO',
      type: 'DOCUMENTAL' as const,
      desc: 'Registros audiovisuales históricos de música, manuscritos rúnicos y teatro clásico abierto',
      sponsor: 'Archivo Audiovisual Abierto',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      videoFileName: 'ARCHIVO_FOLKLORE_EUROPA.MP4',
      videoDuration: '45:30',
      videoDurationSeconds: 2730,
      items: [
        {
          id: 'clip-archives-1',
          title: 'MANUSCRITOS RÚNICOS // HISTORIA DE LA ESCRITURA FUTHORC',
          type: 'PROGRAMA' as const,
          duration: '45:00',
          durationSeconds: 2700,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
          videoFileName: 'FUTHORC_MANUSCRIPTS.MP4',
          sponsor: 'Archivo Audiovisual Abierto',
        },
        {
          id: 'clip-archives-spot',
          title: 'CORTINILLA: CINEFILIA DE DOMINIO PÚBLICO',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
          videoFileName: 'SPOT_CINEFILIA_INTRO_30S.MP4',
          sponsor: 'Cinefilia Clásica',
        },
      ],
    },
    {
      time: '22:00',
      title: 'CINE CLÁSICO & SCI-FI // SESIÓN NOCTURNA GALDR TV',
      type: 'CINE_CLASICO' as const,
      desc: 'Largometraje clásico de dominio público con interludios sonoros P₃₃ y zócalos informativos',
      sponsor: 'Archivo de Cine Clásico',
      mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      videoFileName: 'CINE_CLASICO_DOMINIO_PUBLICO.MP4',
      videoDuration: '90:30',
      videoDurationSeconds: 5430,
      items: [
        {
          id: 'clip-cine-1',
          title: 'OBRA CINEMATOGRÁFICA CLÁSICA // FUNCIÓN ESTELAR',
          type: 'PROGRAMA' as const,
          duration: '90:00',
          durationSeconds: 5400,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
          videoFileName: 'CLASSIC_SCIFI_FEATURE.MP4',
          sponsor: 'Archivo de Cine Clásico',
        },
        {
          id: 'clip-cine-spot',
          title: 'CIERRE NOCTURNO // GALDR TV NORDIC · CRISTAL CORE',
          type: 'SPOT' as const,
          duration: '00:30',
          durationSeconds: 30,
          mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
          videoFileName: 'SPOT_CIERRE_NOCTURNO_30S.MP4',
          sponsor: 'GALDR TV Central',
        },
      ],
    },
  ];

  const now = new Date();
  for (let day = 0; day < 15; day++) {
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() + day);
    const dateStr = targetDate.toLocaleDateString('es-EC', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    baseDayTemplates.forEach((tmpl, idx) => {
      items.push({
        id: `auto-${day}-${idx}`,
        dayOffset: day,
        dateStr,
        time: tmpl.time,
        title: tmpl.title,
        type: tmpl.type as any,
        description: tmpl.desc,
        sponsor: tmpl.sponsor,
        mediaUrl: tmpl.mediaUrl,
        videoFileName: tmpl.videoFileName,
        videoDuration: tmpl.videoDuration,
        videoDurationSeconds: tmpl.videoDurationSeconds,
        items: tmpl.items.map((it, itIdx) => ({
          ...it,
          id: `clip-d${day}-${idx}-${itIdx}`,
        })),
      });
    });
  }

  return items;
};

export default function App() {
  // Mode detection: Reporter Phone vs Clean Broadcast Output vs Studio Master
  const [isReporterMode, setIsReporterMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'reporter';
    }
    return false;
  });

  const [isBroadcastPopout, setIsBroadcastPopout] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'broadcast';
    }
    return false;
  });

  const [isObsOverlay, setIsObsOverlay] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('mode') === 'obs';
    }
    return false;
  });

  const [roomId, setRoomId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const urlRoom = p.get('room');
      if (urlRoom) return urlRoom;
      
      let storedRoom = localStorage.getItem('galdr_studio_room_id_v1') || sessionStorage.getItem('galdr_studio_room_id_v1');
      if (!storedRoom) {
        storedRoom = 'galdr-tv-nordic';
        localStorage.setItem('galdr_studio_room_id_v1', storedRoom);
      }
      return storedRoom;
    }
    return 'galdr-tv-nordic';
  });

  // Master Video Switcher state (Defaults to Programación / Cine for continuous 24/7 broadcast)
  const [pgmSourceId, setPgmSourceId] = useState<SourceId>('external');
  const [pvwSourceId, setPvwSourceId] = useState<SourceId>('cam1');
  const [pipSourceId, setPipSourceId] = useState<SourceId>('cam2');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('full');

  // External free channel streams & Curated Grid
  const [channelList, setChannelList] = useState<Channel[]>(CURATED_CHANNELS);
  const [currentChannel, setCurrentChannel] = useState<Channel>(CURATED_CHANNELS[0]);
  const [externalChannel, setExternalChannel] = useState<ExternalChannelId>(CURATED_CHANNELS[0].id);

  // Mobile WebRTC Reporter Connection State on Master Studio
  const [isPhoneConnected, setIsPhoneConnected] = useState<boolean>(false);
  const [mobileReporterName, setMobileReporterName] = useState<string>('REPORTERO MÓVIL (NORDIC)');
  const [mobileReporterLocation, setMobileReporterLocation] = useState<string>('NORDIC MCR · EXTERIORES');
  const masterPeerRef = useRef<Peer | null>(null);
  const activeCallRef = useRef<MediaConnection | null>(null);
  const activeDataConnRef = useRef<DataConnection | null>(null);

  // Video Elements Map for Canvas Engine (cam1: PC Studio, cam2: Mobile, external: Programación/Cine, media: Comerciales)
  const sourcesMapRef = useRef<Map<SourceId, HTMLVideoElement | null>>(new Map());

  // Character Generator state (loads saved state if available)
  const [lowerThird, setLowerThird] = useState<LowerThirdConfig>(() => {
    try {
      const saved = localStorage.getItem('galdr_current_lower_third_v1');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return GALDR_TV_OWNER_PROFILE.defaultLowerThird;
  });

  const [tickerItems, setTickerItems] = useState<TickerItem[]>(() => {
    try {
      const saved = localStorage.getItem('galdr_current_ticker_items_v1');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return INITIAL_TICKER_ITEMS;
  });
  const [tickerOffset, setTickerOffset] = useState(0);

  // Automatically fetch live headlines on startup
  useEffect(() => {
    fetchLiveNewsApi().then((fetchedItems) => {
      if (fetchedItems && fetchedItems.length > 0) {
        setTickerItems((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          const uniqueNew = fetchedItems.filter((i) => !existingIds.has(i.id));
          return [...uniqueNew, ...prev];
        });
      }
    });
  }, []);

  // 15-Day TV Grid Schedule state with localStorage persistence (PROGRAMACIÓN / CINE / SERIES)
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(() => {
    try {
      const saved = localStorage.getItem('galdr_tv_schedule_v1');
      if (saved !== null) return JSON.parse(saved);
    } catch (_) {}
    return crearEscaletaInicialGaldrTV();
  });

  const [playoutMode, setPlayoutMode] = useState<PlayoutMode | 'loop'>('loop');
  const [lastTriggeredItemId, setLastTriggeredItemId] = useState<string | null>(null);
  const [currentlyPlayingItemId, setCurrentlyPlayingItemId] = useState<string | null>(null);
  const [currentlyPlayingClipId, setCurrentlyPlayingClipId] = useState<string | null>(null);

  // Save schedule items persistently whenever updated
  useEffect(() => {
    try {
      localStorage.setItem('galdr_tv_schedule_v1', JSON.stringify(scheduleItems));
    } catch (_) {}
  }, [scheduleItems]);

  // Media Pool state (COMERCIALES, SPOTS, PAUTA LOCAL) with localStorage persistence
  const [mediaClips, setMediaClips] = useState<MediaClip[]>(() => {
    try {
      const saved = localStorage.getItem('galdr_tv_media_clips_v1');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return INITIAL_MEDIA_CLIPS;
  });
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [autoReturnToStudio, setAutoReturnToStudio] = useState(true);

  // Save commercial clips persistently whenever updated
  useEffect(() => {
    try {
      localStorage.setItem('galdr_tv_media_clips_v1', JSON.stringify(mediaClips));
    } catch (_) {}
  }, [mediaClips]);

  // Save lower third persistently
  useEffect(() => {
    try {
      localStorage.setItem('galdr_current_lower_third_v1', JSON.stringify(lowerThird));
    } catch (_) {}
  }, [lowerThird]);

  // Save ticker persistently
  useEffect(() => {
    try {
      localStorage.setItem('galdr_current_ticker_items_v1', JSON.stringify(tickerItems));
    } catch (_) {}
  }, [tickerItems]);

  // Audio Console state (Cam 1: PC, Cam 2: Móvil, External: Programación & Cine, Media: Comerciales / Ads, Master)
  const [audioChannels, setAudioChannels] = useState<AudioChannelState[]>([
    { id: 'cam1', label: 'CAM 1 // ESTUDIO PC', volume: 0.9, muted: false, solo: false },
    { id: 'cam2', label: 'CAM 2 // REPORTERO MÓVIL', volume: 0.9, muted: false, solo: false },
    { id: 'external', label: 'SEÑAL 3 // PROGRAMACIÓN & CINE', volume: 0.85, muted: false, solo: false },
    { id: 'media', label: 'SEÑAL 4 // COMERCIALES / SPOTS', volume: 0.9, muted: true, solo: false },
    { id: 'master', label: 'MASTER MIXER // SALA PGM', volume: 1.0, muted: false, solo: false },
  ]);

  // Audio Monitor selector (Preview vs Program vs Solo Source)
  const [audioMonitorSource, setAudioMonitorSource] = useState<'pgm' | 'pvw' | SourceId>('pvw');

  // Diagnostic panel & Modals state
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);

  // Global Audio Unlock state (browser autoplay compliance)
  const [isAudioUnmuted, setIsAudioUnmuted] = useState(false);

  // PC Camera & Mic Hardware State for Studio Cam Bar
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isGraphicsActive, setIsGraphicsActive] = useState(true);

  // Hls.js instance reference for cleanup
  const hlsExtRef = useRef<Hls | null>(null);
  const standbyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Handler to unpause/unlock HTML5 audio
  const handleToggleAudioUnmute = () => {
    const nextState = !isAudioUnmuted;
    setIsAudioUnmuted(nextState);

    sourcesMapRef.current.forEach((video) => {
      if (video) {
        if (nextState) {
          video.muted = false;
          video.volume = 1;
          video.play().catch(() => {});
        } else {
          video.muted = true;
        }
      }
    });
  };

  // Helper to generate animated broadcast standby feed for CAM 2
  const resetCam2ToStandby = () => {
    let canvas = standbyCanvasRef.current;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      standbyCanvasRef.current = canvas;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const drawStandby = () => {
      if (!ctx || !canvas) return;
      frame++;

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, '#040714');
      grad.addColorStop(1, '#09152b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Grid lines
      ctx.strokeStyle = '#0e294d';
      ctx.lineWidth = 1;
      for (let x = 0; x < 1280; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 720);
        ctx.stroke();
      }
      for (let y = 0; y < 720; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1280, y);
        ctx.stroke();
      }

      // Radar Circle
      const cx = 640;
      const cy = 340;
      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 140, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#0088ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();

      // Sweeping radar hand
      const angle = (frame * 0.04) % (Math.PI * 2);
      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * 140, cy + Math.sin(angle) * 140);
      ctx.stroke();

      // Center Icon/Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CAM 2 // REPORTERO MÓVIL', 640, 520);

      ctx.fillStyle = '#00ffcc';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('ESPERANDO CONEXIÓN WEBRTC (ESCANEA EL QR CON EL TELÉFONO)', 640, 560);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px monospace';
      ctx.fillText('NODO GALDR TV NORDIC // ENLACE MÓVIL EN ESPERA', 640, 600);

      // Pulse badge
      ctx.fillStyle = frame % 40 < 20 ? '#f59e0b' : '#b45309';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();

      // Request next frame only if standby is active
      if (!isPhoneConnected) {
        requestAnimationFrame(drawStandby);
      }
    };

    drawStandby();

    try {
      const stream = canvas.captureStream(15);
      const videoCam2 = sourcesMapRef.current.get('cam2');
      if (videoCam2) {
        videoCam2.srcObject = stream;
        videoCam2.play().catch(() => {});
      }
    } catch (e) {
      console.warn('Canvas captureStream not supported in this browser context:', e);
    }
  };

  // Helper to load HLS streams safely into the external video element
  const loadExternalStream = (channelId: string) => {
    const video = sourcesMapRef.current.get('external');
    if (!video) return;

    const matchedChannel = channelList.find((c) => c.id === channelId) || CURATED_CHANNELS[0];
    setCurrentChannel(matchedChannel);
    setExternalChannel(matchedChannel.id);

    const streamUrl = matchedChannel.streamUrl || matchedChannel.url || '';

    if (hlsExtRef.current) {
      hlsExtRef.current.destroy();
      hlsExtRef.current = null;
    }

    if (Hls.isSupported() && streamUrl.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch((e) => {
          console.warn('Autoplay prevented on external channel:', e);
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn('Network error loading HLS, recovering...', data);
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn('Media error in HLS, recovering...', data);
              hls.recoverMediaError();
              break;
            default:
              console.warn('Unrecoverable HLS error, switching to fallback:', data);
              hls.destroy();
              video.src = matchedChannel.fallbackUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
              video.play().catch(() => {});
              break;
          }
        }
      });

      hlsExtRef.current = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
      video.play().catch(() => {});
    } else {
      video.src = matchedChannel.fallbackUrl || streamUrl;
      video.play().catch(() => {});
    }
  };

  // Connect custom external URL from user input or IPTV browser
  const handleConnectCustomExternalUrl = (url: string, name?: string) => {
    const customId = `custom-${Date.now()}`;
    const newChan: Channel = {
      id: customId,
      name: name || `Stream Personalizado`,
      category: 'GLOBAL',
      streamUrl: url,
      fallbackUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      badge: 'IPTV',
      country: '🌐',
      description: 'Canal en vivo sintonizado manualmente',
    };

    setChannelList((prev) => [newChan, ...prev]);
    setCurrentChannel(newChan);
    setExternalChannel(newChan.id);
    loadExternalStream(newChan.id);
  };

  // Add custom channel from ChannelSelector modal
  const handleAddCustomChannel = (newChan: Channel) => {
    setChannelList((prev) => [newChan, ...prev]);
    setCurrentChannel(newChan);
    setExternalChannel(newChan.id);
    loadExternalStream(newChan.id);
  };

  // Remove channel
  const handleRemoveCustomChannel = (id: string) => {
    setChannelList((prev) => prev.filter((c) => c.id !== id));
  };

  // Select channel from list
  const handleSelectChannel = (channel: Channel) => {
    setCurrentChannel(channel);
    setExternalChannel(channel.id);
    loadExternalStream(channel.id);
  };

  // Refresh all signals (Webcam, external streams)
  const handleRefreshAllSignals = () => {
    const videoCam1 = sourcesMapRef.current.get('cam1');
    if (videoCam1) {
      navigator.mediaDevices
        ?.getUserMedia({ video: true, audio: true })
        .then((stream) => {
          videoCam1.srcObject = stream;
          videoCam1.play().catch(() => {});
          setIsCameraActive(true);
          setIsMicActive(true);
        })
        .catch(() => {
          videoCam1.src = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
          videoCam1.loop = true;
          videoCam1.play().catch(() => {});
        });
    }
    loadExternalStream(externalChannel);
  };

  // Attach local PC camera/mic to Cam 1
  const handleAttachStreamToCam1 = (stream: MediaStream | null) => {
    const videoCam1 = sourcesMapRef.current.get('cam1');
    if (!videoCam1) return;

    if (stream) {
      videoCam1.srcObject = stream;
      videoCam1.muted = !isAudioUnmuted;
      videoCam1.play().catch(() => {});
      setIsCameraActive(stream.getVideoTracks().some((t) => t.enabled));
      setIsMicActive(stream.getAudioTracks().some((t) => t.enabled));
    } else {
      videoCam1.srcObject = null;
      videoCam1.src = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
      videoCam1.loop = true;
      videoCam1.play().catch(() => {});
      setIsCameraActive(false);
      setIsMicActive(false);
    }
  };

  // Setup Video Elements on Startup
  useEffect(() => {
    if (isReporterMode) return;

    // 1. Setup Cam 1 (Webcam or Studio Local)
    const videoCam1 = document.createElement('video');
    videoCam1.autoplay = true;
    videoCam1.muted = true;
    videoCam1.playsInline = true;

    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        videoCam1.srcObject = stream;
        videoCam1.play().catch(() => {});
        setIsCameraActive(true);
        setIsMicActive(true);
      })
      .catch((err) => {
        console.warn('Cámara/Micrófono de PC no detectados en inicio:', err);
        videoCam1.src = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
        videoCam1.loop = true;
        videoCam1.play().catch(() => {});
      });

    sourcesMapRef.current.set('cam1', videoCam1);

    // 2. Setup Cam 2 (Mobile Reporter / Street WebRTC Node)
    const videoCam2 = document.createElement('video');
    videoCam2.autoplay = true;
    videoCam2.muted = true;
    videoCam2.playsInline = true;
    sourcesMapRef.current.set('cam2', videoCam2);
    resetCam2ToStandby();

    // 3. Setup SEÑAL 3 Video (PROGRAMACIÓN, CINE, SERIES, NOVELAS, DOCUMENTALES)
    const videoExt = document.createElement('video');
    videoExt.autoplay = true;
    videoExt.muted = !isAudioUnmuted;
    videoExt.playsInline = true;
    const initialProgUrl = scheduleItems[0]?.mediaUrl || scheduleItems[0]?.items?.[0]?.mediaUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    videoExt.src = initialProgUrl;
    videoExt.onended = () => {
      if (playoutMode === 'loop' || (playoutMode as string) === 'autopilot') {
        handlePlayNextInSequence(scheduleItems[0]?.id || '');
      }
    };
    videoExt.play().catch(() => {});
    sourcesMapRef.current.set('external', videoExt);

    // 4. Setup SEÑAL 4 Video (COMERCIALES, SPOTS 15-30s, ANUNCIOS LOCALES, PAUTA)
    const videoMedia = document.createElement('video');
    videoMedia.autoplay = true;
    videoMedia.muted = true;
    videoMedia.loop = false;
    videoMedia.playsInline = true;
    videoMedia.src = INITIAL_MEDIA_CLIPS[0].url;
    videoMedia.onended = () => {
      if (autoReturnToStudio) {
        // Return smoothly to programming on SEÑAL 3 if program is active, otherwise study CAM 1
        setPgmSourceId(currentlyPlayingItemId ? 'external' : 'cam1');
        const progVid = sourcesMapRef.current.get('external');
        if (progVid) progVid.muted = !isAudioUnmuted;
      }
    };
    sourcesMapRef.current.set('media', videoMedia);

    return () => {
      if (hlsExtRef.current) {
        hlsExtRef.current.destroy();
        hlsExtRef.current = null;
      }
      sourcesMapRef.current.forEach((v) => {
        if (v) {
          v.pause();
          v.src = '';
          v.srcObject = null;
        }
      });
    };
  }, [isReporterMode]);

  // Helper to send complete master state to connected phone
  const sendMasterSyncState = (conn?: DataConnection | null) => {
    const targetConn = conn || activeDataConnRef.current;
    if (targetConn && targetConn.open) {
      const isPgm = pgmSourceId === 'cam2' || (layoutMode !== 'full' && pipSourceId === 'cam2');
      const isPvw = pvwSourceId === 'cam2';
      const extVideo = sourcesMapRef.current.get('external');
      const mediaVideo = sourcesMapRef.current.get('media');

      targetConn.send({
        type: 'MASTER_STATE_SYNC',
        pgmSourceId,
        pvwSourceId,
        pipSourceId,
        layoutMode,
        tallyState: isPgm ? 'pgm' : isPvw ? 'pvw' : 'standby',
        lowerThird,
        tickerText: fullTickerText,
        currentlyPlayingItemId,
        currentlyPlayingClipId,
        activeClipId,
        programUrl: extVideo?.src || '',
        commercialUrl: mediaVideo?.src || '',
        isPhoneConnected: true,
      });
    }
  };

  // Master WebRTC Studio Node for Mobile Reporter Connection
  useEffect(() => {
    if (isReporterMode) return;

    let isSubscribed = true;
    let peerInstance: Peer | null = null;
    let heartbeatInterval: any = null;
    let retryTimeout: any = null;

    const registerWithServer = async (masterId: string) => {
      try {
        await fetch('/api/webrtc/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId, masterPeerId: masterId }),
        });
      } catch (_) {}
    };

    const initMasterPeer = () => {
      if (!isSubscribed) return;

      const masterPeerId = `omega-master-${roomId}`;
      try {
        peerInstance = new Peer(masterPeerId, {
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

        peerInstance.on('open', (id) => {
          if (!isSubscribed) return;
          console.log('[Master Studio] WebRTC Master Node listo con ID:', id);
          registerWithServer(id);
        });

        peerInstance.on('call', (incomingCall) => {
          if (!isSubscribed) return;
          console.log('[Master Studio] Llamada entrante de celular reportero:', incomingCall);
          activeCallRef.current = incomingCall;

          // Provide return video/audio stream from Master PC (IFB)
          const videoCam1 = sourcesMapRef.current.get('cam1');
          let returnStream: MediaStream | undefined = undefined;

          if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
            returnStream = videoCam1.srcObject;
          }

          incomingCall.answer(returnStream);

          incomingCall.on('stream', (remoteStream) => {
            if (!isSubscribed) return;
            console.log('[Master Studio] Stream WebRTC en vivo recibido del celular:', remoteStream);
            const videoCam2 = sourcesMapRef.current.get('cam2');
            if (videoCam2) {
              videoCam2.srcObject = remoteStream;
              videoCam2.muted = true; // prevent autoplay blocking on browsers
              videoCam2.setAttribute('playsinline', 'true');
              videoCam2.setAttribute('autoplay', 'true');
              videoCam2.play().catch((e) => console.warn('Error al reproducir CAM 2:', e));
            }

            setIsPhoneConnected(true);
            const metaName = (incomingCall.metadata && incomingCall.metadata.name) || 'REPORTERO MÓVIL (NORDIC)';
            const metaLoc = (incomingCall.metadata && incomingCall.metadata.location) || 'NORDIC MCR · EXTERIORES';
            setMobileReporterName(metaName);
            setMobileReporterLocation(metaLoc);

            // Update lower third if CAM 2 is currently active
            setLowerThird((prev) => ({
              ...prev,
              title: metaName.toUpperCase(),
              subtitle: 'REPORTERO DE EXTERIORES EN VIVO // ENLACE MÓVIL',
              location: metaLoc.toUpperCase(),
            }));

            // Unmute Cam 2 on the mixer
            setAudioChannels((prev) =>
              prev.map((c) => (c.id === 'cam2' ? { ...c, muted: false, volume: 1 } : c))
            );
          });

          incomingCall.on('close', () => {
            if (!isSubscribed) return;
            console.log('[Master Studio] Celular reportero desconectado');
            setIsPhoneConnected(false);
            resetCam2ToStandby();
          });

          incomingCall.on('error', (err) => {
            console.warn('[Master Studio] Error en stream de celular:', err);
            if (!isSubscribed) return;
            setIsPhoneConnected(false);
            resetCam2ToStandby();
          });
        });

        peerInstance.on('connection', (conn) => {
          if (!isSubscribed) return;
          console.log('[Master Studio] Canal de datos bidireccional abierto con el teléfono');
          activeDataConnRef.current = conn;
          setIsPhoneConnected(true);

          conn.on('open', () => {
            sendMasterSyncState(conn);
          });

          conn.on('data', (data: any) => {
            if (!isSubscribed) return;
            if (!data || typeof data !== 'object') return;

            if (data.type === 'IDENTITY_UPDATE') {
              if (data.name) setMobileReporterName(data.name);
              if (data.location) setMobileReporterLocation(data.location);
            } else if (data.type === 'SWITCH_PGM') {
              if (data.sourceId) {
                setPgmSourceId(data.sourceId);
                if (data.sourceId === 'external') {
                  const extVid = sourcesMapRef.current.get('external');
                  if (extVid) {
                    extVid.muted = !isAudioUnmuted;
                    extVid.play().catch(() => {});
                  }
                }
              }
            } else if (data.type === 'SWITCH_PVW') {
              if (data.sourceId) setPvwSourceId(data.sourceId);
            } else if (data.type === 'TRIGGER_SPOT') {
              const spot = mediaClips.find((c) => c.id === data.clipId) || mediaClips[0] || INITIAL_MEDIA_CLIPS[0];
              if (spot) handlePlayClipOnAir(spot);
            } else if (data.type === 'PLAY_PROGRAM') {
              const item = scheduleItems.find((i) => i.id === data.itemId) || scheduleItems[0];
              if (item) handleDirectPlayScheduleItem(item);
            } else if (data.type === 'SET_LOWER_THIRD') {
              if (data.lowerThird) setLowerThird(data.lowerThird);
            } else if (data.type === 'TOGGLE_LOWER_THIRD') {
              setLowerThird((prev) => ({ ...prev, enabled: !prev.enabled }));
            } else if (data.type === 'REQUEST_STATE_SYNC') {
              sendMasterSyncState(conn);
            }
          });
        });

        peerInstance.on('error', (err: any) => {
          if (!isSubscribed) return;
          if (err?.type === 'unavailable-id') {
            console.warn('[Master Studio] ID ocupado en PeerJS.');
            return;
          }
          console.warn('[Master Studio] Error en PeerJS Master:', err?.message || err);
        });

        masterPeerRef.current = peerInstance;
      } catch (e) {
        console.error('[Master Studio] Error al inicializar Peer:', e);
      }
    };

    initMasterPeer();

    // Heartbeat to server
    heartbeatInterval = setInterval(async () => {
      if (!isSubscribed) return;
      registerWithServer(`omega-master-${roomId}`);
      try {
        const res = await fetch(`/api/webrtc/room/${encodeURIComponent(roomId)}`);
        const roomData = await res.json();
        if (roomData && roomData.reporterOnline && !isPhoneConnected) {
          setIsPhoneConnected(true);
          if (roomData.reporterName) setMobileReporterName(roomData.reporterName);
        }
      } catch (_) {}
    }, 6000);

    return () => {
      isSubscribed = false;
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (retryTimeout) clearTimeout(retryTimeout);
      if (activeCallRef.current) {
        try {
          activeCallRef.current.close();
        } catch (_) {}
      }
      if (peerInstance) {
        try {
          peerInstance.destroy();
        } catch (_) {}
      }
    };
  }, [isReporterMode, roomId, isAudioUnmuted, mediaClips, scheduleItems, isPhoneConnected]);

  // Ticker text concatenation
  const fullTickerText = tickerItems
    .filter((t) => t.active)
    .map((t) => `[${t.category}] ${t.text}`)
    .join('  ///  ');

  // Broadcast Tally and Master State to connected mobile phone and BroadcastChannel
  useEffect(() => {
    sendMasterSyncState();
  }, [pgmSourceId, pvwSourceId, pipSourceId, layoutMode, lowerThird, fullTickerText, currentlyPlayingItemId, activeClipId]);

  // Continuous Ticker text scrolling tick
  useEffect(() => {
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev > 2800 ? -200 : prev + 1.8));
    }, 30);
    return () => clearInterval(interval);
  }, []);

  // Switcher Cut / Take Execution
  const handleExecuteCut = () => {
    const prevPgm = pgmSourceId;
    setPgmSourceId(pvwSourceId);
    setPvwSourceId(prevPgm);
  };

  // Connect Procedural 3D Cinema Studio WebGL + WebAudio stream directly into MCR PVW/PGM
  const handleConnectStudioToMcr = (
    stream: MediaStream,
    targetBus: 'pvw' | 'pgm',
    sourceId: SourceId = 'external',
    ltPatch?: Partial<LowerThirdConfig>
  ) => {
    if (sourceId === 'external' && hlsExtRef.current) {
      hlsExtRef.current.destroy();
      hlsExtRef.current = null;
    }

    const targetVideo = sourcesMapRef.current.get(sourceId);
    if (targetVideo) {
      targetVideo.pause();
      targetVideo.removeAttribute('src');
      targetVideo.srcObject = stream;
      targetVideo.muted = !isAudioUnmuted;
      targetVideo.play().catch(() => {});
    }

    if (targetBus === 'pgm') {
      setPgmSourceId(sourceId);
      setLayoutMode('full');
      setAudioChannels((prev) =>
        prev.map((c) => (c.id === sourceId ? { ...c, muted: false, volume: 0.95 } : c))
      );
    } else {
      setPvwSourceId(sourceId);
    }

    if (ltPatch) {
      setLowerThird((prev) => ({
        ...prev,
        ...ltPatch,
        enabled: ltPatch.enabled ?? true,
      }));
    }
  };

  // Sync MCR Lower Third dynamically when the 10D procedural broadcast advances scenes
  const handleSyncStudioLowerThird = (ltPatch: Partial<LowerThirdConfig>) => {
    if (pgmSourceId !== 'external' && pvwSourceId !== 'external') return;
    setLowerThird((prev) => ({
      ...prev,
      ...ltPatch,
      enabled: ltPatch.enabled ?? true,
    }));
  };

  // Play clip on air from COMERCIALES (SEÑAL 4) with clean audio and countdown
  const handlePlayClipOnAir = (clip: MediaClip) => {
    setActiveClipId(clip.id);
    const mediaVideo = sourcesMapRef.current.get('media');
    if (mediaVideo) {
      mediaVideo.src = clip.url;
      mediaVideo.currentTime = 0;
      mediaVideo.muted = false;
      mediaVideo.volume = 1;
      mediaVideo.onended = () => {
        setActiveClipId(null);
        if (autoReturnToStudio) {
          // If a program was playing on SEÑAL 3, return to it seamlessly!
          setPgmSourceId(currentlyPlayingItemId ? 'external' : 'cam1');
          const extVideo = sourcesMapRef.current.get('external');
          if (extVideo) {
            extVideo.muted = !isAudioUnmuted;
            extVideo.play().catch(() => {});
          }
        }
      };
      mediaVideo.play().catch(() => {});
    }

    // Lower volume or mute background programming video during commercial break
    const extVideo = sourcesMapRef.current.get('external');
    if (extVideo) {
      extVideo.muted = true;
    }

    setPgmSourceId('media');
    setLayoutMode('full');

    // AFV Audio Follows Video: Unmute Media (SEÑAL 4), Mute others
    setAudioChannels((prev) =>
      prev.map((c) => {
        if (c.id === 'media') return { ...c, muted: false, volume: 1 };
        return { ...c, muted: true };
      })
    );

    setLowerThird({
      enabled: true,
      title: clip.title,
      subtitle: clip.sponsor ? `PAUTA COMERCIAL // ${clip.sponsor}` : `ESPACIO PUBLICITARIO // ${clip.category}`,
      location: 'GALDR TV NORDIC — EN VIVO',
      theme: 'gold',
      maskHeight: 'tall_broadcast',
    });
  };

  // Direct Playout of Scheduled Program from PROGRAMACIÓN & CINE (SEÑAL 3)
  const handleDirectPlayScheduleItem = (item: ScheduleItem, specificClip?: ScheduleClipItem) => {
    const progVideo = sourcesMapRef.current.get('external');
    const targetClip = specificClip || item.items?.[0];
    const targetUrl = targetClip?.mediaUrl || item.mediaUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    const targetTitle = targetClip?.title || item.title;
    const targetSponsor = targetClip?.sponsor || item.sponsor || 'GALDR TV Nordic';

    setCurrentlyPlayingItemId(item.id);
    if (targetClip) {
      setCurrentlyPlayingClipId(targetClip.id);
    }

    try {
      localStorage.setItem('galdr_tv_active_prog_url', targetUrl);
    } catch (_) {}

    if (progVideo) {
      progVideo.src = targetUrl;
      progVideo.currentTime = 0;
      progVideo.muted = false;
      progVideo.volume = 1;
      
      // Auto-chaining event on SEÑAL 3: plays next clip in block or next movie seamlessly
      progVideo.onended = () => {
        if (playoutMode === 'loop' || (playoutMode as string) === 'autopilot') {
          handlePlayNextInSequence(item.id, targetClip?.id);
        } else if (autoReturnToStudio) {
          setPgmSourceId('cam1');
        }
      };
      progVideo.play().catch(() => {});
    }

    // Silence commercial video
    const mediaVideo = sourcesMapRef.current.get('media');
    if (mediaVideo) {
      mediaVideo.muted = true;
    }

    setPgmSourceId('external');
    setLayoutMode('full');

    // AFV Audio Follows Video: Unmute External (SEÑAL 3 - Programación), Mute other channels
    setAudioChannels((prev) =>
      prev.map((c) => {
        if (c.id === 'external') return { ...c, muted: false, volume: 0.9 };
        return { ...c, muted: true };
      })
    );

    setLowerThird({
      enabled: true,
      title: targetTitle,
      subtitle: targetSponsor ? `AUSPICIA: ${targetSponsor} // EN VIVO` : (item.description || 'PROGRAMACIÓN CONTINUA 24/7'),
      location: 'GALDR TV NORDIC — EN VIVO',
      theme: 'gold',
      maskHeight: 'tall_broadcast',
    });
  };

  // Play next clip in current block, or move to next block (or loop around) on SEÑAL 3
  const handlePlayNextInSequence = (currentItemId: string, currentClipId?: string) => {
    const currentItemIndex = scheduleItems.findIndex((i) => i.id === currentItemId);
    if (currentItemIndex === -1 && scheduleItems.length > 0) {
      handleDirectPlayScheduleItem(scheduleItems[0]);
      return;
    }

    const currentItem = scheduleItems[currentItemIndex];
    if (currentItem && currentItem.items && currentItem.items.length > 0) {
      const currentClipIndex = currentItem.items.findIndex((c) => c.id === currentClipId);
      if (currentClipIndex !== -1 && currentClipIndex + 1 < currentItem.items.length) {
        // Play next clip in same block!
        const nextClip = currentItem.items[currentClipIndex + 1];
        handleDirectPlayScheduleItem(currentItem, nextClip);
        return;
      }
    }

    // Move to next block in list (or loop around to first block)
    const nextBlockIndex = (currentItemIndex + 1) % scheduleItems.length;
    const nextBlock = scheduleItems[nextBlockIndex];
    if (nextBlock) {
      handleDirectPlayScheduleItem(nextBlock);
    }
  };

  // Update schedule item (e.g. video attached from PC or clip added)
  const handleUpdateScheduleItem = (updatedItem: ScheduleItem) => {
    setScheduleItems((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
  };

  // Apply auto-generated schedule from El Arquitecto
  const handleApplyGeneratedSchedule = (newItems: ScheduleItem[], replaceAllDays: boolean = false) => {
    if (replaceAllDays) {
      const full15Days: ScheduleItem[] = [];
      for (let day = 0; day < 15; day++) {
        const d = new Date();
        d.setDate(d.getDate() + day);
        const dateStr = d.toISOString().split('T')[0];
        newItems.forEach((it, idx) => {
          full15Days.push({
            ...it,
            id: `arch-d${day}-${idx}-${Date.now()}`,
            dayOffset: day,
            dateStr,
          });
        });
      }
      setScheduleItems(full15Days);
    } else {
      setScheduleItems((prev) => [
        ...prev.filter((it) => (it.dayOffset ?? 0) !== 0),
        ...newItems.map((it) => ({ ...it, dayOffset: 0 })),
      ]);
    }
  };

  // Automated Playout Engine (Triggers scheduled program on-air when system clock hits scheduled time)
  useEffect(() => {
    if ((playoutMode as string) !== 'autopilot') return;

    const timer = setInterval(() => {
      const d = new Date();
      const currentHHMM = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

      // Today's schedule items (dayOffset === 0)
      const match = scheduleItems.find(
        (item) => item.dayOffset === 0 && item.time === currentHHMM && item.id !== lastTriggeredItemId
      );

      if (match) {
        setLastTriggeredItemId(match.id);
        handleDirectPlayScheduleItem(match);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [playoutMode, scheduleItems, lastTriggeredItemId]);

  // Audio Console Handlers
  const handleVolumeChange = (id: SourceId | 'master', vol: number) => {
    setAudioChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, volume: vol } : c))
    );
  };

  const handleToggleMute = (id: SourceId | 'master') => {
    setAudioChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, muted: !c.muted } : c))
    );
  };

  const handleToggleSolo = (id: SourceId) => {
    setAudioChannels((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, solo: !c.solo }
          : { ...c, solo: false }
      )
    );
  };

  const [showBugLogo, setShowBugLogo] = useState<boolean>(true);

  // Synchronize MCR states with Popout OBS Window via BroadcastChannel
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('omega_mcr_sync_channel');
      const mediaVideo = sourcesMapRef.current.get('media');
      const currentMediaUrl = mediaVideo?.src || '';

      const sendSync = () => {
        bc?.postMessage({
          type: 'SYNC_STATE',
          pgmSourceId,
          pvwSourceId,
          pipSourceId,
          layoutMode,
          lowerThird,
          tickerText: fullTickerText,
          showBugLogo,
          currentChannel,
          mediaUrl: currentMediaUrl,
        });
      };

      bc.onmessage = (e) => {
        if (e.data && e.data.type === 'REQUEST_INITIAL_STATE') {
          sendSync();
        }
      };

      sendSync();
    } catch (_) {}

    return () => {
      if (bc) bc.close();
    };
  }, [pgmSourceId, pvwSourceId, pipSourceId, layoutMode, lowerThird, fullTickerText, showBugLogo, currentChannel]);

  // If in reporter mode (opened from QR or URL parameter on phone)
  if (isReporterMode) {
    return (
      <MobileReporterView
        roomId={roomId}
        onSwitchToStudio={() => {
          setIsReporterMode(false);
          const u = new URL(window.location.href);
          u.searchParams.delete('mode');
          window.history.pushState({}, '', u.toString());
        }}
      />
    );
  }

  // If in clean broadcast output mode (for OBS window grab)
  if (isBroadcastPopout) {
    return <CleanBroadcastPopoutView />;
  }

  // If in OBS Living Overlay mode
  if (isObsOverlay) {
    return <ObsLivingOverlay />;
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans flex flex-col pb-12 selection:bg-red-600 selection:text-white relative z-0">
      <div className="absolute inset-0 z-[-1]">
        <GaldrTvPC />
      </div>
      {/* Top Header Status Bar */}
      <StatusBar
        nodeName="NORDIC MCR · SEÑAL PROCEDURAL P₃₃ // PAUTA ABIERTA"
        isLive={true}
        isAudioUnmuted={isAudioUnmuted}
        onToggleAudioUnmute={handleToggleAudioUnmute}
        isCameraActive={isCameraActive}
        onToggleCamera={() => {
          const videoCam1 = sourcesMapRef.current.get('cam1');
          if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
            const tracks = videoCam1.srcObject.getVideoTracks();
            tracks.forEach((t) => (t.enabled = !t.enabled));
            setIsCameraActive(tracks.some((t) => t.enabled));
          }
        }}
        isMicActive={isMicActive}
        onToggleMic={() => {
          const videoCam1 = sourcesMapRef.current.get('cam1');
          if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
            const tracks = videoCam1.srcObject.getAudioTracks();
            tracks.forEach((t) => (t.enabled = !t.enabled));
            setIsMicActive(tracks.some((t) => t.enabled));
          }
        }}
        isPhoneConnected={isPhoneConnected}
        onOpenMobileModal={() => setIsMobileModalOpen(true)}
        onSwitchToReporter={() => setIsReporterMode(true)}
      />

      <main className="flex-1 max-w-[1720px] w-full mx-auto px-2 sm:px-4 py-2">
        {/* Global Audio Helper Banner if Muted */}
        {!isAudioUnmuted && (
          <div className="bg-red-950/80 border-2 border-red-500 text-white p-2.5 rounded-lg my-2 flex items-center justify-between font-mono text-xs shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse">
            <div className="flex items-center gap-2 text-left">
              <span className="text-xl">🔇</span>
              <div>
                <strong className="text-red-300 uppercase">Audio silenciado por políticas del navegador:</strong>
                <p className="text-[11px] text-gray-300">Haz clic en el botón verde para escuchar la previa y la emisión en vivo con sonido real.</p>
              </div>
            </div>
            <button
              onClick={handleToggleAudioUnmute}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-black px-4 py-1.5 rounded text-xs shadow-lg uppercase"
            >
              🔊 ACTIVAR SONIDO AHORA
            </button>
          </div>
        )}

        {/* CRISTABEL AUDIO ORB (6D PHYSICAL GLASSMORPHISM & REAL-TIME CAUCHY PARTICLES) */}
        <CristabelAudioOrb isAudioActive={isAudioUnmuted} />

        {/* 50% / 50% SPLIT LAYOUT: LEFT SIDE (ALL INSTRUCTIONS, CONTROLS & MODULES) + RIGHT SIDE (PERSISTENT STICKY COMPACT DOCK) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start my-2">
          
          {/* ========================================================================= */}
          {/* LADO IZQUIERDO (50% / 6 COLS): MATRIZ Y PANELES OPERATIVOS                */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 flex flex-col gap-3 text-center">
            
            {/* 0. ESTUDIO CINEMATOGRÁFICO PROCEDURAL 3D (THREE.JS + PIEL SSS + BIOPÍXELES + FSK) */}
            <ProceduralCinemaStudioPanel
              onConnectStudioToMcr={handleConnectStudioToMcr}
              onSyncStudioLowerThird={handleSyncStudioLowerThird}
              isBroadcastAudioUnlocked={isAudioUnmuted}
            />

            {/* 1. MASTER MULTIVIEWER (MATRIZ DE FUENTES CAM 1, CAM 2, SEÑAL 3, MEDIA 4) */}
            <Multiviewer
              pgmSourceId={pgmSourceId}
              pvwSourceId={pvwSourceId}
              layoutMode={layoutMode}
              pipSourceId={pipSourceId}
              sourcesMap={sourcesMapRef.current}
              lowerThird={lowerThird}
              tickerText={fullTickerText}
              tickerOffset={tickerOffset}
              showBugLogo={isGraphicsActive}
              selectedExternalChannel={externalChannel}
              currentChannelName={currentChannel.name}
              onChangeExternalChannel={loadExternalStream}
              onConnectCustomExternalUrl={handleConnectCustomExternalUrl}
              onSelectPvw={setPvwSourceId}
              onSelectPgm={setPgmSourceId}
              onOpenMobileModal={() => setIsMobileModalOpen(true)}
              isPhoneConnected={isPhoneConnected}
              reporterName={mobileReporterName}
            />

            {/* 1.2 T-BAR SWITCHER & TRANSITION CONTROLS */}
            <TBarSwitcher
              pgmSourceId={pgmSourceId}
              pvwSourceId={pvwSourceId}
              layoutMode={layoutMode}
              pipSourceId={pipSourceId}
              isPhoneConnected={isPhoneConnected}
              reporterName={mobileReporterName}
              onOpenMobileModal={() => setIsMobileModalOpen(true)}
              onSelectPvw={setPvwSourceId}
              onSelectPgm={setPgmSourceId}
              onSelectPip={setPipSourceId}
              onSetLayoutMode={setLayoutMode}
              onExecuteCut={handleExecuteCut}
              onExecuteAuto={handleExecuteCut}
              onTriggerCommercialBreak={() => {
                const clip = mediaClips[0] || INITIAL_MEDIA_CLIPS[0];
                if (clip) handlePlayClipOnAir(clip);
              }}
            />

            {/* OPERATIONAL CONTROL BAR */}
            <MasterControlBar
              isPhoneConnected={isPhoneConnected}
              onOpenMobileModal={() => setIsMobileModalOpen(true)}
              isDiagnosticOpen={isDiagnosticOpen}
              onToggleDiagnostic={() => setIsDiagnosticOpen(!isDiagnosticOpen)}
              onOpenProgramModal={() => setIsProgramModalOpen(true)}
              isAudioUnmuted={isAudioUnmuted}
              onToggleAudioUnmute={handleToggleAudioUnmute}
              isCameraActive={isCameraActive}
              onToggleCamera={() => {
                const videoCam1 = sourcesMapRef.current.get('cam1');
                if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
                  const tracks = videoCam1.srcObject.getVideoTracks();
                  tracks.forEach((t) => (t.enabled = !t.enabled));
                  setIsCameraActive(tracks.some((t) => t.enabled));
                }
              }}
              isMicActive={isMicActive}
              onToggleMic={() => {
                const videoCam1 = sourcesMapRef.current.get('cam1');
                if (videoCam1 && videoCam1.srcObject instanceof MediaStream) {
                  const tracks = videoCam1.srcObject.getAudioTracks();
                  tracks.forEach((t) => (t.enabled = !t.enabled));
                  setIsMicActive(tracks.some((t) => t.enabled));
                }
              }}
              onRefreshSignals={handleRefreshAllSignals}
              onSwitchToReporter={() => setIsReporterMode(true)}
              isGraphicsActive={isGraphicsActive}
              onToggleGraphics={() => setIsGraphicsActive(!isGraphicsActive)}
            />

            {/* 1.5 LIVE REALITY SHOPPING & BOUTIQUE SHOWROOM */}
            <LiveRealityShoppingBar
              lowerThird={lowerThird}
              onPutProductOnAir={(title, subtitle, location, extra) => {
                setLowerThird({
                  enabled: true,
                  title,
                  subtitle,
                  location,
                  theme: 'gold',
                  maskHeight: 'tall_broadcast',
                  imageUrl: extra?.imageUrl,
                  priceTag: extra?.priceTag,
                  whatsapp: extra?.whatsapp,
                  catalogUrl: extra?.catalogUrl,
                  productBadge: extra?.productBadge,
                });
              }}
              onSetSoldOutOnAir={(productName) => {
                setLowerThird({
                  enabled: true,
                  title: `🔴 ¡VENDIDO / APARTADO! — ${productName}`,
                  subtitle: 'GRACIAS POR SU PREFERENCIA // SIGUIENTE PIEZA EN PANTALLA',
                  location: 'GALDR TV NORDIC — EN VIVO',
                  theme: 'gold',
                  maskHeight: 'tall_broadcast',
                  productBadge: 'VENDIDO',
                });
              }}
              onSendCustomLiveMessage={(msg) => {
                setLowerThird({
                  enabled: true,
                  title: msg,
                  subtitle: 'INTERACCIÓN EN VIVO GALDR TV NORDIC (PAUTA Y AUDIENCIA)',
                  location: 'GALDR TV NORDIC — EN VIVO',
                  theme: 'gold',
                  maskHeight: 'tall_broadcast',
                });
              }}
            />

            {/* Diagnostic Telemetry Panel (Collapsible) */}
            {isDiagnosticOpen && (
              <div className="my-2">
                <DiagnosticPanel
                  stats={{
                    resolution: '1920x1080 Full HD',
                    bitrate: 4500,
                    bufferLength: 4,
                    fps: 60,
                    audioLevels: [45, 60, 75, 50, 90, 65, 80, 40],
                    status: 'Transmitiendo 1080p60',
                  }}
                  currentChannel={currentChannel}
                />
              </div>
            )}

            {/* 3. CONSOLA DE NARRACIÓN EN VIVO // CÁMARA Y MICRÓFONO DE PC */}
            <StudioCamNarrationBar
              onAttachStreamToCam1={handleAttachStreamToCam1}
              pvwSourceId={pvwSourceId}
              pgmSourceId={pgmSourceId}
              pipSourceId={pipSourceId}
              layoutMode={layoutMode}
              onSelectPvw={setPvwSourceId}
              onSelectPgm={setPgmSourceId}
              onSelectPip={setPipSourceId}
              onSetLayout={setLayoutMode}
            />

            {/* 4. EL TELAR CRISTABEL // CUADRO DE MANDO UNIFICADO DE AGENTES & INGESTA RÁPIDA */}
            <OmegaUnifiedAgentPanel
              onSwitchPgmSource={(src) => setPgmSourceId(src)}
              onTriggerCommercialBreak={(dur) => {
                const clip = mediaClips[0] || INITIAL_MEDIA_CLIPS[0];
                if (clip) handlePlayClipOnAir(clip);
              }}
              onApplyGeneratedSchedule={handleApplyGeneratedSchedule}
              onUpdateLowerThird={setLowerThird}
              activePgmSource={pgmSourceId}
              currentScheduleItems={scheduleItems}
              isPhoneConnected={isPhoneConnected}
            />

            {/* 5. MÓDULO ÚNICO: PARRILLA & VIDEOTECA MAESTRA CON GESTIÓN LIBRE DÍA A DÍA */}
            <UnifiedBroadcastScheduleManager
              onScheduleUpdated={(items) => setScheduleItems(items)}
              onPlayDirectVideo={(url, title, sponsor, category) => {
                const extVideo = sourcesMapRef.current.get('external');
                if (extVideo) {
                  extVideo.src = url;
                  extVideo.currentTime = 0;
                  extVideo.muted = !isAudioUnmuted;
                  extVideo.play().catch(() => {});
                }
                setPgmSourceId('external');
                setLayoutMode('full');
                setLowerThird({
                  enabled: true,
                  title: title,
                  subtitle: sponsor ? `AUSPICIA: ${sponsor}` : (category ? `GÉNERO: ${category}` : 'GALDR TV NORDIC — EN VIVO'),
                  location: 'NORDIC MCR · EN VIVO',
                  theme: 'gold',
                  maskHeight: 'tall_broadcast',
                });
              }}
              currentlyPlayingVideoId={currentlyPlayingItemId}
              playoutMode={playoutMode}
              onTogglePlayoutMode={() =>
                setPlayoutMode((prev) => (prev === 'loop' ? 'manual' : 'loop'))
              }
            />

            {/* 6. PRECISION AUDIO CONSOLE */}
            <AudioConsole
              channels={audioChannels}
              audioMonitorSource={audioMonitorSource}
              onChangeMonitorSource={setAudioMonitorSource}
              onVolumeChange={handleVolumeChange}
              onToggleMute={handleToggleMute}
              onToggleSolo={handleToggleSolo}
            />

            {/* 7. CHARACTER GENERATOR & TICKER EDITOR */}
            <CharacterGenerator
              lowerThird={lowerThird}
              tickerItems={tickerItems}
              onUpdateLowerThird={setLowerThird}
              onAddTickerItem={(item) => setTickerItems([...tickerItems, item])}
              onToggleTickerItem={(id) =>
                setTickerItems(
                  tickerItems.map((t) => (t.id === id ? { ...t, active: !t.active } : t))
                )
              }
              onRemoveTickerItem={(id) =>
                setTickerItems(tickerItems.filter((t) => t.id !== id))
              }
              onSetAllTickerItems={setTickerItems}
            />

            {/* 8. MEDIA POOL & COMMERCIAL SPOTS MANAGER */}
            <MediaPoolManager
              clips={mediaClips}
              activeClipId={activeClipId}
              autoReturnToStudio={autoReturnToStudio}
              onToggleAutoReturn={() => setAutoReturnToStudio(!autoReturnToStudio)}
              onAddClip={(clip) => setMediaClips([...mediaClips, clip])}
              onRemoveClip={(id) => setMediaClips(mediaClips.filter((c) => c.id !== id))}
              onPlayClipOnAir={handlePlayClipOnAir}
            />
          </div>

          {/* ========================================================================= */}
          {/* LADO DERECHO (50% / 6 COLS): PANTALLAS FLOTANTES COMPACTAS STICKY         */}
          {/* QUE BAJAN Y ACOMPAÑAN TODO EL SCROLL                                      */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 sticky top-2 self-start flex flex-col gap-2 z-30">
            <FloatingMcrDock
              pgmSourceId={pgmSourceId}
              pvwSourceId={pvwSourceId}
              layoutMode={layoutMode}
              pipSourceId={pipSourceId}
              sourcesMap={sourcesMapRef.current}
              lowerThird={lowerThird}
              tickerText={fullTickerText}
              tickerOffset={tickerOffset}
              showBugLogo={isGraphicsActive}
              audioMonitorSource={audioMonitorSource}
              onSelectAudioMonitorSource={setAudioMonitorSource}
              isAudioUnmuted={isAudioUnmuted}
              onToggleAudioUnmute={handleToggleAudioUnmute}
              onExecuteCut={handleExecuteCut}
            />
          </div>

        </div>

        {/* STATIC BROADCAST METADATA FOOTER */}
        <footer className="mt-8 mb-4 pt-4 border-t border-slate-800 text-slate-400 font-mono text-[11px] flex flex-col sm:flex-row items-center justify-between gap-3 px-3">
          <div className="flex items-center gap-2 text-left">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
            <span>
              <strong className="text-amber-300 font-bold font-nordic">GALDR TV NORDIC · P₃₃</strong> — TELEVISORA PROCEDURAL &amp; ESTUDIO MUSICAL
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400">
            <span>CONTENIDO: <strong className="text-sky-300">SAGAS EDDAS, SKALD RECORDS &amp; PAUTA EN VIVO</strong></span>
            <span>|</span>
            <span>NÚCLEO: <strong className="text-amber-300">MOTOR CRISTAL TV COMMERCIAL CORE</strong></span>
            <span>|</span>
            <span className="text-emerald-400 font-bold">1080p 60FPS</span>
          </div>
        </footer>
      </main>

      {/* Street Reporter Phone Link Modal */}
      <MobileCameraModal
        isOpen={isMobileModalOpen}
        onClose={() => setIsMobileModalOpen(false)}
        onConnectCustomStream={(url) => {
          const videoCam2 = sourcesMapRef.current.get('cam2');
          if (videoCam2) {
            videoCam2.src = url;
            videoCam2.play().catch(() => {});
          }
          setPipSourceId('cam2');
        }}
        isPhoneConnected={isPhoneConnected}
        reporterName={mobileReporterName}
        roomId={roomId}
        onChangeRoomId={(newRoom) => {
          setRoomId(newRoom);
          try {
            localStorage.setItem('galdr_studio_room_id_v1', newRoom);
          } catch (_) {}
        }}
      />

      {/* Clean Broadcast Output Modal */}
      <ProgramOutputModal
        isOpen={isProgramModalOpen}
        onClose={() => setIsProgramModalOpen(false)}
        pgmSourceId={pgmSourceId}
        pvwSourceId={pvwSourceId}
        layoutMode={layoutMode}
        pipSourceId={pipSourceId}
        sourcesMap={sourcesMapRef.current}
        lowerThird={lowerThird}
        tickerText={fullTickerText}
        tickerOffset={tickerOffset}
        showBugLogo={true}
        isAudioUnmuted={isAudioUnmuted}
        onToggleAudioUnmute={handleToggleAudioUnmute}
      />
    </div>
  );
}
