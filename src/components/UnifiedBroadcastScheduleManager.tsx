import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload,
  Film,
  Clock,
  Tag,
  Trash2,
  ArrowUp,
  ArrowDown,
  Play,
  CheckCircle2,
  Sparkles,
  Sliders,
  Plus,
  Layers,
  X,
  Copy,
  Zap,
  FolderOpen,
  Eye,
  AlertCircle,
  Tv,
  Radio,
  RefreshCw,
  HardDrive,
  ListPlus,
  Calendar,
  Volume2,
  SkipForward,
  PlayCircle,
  Repeat,
  Flame,
  Check,
} from 'lucide-react';
import { ScheduleItem, PlayoutMode } from '../types';
import {
  StoredLocalVideo,
  getAllStoredVideos,
  saveStoredVideo,
  updateStoredVideo,
  deleteStoredVideo,
  clearAllStoredVideos,
} from '../utils/localVideoDb';

interface UnifiedBroadcastScheduleManagerProps {
  onScheduleUpdated: (items: ScheduleItem[]) => void;
  onPlayDirectVideo?: (url: string, title: string, sponsor?: string, category?: string) => void;
  currentlyPlayingVideoId?: string | null;
  currentProgramTitle?: string;
  currentSponsor?: string;
  playoutMode?: PlayoutMode | 'loop';
  onTogglePlayoutMode?: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: StoredLocalVideo['category']; label: string; icon: string; badgeColor: string }> = [
  { value: 'NOTICIAS', label: 'Noticias / Informativo', icon: '📰', badgeColor: 'bg-blue-900/60 text-blue-300 border-blue-500/40' },
  { value: 'CINE_CLASICO', label: 'Película / Cine Clásico', icon: '🎬', badgeColor: 'bg-amber-900/60 text-amber-300 border-amber-500/40' },
  { value: 'NOVELA', label: 'Telenovela / Serie', icon: '📺', badgeColor: 'bg-pink-900/60 text-pink-300 border-pink-500/40' },
  { value: 'REALITY_SHOW', label: 'Reality / Shopping en Vivo', icon: '🛍️', badgeColor: 'bg-emerald-900/60 text-emerald-300 border-emerald-500/40' },
  { value: 'DOCUMENTAL', label: 'Documental / Reportaje', icon: '🌍', badgeColor: 'bg-cyan-900/60 text-cyan-300 border-cyan-500/40' },
  { value: 'DEPORTES', label: 'Deportes / Torneo', icon: '⚽', badgeColor: 'bg-green-900/60 text-green-300 border-green-500/40' },
  { value: 'MUSICAL', label: 'Musical / Concierto', icon: '🎵', badgeColor: 'bg-purple-900/60 text-purple-300 border-purple-500/40' },
  { value: 'PUBLICIDAD', label: 'Publicidad / Spot', icon: '📢', badgeColor: 'bg-yellow-900/60 text-yellow-300 border-yellow-500/40' },
  { value: 'CULTURA', label: 'Cultura / Institucional', icon: '🏛️', badgeColor: 'bg-indigo-900/60 text-indigo-300 border-indigo-500/40' },
  { value: 'ESPECIAL', label: 'Especial / Cobertura', icon: '⭐', badgeColor: 'bg-rose-900/60 text-rose-300 border-rose-500/40' },
];

