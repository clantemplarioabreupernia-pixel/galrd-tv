import React, { useEffect, useRef, useState } from 'react';
import { RUNAS_33, F0_BASE_HZ } from '../../data/runas33';
import { ScheduleItem } from '../../types';

interface HoloAgent {
  id: string; name: string; role: string; spark: string;
  runeIndex: number; cauchyB: number; harmonics: number; active: boolean;
}

const INITIAL_CREW: HoloAgent[] = [
  { id: 'frettamadur', name: 'Fréttamaður', role: 'Presentador', spark: 'Serio, mantiene el orden en el estudio', runeIndex: 32, cauchyB: 0.0035, harmonics: 7, active: true },
  { id: 'skald', name: 'Skáld', role: 'Narrador Épico', spark: 'Poético y dramático, narra leyendas', runeIndex: 28, cauchyB: 0.0042, harmonics: 9, active: true },
  { id: 'volva', name: 'Völva', role: 'Oráculo Chat', spark: 'Lee mensajes del público como profecías', runeIndex: 29, cauchyB: 0.0058, harmonics: 11, active: true },
  { id: 'hirdfifl', name: 'Hirðfífl', role: 'Comentarista', spark: 'Irreverente, bromas rápidas con la audiencia', runeIndex: 7, cauchyB: 0.0064, harmonics: 6, active: true },
  { id: 'dvergr', name: 'Dvergr', role: 'Dir. Técnico', spark: 'Vigila los 60 FPS y los biopíxeles', runeIndex: 5, cauchyB: 0.0028, harmonics: 5, active: false },
  { id: 'galdramadur', name: 'Galdramaður', role: 'Bardo Musical', spark: 'Improvisa acordes rúnicos en vivo', runeIndex: 3, cauchyB: 0.0050, harmonics: 12, active: false },
  { id: 'runameistari', name: 'Rúnameistari', role: 'Lenguas', spark: 'Corrige la pronunciación en el plató', runeIndex: 0, cauchyB: 0.0039, harmonics: 8, active: false },
  { id: 'valkyrja', name: 'Valkyrja', role: 'Moderadora', spark: 'Modera la comunidad con humor épico', runeIndex: 2, cauchyB: 0.0044, harmonics: 10, active: false },
  { id: 'smidr', name: 'Smiðr', role: 'Utilería 3D', spark: 'Construye objetos que pide el público', runeIndex: 1, cauchyB: 0.0032, harmonics: 7, active: false },
];

