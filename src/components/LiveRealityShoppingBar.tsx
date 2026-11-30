import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Tag,
  Send,
  CheckCircle2,
  MessageCircle,
  Smartphone,
  MoreVertical,
  Trash2,
  Edit,
  Plus,
  Image as ImageIcon,
  X,
  Upload,
  Flame,
  Zap,
  DollarSign,
  MapPin,
  QrCode,
  FolderOpen,
} from 'lucide-react';
import { LowerThirdConfig, BoutiqueProduct } from '../types';
import { spawnCristabelHearts } from '../utils/canvasRenderer';
import { GALDR_TV_OWNER_PROFILE } from '../config/stationOwnerConfig';

export const INITIAL_BOUTIQUE_CATALOG: BoutiqueProduct[] = GALDR_TV_OWNER_PROFILE.shoppingCatalog;

interface LiveRealityShoppingBarProps {
  onPutProductOnAir: (
    title: string,
    subtitle: string,
    location: string,
    extra?: {
      imageUrl?: string;
      priceTag?: string;
      whatsapp?: string;
      catalogUrl?: string;
      productBadge?: string;
    }
  ) => void;
  onSetSoldOutOnAir: (productName: string) => void;
  onSendCustomLiveMessage: (message: string) => void;
  lowerThird: LowerThirdConfig;
}

