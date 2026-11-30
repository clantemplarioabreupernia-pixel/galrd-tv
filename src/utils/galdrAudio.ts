/**
 * galdrAudio.ts
 * Motor sonoro procedural P₃₃ en Web Audio API para el Estudio GALDR Records & TV:
 * - Síntesis física de instrumentos históricos nórdicos + Rock Industrial (Kulning, Fidla, Tagelharpa, Lur, Tambor, RockTagelharpa)
 * - Modulación de fase ℤ₄ y saturación tanh(drive)
 * - Ecualizador Maestro de 4 bandas sintonizado en frecuencias P₃₃ (261, 327, 392, 519 Hz)
 */

export interface PresetInstrumento {
  id: string;
  nombre: string;
  tipoOnda: OscillatorType;
  armonicos: number[];
  ataque: number;
  decaimiento: number;
  filtroHz: number;
  ruidoPercusion?: number;
}

export const PRESETS_INSTRUMENTOS: Record<
  'Kulning' | 'Fidla' | 'Tagelharpa' | 'Lur' | 'Tambor' | 'RockTagelharpa',
  PresetInstrumento
> = {
  Kulning: {
    id: 'Kulning',
    nombre: 'Kulning (Voz Nórdica)',
    tipoOnda: 'sine',
    armonicos: [1, 0.35, 0.14],
    ataque: 0.04,
    decaimiento: 0.32,
    filtroHz: 3400,
  },
  Fidla: {
    id: 'Fidla',
    nombre: 'Fidla (Violín de Arco)',
    tipoOnda: 'sawtooth',
    armonicos: [1, 0.65, 0.38, 0.22],
    ataque: 0.055,
    decaimiento: 0.24,
    filtroHz: 2600,
  },
  Tagelharpa: {
    id: 'Tagelharpa',
    nombre: 'Tagelharpa (Lira de Crin)',
    tipoOnda: 'sawtooth',
    armonicos: [1, 0.85, 0.55, 0.3],
    ataque: 0.035,
    decaimiento: 0.42,
    filtroHz: 1900,
  },
  Lur: {
    id: 'Lur',
    nombre: 'Lur (Trompa Grave P₃₃)',
    tipoOnda: 'triangle',
    armonicos: [1, 0.9, 0.45],
    ataque: 0.06,
    decaimiento: 0.48,
    filtroHz: 950,
  },
  Tambor: {
    id: 'Tambor',
    nombre: 'Tambor de Marco Ritual',
    tipoOnda: 'sine',
    armonicos: [1, 0.4],
    ataque: 0.006,
    decaimiento: 0.22,
    filtroHz: 420,
    ruidoPercusion: 0.45,
  },
  RockTagelharpa: {
    id: 'RockTagelharpa',
    nombre: 'Rock Nórdico (Cuerdas + Overdrive)',
    tipoOnda: 'sawtooth',
    armonicos: [1, 0.92, 0.7, 0.48],
    ataque: 0.02,
    decaimiento: 0.38,
    filtroHz: 2800,
  },
};

export interface BandaEQ {
  grave261: number;
  medio327: number;
  agudo392: number;
  muyAgudo519: number;
}

export interface OpcionesTocar {
  faseZ4?: 0 | 1 | 2 | 3;
  driveTanh?: number;
  volumen?: number;
}

let sharedCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let eqFilters: BiquadFilterNode[] = [];
let driveCurveCache: Record<number, Float32Array<ArrayBuffer>> = {};

function ensureAudioContext(): { ctx: AudioContext; destination: GainNode } {
  if (!sharedCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new AudioCtor();
    masterBus = sharedCtx.createGain();
    masterBus.gain.value = 0.85;

    const freqs = [261.6256, 327.032, 392.4384, 519.25];
    eqFilters = freqs.map((f, idx) => {
      const filt = sharedCtx!.createBiquadFilter();
      filt.type = idx === 0 ? 'lowshelf' : idx === 3 ? 'highshelf' : 'peaking';
      filt.frequency.value = f;
      filt.Q.value = 1.4;
      filt.gain.value = 0;
      return filt;
    });

    masterBus.connect(eqFilters[0]);
    eqFilters[0].connect(eqFilters[1]);
    eqFilters[1].connect(eqFilters[2]);
    eqFilters[2].connect(eqFilters[3]);
    eqFilters[3].connect(sharedCtx.destination);
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return { ctx: sharedCtx, destination: masterBus! };
}

function getTanhCurve(drive: number): Float32Array<ArrayBuffer> {
  const key = Math.round(drive * 10);
  if (!driveCurveCache[key]) {
    const len = 256;
    const arr = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / len - 1;
      arr[i] = Math.tanh(x * Math.max(1, drive));
    }
    driveCurveCache[key] = arr;
  }
  return driveCurveCache[key];
}

export function setMasterEQ(eq: BandaEQ): void {
  if (eqFilters.length !== 4) return;
  const values = [eq.grave261, eq.medio327, eq.agudo392, eq.muyAgudo519];
  values.forEach((v, idx) => {
    const db = ((v - 50) / 50) * 12;
    eqFilters[idx].gain.value = db;
  });
}

export function tocarInstrumento(
  frecuenciaHz: number,
  instrumento: keyof typeof PRESETS_INSTRUMENTOS,
  duracionSec = 0.4,
  opciones: OpcionesTocar = {}
): void {
  const { ctx, destination } = ensureAudioContext();
  const preset = PRESETS_INSTRUMENTOS[instrumento] ?? PRESETS_INSTRUMENTOS.Tagelharpa;
  const now = ctx.currentTime;
  const vol = Math.max(0.01, Math.min(1.4, opciones.volumen ?? 0.9)) * 0.24;
  const faseOffset = (opciones.faseZ4 ?? 0) * 0.0025;

  const shaper = ctx.createWaveShaper();
  shaper.curve = getTanhCurve(opciones.driveTanh ?? 2.2);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(preset.filtroHz, now);
  filter.Q.value = instrumento === 'Tambor' ? 3.5 : 1.8;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(vol, now + preset.ataque);
  env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.12, duracionSec));

  shaper.connect(filter);
  filter.connect(env);
  env.connect(destination);

  if (instrumento === 'Tambor') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseDrum = Math.max(55, Math.min(140, frecuenciaHz * 0.28));
    osc.frequency.setValueAtTime(baseDrum * 1.9, now);
    osc.frequency.exponentialRampToValueAtTime(baseDrum, now + 0.09);
    osc.connect(shaper);
    osc.start(now + faseOffset);
    osc.stop(now + Math.max(0.18, duracionSec) + 0.04);
    return;
  }

  const baseFreq = instrumento === 'Lur' ? frecuenciaHz * 0.5 : frecuenciaHz;

  preset.armonicos.forEach((amp, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? preset.tipoOnda : 'triangle';
    osc.frequency.setValueAtTime(baseFreq * (i + 1), now + faseOffset);
    osc.detune.setValueAtTime(((opciones.faseZ4 ?? 0) - 1.5) * 3.5, now);

    const g = ctx.createGain();
    g.gain.value = amp * 0.45;
    osc.connect(g);
    g.connect(shaper);

    osc.start(now + faseOffset);
    osc.stop(now + Math.max(0.15, duracionSec) + 0.05);
  });
}
