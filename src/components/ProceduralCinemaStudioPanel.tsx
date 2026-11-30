import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  Radio,
  Tv,
  Play,
  Square,
  Sparkles,
  Download,
  Upload,
  Repeat,
  Layers,
  Music,
  Mic,
  Table2,
  Archive,
  AlertCircle,
} from 'lucide-react';
import {
  EstudioCinematograficoEngine,
  StudioTelemetrySnapshot,
  P33_BASE_HZ,
} from '../engine/EstudioCinematograficoEngine';
import { LowerThirdConfig, SourceId } from '../types';
import { RUNAS_33, F0_BASE_HZ, buscarRunaPorGlifo } from '../data/runas33';
import { calcularFirmaGodel } from '../utils/catalogo';
import { obtenerProyectos, guardarProyecto, eliminarProyecto, ProyectoGaldr } from '../utils/almacenamiento';
import {
  GaldrProductionPackage,
  GaldrScene,
  ProductionFormat,
} from '../types/galdrProduction';
import { galdrAgentConnector } from '../services/GaldrAgentConnector';
import SecuenciadorRunico, { BandaMiembro } from './studio/SecuenciadorRunico';
import CabinaVoz from './studio/CabinaVoz';
import SalaVerificacion from './studio/SalaVerificacion';
import SalaCatalogo from './studio/SalaCatalogo';
import { EstudioHolograficoHelix } from './studio/EstudioHolograficoHelix';

interface ProceduralCinemaStudioPanelProps {
  onConnectStudioToMcr: (
    stream: MediaStream,
    targetBus: 'pvw' | 'pgm',
    sourceId: SourceId,
    lowerThird?: Partial<LowerThirdConfig>
  ) => void;
  onSyncStudioLowerThird?: (lowerThird: Partial<LowerThirdConfig>) => void;
  isBroadcastAudioUnlocked?: boolean;
}

type StudioWorkspaceTab = 'director10d' | 'secuenciador' | 'cabina_voz' | 'verificacion33' | 'catalogo' | 'holo_estudio';

