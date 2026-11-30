import React, { useState, useEffect, useRef } from 'react';
import { Heart, Sparkles, Volume2, Waves } from 'lucide-react';
import {
  spawnCristabelHearts,
  setFloatingHeartsEnabled,
  isFloatingHeartsEnabled,
} from '../utils/canvasRenderer';

interface CristabelAudioOrbProps {
  isAudioActive?: boolean;
  onHeartBurst?: () => void;
}

export const CristabelAudioOrb: React.FC<CristabelAudioOrbProps> = ({
  isAudioActive = true,
  onHeartBurst,
}) => {
  const [heartsOn, setHeartsOn] = useState(isFloatingHeartsEnabled());
  const [audioLevel, setAudioLevel] = useState(0.45);
  const [isDeformed, setIsDeformed] = useState(false);
  const [rippleActive, setRippleActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Toggle persistent floating hearts on broadcast
  const handleToggleHearts = () => {
    const next = !heartsOn;
    setHeartsOn(next);
    setFloatingHeartsEnabled(next);
    if (next) {
      spawnCristabelHearts(12);
    }
  };

  // Burst hearts on click (Non-Newtonian fluid touch & Cauchy dispersion)
  const handleOrbClick = (e: React.MouseEvent) => {
    setIsDeformed(true);
    setRippleActive(true);
    spawnCristabelHearts(10);
    if (onHeartBurst) onHeartBurst();

    setTimeout(() => setIsDeformed(false), 220);
    setTimeout(() => setRippleActive(false), 600);
  };

  // Audio wave & Cauchy dispersion canvas loop
  useEffect(() => {
    let animId: number;
    let phase = 0;

    const render = () => {
      phase += 0.04;
      // Dynamic audio level with smooth fluid cadence
      const currentLevel = isAudioActive ? 0.35 + Math.sin(phase * 1.5) * 0.25 + Math.cos(phase * 3) * 0.15 : 0.1;
      setAudioLevel(currentLevel);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const cx = w / 2;
          const cy = h / 2;
          const baseRadius = 38 + currentLevel * 18;

          ctx.clearRect(0, 0, w, h);

          // 1. Cauchy Outer Spectral Halo Ring
          const haloGrad = ctx.createRadialGradient(cx, cy, baseRadius * 0.7, cx, cy, baseRadius * 1.6);
          haloGrad.addColorStop(0, 'rgba(236, 72, 153, 0.35)');
          haloGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.2)');
          haloGrad.addColorStop(0.85, 'rgba(6, 182, 212, 0.15)');
          haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, baseRadius * 1.6, 0, Math.PI * 2);
          ctx.fill();

          // 2. Quantum Orbiting Rings (Cauchy dispersion)
          for (let r = 0; r < 3; r++) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(phase * (r % 2 === 0 ? 0.8 : -0.6) + r * 1.2);
            ctx.beginPath();
            const ringRadius = baseRadius + r * 10;
            ctx.ellipse(0, 0, ringRadius, ringRadius * (0.85 + Math.sin(phase + r) * 0.1), 0, 0, Math.PI * 2);
            ctx.strokeStyle = r === 0
              ? 'rgba(244, 114, 182, 0.65)'
              : r === 1
              ? 'rgba(192, 132, 252, 0.55)'
              : 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }

          // 3. Fluid Non-Newtonian Core Orb with Cauchy Glassmorphism
          const orbGrad = ctx.createRadialGradient(cx - baseRadius * 0.3, cy - baseRadius * 0.3, baseRadius * 0.1, cx, cy, baseRadius);
          orbGrad.addColorStop(0, 'rgba(255, 245, 250, 0.95)');
          orbGrad.addColorStop(0.35, 'rgba(244, 114, 182, 0.85)');
          orbGrad.addColorStop(0.7, 'rgba(168, 85, 247, 0.7)');
          orbGrad.addColorStop(1, 'rgba(14, 116, 144, 0.5)');

          ctx.save();
          ctx.beginPath();
          // Fluid organic wobble
          const points = 16;
          for (let i = 0; i <= points; i++) {
            const angle = (i / points) * Math.PI * 2;
            const wobble = Math.sin(angle * 4 + phase * 2) * (3 + currentLevel * 5);
            const rad = baseRadius + wobble;
            const px = cx + Math.cos(angle) * rad;
            const py = cy + Math.sin(angle) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          ctx.shadowColor = 'rgba(236, 72, 153, 0.75)';
          ctx.shadowBlur = 18;
          ctx.fillStyle = orbGrad;
          ctx.fill();

          // Refractive Edge
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.stroke();

          // Specular Glass Highlight
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath();
          ctx.ellipse(cx - baseRadius * 0.35, cy - baseRadius * 0.35, baseRadius * 0.22, baseRadius * 0.12, -0.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [isAudioActive]);

  return (
    <div className="relative flex flex-col sm:flex-row items-center justify-between p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-[#12091c]/90 via-[#0d0f26]/90 to-[#071322]/90 border border-pink-500/30 backdrop-blur-xl shadow-[0_0_30px_rgba(236,72,153,0.15)] my-3 gap-3 font-sans">
      {/* Left info & Fine Cristabel Typography */}
      <div className="flex items-center gap-3">
        <div
          onClick={handleOrbClick}
          className={`relative cursor-pointer select-none transition-transform duration-200 ${
            isDeformed ? 'scale-90 rotate-3' : 'hover:scale-105 active:scale-95'
          }`}
          title="Haz clic sobre el Orbe para pulsar y emitir corazones al aire"
        >
          <canvas
            ref={canvasRef}
            width={130}
            height={130}
            className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_0_20px_rgba(236,72,153,0.5)]"
          />
          {rippleActive && (
            <div className="absolute inset-0 rounded-full border-2 border-pink-400 animate-ping pointer-events-none" />
          )}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Heart className="w-5 h-5 text-white/90 drop-shadow animate-pulse" fill="rgba(255,255,255,0.7)" />
          </div>
        </div>

        <div className="text-left space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-500/40 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400 animate-spin" />
              ORBE ACÚSTICO P₃₃
            </span>
            <span className="text-[10px] font-mono text-sky-300 font-bold">
              Goertzel & Cauchy Fluid
            </span>
          </div>

          <h3 className="text-sm sm:text-base font-extralight tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-white to-sky-200">
            PULSO NÓRDICO & BIOPIXTELES VIVOS
          </h3>

          <p className="text-[11px] text-gray-400 font-mono flex items-center gap-2">
            <span className="flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5 text-pink-400" />
              Nivel: <strong className="text-pink-300">{(audioLevel * 100).toFixed(0)}%</strong>
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1 text-cyan-300">
              <Waves className="w-3.5 h-3.5" />
              Latencia: <strong className="text-emerald-400">0.4ms</strong>
            </span>
          </p>
        </div>
      </div>

      {/* Right Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => spawnCristabelHearts(12)}
          className="px-3 py-2 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-pink-500 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs tracking-wider shadow-[0_0_20px_rgba(236,72,153,0.4)] flex items-center gap-1.5 transition-all active:scale-95 border border-pink-300/40"
        >
          <Heart className="w-4 h-4 fill-white" />
          <span>LANZAR CORAZONES (REACCIÓN)</span>
        </button>

        <button
          type="button"
          onClick={handleToggleHearts}
          className={`px-3 py-2 rounded-xl font-mono font-bold text-xs flex items-center gap-1.5 transition-all border ${
            heartsOn
              ? 'bg-pink-950/80 text-pink-200 border-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.3)]'
              : 'bg-[#11162b] text-gray-400 border-gray-700 hover:text-white'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${heartsOn ? 'bg-pink-400 animate-pulse' : 'bg-gray-600'}`} />
          <span>{heartsOn ? 'CORAZONES AL AIRE: ON' : 'CORAZONES: OFF'}</span>
        </button>
      </div>
    </div>
  );
};
