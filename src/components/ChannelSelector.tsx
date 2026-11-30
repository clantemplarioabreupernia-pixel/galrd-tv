import React, { useState } from 'react';
import { Radio, Plus, Trash2, Globe, Sparkles, CheckCircle2, Tv, Play, RadioTower, Film, Flame } from 'lucide-react';
import { Channel, ChannelCategory } from '../types';
import { CHANNEL_CATEGORIES } from '../data/curatedChannels';

interface ChannelSelectorProps {
  channels?: Channel[];
  currentChannel: Channel;
  onSelectChannel: (channel: Channel, toPgm?: boolean) => void;
  onAddCustomChannel: (channel: Channel) => void;
  onRemoveCustomChannel: (id: string) => void;
}

export const ChannelSelector: React.FC<ChannelSelectorProps> = ({
  channels = [],
  currentChannel,
  onSelectChannel,
  onAddCustomChannel,
  onRemoveCustomChannel,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ChannelCategory>('TODOS');
  const [searchQuery, setSearchQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<ChannelCategory>('NOTICIAS');
  const [customUrl, setCustomUrl] = useState('');
  const [customError, setCustomError] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customUrl.trim()) {
      setCustomError('Ingresa un nombre y una URL válida (.m3u8 o .mp4)');
      return;
    }
    if (!customUrl.startsWith('http://') && !customUrl.startsWith('https://')) {
      setCustomError('La URL debe comenzar con http:// o https://');
      return;
    }

    const newChan: Channel = {
      id: `custom-${Date.now()}`,
      name: customName.trim().toUpperCase(),
      url: customUrl.trim(),
      streamUrl: customUrl.trim(),
      category: customCategory,
      isCustom: true,
      badge: 'NODO PROPIO',
      description: 'Canal incorporado manualmente por el operador.',
    };

    onAddCustomChannel(newChan);
    onSelectChannel(newChan, false);
    setCustomName('');
    setCustomUrl('');
    setCustomError('');
    setShowAddModal(false);
  };

  const filteredChannels = channels.filter((chan) => {
    const matchesCategory = selectedCategory === 'TODOS' || chan.category === selectedCategory;
    const matchesSearch =
      chan.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chan.description && chan.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (chan.category && chan.category.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="channel-selector-panel" className="w-full bg-[#0a0a0f] border-2 border-[#1c1c2b] rounded-xl p-4 sm:p-5 my-4 shadow-[0_0_30px_rgba(0,0,0,0.8)] font-mono select-none">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-3 mb-3 border-b border-gray-900 gap-2">
        <div className="flex items-center gap-2">
          <Tv className="w-5 h-5 text-amber-400 animate-pulse" />
          <div>
            <h2 className="text-white font-black text-sm uppercase tracking-widest flex items-center gap-2">
              <span>REJILLA MAESTRA DE CANALES Y SEÑALES ABIERTAS (SEÑAL 3 EXT)</span>
            </h2>
            <p className="text-[11px] text-gray-400">
              Selecciona cualquier señal para cargarla en <strong className="text-amber-400">SEÑAL 3</strong>. Puedes enviarla a <strong>PREVIO (PVW)</strong> o <strong>DIRECTO AL AIRE (PGM)</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-add-custom-signal"
            onClick={() => setShowAddModal(!showAddModal)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-black px-3 py-1.5 rounded-lg text-xs font-black transition-all shadow-[0_0_15px_rgba(245,158,11,0.3)]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>➕ AGREGAR ENLACE PROPIO (.M3U8 / MP4)</span>
          </button>
        </div>
      </div>

      {/* Category Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 mb-3 no-scrollbar">
        {CHANNEL_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          const count =
            cat.id === 'TODOS'
              ? channels.length
              : channels.filter((c) => c.category === cat.id).length;

          return (
            <button
              key={cat.id}
              id={`cat-btn-${cat.id.toLowerCase()}`}
              onClick={() => {
                setSelectedCategory(cat.id);
                // If specific category, auto tune first channel of that category
                if (cat.id !== 'TODOS') {
                  const firstOfCat = channels.find((c) => c.category === cat.id);
                  if (firstOfCat) {
                    onSelectChannel(firstOfCat, false);
                  }
                }
              }}
              className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-amber-500 text-black border-amber-400 font-black shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                  : 'bg-[#10101a] text-gray-300 border-gray-800 hover:border-gray-600 hover:text-white'
              }`}
            >
              <span>{cat.icon}</span>
              <span className="whitespace-nowrap">{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-black/20 text-black font-extrabold' : 'bg-gray-900 text-gray-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Filter Bar */}
      <div className="mb-3 flex items-center gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar canal: DW, Deportes, Himno, Novelas, Cine, RTVE..."
          className="flex-1 bg-[#111118] border border-gray-800 focus:border-amber-500 text-white px-3 py-1.5 text-xs rounded-lg outline-none"
        />
        {selectedCategory !== 'TODOS' && (
          <button
            onClick={() => setSelectedCategory('TODOS')}
            className="px-2.5 py-1.5 bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white text-xs rounded-lg border border-gray-800"
          >
            Ver Todos
          </button>
        )}
      </div>

      {/* Channels Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
        {filteredChannels.map((chan) => {
          const isActive = chan.id === currentChannel.id;
          return (
            <div
              key={chan.id}
              id={`channel-card-${chan.id}`}
              onClick={() => onSelectChannel(chan, false)}
              className={`p-3 rounded-xl border flex flex-col justify-between transition-all relative cursor-pointer ${
                isActive
                  ? 'bg-amber-950/40 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.3)] ring-1 ring-amber-400'
                  : 'bg-[#06060c] border-gray-800 hover:border-amber-700/60 hover:bg-[#0c0c14]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider ${
                      chan.category === 'NOTICIAS'
                        ? 'bg-blue-950 text-blue-300 border border-blue-800'
                        : chan.category === 'INSTITUCIONAL'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : chan.category === 'CULTURA'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : chan.category === 'CIENCIA'
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                        : 'bg-stone-900 text-stone-300 border border-stone-700'
                    }`}
                  >
                    {chan.badge || chan.category}
                  </span>

                  {chan.isCustom && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCustomChannel(chan.id);
                      }}
                      className="text-gray-600 hover:text-red-500 p-1"
                      title="Eliminar señal personalizada"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <h3 className="text-xs font-bold text-white leading-tight mb-1 truncate flex items-center gap-1.5">
                  {isActive && <RadioTower className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />}
                  <span>{chan.name}</span>
                </h3>

                <p className="text-[10px] text-gray-400 leading-normal line-clamp-2">
                  {chan.description || 'Señal de televisión continua de alta fidelidad.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-1.5 mt-2.5 pt-2 border-t border-gray-900/80">
                <div className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isActive ? 'bg-amber-400 animate-ping' : 'bg-gray-700'
                    }`}
                  ></span>
                  <span className="text-[9px] text-gray-400 font-bold">
                    {isActive ? 'CH 3 ACTIVO' : 'DISPONIBLE'}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectChannel(chan, false);
                    }}
                    className={`px-2 py-1 text-[10px] font-bold rounded flex items-center gap-1 transition-all ${
                      isActive
                        ? 'bg-amber-500 text-black shadow'
                        : 'bg-[#12121c] hover:bg-amber-600 hover:text-black text-amber-300 border border-amber-800/60'
                    }`}
                    title="Cargar señal en Previas (PVW)"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>PVW</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectChannel(chan, true);
                    }}
                    className="px-2 py-1 text-[10px] font-bold rounded flex items-center gap-1 bg-red-950/80 hover:bg-red-600 text-red-300 hover:text-white border border-red-800 transition-all shadow"
                    title="Poner inmediatamente en vivo en Salida de Programa (PGM)"
                  >
                    <Flame className="w-2.5 h-2.5 text-red-400 group-hover:text-white" />
                    <span>AL AIRE</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal / Inline Form for Custom Stream Input */}
      {showAddModal && (
        <form
          onSubmit={handleAddSubmit}
          className="mt-4 p-4 bg-[#050508] border border-amber-500/50 rounded-xl text-left font-mono shadow-[0_0_20px_rgba(245,158,11,0.2)]"
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-amber-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-amber-400" />
              SINTONIZAR ENLACE PROPIO (.M3U8 / MP4)
            </h3>
            <span className="text-[10px] text-gray-400">Omega Vision IPTV Engine</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-2 text-xs">
            <div>
              <label className="text-[11px] text-gray-400 block mb-1">Categoría:</label>
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as any)}
                className="w-full bg-[#111118] border border-gray-800 text-amber-400 p-2 rounded outline-none"
              >
                <option value="NOTICIAS">NOTICIAS PÚBLICAS</option>
                <option value="INSTITUCIONAL">INSTITUCIONAL & PÚBLICO</option>
                <option value="CULTURA">ECUADOR & CULTURA</option>
                <option value="CIENCIA">CIENCIA & PLANETA</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-gray-400 block mb-1">Nombre del Canal:</label>
              <input
                type="text"
                placeholder="EJ: CANAL INSTITUCIONAL / SEÑAL PÚBLICA"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full bg-[#111118] border border-gray-800 focus:border-amber-500 text-white p-2 rounded outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] text-gray-400 block mb-1">URL (.m3u8 o .mp4):</label>
              <input
                type="url"
                placeholder="https://servidor.com/live/stream.m3u8"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="w-full bg-[#111118] border border-gray-800 focus:border-amber-500 text-white p-2 rounded outline-none"
              />
            </div>
          </div>

          {/* Quick presets for convenience */}
          <div className="flex flex-wrap items-center gap-1.5 my-2 pt-2 border-t border-gray-900 text-[10px]">
            <span className="text-gray-400">Preconfigurados Seguros:</span>
            <button
              type="button"
              onClick={() => {
                setCustomName('DW Español Noticias');
                setCustomUrl('https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8');
                setCustomCategory('NOTICIAS');
              }}
              className="px-2 py-0.5 bg-gray-900 hover:bg-gray-800 text-cyan-300 rounded border border-gray-800"
            >
              DW Noticias 24h
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomName('France 24 en Español');
                setCustomUrl('https://static.france24.com/live/F24_ES_LO_HLS/live_tv.m3u8');
                setCustomCategory('NOTICIAS');
              }}
              className="px-2 py-0.5 bg-gray-900 hover:bg-gray-800 text-blue-300 rounded border border-gray-800"
            >
              France 24 Español
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomName('GALDR Nordic Rock Stage');
                setCustomUrl('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4');
                setCustomCategory('CULTURA');
              }}
              className="px-2 py-0.5 bg-gray-900 hover:bg-gray-800 text-purple-300 rounded border border-gray-800"
            >
              GALDR Nordic Rock
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomName('Mux Test HD');
                setCustomUrl('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8');
                setCustomCategory('INSTITUCIONAL');
              }}
              className="px-2 py-0.5 bg-gray-900 hover:bg-gray-800 text-yellow-300 rounded border border-gray-800"
            >
              Mux Test HD
            </button>
          </div>

          {customError && <p className="text-red-500 text-xs my-1">{customError}</p>}

          <div className="flex justify-end gap-2 mt-3">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-3 py-1.5 bg-gray-800 text-gray-300 text-xs rounded hover:bg-gray-700"
            >
              CANCELAR
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-amber-500 text-black font-bold text-xs rounded hover:bg-amber-400 flex items-center gap-1 shadow"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              SINTONIZAR NODO
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
