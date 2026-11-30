import { Dispatch, DragEvent, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, Volume2, VolumeX, Repeat, Trash2, Search } from 'lucide-react';
import { RUNAS_33, Runa, F0_BASE_HZ, buscarRunaPorGlifo } from '../../data/runas33';
import { PRESETS_INSTRUMENTOS, tocarInstrumento } from '../../utils/galdrAudio';
import { calcularFirmaGodel } from '../../utils/catalogo';
import { ProyectoGaldr } from '../../utils/almacenamiento';

export interface BandaMiembro {
  id: string;
  nombre: string;
  instrumento: keyof typeof PRESETS_INSTRUMENTOS;
  dotColor: string;
  chipClass: string;
}

export interface SecuenciadorRunicoProps {
  BANDA: readonly BandaMiembro[];
  pistas: Record<string, string[]>;
  setPistas: Dispatch<SetStateAction<Record<string, string[]>>>;
  pistaActiva: string;
  setPistaActiva: (id: string) => void;
  bpm: number;
  volumenes: Record<string, number>;
  setVolumenes: Dispatch<SetStateAction<Record<string, number>>>;
  driveTanh: number;
  proyectosGuardados: ProyectoGaldr[];
  onCargarProyecto: (p: ProyectoGaldr) => void;
  onEliminarProyecto: (id: string) => void;
}

interface DragPayload {
  source: 'palette' | 'track';
  glifo: string;
  fromPista?: string;
  fromIndex?: number;
}

const ESCALAS_FILTRO = [
  'Todas',
  'La menor',
  'Re menor',
  'Do mayor',
  'Mi menor',
  'La mayor',
  'Re mayor',
] as const;

