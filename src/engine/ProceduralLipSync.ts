/**
 * ProceduralLipSync.ts
 * Análisis espectral FFT Zero-GC en 3 bandas anatómicas para articulación vocal 3D
 * y detección de voz para Auto-Ducking automático en el Master Control Room (MCR).
 */

export interface LipSyncConfig {
  fftSize?: number;          // Tamaño FFT (ej. 512 o 1024)
  attackSpeed?: number;      // Velocidad de apertura (0.0 - 1.0)
  releaseSpeed?: number;     // Velocidad de cierre (0.0 - 1.0)
  noiseGate?: number;        // Umbral mínimo de energía (ej. 0.06)
  gainMultiplier?: number;   // Sensibilidad de la voz
}

export interface VisemeState {
  jawOpen: number;           // Graves (100 - 400 Hz)
  mouthFunnel: number;       // Medios (400 - 2000 Hz)
  mouthStretch: number;      // Sibilantes / Agudos (4000 - 8000 Hz)
  isSpeaking: boolean;       // Bandera para Auto-Ducking de MCR
  totalEnergy: number;       // Energía global para Biopíxeles y Fresnel
}

export class ProceduralLipSync {
  private audioCtx: AudioContext;
  private analyser: AnalyserNode;
  private frequencyData: Uint8Array<ArrayBuffer>;
  private binFrequencyStep: number;

  private lowBins: [number, number];
  private midBins: [number, number];
  private highBins: [number, number];

  private attack: number;
  private release: number;
  private gate: number;
  private gainMult: number;

  private state: VisemeState = {
    jawOpen: 0,
    mouthFunnel: 0,
    mouthStretch: 0,
    isSpeaking: false,
    totalEnergy: 0,
  };

  constructor(audioCtx: AudioContext, config: LipSyncConfig = {}) {
    this.audioCtx = audioCtx;
    const fftSize = config.fftSize ?? 512;

    this.attack = config.attackSpeed ?? 0.45;
    this.release = config.releaseSpeed ?? 0.22;
    this.gate = config.noiseGate ?? 0.06;
    this.gainMult = config.gainMultiplier ?? 1.65;

    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = fftSize;
    this.analyser.smoothingTimeConstant = 0.55;

    // Buffer estático pre-asignado fuera del bucle de renderizado (Zero-GC)
    this.frequencyData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    this.binFrequencyStep = this.audioCtx.sampleRate / fftSize;

    // Bandas anatómicas calibradas para español e inglés antiguo
    this.lowBins = [
      this.freqToBin(100),
      this.freqToBin(400),
    ];
    this.midBins = [
      this.freqToBin(400),
      this.freqToBin(2000),
    ];
    this.highBins = [
      this.freqToBin(4000),
      this.freqToBin(8000),
    ];
  }

  private freqToBin(freqHz: number): number {
    const maxBin = this.analyser.frequencyBinCount - 1;
    return Math.max(0, Math.min(maxBin, Math.round(freqHz / this.binFrequencyStep)));
  }

  private getBandEnergy(startBin: number, endBin: number): number {
    if (endBin < startBin) return 0;
    let sum = 0;
    let count = 0;
    for (let i = startBin; i <= endBin; i++) {
      sum += this.frequencyData[i];
      count++;
    }
    return count > 0 ? sum / (count * 255) : 0;
  }

  public getInputNode(): AnalyserNode {
    return this.analyser;
  }

  public connectSource(source: AudioNode): void {
    source.connect(this.analyser);
  }

  /**
   * Actualiza los visemas sin asignaciones dinámicas de memoria (Zero-GC a 60 FPS).
   */
  public update(): VisemeState {
    this.analyser.getByteFrequencyData(this.frequencyData);

    const rawLow = this.getBandEnergy(this.lowBins[0], this.lowBins[1]);
    const rawMid = this.getBandEnergy(this.midBins[0], this.midBins[1]);
    const rawHigh = this.getBandEnergy(this.highBins[0], this.highBins[1]);

    const targetJaw = rawLow > this.gate ? Math.min(1, rawLow * this.gainMult) : 0;
    const targetFunnel = rawMid > this.gate * 0.85 ? Math.min(1, rawMid * (this.gainMult * 0.95)) : 0;
    const targetStretch = rawHigh > this.gate * 0.65 ? Math.min(1, rawHigh * (this.gainMult * 1.15)) : 0;

    this.state.jawOpen += (targetJaw - this.state.jawOpen) * (targetJaw > this.state.jawOpen ? this.attack : this.release);
    this.state.mouthFunnel += (targetFunnel - this.state.mouthFunnel) * (targetFunnel > this.state.mouthFunnel ? this.attack : this.release);
    this.state.mouthStretch += (targetStretch - this.state.mouthStretch) * (targetStretch > this.state.mouthStretch ? this.attack : this.release);

    const energy = Math.min(
      1,
      this.state.jawOpen * 0.5 + this.state.mouthFunnel * 0.35 + this.state.mouthStretch * 0.25
    );
    this.state.totalEnergy = energy;
    this.state.isSpeaking = energy > 0.085;

    return this.state;
  }

  public getState(): VisemeState {
    return this.state;
  }

  public reset(): void {
    this.state.jawOpen = 0;
    this.state.mouthFunnel = 0;
    this.state.mouthStretch = 0;
    this.state.isSpeaking = false;
    this.state.totalEnergy = 0;
  }
}
