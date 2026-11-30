import React, { useState } from 'react';
import { Film, Upload, Play, Trash2, Plus, Sparkles, CheckCircle2, AlertCircle, RotateCcw, Clock, Tag } from 'lucide-react';
import { MediaClip, LocalSponsorSpot } from '../types';

const LOCAL_SPONSORS_PRESETS: LocalSponsorSpot[] = [
  {
    id: 'spot-skald-records',
    name: 'Skald Records // Vinilo & Álbum P₃₃',
    category: 'COMERCIAL',
    sponsor: 'Skald Records Nordic',
    duration: '00:25',
    durationSeconds: 25,
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    tagline: 'Vals Hringwegas y Baldur’s Fall en edición máster 24-bit.',
  },
  {
    id: 'spot-futhark-forge',
    name: 'Taller Futhark // Forja & Amuletos',
    category: 'COMERCIAL',
    sponsor: 'Artesanía Futhark Nordic',
    duration: '00:20',
    durationSeconds: 20,
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    tagline: 'Piezas rúnicas talladas en bronce envejecido y plata nórdica.',
  },
  {
    id: 'spot-pauta-prime',
    name: 'Pauta Spot Prime 30s // Anunciantes',
    category: 'COMERCIAL',
    sponsor: 'Departamento Comercial GALDR TV',
    duration: '00:30',
    durationSeconds: 30,
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    tagline: 'Tu marca en rotación 24h con zócalo comercial y QR en vivo.',
  },
  {
    id: 'spot-promo-galdr',
    name: 'Ident Institucional // GALDR TV Nordic',
    category: 'PROMO',
    sponsor: 'GALDR TV P₃₃',
    duration: '00:30',
    durationSeconds: 30,
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    tagline: 'Televisora Nórdica Procedural sobre Motor Broadcast CRISTAL TV.',
  },
];

interface MediaPoolManagerProps {
  clips?: MediaClip[];
  activeClipId?: string;
  autoReturnToStudio?: boolean;
  onToggleAutoReturn?: () => void;
  onAddClip: (clip: MediaClip) => void;
  onRemoveClip: (id: string) => void;
  onPlayClipOnAir: (clip: MediaClip) => void;
}

