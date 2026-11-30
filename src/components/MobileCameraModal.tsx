import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  QrCode,
  Wifi,
  Copy,
  Check,
  Video,
  Globe,
  X,
  Zap,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Radio,
  Sliders,
} from 'lucide-react';
import QRCode from 'qrcode';

interface MobileCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectCustomStream: (url: string) => void;
  isPhoneConnected?: boolean;
  reporterName?: string;
  roomId?: string;
  onChangeRoomId?: (newRoomId: string) => void;
}

export const MobileCameraModal: React.FC<MobileCameraModalProps> = ({
  isOpen,
  onClose,
  onConnectCustomStream,
  isPhoneConnected = false,
  reporterName = 'CAM 2 // REPORTERO MÓVIL',
  roomId = 'galdr-tv-nordic',
  onChangeRoomId,
}) => {
  const [copied, setCopied] = useState(false);
  const [mobileUrl, setMobileUrl] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [isEditingRoom, setIsEditingRoom] = useState(false);
  const [inputRoom, setInputRoom] = useState(roomId);

  const roomLink = typeof window !== 'undefined'
    ? `${window.location.origin}/?mode=reporter&room=${encodeURIComponent(roomId)}`
    : `/?mode=reporter&room=${encodeURIComponent(roomId)}`;

  useEffect(() => {
    if (isOpen) {
      QRCode.toDataURL(roomLink, {
        width: 240,
        margin: 1,
        color: {
          dark: '#030712',
          light: '#00ffcc',
        },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('Error generando código QR:', err));
    }
  }, [isOpen, roomLink]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(roomLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConnectStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileUrl.trim()) {
      onConnectCustomStream(mobileUrl.trim());
      onClose();
    }
  };

  const handleOpenTestTab = () => {
    window.open(roomLink, '_blank');
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputRoom.trim() && onChangeRoomId) {
      onChangeRoomId(inputRoom.trim().toLowerCase().replace(/\s+/g, '-'));
      setIsEditingRoom(false);
    }
  };

  const handleGenerateRandomPin = () => {
    const randomPin = `galdr-${Math.floor(1000 + Math.random() * 9000)}`;
    setInputRoom(randomPin);
    if (onChangeRoomId) {
      onChangeRoomId(randomPin);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 font-mono select-none">
      <div className="bg-[#090b14] border-2 border-emerald-500/80 rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-[0_0_50px_rgba(16,185,129,0.35)] relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white p-1.5 rounded-full bg-gray-900/90 border border-gray-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3 pr-8">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h2 className="text-white font-black text-sm sm:text-base uppercase tracking-wider">
              ENLACE MÓVIL ⇄ PC // CAM 2
            </h2>
          </div>

          {isPhoneConnected ? (
            <span className="bg-emerald-500 text-black text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-[0_0_12px_rgba(16,185,129,0.8)]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>MÓVIL EN VIVO</span>
            </span>
          ) : (
            <span className="bg-amber-950/80 text-amber-300 border border-amber-600/80 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>LISTO PARA ESCANEAR</span>
            </span>
          )}
        </div>

        {/* Room PIN identifier box */}
        <div className="bg-[#050711] border border-cyan-900/80 rounded-xl p-2.5 mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400" />
            <div className="text-left">
              <span className="text-[9px] text-gray-400 uppercase block font-bold">CÓDIGO DE SALA / PIN DE TRANSMISIÓN:</span>
              <strong className="text-cyan-300 text-xs font-mono tracking-wider uppercase">{roomId}</strong>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsEditingRoom(!isEditingRoom)}
              className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-[10px] px-2 py-1 rounded border border-gray-700 font-bold"
            >
              <Sliders className="w-3 h-3 inline mr-1" />
              CAMBIAR
            </button>
            <button
              onClick={handleGenerateRandomPin}
              className="bg-cyan-950 hover:bg-cyan-900 text-cyan-300 text-[10px] px-2 py-1 rounded border border-cyan-800 font-bold flex items-center gap-1"
              title="Generar nuevo PIN único"
            >
              <RefreshCw className="w-3 h-3" />
              NUEVO PIN
            </button>
          </div>
        </div>

        {isEditingRoom && (
          <form onSubmit={handleSaveRoom} className="bg-[#0e1222] p-3 rounded-xl border border-cyan-500 mb-4 flex gap-2">
            <input
              type="text"
              value={inputRoom}
              onChange={(e) => setInputRoom(e.target.value)}
              placeholder="Ejemplo: galdr-nordic-1"
              className="flex-1 bg-black border border-cyan-800 text-xs text-cyan-300 p-2 rounded outline-none font-mono"
            />
            <button
              type="submit"
              className="bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs px-3 py-2 rounded uppercase"
            >
              GUARDAR
            </button>
          </form>
        )}

        <p className="text-xs text-gray-300 leading-relaxed mb-4">
          Transmite la cámara y micrófono de cualquier celular directamente a la PC en <strong className="text-emerald-400">CAM 2</strong> con video de retorno de estudio bidireccional y latencia ultra baja.
        </p>

        {/* QR Code and Quick Scan Box */}
        <div className="bg-[#04060f] p-4 rounded-xl border border-emerald-900/70 mb-4 flex flex-col sm:flex-row items-center gap-4">
          {qrCodeDataUrl ? (
            <div className="bg-[#00ffcc] p-2 rounded-xl shadow-lg shrink-0 border border-emerald-400">
              <img
                src={qrCodeDataUrl}
                alt="QR Code Enlace Reportero"
                className="w-36 h-36 sm:w-40 sm:h-40"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <div className="w-36 h-36 bg-gray-900 rounded-lg flex items-center justify-center text-gray-500 text-xs shrink-0">
              <QrCode className="w-8 h-8 animate-pulse" />
            </div>
          )}

          <div className="flex flex-col gap-2 text-xs text-left">
            <span className="text-emerald-400 font-bold uppercase flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-yellow-400" />
              1. ESCANEA EL CÓDIGO QR CON EL CELULAR
            </span>
            <p className="text-gray-300 text-[11px] leading-relaxed">
              Abre la cámara de tu teléfono y enfoca este código QR. Se abrirá la consola móvil en vivo y se enlazará automáticamente con esta PC.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleOpenTestTab}
                className="bg-emerald-950 hover:bg-emerald-800 text-emerald-300 hover:text-white border border-emerald-600 px-3 py-1.5 rounded text-[11px] font-bold flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>PROBAR EN OTRA PESTAÑA / VENTANA</span>
              </button>
            </div>
          </div>
        </div>

        {/* Option 2: Share Link via WhatsApp / Telegram */}
        <div className="bg-[#04060f] p-3.5 rounded-xl border border-gray-800 mb-3 text-left">
          <span className="text-emerald-400 font-bold text-xs uppercase block mb-2 flex items-center gap-1.5">
            <Wifi className="w-4 h-4 text-emerald-400" />
            2. O COPIAR ENLACE DIRECTO (PARA ENVIAR POR WHATSAPP)
          </span>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              readOnly
              value={roomLink}
              className="flex-1 bg-[#0b0e1b] border border-gray-800 text-xs text-cyan-300 p-2 rounded outline-none select-all font-mono"
            />
            <button
              onClick={handleCopy}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded flex items-center gap-1 shadow transition-all shrink-0"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'COPIADO' : 'COPIAR'}</span>
            </button>
          </div>
        </div>

        {/* Option 3: Manual IP / RTMP / HLS / Custom Stream */}
        <form onSubmit={handleConnectStream} className="bg-[#04060f] p-3.5 rounded-xl border border-gray-800 text-left">
          <span className="text-cyan-400 font-bold text-xs uppercase block mb-2 flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-cyan-400" />
            OPCIÓN 3: ENLACE RTMP / HLS / RTSP PERSONALIZADO
          </span>
          <div className="space-y-2">
            <input
              type="url"
              placeholder="https://servidor.com/live/reportero.m3u8"
              value={mobileUrl}
              onChange={(e) => setMobileUrl(e.target.value)}
              className="w-full bg-[#0b0e1b] border border-gray-800 focus:border-emerald-500 text-xs text-white p-2 rounded outline-none font-mono"
            />
            <button
              type="submit"
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded flex items-center justify-center gap-1 shadow transition-all uppercase"
            >
              <Video className="w-4 h-4" /> ASIGNAR ENLACE EXTERNO A CAM 2
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