const BANDA_INICIAL: readonly BandaMiembro[] = [
  { id: 'voz', nombre: 'Kulning', instrumento: 'Kulning', dotColor: 'bg-cyan-400', chipClass: 'bg-cyan-950/70 border-cyan-500/60 text-cyan-200' },
  { id: 'fidla', nombre: 'Fidla', instrumento: 'Fidla', dotColor: 'bg-amber-400', chipClass: 'bg-amber-950/70 border-amber-500/60 text-amber-200' },
  { id: 'tagelharpa', nombre: 'Rock Tagelharpa', instrumento: 'RockTagelharpa', dotColor: 'bg-rose-400', chipClass: 'bg-rose-950/70 border-rose-500/60 text-rose-200' },
  { id: 'lur', nombre: 'Lur P₃₃', instrumento: 'Lur', dotColor: 'bg-emerald-400', chipClass: 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200' },
  { id: 'tambor', nombre: 'Tambor', instrumento: 'Tambor', dotColor: 'bg-violet-400', chipClass: 'bg-violet-950/70 border-violet-500/60 text-violet-200' },
];

const FORMAT_OPTIONS: ReadonlyArray<{ id: ProductionFormat; label: string; samplePrompt: string }> = [
  {
    id: 'cuento',
    label: 'Cuento',
    samplePrompt: 'Crea un cuento épico de rock nórdico sobre un viajero que despierta la runa Gar sobre el mar helado.',
  },
  {
    id: 'documental',
    label: 'Documental',
    samplePrompt: 'Documental corto explicando cómo las 8 leyes físicas y la dispersión de Cauchy generan la piel líquida 10D.',
  },
  {
    id: 'video_musical',
    label: 'Video Musical',
    samplePrompt: 'Videoclip industrial nórdico afinado en 261.6256 Hz con tormenta de biopíxeles sobre un drakkar.',
  },
  {
    id: 'duelo_us_uk',
    label: 'Duelo US vs UK',
    samplePrompt: 'Duelo humorístico entre Maya (inglés de EE. UU.) y Julian (inglés británico) comparando modismos rock y música antigua.',
  },
  {
    id: 'old_english',
    label: 'Old English',
    samplePrompt: 'Recital bilingüe de versos en Old English inspirados en Beowulf usando runas Cicada 29 y las 4 Futhorc.',
  },
];

const BUILTIN_PRODUCTIONS: ReadonlyArray<GaldrProductionPackage> = [
  {
    id: 'preset-beowulf-10d',
    title: 'Beowulf & The Spear Gar (Cuento 10D)',
    format: 'cuento',
    source: 'LOCAL_PRESET',
    physicsSummary: 'Ley 1 Cauchy (#00f0ff / #f59e0b) + Ley 7 Kelvin-Voigt + Primos P₃₃ {2, 11, 73, 137}',
    scenes: [
      {
        sceneNumber: 1,
        title: 'I. Condensation of the Hall',
        speaker: 'Skald Narrator',
        voicePitchHz: 154,
        camera: 'primer_plano',
        runeGlyph: 'ᚠ',
        runeSequence: ['ᚠ', 'ᚩ', 'ᛁ', 'ᛟ'],
        instrument: 'Tagelharpa',
        sdfShape: 'runa_os',
        viscosity: 0.72,
        morphTarget: 0.14,
        dissolveHex: '#00f0ff',
        lawApplied: 'Ley 1: Dispersión de Cauchy n(λ)',
        oldEnglishLine: 'Hwæt! We Gardena in geardagum, þeodcyninga þrym gefrunon.',
        englishLine: 'Listen! In ancient days of northern kings, eighteen thousand lights awaken upon the liquid screen.',
        spanishLine: '¡Escucha! En los días antiguos de los reyes del norte, dieciocho mil luces despiertan en la pantalla líquida.',
      },
      {
        sceneNumber: 2,
        title: 'II. The Drakkar Crossing',
        speaker: 'Ænglisc Bard',
        voicePitchHz: 168,
        camera: 'plano_medio',
        runeGlyph: 'ᚱ',
        runeSequence: ['ᚱ', 'ᚢ', 'ᛚ', 'ᛖ'],
        instrument: 'RockTagelharpa',
        sdfShape: 'drakkar',
        viscosity: 1.65,
        morphTarget: 0.62,
        dissolveHex: '#f59e0b',
        lawApplied: 'Ley 7: Reología Kelvin-Voigt σ(t)',
        oldEnglishLine: 'Ofer swanrade seglfor ætforan winde ond weallendum flode.',
        englishLine: 'Across the swan road the oak longship cuts the dark tide driven by iron strings.',
        spanishLine: 'Por la senda del cisne el drakkar de roble corta la marea oscura impulsado por cuerdas de hierro.',
      },
      {
        sceneNumber: 3,
        title: 'III. Rise of Rune Gar (p=137)',
        speaker: 'Skald Narrator',
        voicePitchHz: 148,
        camera: 'panoramica_runica',
        runeGlyph: 'ᚸ',
        runeSequence: ['ᛢ', 'ᛣ', 'ᛤ', 'ᚸ'],
        instrument: 'Lur',
        sdfShape: 'runa_gar',
        viscosity: 2.1,
        morphTarget: 0.92,
        dissolveHex: '#ff3b5c',
        lawApplied: 'Ley 6: Esfera de Bloch & P₃₃ (p=137)',
        oldEnglishLine: 'He ahof þone gar ond sang þone ealdan galdr.',
        englishLine: 'He raised the high spear Gar and sang the sacred two hundred sixty one hertz chord.',
        spanishLine: 'Alzó la lanza suprema Gar y entonó el acorde sagrado de doscientos sesenta y un hercios.',
      },
    ],
  },
  {
    id: 'preset-duel-us-uk',
    title: 'Maya (US) vs Julian (UK): Idioms & Rock',
    format: 'duelo_us_uk',
    source: 'LOCAL_PRESET',
    physicsSummary: 'Ley 3 Pauli SoA (Lip-Sync 3 bandas) + Ley 8 Auto-Ducking 45% + Cicada 29 / Futhorc +4',
    scenes: [
      {
        sceneNumber: 1,
        title: 'I. American Spark',
        speaker: 'Maya (US)',
        voicePitchHz: 204,
        camera: 'primer_plano',
        runeGlyph: 'ᚹ',
        runeSequence: ['ᚹ', 'ᛋ', 'ᛞ', 'ᛝ'],
        instrument: 'Fidla',
        sdfShape: 'runa_os',
        viscosity: 1.05,
        morphTarget: 0.25,
        dissolveHex: '#10b981',
        lawApplied: 'Ley 3: Arreglo Pauli SoA (Zero-GC)',
        oldEnglishLine: 'Wynn ond gleo on þære healle mid léoðcræfte.',
        englishLine: 'Hey Julian! In New York we say break a leg before hitting this epic Nordic rock stage!',
        spanishLine: '¡Hey Julian! En Nueva York decimos mucha suerte antes de saltar a este escenario de rock nórdico.',
      },
      {
        sceneNumber: 2,
        title: 'II. British Counterpoint',
        speaker: 'Julian (UK)',
        voicePitchHz: 132,
        camera: 'plano_medio',
        runeGlyph: 'ᛣ',
        runeSequence: ['ᛣ', 'ᚩ', 'ᛟ', 'ᚸ'],
        instrument: 'RockTagelharpa',
        sdfShape: 'yggdrasil',
        viscosity: 1.45,
        morphTarget: 0.55,
        dissolveHex: '#00f0ff',
        lawApplied: 'Ley 8: Auto-Ducking 45% en Vivo',
        oldEnglishLine: 'Soðlice in Norðhymbrum we habbað ealde worda goldhord.',
        englishLine: 'Brilliant, Maya, though in London we still keep the ancient Anglo-Saxon runes tucked inside everyday speech.',
        spanishLine: 'Brillante, Maya, aunque en Londres aún guardamos las viejas runas anglosajonas dentro del habla cotidiana.',
      },
    ],
  },
  {
    id: 'preset-doc-laws',
    title: 'Documental: Las 8 Leyes de la Pantalla 10D',
    format: 'documental',
    source: 'LOCAL_PRESET',
    physicsSummary: 'Cauchy (1.471881) + Weber-Fechner (0.045) + Kelvin-Voigt + Subanillo P₃₃ completo',
    scenes: [
      {
        sceneNumber: 1,
        title: 'I. Dispersión de Cauchy Sin Texturas',
        speaker: 'Julian (UK)',
        voicePitchHz: 136,
        camera: 'primer_plano',
        runeGlyph: 'ᛁ',
        runeSequence: ['ᛁ', 'ᚷ', 'ᛈ', 'ᛤ'],
        instrument: 'Kulning',
        sdfShape: 'runa_os',
        viscosity: 0.55,
        morphTarget: 0.18,
        dissolveHex: '#00f0ff',
        lawApplied: 'Ley 1: Cauchy n(λ) = A + B/λ²',
        oldEnglishLine: 'Leoht scineð þurh þæt clæne glæs mid feower hiewum.',
        englishLine: 'Cauchy optical dispersion computes iridescent skin refraction inside the shader, eliminating heavy texture maps.',
        spanishLine: 'La dispersión óptica de Cauchy calcula la refracción iridiscente en el shader eliminando texturas pesadas.',
      },
      {
        sceneNumber: 2,
        title: 'II. Racionalización Exacta P₃₃',
        speaker: 'Maya (US)',
        voicePitchHz: 202,
        camera: 'panoramica_runica',
        runeGlyph: 'ᛢ',
        runeSequence: ['ᚠ', 'ᛄ', 'ᛡ', 'ᛢ'],
        instrument: 'Tambor',
        sdfShape: 'yggdrasil',
        viscosity: 1.85,
        morphTarget: 0.85,
        dissolveHex: '#a855f7',
        lawApplied: 'Ley 4: Birkhoff-von Neumann + P₃₃',
        oldEnglishLine: 'Þreo ond þritig stafas healdað þa rædan dreamas.',
        englishLine: 'All thirty three Futhorc primes live inside our AI memory, tuning every visual wave to exact harmony.',
        spanishLine: 'Los treinta y tres primos Futhorc viven en la memoria de la IA afinando cada onda visual en armonía exacta.',
      },
    ],
  },
];

export const ProceduralCinemaStudioPanel: React.FC<ProceduralCinemaStudioPanelProps> = ({
  onConnectStudioToMcr,
  onSyncStudioLowerThird,
  isBroadcastAudioUnlocked = false,
}) => {
  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EstudioCinematograficoEngine | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<StudioWorkspaceTab>('director10d');
  const [format, setFormat] = useState<ProductionFormat>('cuento');
  const [promptInput, setPromptInput] = useState<string>(FORMAT_OPTIONS[0].samplePrompt);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [productionsPool, setProductionsPool] = useState<GaldrProductionPackage[]>(() => [
    ...BUILTIN_PRODUCTIONS,
  ]);
  const [activePackage, setActivePackage] = useState<GaldrProductionPackage>(BUILTIN_PRODUCTIONS[0]);
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [isPlayingProduction, setIsPlayingProduction] = useState<boolean>(false);
  const [autonomousLoop, setAutonomousLoop] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Canal 10D en emisión autónoma · 33 Runas P₃₃ y 8 Leyes en memoria'
  );

  const autonomousLoopRef = useRef<boolean>(autonomousLoop);
  autonomousLoopRef.current = autonomousLoop;
  const activePackageRef = useRef<GaldrProductionPackage>(activePackage);
  activePackageRef.current = activePackage;
  const productionsPoolRef = useRef<GaldrProductionPackage[]>(productionsPool);
  productionsPoolRef.current = productionsPool;
  const isAudioUnlockedRef = useRef<boolean>(isBroadcastAudioUnlocked);
  isAudioUnlockedRef.current = isBroadcastAudioUnlocked;
  const onSyncLowerThirdRef = useRef(onSyncStudioLowerThird);
  onSyncLowerThirdRef.current = onSyncStudioLowerThird;
  const onConnectMcrRef = useRef(onConnectStudioToMcr);
  onConnectMcrRef.current = onConnectStudioToMcr;

  // Estado compartido para salas secundarias (Secuenciador / Archivo)
  const [pistas, setPistas] = useState<Record<string, string[]>>({
    voz: ['ᚠ', 'ᚩ', 'ᛁ', 'ᛋ'],
    fidla: ['ᚱ', 'ᚳ', 'ᛖ', 'ᛞ'],
    tagelharpa: ['ᚢ', 'ᚦ', 'ᛏ', 'ᚸ'],
    lur: ['ᛇ', 'ᛝ', 'ᛟ', 'ᛢ'],
    tambor: ['ᚻ', 'ᚾ', 'ᛣ', 'ᛤ'],
  });
  const [pistaActiva, setPistaActiva] = useState<string>('tagelharpa');
  const [bpm, setBpm] = useState<number>(126);
  const [volumenes, setVolumenes] = useState<Record<string, number>>({
    voz: 0.85,
    fidla: 0.78,
    tagelharpa: 0.92,
    lur: 0.72,
    tambor: 0.88,
  });
  const [proyectosGuardados, setProyectosGuardados] = useState<ProyectoGaldr[]>(() => obtenerProyectos());

  const [telemetry, setTelemetry] = useState<StudioTelemetrySnapshot>({
    fps: 60,
    frameComputeMs: 0.24,
    particleCount: 18000,
    baseFreqHz: P33_BASE_HZ,
    morphProgress: 0.22,
    turbulence: 1.1,
    sdfShape: 'runa_gar',
    cameraMode: 'primer_plano',
    viseme: {
      jawOpen: 0,
      mouthFunnel: 0,
      mouthStretch: 0,
      isSpeaking: false,
      totalEnergy: 0,
    },
    duckingPercent: 0,
    activeChordLabel: 'ᚠ Fehu · p=2 · Skald Narrator',
    dissolveHex: '#00f0ff',
    lastModemCommand: null,
    modemPacketCount: 0,
    isAudioReady: false,
    isContextLost: false,
  });

  const buildSceneLowerThird = (pkg: GaldrProductionPackage, scene: GaldrScene): Partial<LowerThirdConfig> => {
    const runa = buscarRunaPorGlifo(scene.runeGlyph) ?? RUNAS_33[0];
    return {
      enabled: true,
      title: pkg.title.toUpperCase(),
      subtitle: `${scene.speaker}: ${scene.englishLine}`,
      location: `${scene.runeGlyph} ${runa.nombre.toUpperCase()} (p=${runa.primo}) · GALDR TV 10D`,
      theme: 'gold',
    };
  };

  const startPlayback = (
    pkg: GaldrProductionPackage,
    fromIdx = 0,
    options: { silentVisualOnly?: boolean } = {}
  ) => {
    if (!engineRef.current) return;
    const silent = options.silentVisualOnly ?? false;
    if (!silent) {
      engineRef.current.ensureAudioEngine();
    }

    setActivePackage(pkg);
    activePackageRef.current = pkg;
    setActiveSceneIndex(fromIdx);
    setIsPlayingProduction(true);
    setStatusMessage(
      silent
        ? `Señal visual 10D en vivo: "${pkg.title}" (activa sonido para voz formante y P₃₃)`
        : `Emitiendo "${pkg.title}" en Pantalla Líquida 10D (${pkg.scenes.length} escenas)`
    );

    engineRef.current.playProductionPackage(
      pkg,
      {
        onSceneChange: (scene, idx) => {
          setActiveSceneIndex(idx);
          onSyncLowerThirdRef.current?.(buildSceneLowerThird(pkg, scene));
          setStatusMessage(
            `Escena ${scene.sceneNumber}/${pkg.scenes.length}: ${scene.speaker} · ${scene.runeGlyph} · ${scene.lawApplied}`
          );
        },
        onComplete: () => {
          if (autonomousLoopRef.current) {
            const pool = productionsPoolRef.current;
            const currIdx = pool.findIndex((item) => item.id === pkg.id);
            const nextPkg = pool.length > 0 ? pool[(currIdx + 1) % pool.length] : pkg;
            startPlayback(nextPkg, 0, { silentVisualOnly: !isAudioUnlockedRef.current });
            return;
          }
          setIsPlayingProduction(false);
          setStatusMessage(`Obra "${pkg.title}" finalizada con éxito en Pantalla 10D.`);
        },
      },
      fromIdx,
      { silentVisualOnly: silent }
    );
  };

  useEffect(() => {
    const mountEl = stageMountRef.current;
    if (!mountEl) return;

    const engine = new EstudioCinematograficoEngine({
      container: mountEl,
      initialSkinHex: '#d8a48f',
      initialFresnelHex: '#00f0ff',
      initialMorph: 0.22,
      initialTurbulence: 1.1,
      initialSdf: 'runa_gar',
      onTelemetry: (snap) => setTelemetry(snap),
    });

    engineRef.current = engine;

    // Registrar transmisión procedural 10D en el bus PGM (Señal 3) y arrancar ciclo visual autónomo
    const initialPkg = activePackageRef.current;
    const initialScene = initialPkg.scenes[0];
    const bootStream = engine.captureBroadcastStream(30);
    onConnectMcrRef.current(bootStream, 'pgm', 'external', buildSceneLowerThird(initialPkg, initialScene));
    startPlayback(initialPkg, 0, { silentVisualOnly: !isAudioUnlockedRef.current });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Cuando el usuario desbloquea el sonido global en MCR, activar audio P₃₃ y re-enlazar stream con pista de audio
  useEffect(() => {
    if (!isBroadcastAudioUnlocked || !engineRef.current) return;
    engineRef.current.ensureAudioEngine();
    const audioStream = engineRef.current.captureBroadcastStream(30);
    const currPkg = activePackageRef.current;
    const currScene = currPkg.scenes[activeSceneIndex] ?? currPkg.scenes[0];
    onConnectMcrRef.current(audioStream, 'pgm', 'external', buildSceneLowerThird(currPkg, currScene));
    startPlayback(currPkg, activeSceneIndex, { silentVisualOnly: false });
  }, [isBroadcastAudioUnlocked]);

  const currentScene: GaldrScene =
    activePackage.scenes[activeSceneIndex] ?? activePackage.scenes[0];

  const activeRunaInfo = useMemo(() => {
    return buscarRunaPorGlifo(currentScene?.runeGlyph || 'ᚠ') ?? RUNAS_33[0];
  }, [currentScene]);

  const packageGodelSignature = useMemo(() => {
    const glyphs = activePackage.scenes.flatMap((s) =>
      s.runeSequence && s.runeSequence.length > 0 ? s.runeSequence : [s.runeGlyph]
    );
    if (glyphs.length === 0) return '1n';
    return calcularFirmaGodel(glyphs).toString();
  }, [activePackage]);

  const stopPlayback = () => {
    setAutonomousLoop(false);
    autonomousLoopRef.current = false;
    engineRef.current?.stopProductionPackage();
    setIsPlayingProduction(false);
    setStatusMessage('Reproducción 10D detenida en Standby.');
  };

  const handleGenerateWithAI = async () => {
    const cleanPrompt = promptInput.trim();
    if (!cleanPrompt) {
      setAiError('Escribe una instrucción para que el Director IA genere el episodio.');
      return;
    }

    setIsGenerating(true);
    setAiError(null);
    setStatusMessage('Director IA componiendo escenas con memoria P₃₃ y 8 leyes físicas...');

    try {
      const generatedPkg = await galdrAgentConnector.generateProceduralProduction(cleanPrompt, { format });
      setProductionsPool((prev) => [generatedPkg, ...prev.filter((p) => p.id !== generatedPkg.id)]);
      setActivePackage(generatedPkg);
      engineRef.current?.ensureAudioEngine();
      if (engineRef.current) {
        const stream = engineRef.current.captureBroadcastStream(30);
        onConnectStudioToMcr(stream, 'pgm', 'external', buildSceneLowerThird(generatedPkg, generatedPkg.scenes[0]));
      }
      startPlayback(generatedPkg, 0, { silentVisualOnly: false });
    } catch (err: any) {
      setAiError(err?.message || 'Error al generar el archivo .galdr.json con Gemini.');
      setStatusMessage('No se pudo generar la producción con IA.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportGaldrJson = () => {
    const json = galdrAgentConnector.serialize(activePackage);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePackage.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.galdr.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Guion .galdr.json exportado.');
  };

  const handleImportGaldrJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const importedPkg = galdrAgentConnector.parse(text);
      setAiError(null);
      setProductionsPool((prev) => [importedPkg, ...prev.filter((p) => p.id !== importedPkg.id)]);
      setActivePackage(importedPkg);
      startPlayback(importedPkg, 0, { silentVisualOnly: false });
      setStatusMessage(`Guion "${importedPkg.title}" importado y al aire en 10D.`);
    } catch (err: any) {
      setAiError(err?.message || 'El archivo seleccionado no es un .galdr.json válido.');
    }
  };

  const handleSendToMcr = (bus: 'pvw' | 'pgm') => {
    if (!engineRef.current) return;
    engineRef.current.ensureAudioEngine();
    const stream = engineRef.current.captureBroadcastStream(30);
    onConnectStudioToMcr(stream, bus, 'external', buildSceneLowerThird(activePackage, currentScene));
    if (!isPlayingProduction) {
      startPlayback(activePackage, activeSceneIndex, { silentVisualOnly: false });
    }
    setStatusMessage(
      bus === 'pgm'
        ? 'Señal 10D del Director IA conectada al aire (PGM · Señal 3).'
        : 'Señal 10D del Director IA cargada en PVW (Señal 3).'
    );
  };

  const handleGuardarProyecto = () => {
    const nuevo = guardarProyecto(activePackage.title, pistas);
    setProyectosGuardados(obtenerProyectos());
    setStatusMessage(`Sesión "${nuevo.nombre}" guardada en memoria local.`);
  };

  return (
    <section
      aria-label="Director IA GALDR · Pantalla Líquida 10D"
      className="w-full bg-[#060913] border border-slate-800 rounded-xl p-4 text-left space-y-4"
    >
      {/* Encabezado limpio */}
      <header className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h2 className="font-nordic text-sm sm:text-base font-bold tracking-wide text-slate-100">
            Director IA GALDR · Pantalla Líquida 10D
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Memoria IA entrenada: 33 Runas P₃₃ ({F0_BASE_HZ.toFixed(4)} Hz) + 8 Leyes Físicas · Una instrucción crea video y voz
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300 tabular-nums">
          <span>{telemetry.particleCount.toLocaleString('es-ES')} biopíxeles</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-cyan-300">{telemetry.fps} FPS</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{telemetry.frameComputeMs.toFixed(2)} ms</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>Auto-Ducking {telemetry.duckingPercent}%</span>
        </div>
      </header>

      {/* Navegación de salas (sin teclado musical en la interfaz principal) */}
      <nav aria-label="Salas del Estudio GALDR" className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'director10d' as const, label: 'Director IA 10D', icon: Layers },
          { id: 'secuenciador' as const, label: 'Secuenciador 5 Pistas', icon: Music },
          { id: 'cabina_voz' as const, label: 'Cabina Voz', icon: Mic },
          { id: 'verificacion33' as const, label: 'Memoria 33 Runas', icon: Table2 },
          { id: 'catalogo' as const, label: 'Archivo P₃₃', icon: Archive },
          { id: 'holo_estudio' as const, label: 'Elenco Holográfico (9)', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                  : 'bg-[#0a0f1d] text-slate-300 border-slate-800 hover:border-cyan-500/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* VISTA PRINCIPAL: PANTALLA 10D + DIRECTOR IA (SIEMPRE MONTADA PARA MANTENER STREAM MCR) */}
      <div className={activeTab === 'director10d' ? 'space-y-4' : 'hidden'}>
        {/* 1. PANTALLA LÍQUIDA 10D + CINTILLO TRIPLE EDUCATIVO */}
        <div className="relative w-full aspect-video min-h-[300px] max-h-[440px] rounded-lg overflow-hidden border border-slate-800 bg-[#05080f]">
          <div ref={stageMountRef} className="w-full h-full" />

          {telemetry.isContextLost && (
            <div className="absolute inset-0 bg-[#05080f] flex flex-col items-center justify-center p-6 text-center">
              <p className="font-nordic text-sm font-bold text-slate-200">
                Contexto WebGL en recuperación
              </p>
              <p className="text-xs text-slate-400 mt-1">
                La señal 10D se restaurará automáticamente sin perder el audio P₃₃.
              </p>
            </div>
          )}

          {/* Barra superior sutil sobre el viewport */}
          <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
            <span className="px-2 py-1 rounded bg-[#05080f]/90 border border-slate-800 text-slate-200 truncate">
              {currentScene.speaker} · {currentScene.lawApplied}
            </span>
            <span className="px-2 py-1 rounded bg-[#05080f]/90 border border-slate-800 text-cyan-300 shrink-0">
              {activeRunaInfo.glyph} {activeRunaInfo.nombre} (p={activeRunaInfo.primo})
            </span>
          </div>

          {/* Cintillo Triple Educativo (Ænglisc / Modern English / Español) */}
          <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 bg-[#05080f]/92 border border-slate-800 rounded-lg px-3 py-2 space-y-0.5">
            <div className="text-[11px] font-mono text-amber-300 truncate">
              Ænglisc: {currentScene.oldEnglishLine}
            </div>
            <div className="text-xs font-semibold text-white truncate">
              EN: {currentScene.englishLine}
            </div>
            <div className="text-[11px] text-cyan-300 truncate">
              ES: {currentScene.spanishLine}
            </div>
          </div>
        </div>

        {/* Botones directos de Emisión MCR + Control de Obra + Ciclo 24/7 + .galdr.json */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isPlayingProduction ? (
              <button
                type="button"
                onClick={stopPlayback}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/70 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Detener Obra</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startPlayback(activePackage, 0, { silentVisualOnly: false })}
                className="px-3 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Reproducir en 10D</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !autonomousLoop;
                setAutonomousLoop(next);
                autonomousLoopRef.current = next;
                if (next && !isPlayingProduction) {
                  startPlayback(activePackage, 0, { silentVisualOnly: !telemetry.isAudioReady });
                }
              }}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                autonomousLoop
                  ? 'bg-amber-500/15 border-amber-400/70 text-amber-300'
                  : 'bg-[#0a0f1d] border-slate-800 text-slate-400 hover:border-slate-600'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Emisión 24/7</span>
            </button>

            <button
              type="button"
              onClick={() => handleSendToMcr('pvw')}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-600/60 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Cargar en PVW</span>
            </button>

            <button
              type="button"
              onClick={() => handleSendToMcr('pgm')}
              className="px-3 py-2 rounded-lg bg-red-950/90 hover:bg-red-800 border border-red-500/70 text-red-100 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Volcar a On Air</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={importInputRef}
              type="file"
              accept=".json,.galdr.json,application/json"
              onChange={handleImportGaldrJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="px-3 py-2 rounded-lg bg-[#0a0f1d] hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>Importar .galdr.json</span>
            </button>
            <button
              type="button"
              onClick={handleExportGaldrJson}
              className="px-3 py-2 rounded-lg bg-[#0a0f1d] hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>Exportar .galdr.json</span>
            </button>
          </div>
        </div>

        {/* 2. CONSOLA DE INSTRUCCIÓN ÚNICA AL DIRECTOR IA */}
        <div className="border-t border-slate-800/80 pt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Instrucción al Director IA (Composición Automática P₃₃)
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFormat(opt.id);
                    setPromptInput(opt.samplePrompt);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors whitespace-nowrap ${
                    format === opt.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                      : 'bg-[#0a0f1d] text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Escribe cualquier instrucción: cuento, documental, video musical rock nórdico o duelo US vs UK..."
              className="flex-1 bg-[#0a0f1d] border border-slate-700 text-slate-100 text-xs rounded-lg px-3 py-2 outline-none focus:border-cyan-400 resize-none"
            />
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateWithAI}
              className="px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isGenerating ? 'Componiendo...' : 'Crear Video con IA'}</span>
            </button>
          </div>

          {aiError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-600/50 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}

          {/* Obras locales listas para lanzar o probar sin esperar API */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-slate-400">
              Guiones precompilados listos en 1 clic (o genera uno propio arriba):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {BUILTIN_PRODUCTIONS.map((pkg) => {
                const isSelected = activePackage.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => startPlayback(pkg, 0)}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'bg-slate-900 border-cyan-400 text-white'
                        : 'bg-[#0a0f1d] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{pkg.title}</div>
                    <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                      {pkg.scenes.length} escenas · {pkg.format}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Línea de escenas de la obra activa */}
          <div className="bg-[#0a0f1d] border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-100 truncate">
                Guion Activo: {activePackage.title}
              </span>
              <span className="text-[11px] font-mono text-cyan-300 tabular-nums truncate">
                Firma Gödel P₃₃: {packageGodelSignature}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">{activePackage.physicsSummary}</div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {activePackage.scenes.map((scene, idx) => {
                const active = activeSceneIndex === idx;
                const cue = activePackage.escaleta?.[idx];
                return (
                  <button
                    key={scene.sceneNumber}
                    type="button"
                    onClick={() => startPlayback(activePackage, idx)}
                    className={`px-2.5 py-2 rounded border text-left transition-colors ${
                      active
                        ? 'bg-cyan-950/50 border-cyan-400 text-white'
                        : 'bg-[#05080f] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                      <span className="truncate">
                        {cue ? `${cue.timecode} · ` : ''}{scene.sceneNumber}. {scene.title}
                      </span>
                      <span style={{ color: scene.dissolveHex }}>{scene.runeGlyph}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5 tabular-nums">
                      {scene.speaker} · {scene.instrument} · Visc {scene.viscosity.toFixed(2)}
                    </div>
                  </button>
                );
              })}
            </div>

            {currentScene?.imagePrompt && (
              <div className="mt-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 space-y-1">
                <div className="truncate">
                  <span className="text-amber-300">Prompt Imagen:</span> {currentScene.imagePrompt}
                </div>
                {currentScene.biopixelParams && (
                  <div className="text-cyan-300/90 tabular-nums truncate">
                    Biopíxeles: {currentScene.biopixelParams.particleCount.toLocaleString('es-ES')} · SDF {currentScene.biopixelParams.sdfShape} · Morph {currentScene.biopixelParams.morphTarget.toFixed(2)} · Turb {currentScene.biopixelParams.turbulence.toFixed(2)} · Cauchy {currentScene.biopixelParams.cauchyTension.toFixed(2)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3. SUPERVISOR KERNEL HELIX Y VISEMAS EN 3 BANDAS */}
        <div className="border-t border-slate-800/80 pt-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-100">
              Memoria Física IA & Visemas en 3 Bandas (Zero-GC)
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300 tabular-nums">
              <span>{activeRunaInfo.frecuenciaHz.toFixed(2)} Hz</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>FSK {telemetry.modemPacketCount}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-emerald-300">Auto-Ducking {telemetry.duckingPercent}%</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>jawOpen</span>
                <span className="text-cyan-300">{Math.round(telemetry.viseme.jawOpen * 100)}%</span>
              </div>
              <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-75"
                  style={{ width: `${Math.round(telemetry.viseme.jawOpen * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>mouthFunnel</span>
                <span className="text-amber-300">{Math.round(telemetry.viseme.mouthFunnel * 100)}%</span>
              </div>
              <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-75"
                  style={{ width: `${Math.round(telemetry.viseme.mouthFunnel * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>mouthStretch</span>
                <span className="text-emerald-300">{Math.round(telemetry.viseme.mouthStretch * 100)}%</span>
              </div>
              <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-75"
                  style={{ width: `${Math.round(telemetry.viseme.mouthStretch * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-400">
            <span className="flex items-center gap-1.5 truncate">
              <Volume2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">{statusMessage}</span>
            </span>
          </div>
        </div>
      </div>

      {/* SALAS SECUNDARIAS DEL ESTUDIO */}
      {activeTab === 'secuenciador' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0a0f1d] border border-slate-800 rounded-lg px-3 py-2 text-xs">
            <label className="text-slate-300 font-mono tabular-nums">
              BPM ({bpm}):
              <input
                type="range"
                min={68}
                max={175}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="ml-2 align-middle accent-amber-400"
              />
            </label>
            <button
              type="button"
              onClick={handleGuardarProyecto}
              className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Guardar Sesión P₃₃
            </button>
          </div>
          <SecuenciadorRunico
            BANDA={BANDA_INICIAL}
            pistas={pistas}
            setPistas={setPistas}
            pistaActiva={pistaActiva}
            setPistaActiva={setPistaActiva}
            bpm={bpm}
            volumenes={volumenes}
            setVolumenes={setVolumenes}
            driveTanh={2.8}
            proyectosGuardados={proyectosGuardados}
            onCargarProyecto={(p) => {
              setPistas(p.pistas);
              setStatusMessage(`Sesión "${p.nombre}" cargada en el secuenciador.`);
            }}
            onEliminarProyecto={(id) => {
              eliminarProyecto(id);
              setProyectosGuardados(obtenerProyectos());
            }}
          />
        </div>
      )}

      {activeTab === 'cabina_voz' && <CabinaVoz />}
      {activeTab === 'verificacion33' && <SalaVerificacion />}
      {activeTab === 'catalogo' && <SalaCatalogo />}
      {activeTab === 'holo_estudio' && (
        <EstudioHolograficoHelix
          onSendLiveStream={(stream) => onConnectStudioToMcr(stream, 'pgm', 'cam1', { title: 'ELENCO HOLOGRÁFICO P33 · EN VIVO' })}
        />
      )}
    </section>
  );
};