export const UnifiedBroadcastScheduleManager: React.FC<UnifiedBroadcastScheduleManagerProps> = ({
  onScheduleUpdated,
  onPlayDirectVideo,
  currentlyPlayingVideoId,
  currentProgramTitle,
  currentSponsor,
  playoutMode = 'loop',
  onTogglePlayoutMode,
}) => {
  const [allVideos, setAllVideos] = useState<StoredLocalVideo[]>([]);
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);
  const [totalDaysCount, setTotalDaysCount] = useState<number>(1); // Días flexibles (inicia en 1 día, ampliable libremente)
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Time cascade settings
  const [cascadeStartTime, setCascadeStartTime] = useState<string>('06:00');

  // Real-time clock & next event countdown
  const [clockTimeStr, setClockTimeStr] = useState<string>('');
  const [clockSecondsStr, setClockSecondsStr] = useState<string>('');

  // Video preview modal
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');

  const singleFileInputRef = useRef<HTMLInputElement>(null);

  // Live real-time clock ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClockTimeStr(
        now.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false })
      );
      setClockSecondsStr(String(now.getSeconds()).padStart(2, '0'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Load videos from persistent IndexedDB vault on mount
  useEffect(() => {
    loadVault();
  }, []);

  const loadVault = async () => {
    setIsLoading(true);
    try {
      const list = await getAllStoredVideos();
      setAllVideos(list);

      // Calcular cantidad de días según los videos guardados (mínimo 1 día)
      const maxDay = list.reduce((max, v) => Math.max(max, v.dayOffset || 0), 0);
      setTotalDaysCount(Math.max(1, maxDay + 1));

      syncToSchedule(list);
    } catch (err) {
      console.error('Error loading vault videos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Convert stored videos into master ScheduleItem format and notify parent
  const syncToSchedule = (videos: StoredLocalVideo[]) => {
    const today = new Date();
    const formatted: ScheduleItem[] = videos.map((v) => {
      const d = new Date(today);
      d.setDate(d.getDate() + (v.dayOffset || 0));
      const dateStr = d.toISOString().split('T')[0];

      return {
        id: v.id,
        dayOffset: v.dayOffset || 0,
        dateStr,
        time: v.time,
        title: v.title,
        type: v.category,
        description: `Emisión de ${v.title} en GALDR TV Nordic.`,
        sponsor: v.sponsor || 'GALDR TV Nordic',
        mediaUrl: v.objectUrl || '',
        videoFileName: v.fileName,
        videoDuration: v.durationStr,
        videoDurationSeconds: v.durationSeconds,
        items: [
          {
            id: `clip-${v.id}`,
            title: v.title,
            type: 'PROGRAMA',
            duration: v.durationStr,
            durationSeconds: v.durationSeconds,
            mediaUrl: v.objectUrl || '',
            videoFileName: v.fileName,
            sponsor: v.sponsor || 'GALDR TV Nordic',
          },
        ],
      };
    });

    onScheduleUpdated(formatted);
  };

  // Filter videos for currently selected Day Tab
  const currentDayVideos = useMemo(() => {
    return allVideos
      .filter((v) => (v.dayOffset ?? 0) === selectedDayOffset)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }, [allVideos, selectedDayOffset]);

  // Helper: Format seconds to MM:SS or HH:MM:SS
  const formatSeconds = (sec: number): string => {
    if (!sec || isNaN(sec)) return '00:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Helper: Calculate next consecutive start time for current day
  const calculateNextTimeForDay = (videosInDay: StoredLocalVideo[]): string => {
    if (videosInDay.length === 0) return '06:00';
    const last = videosInDay[videosInDay.length - 1];
    let [h, m] = (last.time || '06:00').split(':').map((v) => parseInt(v) || 0);

    const durMin = Math.ceil((last.durationSeconds || 1800) / 60);
    m += durMin;
    while (m >= 60) {
      m -= 60;
      h = (h + 1) % 24;
    }
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  // Upload ONE video directly without freezing/saturating
  const handleSingleFileUpload = async (file: File) => {
    if (!file) return;

    setIsUploading(true);
    setStatusMessage(`Guardando ${file.name} en videoteca local...`);

    try {
      const objectUrl = URL.createObjectURL(file);
      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.src = objectUrl;

      const durationSeconds = await new Promise<number>((resolve) => {
        const timer = setTimeout(() => resolve(1800), 4000);
        tempVideo.onloadedmetadata = () => {
          clearTimeout(timer);
          resolve(Math.round(tempVideo.duration) || 1800);
        };
        tempVideo.onerror = () => {
          clearTimeout(timer);
          resolve(1800);
        };
      });

      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_.-]+/g, ' ')
        .toUpperCase();

      const nextTime = calculateNextTimeForDay(currentDayVideos);

      const newEntry: StoredLocalVideo = {
        id: `vid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        fileName: file.name,
        title: cleanTitle,
        blob: file,
        objectUrl,
        durationStr: formatSeconds(durationSeconds),
        durationSeconds,
        category: 'CINE_CLASICO',
        sponsor: 'GALDR TV Nordic',
        time: nextTime,
        dayOffset: selectedDayOffset,
        orderIndex: currentDayVideos.length,
        createdAt: Date.now(),
      };

      await saveStoredVideo(newEntry);

      const updated = [...allVideos, newEntry];
      setAllVideos(updated);
      syncToSchedule(updated);

      setStatusMessage(`✅ Video "${cleanTitle}" guardado para el Día ${selectedDayOffset + 1}.`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error('Error saving video:', err);
      setStatusMessage('❌ Error al procesar el archivo');
    } finally {
      setIsUploading(false);
    }
  };

  // Recalculate times in cascading order for current day
  const handleCascadeDayTimes = async (startTime: string = cascadeStartTime) => {
    let [h, m] = startTime.split(':').map((v) => parseInt(v) || 0);

    const otherDays = allVideos.filter((v) => (v.dayOffset ?? 0) !== selectedDayOffset);
    const updatedDay = currentDayVideos.map((video, idx) => {
      const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const durMin = Math.ceil((video.durationSeconds || 1800) / 60);

      m += durMin;
      while (m >= 60) {
        m -= 60;
        h = (h + 1) % 24;
      }

      return {
        ...video,
        time: timeStr,
        orderIndex: idx,
      };
    });

    for (const v of updatedDay) {
      await updateStoredVideo(v.id, { time: v.time, orderIndex: v.orderIndex });
    }

    const combined = [...otherDays, ...updatedDay];
    setAllVideos(combined);
    syncToSchedule(combined);
    setStatusMessage('⚡ Horarios de emisión recalculados en cascada');
    setTimeout(() => setStatusMessage(null), 2500);
  };

  // Reorder Item Up or Down
  const handleMove = async (indexInDay: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? indexInDay - 1 : indexInDay + 1;
    if (targetIndex < 0 || targetIndex >= currentDayVideos.length) return;

    const copyDay = [...currentDayVideos];
    const temp = copyDay[indexInDay];
    copyDay[indexInDay] = copyDay[targetIndex];
    copyDay[targetIndex] = temp;

    copyDay.forEach((v, idx) => {
      v.orderIndex = idx;
    });

    for (const v of copyDay) {
      await updateStoredVideo(v.id, { orderIndex: v.orderIndex });
    }

    const otherDays = allVideos.filter((v) => (v.dayOffset ?? 0) !== selectedDayOffset);
    const combined = [...otherDays, ...copyDay];
    setAllVideos(combined);
    syncToSchedule(combined);
  };

  // Update specific video properties (Title, Category, Time, Sponsor)
  const handleUpdateField = async (id: string, updates: Partial<StoredLocalVideo>) => {
    await updateStoredVideo(id, updates);
    const updated = allVideos.map((v) => (v.id === id ? { ...v, ...updates } : v));
    setAllVideos(updated);
    syncToSchedule(updated);
  };

  // Delete single video
  const handleDeleteVideo = async (id: string) => {
    await deleteStoredVideo(id);
    const updated = allVideos.filter((v) => v.id !== id);
    setAllVideos(updated);
    syncToSchedule(updated);
  };

  // Clear current day only
  const handleClearCurrentDay = async () => {
    if (confirm(`¿Borrar los ${currentDayVideos.length} videos programados para el Día ${selectedDayOffset + 1}?`)) {
      for (const v of currentDayVideos) {
        await deleteStoredVideo(v.id);
      }
      const remaining = allVideos.filter((v) => (v.dayOffset ?? 0) !== selectedDayOffset);
      setAllVideos(remaining);
      syncToSchedule(remaining);
      setStatusMessage(`🗑️ Día ${selectedDayOffset + 1} vaciado.`);
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  // Clear ALL schedule and vault
  const handleClearAllScheduleAndVault = async () => {
    if (confirm('⚠️ ¿BORRAR TODA LA PROGRAMACIÓN Y VACIAR LA VIDEOTECA LOCAL?')) {
      await clearAllStoredVideos();
      setAllVideos([]);
      setTotalDaysCount(1);
      setSelectedDayOffset(0);
      syncToSchedule([]);
      try {
        localStorage.removeItem('galdr_tv_schedule_v1');
        localStorage.removeItem('cristal_tv_schedule_v7');
        localStorage.removeItem('cristal_tv_schedule_v6');
        localStorage.removeItem('cristal_tv_schedule_v5');
      } catch (_) {}
      setStatusMessage('🗑️ Toda la programación ha sido eliminada por completo.');
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // Add next day flexibly (Día 2, Día 3, Día 4...)
  const handleAddNewDay = () => {
    const nextDay = totalDaysCount;
    setTotalDaysCount(nextDay + 1);
    setSelectedDayOffset(nextDay);
    setStatusMessage(`📅 Se ha creado el Día ${nextDay + 1}. Ahora puedes programar videos para este día.`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Copiar la programación del día actual hacia el día siguiente
  const handleCopyDayToNext = async () => {
    if (currentDayVideos.length === 0) {
      alert('No hay videos en este día para copiar.');
      return;
    }

    const targetDay = selectedDayOffset + 1;
    if (targetDay >= totalDaysCount) {
      setTotalDaysCount(targetDay + 1);
    }

    setIsLoading(true);
    try {
      const newClones: StoredLocalVideo[] = [];
      for (let i = 0; i < currentDayVideos.length; i++) {
        const orig = currentDayVideos[i];
        const clone: StoredLocalVideo = {
          ...orig,
          id: `vid-d${targetDay}-${i}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          dayOffset: targetDay,
          orderIndex: i,
          createdAt: Date.now(),
        };
        await saveStoredVideo(clone);
        newClones.push(clone);
      }

      const updated = [...allVideos, ...newClones];
      setAllVideos(updated);
      syncToSchedule(updated);
      setSelectedDayOffset(targetDay);
      setStatusMessage(`✅ Programación copiada exitosamente al Día ${targetDay + 1}.`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error('Error copying day:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Dynamic Day Tabs generator according to totalDaysCount
  const dayTabs = useMemo(() => {
    const tabs = [];
    const today = new Date();
    const dayNames = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

    for (let i = 0; i < totalDaysCount; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dayName = i === 0 ? 'HOY (DÍA 1)' : i === 1 ? 'MAÑANA (DÍA 2)' : `DÍA ${i + 1} (${dayNames[d.getDay()]})`;
      const dateShort = `${d.getDate()}/${d.getMonth() + 1}`;
      const count = allVideos.filter((v) => (v.dayOffset ?? 0) === i).length;
      tabs.push({ offset: i, label: dayName, dateStr: dateShort, count });
    }
    return tabs;
  }, [allVideos, totalDaysCount]);

  return (
    <div className="bg-[#050914] border-2 border-cyan-500/50 rounded-2xl p-4 sm:p-5 text-left shadow-[0_0_50px_rgba(6,182,212,0.18)] space-y-4">
      {/* 1. MASTER HEADER: ON-AIR STATUS, CLOCK, AUTOMATION MODE */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#142042]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-700 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.5)]">
            <Tv className="w-6 h-6 text-black" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-wider">
                PARRILLA & VIDEOTECA MAESTRA
              </h2>
              <span className="inline-flex items-center gap-1 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                PLAYOUT EN VIVO
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Gestión libre día a día (Día 1, Día 2, Día 3...). Sube tus videos uno a uno sin saturar la memoria y programa a tu propio ritmo.
            </p>
          </div>
        </div>

        {/* Real-time Clock & Playout Automation Mode */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Studio Clock */}
          <div className="bg-[#091024] border border-cyan-500/40 px-3 py-1.5 rounded-xl flex items-center gap-2 shadow-inner">
            <Clock className="w-4 h-4 text-cyan-400" />
            <div className="font-mono text-xs">
              <span className="text-gray-400">HORA UTC-5: </span>
              <span className="text-cyan-300 font-black text-sm">{clockTimeStr}</span>
              <span className="text-cyan-500 text-[10px]">:{clockSecondsStr}</span>
            </div>
          </div>

          {/* Automation Loop Toggle */}
          {onTogglePlayoutMode && (
            <button
              type="button"
              onClick={onTogglePlayoutMode}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                playoutMode === 'loop'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'bg-[#0e1631] text-gray-300 border-gray-700 hover:border-gray-500'
              }`}
              title="Cambiar entre Emisión Continua en Bucle o Control Manual"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>{playoutMode === 'loop' ? 'BUCLE AUTOMÁTICO ACTIVO' : 'MODO MANUAL'}</span>
            </button>
          )}

          {/* Wipe all button */}
          {allVideos.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllScheduleAndVault}
              className="px-3 py-1.5 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-600/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
              title="Eliminar todos los videos y reiniciar la programación"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>BORRAR TODO</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. DYNAMIC DAY TABS STRIP (DÍA 1, DÍA 2, DÍA 3... + BOTÓN AGREGAR DÍA) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#142042] custom-scrollbar">
        {dayTabs.map((tab) => {
          const isSelected = selectedDayOffset === tab.offset;
          return (
            <button
              key={tab.offset}
              type="button"
              onClick={() => setSelectedDayOffset(tab.offset)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex flex-col items-center min-w-[90px] border ${
                isSelected
                  ? 'bg-gradient-to-b from-cyan-500 to-blue-600 text-black border-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.4)] font-black'
                  : 'bg-[#091024] text-gray-400 border-[#142042] hover:bg-[#0f1b3d] hover:text-white'
              }`}
            >
              <span className="text-[11px] leading-tight">{tab.label}</span>
              <span className={`text-[9px] font-mono opacity-80 ${isSelected ? 'text-black font-bold' : 'text-gray-500'}`}>
                {tab.dateStr}
              </span>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded-full mt-0.5 font-mono ${
                  isSelected ? 'bg-black/30 text-black' : tab.count > 0 ? 'bg-cyan-950 text-cyan-400' : 'text-gray-600'
                }`}
              >
                {tab.count} vids
              </span>
            </button>
          );
        })}

        {/* Botón para agregar el siguiente día libremente */}
        <button
          type="button"
          onClick={handleAddNewDay}
          className="px-3 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 bg-[#0e1938] hover:bg-cyan-950 text-cyan-300 border border-cyan-500/40 hover:border-cyan-400 transition-all"
          title="Crear un nuevo día en la programación (Día 2, Día 3, Día 4...)"
        >
          <Plus className="w-4 h-4" />
          <span>+ AGREGAR DÍA {totalDaysCount + 1}</span>
        </button>
      </div>

      {/* 3. TOOLBAR: UPLOAD 1-BY-1, CASCADE TIME, COPIAR DÍA */}
      <div className="bg-[#080e22] border border-[#17254e] p-3 rounded-xl flex flex-wrap items-center justify-between gap-3">
        {/* Hidden file input */}
        <input
          ref={singleFileInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/mkv,.mp4,.webm,.mov,.m4v"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleSingleFileUpload(e.target.files[0]);
              e.target.value = '';
            }
          }}
        />

        {/* Upload Button & Day Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => singleFileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 hover:from-blue-500 hover:to-teal-300 text-black font-black px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.45)] transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4 text-black" />
            <span>+ SUBIR VIDEO AL DÍA {selectedDayOffset + 1} (MP4)</span>
          </button>

          {currentDayVideos.length > 0 && (
            <button
              type="button"
              onClick={handleCopyDayToNext}
              className="bg-[#121d3f] hover:bg-[#1a2959] text-cyan-300 border border-cyan-500/40 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow"
              title="Copiar los videos de este día al día siguiente"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>COPIAR AL DÍA {selectedDayOffset + 2}</span>
            </button>
          )}

          {currentDayVideos.length > 0 && (
            <button
              type="button"
              onClick={handleClearCurrentDay}
              className="bg-red-950/50 hover:bg-red-900/80 text-red-300 border border-red-500/30 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
              title="Vaciar solo este día seleccionado"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>LIMPIAR ESTE DÍA</span>
            </button>
          )}
        </div>

        {/* Cascade Time Settings */}
        {currentDayVideos.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-gray-300 font-bold">HORA DE ARRANQUE:</span>
            <input
              type="time"
              value={cascadeStartTime}
              onChange={(e) => {
                setCascadeStartTime(e.target.value);
                handleCascadeDayTimes(e.target.value);
              }}
              className="bg-[#111a36] border border-cyan-500/60 text-cyan-200 font-bold px-2.5 py-1.5 rounded-lg focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleCascadeDayTimes()}
              className="bg-cyan-950 border border-cyan-500/50 text-cyan-300 px-3 py-1.5 rounded-lg hover:bg-cyan-900 flex items-center gap-1 font-bold shadow"
              title="Calcular horarios consecutivos según la duración real de cada video"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>AJUSTAR EN CASCADA</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. STATUS NOTIFICATION BANNER */}
      {statusMessage && (
        <div className="bg-cyan-950/90 border border-cyan-500 text-cyan-200 px-4 py-2.5 rounded-xl text-xs font-mono flex items-center gap-2 animate-fade-in shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* 5. MAIN INTEGRATED TABLE */}
      {isLoading ? (
        <div className="p-10 text-center text-cyan-400 text-xs font-mono animate-pulse">
          Cargando videoteca y programación...
        </div>
      ) : currentDayVideos.length === 0 ? (
        /* Empty State */
        <div
          onClick={() => singleFileInputRef.current?.click()}
          className="border-2 border-dashed border-cyan-500/30 hover:border-cyan-400 bg-[#070c1e]/70 hover:bg-[#070c1e] rounded-2xl p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3"
        >
          <div className="w-14 h-14 rounded-full bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center shadow-[0_0_25px_rgba(6,182,212,0.3)]">
            <Film className="w-7 h-7 text-cyan-400 animate-pulse" />
          </div>
          <h3 className="text-base font-black text-white uppercase tracking-wider">
            NO HAY VIDEOS PROGRAMADOS PARA {selectedDayOffset === 0 ? 'HOY (DÍA 1)' : `EL DÍA ${selectedDayOffset + 1}`}
          </h3>
          <p className="text-xs text-gray-400 max-w-md">
            Haz clic aquí para subir tu video MP4 a este día. Se guardará permanentemente en tu videoteca local y podrás asignarle hora y género.
          </p>
          <span className="bg-gradient-to-r from-blue-600 to-cyan-500 text-black font-black text-xs px-5 py-2.5 rounded-xl shadow-lg">
            + SUBIR VIDEO AL DÍA {selectedDayOffset + 1} (.MP4)
          </span>
        </div>
      ) : (
        /* Unified Table */
        <div className="bg-[#070c1e] border border-[#16234b] rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0e1736] text-gray-300 font-mono border-b border-[#16234b]">
                <tr>
                  <th className="p-3 text-center w-16">ORDEN</th>
                  <th className="p-3 w-28">HORARIO</th>
                  <th className="p-3 min-w-[240px]">TÍTULO / PROGRAMA</th>
                  <th className="p-3 min-w-[200px]">CLASIFICACIÓN / GÉNERO</th>
                  <th className="p-3 w-24">DURACIÓN</th>
                  <th className="p-3 min-w-[160px]">PATROCINADOR</th>
                  <th className="p-3 text-center w-32">EMISIÓN / ACCIÓN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#131d3d]">
                {currentDayVideos.map((video, idx) => {
                  const isCurrentOnAir = currentlyPlayingVideoId === video.id;

                  return (
                    <tr
                      key={video.id}
                      className={`hover:bg-[#0c142e] transition-colors ${
                        isCurrentOnAir
                          ? 'bg-red-950/40 border-l-4 border-l-red-500'
                          : idx % 2 === 0
                          ? 'bg-[#070c1e]'
                          : 'bg-[#080e22]'
                      }`}
                    >
                      {/* Order and Reorder Buttons */}
                      <td className="p-2.5 text-center font-mono font-bold text-gray-400">
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="w-5">{idx + 1}</span>
                          <div className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => handleMove(idx, 'up')}
                              disabled={idx === 0}
                              className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                              title="Mover arriba"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(idx, 'down')}
                              disabled={idx === currentDayVideos.length - 1}
                              className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                              title="Mover abajo"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Time */}
                      <td className="p-2.5">
                        <input
                          type="time"
                          value={video.time}
                          onChange={(e) => handleUpdateField(video.id, { time: e.target.value })}
                          className="bg-[#101833] border border-cyan-500/50 text-cyan-300 font-mono font-bold px-2.5 py-1.5 rounded-lg text-xs focus:outline-none focus:border-cyan-400"
                        />
                      </td>

                      {/* Title & File Name */}
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={video.title}
                          onChange={(e) => handleUpdateField(video.id, { title: e.target.value })}
                          className="w-full bg-[#101833] border border-[#1b2850] text-white font-bold px-2.5 py-1.5 rounded-lg text-xs focus:outline-none focus:border-cyan-500"
                        />
                        <span className="text-[10px] text-gray-500 block truncate mt-0.5 font-mono">
                          📁 {video.fileName}
                        </span>
                      </td>

                      {/* Genre / Category */}
                      <td className="p-2.5">
                        <select
                          value={video.category}
                          onChange={(e) =>
                            handleUpdateField(video.id, { category: e.target.value as StoredLocalVideo['category'] })
                          }
                          className="w-full bg-[#101833] border border-[#1b2850] text-amber-300 font-bold px-2.5 py-1.5 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                        >
                          {CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat.value} value={cat.value} className="bg-[#080d21] text-white">
                              {cat.icon} {cat.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Duration */}
                      <td className="p-2.5 font-mono text-emerald-400 font-bold">
                        {video.durationStr}
                      </td>

                      {/* Sponsor */}
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={video.sponsor}
                          onChange={(e) => handleUpdateField(video.id, { sponsor: e.target.value })}
                          placeholder="Auspiciante..."
                          className="w-full bg-[#101833] border border-[#1b2850] text-gray-300 px-2.5 py-1.5 rounded-lg text-xs focus:outline-none focus:border-cyan-500"
                        />
                      </td>

                      {/* Actions: Emit Now, Preview, Delete */}
                      <td className="p-2.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Emit to Air Button */}
                          {onPlayDirectVideo && (
                            <button
                              type="button"
                              onClick={() => {
                                if (video.objectUrl) {
                                  onPlayDirectVideo(video.objectUrl, video.title, video.sponsor, video.category);
                                }
                              }}
                              className={`px-2 py-1 rounded-lg font-black text-[10px] flex items-center gap-1 transition-all ${
                                isCurrentOnAir
                                  ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-pulse'
                                  : 'bg-emerald-950 hover:bg-emerald-800 text-emerald-300 border border-emerald-600/40'
                              }`}
                              title="Emitir este video AL AIRE ahora mismo"
                            >
                              <Radio className="w-3 h-3" />
                              <span>{isCurrentOnAir ? 'AL AIRE' : 'EMITIR'}</span>
                            </button>
                          )}

                          {/* Preview in popup */}
                          <button
                            type="button"
                            onClick={() => {
                              if (video.objectUrl) {
                                setPreviewUrl(video.objectUrl);
                                setPreviewTitle(video.title);
                              }
                            }}
                            className="p-1.5 bg-[#121c3b] hover:bg-cyan-600 text-cyan-300 hover:text-white rounded-lg transition-all"
                            title="Previsualizar video"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeleteVideo(video.id)}
                            className="p-1.5 text-red-400 hover:text-white hover:bg-red-900/60 rounded-lg transition-all"
                            title="Eliminar de la parrilla y videoteca"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. PREVIEW VIDEO MODAL */}
      {previewUrl && (
        <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-4">
          <div className="bg-[#080d21] border border-cyan-500/50 rounded-2xl max-w-2xl w-full p-4 space-y-3">
            <div className="flex items-center justify-between text-white border-b border-gray-800 pb-2">
              <span className="font-bold text-sm truncate">🎬 PREVISUALIZACIÓN: {previewTitle}</span>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <video
              src={previewUrl}
              controls
              autoPlay
              className="w-full max-h-[60vh] bg-black rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