export default function SecuenciadorRunico({
  BANDA,
  pistas,
  setPistas,
  pistaActiva,
  setPistaActiva,
  bpm,
  volumenes,
  setVolumenes,
  driveTanh,
  proyectosGuardados,
  onCargarProyecto,
  onEliminarProyecto,
}: SecuenciadorRunicoProps) {
  const [busqueda, setBusqueda] = useState('');
  const [escalaFiltro, setEscalaFiltro] = useState<string>('Todas');
  const [runaInspeccionada, setRunaInspeccionada] = useState<Runa>(RUNAS_33[0]);
  const [longitudPasos, setLongitudPasos] = useState<number>(16);

  const [reproduciendo, setReproduciendo] = useState(false);
  const [bucle, setBucle] = useState(true);
  const [pasoPlayhead, setPasoPlayhead] = useState<number | null>(null);

  const [muteados, setMuteados] = useState<Record<string, boolean>>({});
  const [solos, setSolos] = useState<Record<string, boolean>>({});

  const [dragTarget, setDragTarget] = useState<{ pistaId: string; index: number } | null>(null);
  const [dragTrackHover, setDragTrackHover] = useState<string | null>(null);

  const musicoActivo = BANDA.find((m) => m.id === pistaActiva) ?? BANDA[0];

  const pasosVisibles = useMemo(() => {
    const maxActual = Math.max(0, ...Object.values(pistas).map((p) => p.length));
    return Math.max(longitudPasos, maxActual);
  }, [longitudPasos, pistas]);

  const runasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return RUNAS_33.filter((r) => {
      if (escalaFiltro !== 'Todas' && !r.escala.includes(escalaFiltro)) return false;
      if (!q) return true;
      return (
        r.nombre.toLowerCase().includes(q) ||
        r.significado.toLowerCase().includes(q) ||
        r.glyph.includes(q) ||
        r.nota.toLowerCase().includes(q) ||
        r.fonema.toLowerCase().includes(q)
      );
    });
  }, [busqueda, escalaFiltro]);

  const todasRunasActivas = useMemo(
    () => Object.values(pistas).flat().filter((g) => g && g !== '·'),
    [pistas],
  );
  const firmaGodel = useMemo(() => calcularFirmaGodel(todasRunasActivas), [todasRunasActivas]);

  const livePlayRef = useRef({ pistas, bpm, volumenes, driveTanh, muteados, solos, bucle, pasosVisibles });
  useEffect(() => {
    livePlayRef.current = { pistas, bpm, volumenes, driveTanh, muteados, solos, bucle, pasosVisibles };
  }, [pistas, bpm, volumenes, driveTanh, muteados, solos, bucle, pasosVisibles]);

  useEffect(() => {
    if (!reproduciendo) {
      setPasoPlayhead(null);
      return;
    }

    let step = 0;
    const dispararStep = (idx: number) => {
      const st = livePlayRef.current;
      const stepMs = Math.round((60 / Math.max(40, st.bpm)) * 1000);
      const durSec = Math.max(0.15, (stepMs / 1000) * 0.9);
      const haySolo = Object.values(st.solos).some(Boolean);

      setPasoPlayhead(idx);
      BANDA.forEach((m, idxMusico) => {
        if (st.muteados[m.id]) return;
        if (haySolo && !st.solos[m.id]) return;
        const glifo = st.pistas[m.id]?.[idx];
        if (!glifo || glifo === '·') return;
        const runa = buscarRunaPorGlifo(glifo);
        if (!runa) return;
        const faseZ4 = ((idxMusico + idx) % 4) as 0 | 1 | 2 | 3;
        tocarInstrumento(runa.frecuenciaHz, m.instrumento, durSec, {
          faseZ4,
          driveTanh: st.driveTanh,
          volumen: st.volumenes[m.id] ?? 1.0,
        });
      });
    };

    dispararStep(0);
    const stepMsInit = Math.round((60 / Math.max(40, bpm)) * 1000);
    const timer = window.setInterval(() => {
      const st = livePlayRef.current;
      const total = Math.max(1, ...(Object.values(st.pistas) as string[][]).map((p) => p.length));
      step++;
      if (step >= total) {
        if (!st.bucle) {
          setReproduciendo(false);
          window.clearInterval(timer);
          return;
        }
        step = 0;
      }
      dispararStep(step);
    }, stepMsInit);

    return () => window.clearInterval(timer);
  }, [reproduciendo, bpm, BANDA]);

  const audicionarGlifo = (pistaId: string, glifo: string, stepIndex = 0) => {
    if (!glifo || glifo === '·') return;
    const runa = buscarRunaPorGlifo(glifo);
    const musico = BANDA.find((m) => m.id === pistaId);
    if (!runa || !musico) return;

    setRunaInspeccionada(runa);
    const faseZ4 = ((runa.primo + stepIndex) % 4) as 0 | 1 | 2 | 3;
    tocarInstrumento(runa.frecuenciaHz, musico.instrumento, 0.36, {
      faseZ4,
      driveTanh,
      volumen: volumenes[pistaId] ?? 1.0,
    });
  };

  const agregarAlFinalOPrimerSilencio = (pistaId: string, glifo: string) => {
    setPistas((prev) => {
      const actual = [...(prev[pistaId] ?? [])];
      const idxSilencio = actual.indexOf('·');
      if (idxSilencio !== -1 && glifo !== '·') {
        actual[idxSilencio] = glifo;
        audicionarGlifo(pistaId, glifo, idxSilencio);
      } else {
        actual.push(glifo);
        audicionarGlifo(pistaId, glifo, actual.length - 1);
      }
      return { ...prev, [pistaId]: actual };
    });
  };

  const colocarEnSlot = (pistaId: string, targetIdx: number, payload: DragPayload) => {
    setPistas((prev) => {
      const next: Record<string, string[]> = { ...prev };
      const destino = [...(next[pistaId] ?? [])];
      while (destino.length <= targetIdx) destino.push('·');

      if (payload.source === 'track' && payload.fromPista !== undefined && payload.fromIndex !== undefined) {
        const origen =
          payload.fromPista === pistaId ? destino : [...(next[payload.fromPista] ?? [])];
        if (payload.fromPista === pistaId && payload.fromIndex === targetIdx) {
          return prev;
        }
        const glifoPrevioDestino = destino[targetIdx] ?? '·';
        destino[targetIdx] = payload.glifo;
        if (payload.fromIndex < origen.length) {
          origen[payload.fromIndex] = glifoPrevioDestino;
        }
        next[pistaId] = destino;
        if (payload.fromPista !== pistaId) {
          next[payload.fromPista] = origen;
        }
      } else {
        destino[targetIdx] = payload.glifo;
        next[pistaId] = destino;
      }

      return next;
    });

    audicionarGlifo(pistaId, payload.glifo, targetIdx);
  };

  const limpiarSlot = (pistaId: string, idx: number) => {
    setPistas((prev) => {
      const arr = [...(prev[pistaId] ?? [])];
      if (idx >= arr.length) return prev;
      arr[idx] = '·';
      while (arr.length > longitudPasos && arr[arr.length - 1] === '·') {
        arr.pop();
      }
      return { ...prev, [pistaId]: arr };
    });
  };

  const limpiarPista = (pistaId: string) => {
    setPistas((prev) => ({ ...prev, [pistaId]: [] }));
  };

  const rellenarPatronBase = (pistaId: string) => {
    const patrones: Record<string, string[]> = {
      voz: ['ᚩ', '·', 'ᛋ', '·', 'ᚹ', '·', 'ᚩ', '·', 'ᚱ', '·', 'ᛟ', '·', 'ᛇ', '·', 'ᚸ', '·'],
      violin: ['ᚱ', 'ᛇ', 'ᚳ', '·', 'ᚱ', 'ᛇ', 'ᛋ', 'ᚹ', 'ᚠ', 'ᚳ', 'ᛏ', '·', 'ᛟ', 'ᚱ', 'ᚩ', '·'],
      viola: ['ᚹ', '·', 'ᛟ', '·', 'ᛚ', '·', 'ᚹ', '·', 'ᚠ', '·', 'ᛇ', '·', 'ᛟ', '·', 'ᚹ', '·'],
      bajo: ['ᚠ', '·', '·', 'ᚠ', 'ᚢ', '·', 'ᛏ', '·', 'ᚠ', '·', '·', 'ᚦ', 'ᚢ', '·', 'ᚸ', '·'],
      percu: ['ᚦ', '·', 'ᛏ', '·', 'ᚦ', 'ᛏ', 'ᚦ', '·', 'ᚦ', '·', 'ᛏ', 'ᛏ', 'ᚦ', '·', 'ᛏ', '·'],
    };
    const base = patrones[pistaId] ?? ['ᚠ', '·', 'ᚢ', '·'];
    const seq = Array.from({ length: longitudPasos }, (_, i) => base[i % base.length]);
    setPistas((prev) => ({ ...prev, [pistaId]: seq }));
    audicionarGlifo(pistaId, seq[0], 0);
  };

  const serializarDrag = (e: DragEvent, payload: DragPayload) => {
    e.dataTransfer.setData('application/galdr-rune', JSON.stringify(payload));
    e.dataTransfer.setData('glifo', payload.glifo);
    e.dataTransfer.effectAllowed = payload.source === 'track' ? 'move' : 'copy';
  };

  const leerDrag = (e: DragEvent): DragPayload | null => {
    const raw = e.dataTransfer.getData('application/galdr-rune');
    if (raw) {
      try {
        return JSON.parse(raw) as DragPayload;
      } catch {
        // fallback al formato plano
      }
    }
    const glifo = e.dataTransfer.getData('glifo');
    if (glifo) return { source: 'palette', glifo };
    return null;
  };

  const ratioBase = (runaInspeccionada.frecuenciaHz / F0_BASE_HZ).toFixed(4);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 font-sans">
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-[#1c1c1c] p-4 rounded-lg border border-stone-700 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">
                Léxico P₃₃ (33 Runas)
              </h3>
              <p className="text-[11px] text-stone-400">
                Arrastrá a cualquier paso de <strong className="text-amber-300">{musicoActivo.nombre}</strong>
              </p>
            </div>
            <button
              type="button"
              draggable
              onDragStart={(e) => serializarDrag(e, { source: 'palette', glifo: '·' })}
              onClick={() => agregarAlFinalOPrimerSilencio(pistaActiva, '·')}
              title="Arrastrar o insertar silencio (·)"
              className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 border border-stone-600 rounded text-xs font-bold text-stone-200 cursor-grab active:cursor-grabbing shrink-0"
            >
              · Silencio
            </button>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar runa, nota (C4) o fonema..."
                className="w-full bg-black border border-stone-700 rounded pl-8 pr-2.5 py-1.5 text-xs text-stone-200 focus:border-amber-500 outline-none"
              />
            </div>

            <select
              value={escalaFiltro}
              onChange={(e) => setEscalaFiltro(e.target.value)}
              className="w-full bg-black border border-stone-700 rounded px-2.5 py-1.5 text-xs text-amber-400"
            >
              {ESCALAS_FILTRO.map((esc) => (
                <option key={esc} value={esc}>
                  Escala: {esc}
                </option>
              ))}
            </select>
          </div>

          <div className="p-2.5 bg-black rounded border border-amber-800/50 text-[11px] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300 text-xs">
                {runaInspeccionada.glyph} {runaInspeccionada.nombre}
              </span>
              <span className="font-mono text-emerald-400 tabular-nums">
                p={runaInspeccionada.primo} · {runaInspeccionada.nota}
              </span>
            </div>
            <div className="text-stone-400">
              {runaInspeccionada.significado} · {runaInspeccionada.grupo}
            </div>
            <div className="font-mono text-[10px] text-stone-400 flex justify-between pt-0.5 border-t border-stone-800 tabular-nums">
              <span>{runaInspeccionada.frecuenciaHz.toFixed(2)} Hz</span>
              <span>Ratio f/f₀: {ratioBase}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 max-h-80 overflow-y-auto pr-1">
            {runasFiltradas.map((r) => (
              <div
                key={r.index}
                draggable
                onDragStart={(e) => {
                  setRunaInspeccionada(r);
                  serializarDrag(e, { source: 'palette', glifo: r.glyph });
                }}
                onMouseEnter={() => setRunaInspeccionada(r)}
                onClick={() => agregarAlFinalOPrimerSilencio(pistaActiva, r.glyph)}
                className={`p-1.5 rounded cursor-grab active:cursor-grabbing text-center border transition-colors select-none ${
                  runaInspeccionada.index === r.index
                    ? 'bg-stone-800 border-amber-500/80'
                    : 'bg-stone-900 hover:bg-stone-800 border-stone-700'
                }`}
                title={`${r.nombre} (${r.nota} · ${r.frecuenciaHz.toFixed(1)} Hz · p=${r.primo}) — ${r.significado}`}
              >
                <div className="text-xl text-stone-100 leading-tight">{r.glyph}</div>
                <div className="text-[10px] font-bold text-stone-300 truncate">{r.nombre}</div>
                <div className="text-[9px] font-mono text-amber-400/90 tabular-nums">
                  {r.nota} · p{r.primo}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#1c1c1c] p-4 rounded-lg border border-stone-700">
          <h3 className="text-xs font-bold uppercase tracking-wider mb-2.5 text-stone-300">
            Proyectos Guardados
          </h3>
          {proyectosGuardados.length === 0 ? (
            <p className="text-xs text-stone-500 italic">Todavía no guardaste proyectos.</p>
          ) : (
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {proyectosGuardados.map((p) => (
                <div key={p.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onCargarProyecto(p)}
                    className="flex-1 text-left px-2.5 py-1.5 bg-stone-800 hover:bg-stone-700 rounded text-xs text-stone-200 truncate"
                  >
                    {p.nombre}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEliminarProyecto(p.id)}
                    title="Eliminar proyecto"
                    className="px-2 py-1.5 bg-stone-800 hover:bg-red-900/60 text-red-400 rounded text-xs"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-3 space-y-4">
        <div className="bg-[#1c1c1c] px-4 py-3 rounded-lg border border-stone-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReproduciendo((v) => !v)}
              disabled={todasRunasActivas.length === 0}
              className={`px-3.5 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
                reproduciendo
                  ? 'bg-amber-500 hover:bg-amber-400 text-black'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {reproduciendo ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {reproduciendo ? 'Detener Loop' : 'Reproducir Loop'}
            </button>

            <button
              type="button"
              onClick={() => setBucle((v) => !v)}
              className={`px-2.5 py-1.5 rounded text-xs font-semibold border flex items-center gap-1 transition-colors ${
                bucle
                  ? 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
                  : 'bg-black border-stone-700 text-stone-400'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Bucle
            </button>

            <div className="flex items-center gap-1 bg-black border border-stone-700 rounded p-0.5 text-[11px]">
              {[8, 16, 24, 32].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setLongitudPasos(len)}
                  className={`px-2 py-1 rounded font-mono transition-colors ${
                    longitudPasos === len
                      ? 'bg-amber-600 text-black font-bold'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {len} pasos
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] font-mono text-stone-400 flex items-center gap-3 tabular-nums">
            <span>
              <strong className="text-amber-400">{todasRunasActivas.length}</strong> runas activas
            </span>
            <span className="text-emerald-400 truncate max-w-[200px]" title={firmaGodel}>
              Gödel P₃₃: {firmaGodel}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {BANDA.map((musico) => {
            const vol = volumenes[musico.id] ?? 1.0;
            const seq = pistas[musico.id] ?? [];
            const isMuted = Boolean(muteados[musico.id]);
            const isSolo = Boolean(solos[musico.id]);

            return (
              <div
                key={musico.id}
                onClick={() => setPistaActiva(musico.id)}
                className={`bg-[#1c1c1c] p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  pistaActiva === musico.id ? 'border-amber-500 shadow-md' : 'border-stone-700'
                }`}
              >
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${musico.dotColor}`} />
                    <span className="font-bold text-sm text-stone-100">{musico.nombre}</span>
                    <span className="text-xs text-stone-400">
                      ({PRESETS_INSTRUMENTOS[musico.instrumento].nombre})
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => rellenarPatronBase(musico.id)}
                      className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-[11px] text-amber-300"
                      title="Generar patrón rúnico base P₃₃ para esta pista"
                    >
                      + Patrón Base
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setMuteados((prev) => ({ ...prev, [musico.id]: !prev[musico.id] }))
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border flex items-center gap-1 ${
                        isMuted
                          ? 'bg-red-950 border-red-700 text-red-300'
                          : 'bg-black border-stone-700 text-stone-400 hover:text-stone-200'
                      }`}
                      title="Silenciar pista"
                    >
                      {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      M
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSolos((prev) => ({ ...prev, [musico.id]: !prev[musico.id] }))
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                        isSolo
                          ? 'bg-amber-600 border-amber-400 text-black'
                          : 'bg-black border-stone-700 text-stone-400 hover:text-stone-200'
                      }`}
                      title="Solo pista"
                    >
                      S
                    </button>

                    <label className="flex items-center gap-1.5 text-[11px] text-stone-400">
                      <span className="w-9 text-right tabular-nums">{Math.round(vol * 100)}%</span>
                      <input
                        type="range"
                        min="0"
                        max="1.2"
                        step="0.05"
                        value={vol}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setVolumenes((prev) => ({ ...prev, [musico.id]: val }));
                        }}
                        className="w-20"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => limpiarPista(musico.id)}
                      className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1"
                      title="Vaciar toda la pista"
                    >
                      <Trash2 className="w-3 h-3" />
                      Limpiar
                    </button>
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragTrackHover(musico.id);
                  }}
                  onDragLeave={() => {
                    if (dragTrackHover === musico.id) setDragTrackHover(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragTrackHover(null);
                    setDragTarget(null);
                    const payload = leerDrag(e);
                    if (!payload) return;
                    if (payload.source === 'palette') {
                      agregarAlFinalOPrimerSilencio(musico.id, payload.glifo);
                    } else {
                      colocarEnSlot(musico.id, seq.length, payload);
                    }
                  }}
                  className={`bg-black/75 rounded p-2 border transition-colors ${
                    dragTrackHover === musico.id
                      ? 'border-amber-500/80 bg-amber-950/15'
                      : 'border-stone-800'
                  }`}
                >
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {Array.from({ length: pasosVisibles }, (_, i) => {
                      const glifo = seq[i] ?? '·';
                      const esRuna = glifo !== '·';
                      const runaObj = esRuna ? buscarRunaPorGlifo(glifo) : null;
                      const isPlayhead = pasoPlayhead === i;
                      const isDropHere =
                        dragTarget?.pistaId === musico.id && dragTarget.index === i;

                      return (
                        <div
                          key={i}
                          draggable={esRuna}
                          onDragStart={(e) => {
                            if (!esRuna) return;
                            e.stopPropagation();
                            serializarDrag(e, {
                              source: 'track',
                              glifo,
                              fromPista: musico.id,
                              fromIndex: i,
                            });
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragTarget({ pistaId: musico.id, index: i });
                          }}
                          onDragLeave={() => {
                            if (dragTarget?.pistaId === musico.id && dragTarget.index === i) {
                              setDragTarget(null);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragTarget(null);
                            setDragTrackHover(null);
                            const payload = leerDrag(e);
                            if (payload) {
                              colocarEnSlot(musico.id, i, payload);
                            }
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPistaActiva(musico.id);
                            if (esRuna) {
                              audicionarGlifo(musico.id, glifo, i);
                            } else {
                              colocarEnSlot(musico.id, i, {
                                source: 'palette',
                                glifo: runaInspeccionada.glyph,
                              });
                            }
                          }}
                          title={
                            runaObj
                              ? `Paso ${i + 1}: ${runaObj.nombre} (${runaObj.nota} · ${runaObj.frecuenciaHz.toFixed(1)} Hz · p=${runaObj.primo}) — Arrastrá para mover`
                              : `Paso ${i + 1}: Vacío — Arrastrá una runa o hacé clic para poner ${runaInspeccionada.glyph}`
                          }
                          className={`relative group rounded border px-1.5 py-1.5 min-h-[52px] flex flex-col items-center justify-center select-none transition-all ${
                            isDropHere
                              ? 'ring-2 ring-amber-400 border-amber-400 bg-amber-500/20 scale-[1.03]'
                              : isPlayhead
                                ? 'ring-2 ring-sky-400 border-sky-400 bg-sky-950/50'
                                : esRuna
                                  ? `${musico.chipClass} cursor-grab active:cursor-grabbing hover:brightness-110`
                                  : 'bg-stone-950/80 border-stone-800/90 hover:border-stone-600 cursor-pointer'
                          }`}
                        >
                          <span className="absolute top-0.5 left-1 text-[9px] font-mono text-stone-500">
                            {i + 1}
                          </span>

                          {esRuna && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                limpiarSlot(musico.id, i);
                              }}
                              className="opacity-0 group-hover:opacity-100 absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded bg-black/70 text-[9px] text-red-300 hover:text-red-100 flex items-center justify-center transition-opacity"
                              title="Quitar runa de este paso"
                            >
                              ×
                            </button>
                          )}

                          <span
                            className={`text-lg leading-none ${
                              esRuna ? 'text-white' : 'text-stone-700 text-sm'
                            }`}
                          >
                            {glifo}
                          </span>

                          {runaObj && (
                            <span className="text-[9px] font-mono text-stone-300/90 mt-0.5 tabular-nums">
                              {runaObj.nota}·p{runaObj.primo}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
