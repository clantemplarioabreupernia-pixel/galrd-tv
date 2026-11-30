import { RUNAS_33 } from '../../data/runas33';

export default function SalaVerificacion() {
  return (
    <div className="bg-[#0a0f1d] border border-slate-800 rounded-xl p-4 text-slate-200">
      <h2 className="text-base font-semibold text-slate-100 mb-1">Verificación de las 33 Runas P₃₃</h2>
      <p className="text-xs text-slate-400 mb-4">
        29 Runas de Cicada (Gematria Primus, p = 2..109) + 4 Runas Northumbrias (ᛢ ᛣ ᛤ ᚸ, p = 113..137) · Base 261.6256 Hz
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs tabular-nums">
          <thead className="bg-slate-900/90 text-slate-300 border-b border-slate-800">
            <tr>
              <th className="px-3 py-2 text-left">#</th>
              <th className="px-3 py-2 text-left">Glifo</th>
              <th className="px-3 py-2 text-left">Nombre</th>
              <th className="px-3 py-2 text-left">Grupo</th>
              <th className="px-3 py-2 text-left">Significado</th>
              <th className="px-3 py-2 text-left">Frecuencia</th>
              <th className="px-3 py-2 text-left">Nota</th>
              <th className="px-3 py-2 text-left">Fonema</th>
              <th className="px-3 py-2 text-left">Primo</th>
              <th className="px-3 py-2 text-left">Tipo</th>
            </tr>
          </thead>
          <tbody>
            {RUNAS_33.map((r) => {
              const esPercusion = ['/f/', '/θ/', '/t/', '/k/', '/s/', '/ks/', '/kʰ/', '/kw/'].includes(r.fonema);
              return (
                <tr key={r.index} className="border-b border-slate-800/60 hover:bg-slate-900/50">
                  <td className="px-3 py-2 text-slate-500 font-mono">{r.index}</td>
                  <td className="px-3 py-2 text-lg text-cyan-300">{r.glyph}</td>
                  <td className="px-3 py-2 font-semibold text-slate-100">{r.nombre}</td>
                  <td className="px-3 py-2 text-slate-400">{r.grupo}</td>
                  <td className="px-3 py-2 text-slate-300">{r.significado}</td>
                  <td className="px-3 py-2 font-mono">{r.frecuenciaHz.toFixed(2)} Hz</td>
                  <td className="px-3 py-2 font-mono text-amber-300">{r.nota}</td>
                  <td className="px-3 py-2 font-mono">{r.fonema}</td>
                  <td className="px-3 py-2 font-mono text-emerald-300">p={r.primo}</td>
                  <td className="px-3 py-2 text-slate-300">
                    {esPercusion ? 'Percusiva' : 'Cantable'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