export const LiveRealityShoppingBar: React.FC<LiveRealityShoppingBarProps> = ({
  onPutProductOnAir,
  onSetSoldOutOnAir,
  onSendCustomLiveMessage,
  lowerThird,
}) => {
  // Load from localStorage or defaults
  const [catalog, setCatalog] = useState<BoutiqueProduct[]>(() => {
    try {
      const saved = localStorage.getItem('galdr_nordic_catalog_v1');
      return saved ? JSON.parse(saved) : INITIAL_BOUTIQUE_CATALOG;
    } catch (_) {
      return INITIAL_BOUTIQUE_CATALOG;
    }
  });

  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [customMsg, setCustomMsg] = useState('');
  const [globalWhatsapp, setGlobalWhatsapp] = useState('+47 900 33 880');
  const [isEditingWhatsapp, setIsEditingWhatsapp] = useState(false);

  // Quick Direct Direct-to-Banner Upload State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<BoutiqueProduct | null>(null);
  const [formData, setFormData] = useState<Partial<BoutiqueProduct>>({
    name: '',
    price: '$',
    description: '',
    storeLocation: 'Departamento Comercial GALDR TV',
    badge: 'EXCLUSIVO',
    imageUrl: '',
    whatsapp: '+47 900 33 880',
    catalogUrl: '',
  });

  // Dedicated file input ref for instant photo upload directly from desktop/mobile
  const directFileInputRef = useRef<HTMLInputElement>(null);
  const formFileInputRef = useRef<HTMLInputElement>(null);

  // Save to LocalStorage whenever catalog changes
  useEffect(() => {
    try {
      localStorage.setItem('galdr_nordic_catalog_v1', JSON.stringify(catalog));
    } catch (e) {
      console.error(e);
    }
  }, [catalog]);

  const [liveComments, setLiveComments] = useState<Array<{ user: string; text: string; network: string; time: string }>>([
    { user: 'Björn Halvorsen (Oslo)', text: '¡Increíble el Vals Hringwegas en P₃₃! Apartame el vinilo de Skald Records 🔥', network: 'YOUTUBE', time: 'Ahora' },
    { user: 'Astrid Lindqvist (Bergen)', text: 'Queremos pauta Spot Prime 30s para nuestra marca artesanal Futhark.', network: 'INSTAGRAM', time: 'Hace 1 min' },
    { user: 'Soren K. (Reykjavík)', text: 'El bloque de la Edda Menor con biopíxeles 60 FPS está brutal.', network: 'TWITCH', time: 'Hace 2 min' },
  ]);

  const handleLaunchProduct = (p: BoutiqueProduct) => {
    setActiveProductId(p.id);
    spawnCristabelHearts(10);
    onPutProductOnAir(
      p.name,
      `🛍️ ${p.description} // PEDIDOS DIRECTOS`,
      `📍 ${p.storeLocation.toUpperCase()}`,
      {
        imageUrl: p.imageUrl,
        priceTag: p.price,
        whatsapp: p.whatsapp || globalWhatsapp,
        catalogUrl: p.catalogUrl || `https://wa.me/${(p.whatsapp || globalWhatsapp).replace(/[^0-9]/g, '')}`,
        productBadge: p.badge,
      }
    );
  };

  const handleSoldOut = (p: BoutiqueProduct) => {
    spawnCristabelHearts(6);
    onSetSoldOutOnAir(p.name);
  };

  const handleDeleteProduct = (id: string) => {
    if (window.confirm('¿Seguro que deseas eliminar este cartel / anuncio del catálogo?')) {
      setCatalog((prev) => prev.filter((item) => item.id !== id));
      if (activeProductId === id) setActiveProductId(null);
      setOpenMenuId(null);
    }
  };

  const handleOpenEdit = (p: BoutiqueProduct) => {
    setEditingProduct(p);
    setFormData({ ...p });
    setIsModalOpen(true);
    setOpenMenuId(null);
  };

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      price: '$',
      description: '',
      storeLocation: 'Nordic MCR · Escandinavia',
      badge: 'EXCLUSIVO',
      imageUrl: '',
      whatsapp: globalWhatsapp,
      catalogUrl: '',
    });
    setIsModalOpen(true);
  };

  // Instant direct file picker handler: when user picks a photo from PC, it immediately opens banner editor prefilled!
  const handleDirectPhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const imageResult = String(event.target.result);
        const fileNameClean = file.name.replace(/\.[^/.]+$/, '').toUpperCase();
        
        setEditingProduct(null);
        setFormData({
          name: fileNameClean || 'PAUTA COMERCIAL NORDIC',
          price: '$49.00',
          description: 'Espacio comercial o artículo Nordic disponible en vivo en GALDR TV',
          storeLocation: 'Nordic MCR · Escandinavia',
          badge: 'OFERTA',
          imageUrl: imageResult,
          whatsapp: globalWhatsapp,
          catalogUrl: '',
        });
        setIsModalOpen(true);
      }
    };
    reader.readAsDataURL(file);
    // Reset file input so user can pick the same file again if desired
    e.target.value = '';
  };

  const handleSaveForm = (e: React.FormEvent, putDirectlyOnAir = false) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;

    let targetProduct: BoutiqueProduct;

    if (editingProduct) {
      // Update existing
      targetProduct = {
        ...editingProduct,
        ...formData,
        name: formData.name!.trim().toUpperCase(),
      } as BoutiqueProduct;

      setCatalog((prev) =>
        prev.map((item) => (item.id === editingProduct.id ? targetProduct : item))
      );
    } else {
      // Create new
      targetProduct = {
        id: `prod-${Date.now()}`,
        name: formData.name!.trim().toUpperCase(),
        price: formData.price || '$0.00',
        description: formData.description || 'Pauta comercial exclusiva GALDR TV',
        storeLocation: formData.storeLocation || 'Nordic MCR · Escandinavia',
        badge: (formData.badge as any) || 'EXCLUSIVO',
        imageUrl: formData.imageUrl || '',
        whatsapp: formData.whatsapp || globalWhatsapp,
        catalogUrl: formData.catalogUrl || '',
      };
      setCatalog((prev) => [targetProduct, ...prev]);
    }

    if (putDirectlyOnAir) {
      handleLaunchProduct(targetProduct);
    }

    setIsModalOpen(false);
  };

  const handleFormFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormData((prev) => ({ ...prev, imageUrl: String(event.target?.result) }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProjectCommentOnAir = (c: { user: string; text: string }) => {
    spawnCristabelHearts(10);
    onSendCustomLiveMessage(`💬 ${c.user}: "${c.text}" // EN VIVO`);
  };

  return (
    <div className="w-full bg-[#070914] border-2 border-pink-500/40 rounded-xl p-3 sm:p-4 my-2 shadow-[0_0_35px_rgba(236,72,153,0.15)] font-mono select-none">
      
      {/* Hidden file input for instant desktop upload */}
      <input
        type="file"
        ref={directFileInputRef}
        onChange={handleDirectPhotoPick}
        accept="image/*"
        className="hidden"
      />

      {/* ========================================================================= */}
      {/* HEADER: TITLE + GLOBAL WHATSAPP + FAST UPLOAD + CREATE PRODUCT BUTTON      */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between pb-3 mb-3 border-b border-pink-950/60 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-[0_0_15px_rgba(236,72,153,0.6)]">
            <ShoppingBag className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center gap-1.5">
                <span className="text-amber-300 font-nordic">GALDR TV NORDIC // PAUTA COMERCIAL</span>
                <span className="text-[10px] text-sky-300">✨ VITRINA & PATROCINIOS</span>
              </h2>
            </div>
            <p className="text-gray-400 text-[10px]">
              Spots Prime, Skald Records, Artesanía Futhark y menciones comerciales al aire 24/7
            </p>
          </div>
        </div>

        {/* Action Buttons: WhatsApp and Direct Upload */}
        <div className="flex flex-wrap items-center gap-2">
          {/* WhatsApp Tag */}
          <div className="bg-[#120e24] border border-pink-500/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-xs">
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-gray-300 font-bold text-[10px]">WhatsApp:</span>
            {isEditingWhatsapp ? (
              <input
                type="text"
                value={globalWhatsapp}
                onChange={(e) => setGlobalWhatsapp(e.target.value)}
                onBlur={() => setIsEditingWhatsapp(false)}
                className="bg-black text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500 text-xs w-32 outline-none"
                autoFocus
              />
            ) : (
              <span
                onClick={() => setIsEditingWhatsapp(true)}
                className="text-emerald-400 font-black cursor-pointer hover:underline text-[11px]"
                title="Clic para cambiar el número de WhatsApp"
              >
                {globalWhatsapp} ✏️
              </span>
            )}
          </div>

          {/* 🚀 SUBIR FOTO DIRECTA (IGUAL QUE LOS VIDEOS) */}
          <button
            type="button"
            onClick={() => directFileInputRef.current?.click()}
            className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black px-3 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.5)] border border-cyan-300 transition-all active:scale-95 uppercase"
            title="Seleccionar una foto de tu PC para crear la publicidad en la cinta de inmediato"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>📁 SUBIR FOTO DE MERCANCÍA</span>
          </button>

          {/* New Product / Ad Button */}
          <button
            type="button"
            onClick={handleOpenCreate}
            className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-black px-3 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 shadow-[0_0_15px_rgba(236,72,153,0.5)] border border-pink-400 transition-all active:scale-95 uppercase"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ CREAR PUBLICIDAD</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DIRECT DRAG & DROP / QUICK BANNER CREATION ZONE                           */}
      {/* ========================================================================= */}
      <div 
        onClick={() => directFileInputRef.current?.click()}
        className="w-full bg-[#0c102b]/60 hover:bg-[#12173d] border-2 border-dashed border-cyan-500/40 hover:border-cyan-400 rounded-xl p-2.5 mb-3 flex items-center justify-between cursor-pointer transition-all group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-500/60 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
            <Upload className="w-4 h-4" />
          </div>
          <div>
            <span className="text-cyan-300 font-black text-xs uppercase flex items-center gap-1.5">
              <span>SUBIR FOTO DE MERCANCÍA (ANILLO, VESTIDO, PLATO, LOCAL)</span>
              <span className="bg-cyan-500/20 text-cyan-200 text-[9px] px-1.5 py-0.2 rounded border border-cyan-500/40">CREACIÓN INSTANTÁNEA</span>
            </span>
            <p className="text-gray-400 text-[10px]">
              Haz clic aquí para seleccionar una foto desde tu PC y se abrirá de inmediato el editor para lanzarla a la cinta.
            </p>
          </div>
        </div>

        <button 
          type="button"
          className="bg-cyan-600 group-hover:bg-cyan-500 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>BUSCAR EN MI PC</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SHOWROOM GRID (CARTELES DE ANUNCIOS Y PRODUCTOS CON MENÚ DE 3 PUNTOS)     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        
        {/* COL 1 & 2: PRODUCT CARDS LIST */}
        <div className="lg:col-span-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-amber-300 text-[11px] font-bold uppercase flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-amber-400" />
              VITRINA NORDIC, SPOTS Y ARTÍCULOS ({catalog.length} ANUNCIOS)
            </span>
            <span className="text-[9.5px] text-gray-400">
              Usa los <strong className="text-white">tres puntos (⋮)</strong> para editar o eliminar
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {catalog.map((p) => {
              const isSelected = activeProductId === p.id;
              const isMenuOpen = openMenuId === p.id;

              return (
                <div
                  key={p.id}
                  className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between relative ${
                    isSelected
                      ? 'bg-[#1a0e28] border-pink-400 shadow-[0_0_20px_rgba(236,72,153,0.35)]'
                      : 'bg-[#0a0d1f] border-[#1c1836] hover:border-pink-700'
                  }`}
                >
                  {/* Top Bar inside Card */}
                  <div className="flex items-start justify-between gap-1.5 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[8.5px] px-1.5 py-0.5 rounded font-black bg-pink-950 text-pink-300 border border-pink-800">
                        {p.badge}
                      </span>
                      <span className="text-emerald-400 font-black text-xs bg-emerald-950/90 px-1.5 py-0.5 rounded border border-emerald-700">
                        {p.price}
                      </span>
                    </div>

                    {/* 3 DOTS (⋮) MENU BUTTON */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(isMenuOpen ? null : p.id);
                        }}
                        className="p-1 text-gray-400 hover:text-white bg-[#12142e] hover:bg-pink-900/60 rounded-md border border-gray-700/60 transition-colors"
                        title="Opciones de producto / cartel"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {/* Dropdown Menu */}
                      {isMenuOpen && (
                        <div
                          className="absolute right-0 top-6 w-44 bg-[#0a0c1b] border border-pink-500/50 rounded-lg shadow-2xl z-40 py-1 font-mono text-[10px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              handleLaunchProduct(p);
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-2.5 py-1.5 hover:bg-pink-900/40 text-pink-200 flex items-center gap-1.5 font-bold"
                          >
                            <Sparkles className="w-3 h-3 text-pink-400" />
                            <span>Poner al Aire en Cinta</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="w-full text-left px-2.5 py-1.5 hover:bg-cyan-900/40 text-cyan-300 flex items-center gap-1.5 font-bold"
                          >
                            <Edit className="w-3 h-3 text-cyan-400" />
                            <span>Editar Publicidad</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleSoldOut(p);
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-2.5 py-1.5 hover:bg-amber-900/40 text-amber-300 flex items-center gap-1.5 font-bold"
                          >
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>Marcar Vendido</span>
                          </button>

                          <div className="border-t border-gray-800 my-1"></div>

                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="w-full text-left px-2.5 py-1.5 hover:bg-red-900/60 text-red-400 flex items-center gap-1.5 font-bold"
                          >
                            <Trash2 className="w-3 h-3 text-red-500" />
                            <span>Eliminar Anuncio</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Product Body: Image Thumbnail + Details */}
                  <div className="flex gap-2 mb-2">
                    {p.imageUrl ? (
                      <div className="w-14 h-14 rounded-lg overflow-hidden border border-pink-500/40 shrink-0 bg-black">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-lg border border-gray-800 bg-[#070914] flex items-center justify-center shrink-0 text-gray-600">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-bold text-[11px] leading-tight truncate mb-0.5">
                        {p.name}
                      </h4>
                      <p className="text-gray-400 text-[9.5px] line-clamp-2 leading-tight mb-1">
                        {p.description}
                      </p>
                      <div className="flex items-center gap-1 text-[9px] text-amber-300 font-bold truncate">
                        <MapPin className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                        <span className="truncate">{p.storeLocation}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Buttons */}
                  <div className="flex items-center gap-1 pt-1.5 border-t border-gray-800/80">
                    <button
                      type="button"
                      onClick={() => handleLaunchProduct(p)}
                      className={`flex-1 py-1 px-1.5 rounded-lg font-black text-[9.5px] flex items-center justify-center gap-1 transition-all ${
                        isSelected
                          ? 'bg-pink-500 text-white shadow-[0_0_10px_rgba(236,72,153,0.6)]'
                          : 'bg-gradient-to-r from-pink-900 to-purple-900 hover:from-pink-800 hover:to-purple-800 text-pink-100'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{isSelected ? 'AL AIRE EN CINTA' : 'PONER AL AIRE'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSoldOut(p)}
                      className="py-1 px-2 rounded-lg bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-800 font-black text-[9px]"
                      title="Mostrar letrero de AGOTADO / VENDIDO"
                    >
                      🔴 AGOTADO
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COL 3: REALITY COMMENTS & LIVE AUDIENCE INTERACTION */}
        <div className="bg-[#0b0c1e] p-3 rounded-xl border border-pink-950/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-pink-950/40 pb-1.5 mb-2">
              <span className="text-[11px] font-bold text-amber-300 uppercase flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-amber-400" />
                INTERACCIÓN REALITY & REDES
              </span>
              <span className="text-[8.5px] text-gray-400">TIKTOK • INSTA • FB</span>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {liveComments.map((c, idx) => (
                <div
                  key={idx}
                  className="p-1.5 rounded-lg bg-[#111329] border border-[#201d40] hover:border-pink-500 transition-all text-xs"
                >
                  <div className="flex items-center justify-between text-[9px] mb-0.5">
                    <span className="font-bold text-pink-300 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-pink-400"></span>
                      {c.user}
                    </span>
                    <span className="text-gray-500 text-[8px]">{c.network}</span>
                  </div>
                  <p className="text-gray-200 text-[10px] mb-1 leading-snug">"{c.text}"</p>
                  <button
                    type="button"
                    onClick={() => handleProjectCommentOnAir(c)}
                    className="w-full py-0.5 bg-[#231536] hover:bg-pink-900 text-pink-200 text-[8.5px] font-bold rounded flex items-center justify-center gap-1 border border-pink-900/50"
                  >
                    <span>📺 MOSTRAR EN CINTA</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Custom On-Air Reality Alert */}
          <div className="mt-2 pt-2 border-t border-pink-950/40">
            <span className="text-[9.5px] text-pink-300 font-bold block mb-1">
              ENVIAR MENSAJE DIRECTO A LA CINTA:
            </span>
            <div className="flex gap-1">
              <input
                type="text"
                placeholder="Ej: ¡Bienvenidos a GALDR TV Nordic en vivo!"
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
                className="flex-1 bg-[#121128] border border-pink-900/60 text-white px-2 py-1 text-[11px] rounded outline-none focus:border-pink-400"
              />
              <button
                type="button"
                onClick={() => {
                  if (customMsg.trim()) {
                    onSendCustomLiveMessage(customMsg.trim());
                    setCustomMsg('');
                  }
                }}
                className="bg-pink-600 hover:bg-pink-500 text-white px-2.5 py-1 text-xs font-black rounded flex items-center gap-1"
              >
                <Send className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODAL: CREAR / EDITAR PUBLICIDAD Y SUBIR FOTO PARA EL BANNER               */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-lg bg-[#0a0d1e] border-2 border-pink-500 rounded-2xl p-4 sm:p-5 shadow-[0_0_40px_rgba(236,72,153,0.5)] font-mono text-left relative max-h-[95vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-pink-950/80 mb-4">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-pink-400" />
                <div>
                  <h3 className="text-white font-black text-sm uppercase">
                    {editingProduct ? 'EDITAR PUBLICIDAD DE BANNER' : 'CREAR PUBLICIDAD / ANUNCIO PARA LA CINTA'}
                  </h3>
                  <span className="text-[10px] text-cyan-300">
                    Aparecerá con su foto, precio, WhatsApp y código QR en vivo
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg bg-[#141830]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={(e) => handleSaveForm(e, false)} className="space-y-3 text-xs">
              
              {/* Product Name */}
              <div>
                <label className="text-pink-300 font-bold block mb-1">
                  Nombre del Producto / Mercancía / Título del Banner:
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: ANILLO DE ESMERALDA / VESTIDO DE GALA / COMBO ALMUERZO"
                  className="w-full bg-[#12152b] border border-pink-900/60 focus:border-pink-400 text-white p-2 rounded-lg outline-none font-bold"
                />
              </div>

              {/* Price & Badge */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-emerald-400 font-bold block mb-1">
                    Precio (con signo $):
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="Ej: $45.00"
                    className="w-full bg-[#12152b] border border-emerald-900/60 focus:border-emerald-400 text-emerald-300 p-2 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="text-pink-300 font-bold block mb-1">
                    Etiqueta / Badge:
                  </label>
                  <select
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value as any })}
                    className="w-full bg-[#12152b] border border-pink-900/60 text-white p-2 rounded-lg outline-none"
                  >
                    <option value="EXCLUSIVO">💎 EXCLUSIVO</option>
                    <option value="OFERTA">🔥 OFERTA</option>
                    <option value="TENDENCIA">✨ TENDENCIA</option>
                    <option value="ÚLTIMAS PIEZAS">⏳ ÚLTIMAS PIEZAS</option>
                  </select>
                </div>
              </div>

              {/* Image Upload or URL */}
              <div className="p-3 bg-[#0d122b] rounded-xl border border-cyan-700/50">
                <label className="text-cyan-300 font-bold block mb-1.5 flex items-center justify-between">
                  <span>📸 Foto de la Mercancía (Subir desde PC o URL):</span>
                  {formData.imageUrl && <span className="text-emerald-400 text-[10px]">✓ Foto cargada</span>}
                </label>
                
                <div className="flex gap-2">
                  <input
                    type="file"
                    ref={formFileInputRef}
                    onChange={handleFormFileUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => formFileInputRef.current?.click()}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white px-3.5 py-2 rounded-lg font-black flex items-center gap-1.5 shrink-0 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Subir desde mi PC</span>
                  </button>

                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="O pega el enlace https://..."
                    className="flex-1 bg-[#12152b] border border-cyan-900/60 focus:border-cyan-400 text-white px-2 py-1.5 rounded-lg outline-none text-[11px]"
                  />
                </div>

                {/* Preview Thumbnail if selected */}
                {formData.imageUrl && (
                  <div className="mt-2.5 flex items-center gap-3 p-2 bg-[#060814] rounded-lg border border-cyan-500/40">
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="w-14 h-14 object-cover rounded-md border border-amber-400"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <span className="text-emerald-300 font-bold text-xs block">Vista previa de la mercancía</span>
                      <span className="text-[10px] text-gray-400">Esta imagen se mostrará enmarcada en alta definición en la cinta al aire.</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="text-gray-300 font-bold block mb-1">
                  Descripción Corta de la Mercancía:
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ej: Joyería fina en oro con incrustaciones circonia // Tallas S, M, L"
                  className="w-full bg-[#12152b] border border-gray-800 focus:border-pink-400 text-white p-2 rounded-lg outline-none"
                />
              </div>

              {/* Location & WhatsApp */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-amber-300 font-bold block mb-1">
                    Ubicación / Local:
                  </label>
                  <input
                    type="text"
                    value={formData.storeLocation}
                    onChange={(e) => setFormData({ ...formData, storeLocation: e.target.value })}
                    placeholder="Ej: Cuenca - Calle Larga"
                    className="w-full bg-[#12152b] border border-amber-900/60 focus:border-amber-400 text-white p-2 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="text-emerald-400 font-bold block mb-1">
                    WhatsApp para Pedidos / QR:
                  </label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="Ej: +593 99 999 9999"
                    className="w-full bg-[#12152b] border border-emerald-900/60 focus:border-emerald-400 text-white p-2 rounded-lg outline-none"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg font-bold"
                >
                  Cancelar
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-[#1b2344] hover:bg-[#253261] text-cyan-200 border border-cyan-500/60 rounded-lg font-bold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                    <span>Guardar en Vitrina</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleSaveForm(e as any, true)}
                    className="px-4 py-2 bg-gradient-to-r from-pink-600 via-purple-600 to-emerald-600 hover:from-pink-500 hover:to-emerald-500 text-white rounded-lg font-black flex items-center gap-1.5 shadow-[0_0_20px_rgba(236,72,153,0.6)] border border-pink-300 active:scale-95"
                  >
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span>PUBLICAR DIRECTO AL AIRE EN CINTA</span>
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
