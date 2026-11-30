import { useEffect, useState } from 'react';
import { iniciarGrabacionVoz, detenerGrabacionVoz, descargarAudioVoz } from '../../utils/cabinaVoz';

interface CabinaVozProps {
  onTomaCapturada?: (blob: Blob) => void;
}

export default function CabinaVoz({ onTomaCapturada }: CabinaVozProps) {
  const [grabando, setGrabando] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleGrabar = async () => {
    if (!grabando) {
      const exito = await iniciarGrabacionVoz();
      if (exito) {
        setGrabando(true);
        setError(null);
        setAudioBlob(null);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      } else {
        setError('No se pudo acceder al micrófono. Revisá los permisos del navegador.');
      }
    } else {
      const blob = await detenerGrabacionVoz();
      setGrabando(false);
      if (blob) {
        setAudioBlob(blob);
        onTomaCapturada?.(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
      }
    }
  };

  const handleDescargar = () => {
    if (audioBlob) {
      descargarAudioVoz(audioBlob, 'toma-voz.webm');
    }
  };

  return (
    <div className="bg-[#1c1c1c] p-6 rounded border border-stone-700 shadow-xl">
      <div className="text-center mb-6">
        <h3 className="text-xl font-bold text-amber-500 tracking-widest uppercase">Cabina de Voz</h3>
        <p className="text-xs text-stone-400 mt-1">Captura directa de micrófono para mezcla P₃₃</p>
      </div>

      <div className="flex flex-col items-center justify-center space-y-4">
        <button
          type="button"
          onClick={handleGrabar}
          className={`w-28 h-28 rounded-full flex items-center justify-center text-sm font-bold transition-colors border-2 ${
            grabando
              ? 'bg-red-900 border-red-400 text-red-100'
              : 'bg-stone-800 border-amber-500 text-amber-400 hover:bg-stone-700'
          }`}
        >
          {grabando ? 'Detener' : 'Grabar'}
        </button>

        <div className="text-stone-300 text-sm font-semibold">
          {grabando ? 'Grabando señal de micrófono...' : 'Presioná para iniciar toma vocal'}
        </div>

        {error && (
          <div className="p-2 bg-red-950 border border-red-700 text-red-200 text-xs rounded">
            {error}
          </div>
        )}

        {audioUrl && (
          <div className="mt-4 w-full p-4 bg-black rounded border border-stone-800 flex flex-col items-center gap-3">
            <h4 className="text-sm text-amber-500 font-bold">Toma capturada</h4>
            <audio src={audioUrl} controls className="w-full h-10" />
            <div className="text-xs text-emerald-400">
              Lista para mezclar en La Fragua.
            </div>
            <button
              type="button"
              onClick={handleDescargar}
              className="px-4 py-2 bg-stone-700 hover:bg-stone-600 text-stone-200 text-xs rounded border border-stone-500 transition-colors"
            >
              Descargar Toma (.webm)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
