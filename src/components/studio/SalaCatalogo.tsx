import { useState, useEffect } from 'react';
import { obtenerObras, eliminarObra, ObraMaestra } from '../../utils/catalogo';

export default function SalaCatalogo() {
  const [obras, setObras] = useState<ObraMaestra[]>([]);
  const [obraSeleccionada, setObraSeleccionada] = useState<ObraMaestra | null>(null);

  useEffect(() => {
    const cargadas = obtenerObras();
    setObras(cargadas);
    if (cargadas.length > 0) {
      setObraSeleccionada(cargadas[cargadas.length - 1]);
    }
  }, []);

  const handleEliminar = (id: string) => {
    eliminarObra(id);
    const restantes = obtenerObras();
    setObras(restantes);
    if (obraSeleccionada?.id === id) setObraSeleccionada(null);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[420px] bg-[#121212] text-stone-300 p-6 rounded-lg font-mono">
      <div className="md:col-span-4 bg-[#1c1c1c] p-4 rounded border border-stone-700 shadow-xl overflow-y-auto max-h-[70vh]">
        <h3 className="text-base font-bold text-amber-500 tracking-widest uppercase mb-4 border-b border-stone-800 pb-2">
          Archivo Galdr TV
        </h3>

        {obras.length === 0 ? (
          <p className="text-stone-500 text-xs italic">
            No hay obras registradas. Forjá una nueva en el Altar de Control.
          </p>
        ) : (
          <div className="space-y-2">
            {obras.map((obra) => (
              <div
                key={obra.id}
                onClick={() => setObraSeleccionada(obra)}
                className={`p-3 rounded cursor-pointer transition-colors border ${
                  obraSeleccionada?.id === obra.id
                    ? 'bg-stone-800 border-amber-600'
                    : 'bg-[#121212] border-stone-800 hover:bg-stone-800'
                }`}
              >
                <div className="font-bold text-stone-200 text-sm">{obra.titulo}</div>
                <div className="text-xs text-stone-500 mt-1">{obra.fecha}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="md:col-span-8 bg-[#1c1c1c] p-6 rounded border border-stone-700 shadow-xl">
        {!obraSeleccionada ? (
          <div className="flex items-center justify-center h-full text-stone-600 italic text-sm">
            Seleccioná una obra del archivo para ver su registro rúnico.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-start border-b border-stone-800 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-amber-500">{obraSeleccionada.titulo}</h2>
                <p className="text-xs text-stone-400 mt-1">Registrada el {obraSeleccionada.fecha}</p>
              </div>
              <button
                type="button"
                onClick={() => handleEliminar(obraSeleccionada.id)}
                className="text-xs text-red-400 hover:text-red-300 uppercase font-bold border border-red-900 px-2.5 py-1 rounded"
              >
                Borrar Obra
              </button>
            </div>

            {obraSeleccionada.audioUrl ? (
              <div className="p-4 bg-black rounded border border-stone-800">
                <h4 className="text-xs font-bold text-stone-300 mb-2">Grabación Final</h4>
                <audio src={obraSeleccionada.audioUrl} controls className="w-full h-10" />
              </div>
            ) : (
              <div className="p-4 bg-[#0a0a0a] rounded border border-stone-800 text-center text-stone-500 text-xs italic">
                Sin audio mezclado adjunto en esta obra
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-black p-4 rounded border border-stone-800">
                <h4 className="text-xs font-bold text-amber-500 mb-2">Letra (Ænglisc)</h4>
                <div className="text-stone-300 italic space-y-2 text-xs">
                  {obraSeleccionada.letraOldEnglish.map((linea, i) => (
                    <p key={i} className="whitespace-pre-line">{linea}</p>
                  ))}
                </div>
              </div>
              <div className="bg-black p-4 rounded border border-stone-800">
                <h4 className="text-xs font-bold text-stone-400 mb-2">Traducción</h4>
                <div className="text-stone-400 space-y-2 text-xs">
                  {obraSeleccionada.traduccion.map((linea, i) => (
                    <p key={i} className="whitespace-pre-line">{linea}</p>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-[#0a0a0a] p-4 rounded border border-stone-800">
              <h4 className="text-xs font-bold text-stone-300 mb-2">Registro Rúnico</h4>
              <div className="text-2xl text-amber-500 tracking-widest text-center mb-4">
                {obraSeleccionada.partituraRunas.join(' ')}
              </div>
              <div className="text-xs text-stone-500 text-center uppercase tracking-widest border-t border-stone-800 pt-2 break-all">
                Firma de Gödel (Autoría):{' '}
                <span className="text-emerald-500 font-mono">{obraSeleccionada.firmaGodel}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