export const EstudioHolograficoHelix: React.FC<{ onSendLiveStream?: (stream: MediaStream) => void }> = ({ onSendLiveStream }) => {
  const [crew, setCrew] = useState<HoloAgent[]>(INITIAL_CREW);
  const [selIdx, setSelIdx] = useState(0);
  const [selectedHour, setSelectedHour] = useState('08:00');
  const [title, setTitle] = useState('Fréttir Rúnar — Show Holográfico');
  const [category, setCategory] = useState<ScheduleItem['type']>('NOTICIAS');
  const [script, setScript] = useState('[00:00] Fréttamaður: Bienvenidos al estudio holográfico P33.\n[00:04] Hirðfífl: ¡El público ya interactúa en vivo!');
  const [status, setStatus] = useState('HAZ COHERENTE · 60 FPS');
  const [isRecording, setIsRecording] = useState(false);
  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => {
    try { return JSON.parse(localStorage.getItem('galdr_tv_schedule_v1') || '[]'); } catch { return []; }
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewUntilRef = useRef(0);
  useEffect(() => {
    let raf = 0;
    const render = (t: number) => {
      const cv = canvasRef.current;
      if (cv) {
        const ctx = cv.getContext('2d');
        if (ctx) {
          const w = cv.width, h = cv.height;
          ctx.fillStyle = '#020409'; ctx.fillRect(0, 0, w, h);
          const active = crew.filter((c) => c.active);
          const talking = isRecording || t < previewUntilRef.current;
          const speaker = active.length ? Math.floor(t / 1500) % active.length : -1;
          active.forEach((ag, i) => {
            const runa = RUNAS_33[ag.runeIndex % RUNAS_33.length];
            const cx = (w / (active.length + 1)) * (i + 1), cy = h * 0.44;
            const isSpk = talking && i === speaker;
            const phase = t * 0.003 + runa.primo * 0.37;
            const energy = isSpk ? 0.7 + 0.3 * Math.sin(t * runa.f1 * 0.00012) : 0.22;
            const disp = ag.cauchyB * 2200;
            ctx.globalCompositeOperation = 'lighter';
            [{ col: '#ff2a6d', off: -disp }, { col: runa.dissolveHex, off: 0 }, { col: '#05d9e8', off: disp }].forEach((ch) => {
              ctx.strokeStyle = ch.col; ctx.lineWidth = isSpk ? 1.6 : 1.0;
              for (let ring = 1; ring <= ag.harmonics; ring++) {
                const baseR = 10 + ring * 6.5; ctx.beginPath();
                for (let s = 0; s <= 40; s++) {
                  const ang = (s / 40) * Math.PI * 2;
                  const mod = Math.sin(ang * ((runa.primo % 7) + 3) + phase * ring * 0.4) * energy * 5.5;
                  const px = cx + ch.off + Math.cos(ang) * (baseR + mod) * 0.82;
                  const py = cy + Math.sin(ang) * (baseR + mod) * 1.12;
                  s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath(); ctx.stroke();
              }
            });
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = runa.dissolveHex; ctx.font = 'bold 18px serif'; ctx.textAlign = 'center';
            ctx.fillText(runa.glyph, cx, cy - 68);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace'; ctx.fillText(ag.name, cx, cy + 96);
          });
          const lines = script.split('\n').filter(Boolean);
          ctx.fillStyle = 'rgba(3,6,14,.92)'; ctx.fillRect(16, h - 64, w - 32, 48);
          ctx.strokeStyle = '#00f0ff'; ctx.strokeRect(16, h - 64, w - 32, 48);
          ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
          ctx.fillText(`HOLO-P33 · ${title}`, 28, h - 44);
          ctx.fillStyle = '#e2e8f0'; ctx.font = '12px sans-serif';
          ctx.fillText(lines[Math.floor(t / 3000) % lines.length] || '', 28, h - 24);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [crew, isRecording, script, title]);

  const handlePush = async () => {
    const cv = canvasRef.current; if (!cv) return;
    setIsRecording(true); setStatus(`GRABANDO PARA ${selectedHour}...`);
    const ac = new AudioContext(), dst = ac.createMediaStreamDestination(), osc = ac.createOscillator(), gn = ac.createGain();
    osc.frequency.value = RUNAS_33[crew[selIdx].runeIndex % RUNAS_33.length].frecuenciaHz || F0_BASE_HZ;
    gn.gain.value = 0.06; osc.connect(gn); gn.connect(dst); osc.start();
    const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dst.stream.getAudioTracks()]);
    if (onSendLiveStream) onSendLiveStream(stream);
    const chunks: BlobPart[] = [], mr = new MediaRecorder(stream, { mimeType: 'video/webm' });
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = async () => {
      osc.stop(); await ac.close(); setIsRecording(false);
      const blobUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
      const id = `holo_${Date.now()}`, todayStr = new Date().toISOString().split('T');
      const newItem: ScheduleItem = {
        id, dayOffset: 0, dateStr: todayStr, time: selectedHour, title, type: category,
        description: script.slice(0, 120), sponsor: 'HELIX HOLO-P33', mediaUrl: blobUrl,
        videoFileName: `${id}.webm`, videoDuration: '00:10', videoDurationSeconds: 10,
        items: [{ id: `${id}_c`, title, type: 'PROGRAMA', duration: '00:10', durationSeconds: 10, mediaUrl: blobUrl }]
      };
      const updated = schedule.filter((x) => !(x.time === selectedHour && (x.dayOffset ?? 0) === 0));
      updated.push(newItem);
      localStorage.setItem('galdr_tv_schedule_v1', JSON.stringify(updated));
      setSchedule(updated); setStatus(`BAJADO A ${selectedHour}`);
    };
    mr.start(); setTimeout(() => mr.stop(), 10000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 bg-slate-950 text-slate-100 rounded-lg border border-cyan-500/30">
      <div className="lg:col-span-3 space-y-1.5 bg-slate-900 p-2 rounded border border-slate-800">
        <div className="text-xs font-bold text-cyan-400">1. Elenco Holográfico (9)</div>
        <div className="space-y-1 max-h-60 overflow-y-auto">
          {crew.map((ag, idx) => {
            const r = RUNAS_33[ag.runeIndex % RUNAS_33.length];
            return (
              <div key={ag.id} onClick={() => setSelIdx(idx)} className={`flex justify-between p-1.5 rounded text-xs cursor-pointer border ${idx === selIdx ? 'border-cyan-400 bg-cyan-950/50' : 'border-slate-800'}`}>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={ag.active} onChange={(e) => { const n = [...crew]; n[idx] = { ...ag, active: e.target.checked }; setCrew(n); }} /><span>{ag.name}</span></label>
                <span className="text-[10px] text-cyan-300">{r.glyph} p={r.primo}</span>
              </div>
            );
          })}
        </div>
        <div className="text-[11px] text-cyan-300 pt-1">{crew[selIdx].spark}</div>
      </div>
      <div className="lg:col-span-6 space-y-2">
        <div className="relative rounded overflow-hidden border border-cyan-500/40 bg-black">
          <div className="absolute top-2 left-2 right-2 flex justify-between text-[10px] bg-slate-950/80 px-2 py-1 rounded">
            <span className="text-cyan-300">HORA: {selectedHour}</span><span className="text-emerald-400">{status}</span>
          </div>
          <canvas ref={canvasRef} width={960} height={400} className="w-full h-52 block" />
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <input className="col-span-2 bg-slate-900 border border-slate-700 rounded p-1.5" value={title} onChange={(e) => setTitle(e.target.value)} />
          <select className="bg-slate-900 border border-slate-700 rounded p-1.5" value={category} onChange={(e) => setCategory(e.target.value as ScheduleItem['type'])}>
            <option value="NOTICIAS">NOTICIAS</option><option value="CULTURA">CULTURA</option><option value="MUSICAL">MUSICAL</option><option value="REALITY_SHOW">REALITY_SHOW</option>
          </select>
        </div>
        <textarea className="w-full h-16 bg-slate-900 border border-slate-700 rounded p-2 text-xs font-mono" value={script} onChange={(e) => setScript(e.target.value)} />
        <div className="flex gap-2">
          <button type="button" onClick={() => { previewUntilRef.current = performance.now() + 5000; }} className="px-3 py-2 rounded bg-slate-800 text-xs text-cyan-300">Ensayar</button>
          <button type="button" disabled={isRecording} onClick={handlePush} className="flex-1 py-2 rounded bg-cyan-400 text-slate-950 font-bold text-xs">⬇ GRABAR Y BAJAR A {selectedHour}</button>
        </div>
      </div>
      <div className="lg:col-span-3 bg-slate-900 p-2 rounded border border-slate-800">
        <div className="text-xs font-bold text-cyan-400 mb-1">3. Parrilla (24h)</div>
        <div className="space-y-1 max-h-72 overflow-y-auto">
          {Array.from({ length: 24 }, (_, h) => {
            const hh = `${String(h).padStart(2, '0')}:00`; const it = schedule.find((s) => s.time === hh);
            return <div key={hh} onClick={() => setSelectedHour(hh)} className={`flex justify-between p-1 rounded text-[11px] cursor-pointer border ${hh === selectedHour ? 'border-cyan-400 bg-cyan-950/40' : 'border-slate-800'}`}><span className="truncate"><b>{hh}</b> · {it ? it.title : 'Libre'}</span><span className="text-[9px] text-cyan-300">{it ? it.type : '-'}</span></div>;
          })}
        </div>
      </div>
    </div>
  );
};