export const MediaPoolManager: React.FC<MediaPoolManagerProps> = ({
  clips = [],
  activeClipId,
  autoReturnToStudio = true,
  onToggleAutoReturn,
  onAddClip,
  onRemoveClip,
  onPlayClipOnAir,
}) => {
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<MediaClip['category']>('COMERCIAL');
  const [fileUrl, setFileUrl] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const newClip: MediaClip = {
      id: `clip-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, '').toUpperCase(),
      duration: '00:30',
      durationSeconds: 30,
      url: objectUrl,
      category: customCategory,
      isLocal: true,
    };

    onAddClip(newClip);
  };

  const handleUrlAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !fileUrl.trim()) return;

    const newClip: MediaClip = {
      id: `clip-${Date.now()}`,
      title: customTitle.trim().toUpperCase(),
      duration: '00:30',
      durationSeconds: 30,
      url: fileUrl.trim(),
      category: customCategory,
      isLocal: false,
    };

    onAddClip(newClip);
    setCustomTitle('');
    setFileUrl('');
  };

  const handlePlaySponsorPreset = (spot: LocalSponsorSpot) => {
    const clip: MediaClip = {
      id: spot.id,
      title: spot.name,
      duration: spot.duration,
      durationSeconds: spot.durationSeconds,
      url: spot.url,
      category: spot.category as any,
      sponsor: spot.sponsor,
    };
    onPlayClipOnAir(clip);
  };

  return (
    <div className="w-full bg-[#0a0a0f] border-2 border-[#1c1c2b] rounded-xl p-4 sm:p-5 my-4 shadow-[0_0_30px_rgba(0,0,0,0.8)] font-mono select-none">
      <div className="flex flex-wrap items-center justify-between pb-3 mb-4 border-b border-gray-900 gap-2">
        <div className="flex items-center gap-2">
          <Film className="w-5 h-5 text-purple-400 animate-pulse" />
          <h2 className="text-white font-black text-sm uppercase tracking-widest flex items-center gap-2">
            <span>BANCO DE CONTENIDOS Y COMERCIALES (MEDIA POOL & ADS)</span>
          </h2>
        </div>

        {/* Auto Return Toggle */}
        <div className="flex items-center gap-2">
          {onToggleAutoReturn && (
            <button
              onClick={onToggleAutoReturn}
              className={`text-xs px-3 py-1 rounded-lg border font-bold flex items-center gap-1.5 transition-all ${
                autoReturnToStudio
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                  : 'bg-gray-900 text-gray-400 border-gray-700'
              }`}
              title="Al terminar el comercial, regresa automáticamente la señal al estudio (CAM 1)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{autoReturnToStudio ? 'AUTO-RETORNO AL ESTUDIO (ON)' : 'AUTO-RETORNO (OFF)'}</span>
            </button>
          )}

          <span className="text-xs text-purple-300 bg-purple-950/60 px-2.5 py-1 rounded border border-purple-800">
            SEÑAL 4: MEDIA
          </span>
        </div>
      </div>

      {/* QUICK LAUNCH: RONDA DE PAUTA COMERCIAL GALDR TV NORDIC */}
      <div className="mb-4 bg-[#06060c] p-3.5 rounded-xl border border-amber-500/30">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-black text-amber-400 uppercase flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            RONDA RÁPIDA DE PAUTA COMERCIAL (MARCAS NORDIC)
          </span>
          <span className="text-[10px] text-gray-500">1-CLIC LANZAMIENTO EN AIRE</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {LOCAL_SPONSORS_PRESETS.map((spot) => {
            const isSpotActive = activeClipId === spot.id;
            return (
              <div
                key={spot.id}
                className={`p-2.5 rounded-lg border text-left flex flex-col justify-between gap-1.5 transition-all ${
                  isSpotActive
                    ? 'bg-red-950/50 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                    : 'bg-[#0f0f1c] border-gray-800 hover:border-purple-500'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-[10px] text-amber-400 font-bold uppercase truncate">
                    {spot.sponsor}
                  </span>
                  <span className="text-[9px] bg-purple-900 text-purple-200 px-1 rounded font-mono">
                    {spot.duration}
                  </span>
                </div>
                <p className="text-[10px] text-gray-400 line-clamp-2">{spot.tagline}</p>
                <button
                  onClick={() => handlePlaySponsorPreset(spot)}
                  className={`w-full py-1 text-[10px] font-black rounded flex items-center justify-center gap-1 mt-1 transition-all ${
                    isSpotActive
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-purple-700 hover:bg-purple-600 text-white shadow'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{isSpotActive ? 'EN AIRE 🔴' : 'LANZAR SPOT'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: FILE UPLOADER & LINK FORM */}
        <div className="bg-[#050508] p-4 rounded-xl border border-gray-800 flex flex-col justify-between">
          <div>
            <h3 className="text-purple-400 font-bold text-xs uppercase mb-3 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-purple-400" />
              CARGAR COMERCIAL O SPOT LOCAL
            </h3>

            {/* Drag & Drop File Picker */}
            <div className="border-2 border-dashed border-gray-800 hover:border-purple-500 rounded-lg p-4 text-center cursor-pointer transition-colors bg-[#0a0a12] mb-4 relative">
              <input
                type="file"
                accept="video/mp4,video/webm"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-8 h-8 text-purple-400 mx-auto mb-2 animate-bounce" />
              <p className="text-xs text-gray-200 font-bold">
                Haz clic o arrastra un archivo de video MP4 / WebM
              </p>
              <p className="text-[10px] text-gray-500 my-1">
                Spots de marcas nórdicas, lanzamientos de Skald Records e idents P₃₃.
              </p>
            </div>

            {/* URL Link Option */}
            <form onSubmit={handleUrlAdd} className="space-y-2 text-xs">
              <div>
                <label className="text-gray-400 text-[10px] block mb-1">Categoría:</label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as any)}
                  className="w-full bg-[#111118] border border-gray-800 text-white p-2 rounded outline-none"
                >
                  <option value="HIMNO">ᚱ APERTURA NORDIC / IDENT P₃₃</option>
                  <option value="PELICULA">🎬 SAGA PROCEDURAL / CINE</option>
                  <option value="NOVELA">⚔️ CAPÍTULO EDDA / HEIMSKRINGLA</option>
                  <option value="NOTICIA">📡 NOTICIERO & CIENCIA ABIERTA</option>
                  <option value="DOCUMENTAL">ᚱ DOCUMENTAL NORDIC / ÆNGLISC</option>
                  <option value="COMERCIAL">📢 SPOT PUBLICITARIO / PAUTA 30s</option>
                  <option value="PROMO">⭐ PROMO / SKALD RECORDS</option>
                  <option value="INTRO">🎵 CORTINILLA / INTRODUCCIÓN</option>
                </select>
              </div>

              <div>
                <label className="text-gray-400 text-[10px] block mb-1">Nombre del Comercial:</label>
                <input
                  type="text"
                  placeholder="EJ: SPOT SKALD RECORDS 30s"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-[#111118] border border-gray-800 focus:border-purple-500 text-white p-2 rounded outline-none"
                />
              </div>

              <div>
                <label className="text-gray-400 text-[10px] block mb-1">URL de Video (si es remoto):</label>
                <input
                  type="url"
                  placeholder="https://servidor.com/video.mp4"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  className="w-full bg-[#111118] border border-gray-800 focus:border-purple-500 text-white p-2 rounded outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-purple-700 hover:bg-purple-600 text-white font-bold rounded flex items-center justify-center gap-1 shadow mt-2"
              >
                <Plus className="w-4 h-4" /> AGREGAR A LA BIBLIOTECA
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: CLIPS LIBRARY GRID & AIR TRIGGER BUTTONS */}
        <div className="lg:col-span-2 bg-[#050508] p-4 rounded-xl border border-gray-800">
          <h3 className="text-white font-bold text-xs uppercase mb-3 flex items-center justify-between">
            <span>BIBLIOTECA DE CLIPS Y COMERCIALES DISPONIBLES</span>
            <span className="text-purple-400 text-[10px]">{clips.length} VIDEOS</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {clips.map((clip) => {
              const isActive = clip.id === activeClipId;
              return (
                <div
                  key={clip.id}
                  className={`p-3 rounded-lg border flex flex-col justify-between transition-all ${
                    isActive
                      ? 'bg-purple-950/40 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                      : 'bg-[#0a0a12] border-gray-900 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[9px] bg-purple-900 text-purple-200 px-1.5 py-0.5 rounded font-black uppercase block w-max mb-1">
                        {clip.category}
                      </span>
                      <h4 className="text-xs font-bold text-white truncate max-w-[180px]">
                        {clip.title}
                      </h4>
                    </div>

                    <button
                      onClick={() => onRemoveClip(clip.id)}
                      className="text-gray-600 hover:text-red-500 p-1"
                      title="Eliminar clip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-900">
                    <span className="text-[10px] text-gray-500">{clip.duration}</span>

                    <button
                      onClick={() => onPlayClipOnAir(clip)}
                      className={`px-3 py-1.5 text-xs font-bold rounded flex items-center gap-1.5 transition-all ${
                        isActive
                          ? 'bg-red-600 text-white animate-pulse shadow'
                          : 'bg-purple-600 hover:bg-purple-500 text-white shadow'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isActive ? 'EN AIRE 🔴' : 'LANZAR EN AIRE'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
