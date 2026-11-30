/**
 * AcousticCodeModem.ts
 * Esteganografía Acústica por Modulación de Frecuencia (FSK) de 4 bits en Tiempo Real
 * para sincronización autosuficiente entre la síntesis sonora de GALDR TV y la pantalla líquida de biopíxeles.
 */

export enum BiopixelCommand {
  IDLE_LIQUID = 0x00,       // Pantalla líquida en reposo (Curl Noise suave)
  FORM_RUNE_GAR = 0x01,     // Condensar biopíxeles en la runa Gar (ᚸ)
  FORM_AVATAR = 0x02,       // Esculpir rostro del narrador (Morfogénesis 0.0)
  ACTION_WALK = 0x03,       // Onda de desplazamiento / caminar
  ACTION_SPEAK_GLOW = 0x04, // Pulso Fresnel intenso al hablar
  DISSOLVE_STORM = 0x05,    // Explosión de partículas al ritmo del tambor
}

export interface AcousticModemOptions {
  freqSync?: number;
  freqZero?: number;
  freqOne?: number;
  bitDurationSec?: number;
  threshold?: number;
  carrierGain?: number;
}

export interface AcousticModemTelemetry {
  syncEnergy: number;
  zeroEnergy: number;
  oneEnergy: number;
  isReceiving: boolean;
  lastDecodedCommand: BiopixelCommand | null;
  packetCount: number;
}

export class AcousticCodeModem {
  private audioCtx: AudioContext;
  private analyser: AnalyserNode;
  private freqData: Uint8Array<ArrayBuffer>;

  // Frecuencias portadoras (banda ultrasónica/alta fuera de la melodía musical)
  private readonly freqSync: number;
  private readonly freqZero: number;
  private readonly freqOne: number;
  private readonly bitDuration: number;
  private readonly threshold: number;
  private readonly carrierGain: number;

  private binSync: number;
  private binZero: number;
  private binOne: number;

  // Buffer de recepción en tiempo real (cero asignaciones dinámicas en bucle)
  private isReceiving: boolean = false;
  private bitBuffer: number[] = [];
  private nextSampleTime: number = 0;
  private cooldownUntil: number = 0;
  private lastDecodedCommand: BiopixelCommand | null = null;
  private packetCount: number = 0;
  private connectedSources = new Set<AudioNode>();

  constructor(audioCtx: AudioContext, options: AcousticModemOptions = {}) {
    this.audioCtx = audioCtx;

    // Garantizar que las portadoras estén dentro del límite Nyquist del AudioContext
    const nyquist = this.audioCtx.sampleRate * 0.5;
    const scaleIfLowSampleRate = nyquist < 20000 ? (nyquist * 0.9) / 19200 : 1;

    this.freqSync = Math.round((options.freqSync ?? 18000) * scaleIfLowSampleRate);
    this.freqZero = Math.round((options.freqZero ?? 18600) * scaleIfLowSampleRate);
    this.freqOne = Math.round((options.freqOne ?? 19200) * scaleIfLowSampleRate);
    this.bitDuration = options.bitDurationSec ?? 0.032; // 32 ms por bit (~2 fotogramas a 60 FPS)
    this.threshold = options.threshold ?? 45;
    this.carrierGain = options.carrierGain ?? 0.04;

    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 1024; // Alta resolución para distinguir 18.0, 18.6 y 19.2 kHz
    this.analyser.smoothingTimeConstant = 0.0; // Sin inercia para lectura digital precisa

    this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    const step = this.audioCtx.sampleRate / this.analyser.fftSize;

    this.binSync = Math.min(this.analyser.frequencyBinCount - 1, Math.round(this.freqSync / step));
    this.binZero = Math.min(this.analyser.frequencyBinCount - 1, Math.round(this.freqZero / step));
    this.binOne = Math.min(this.analyser.frequencyBinCount - 1, Math.round(this.freqOne / step));
  }

  /**
   * Conecta la salida maestra de la música al módem receptor de la pantalla
   */
  public attachToMusicBus(musicOutputNode: AudioNode): void {
    if (this.connectedSources.has(musicOutputNode)) return;
    musicOutputNode.connect(this.analyser);
    this.connectedSources.add(musicOutputNode);
  }

  /**
   * Desconecta una o todas las fuentes del analizador FSK
   */
  public detachFromMusicBus(musicOutputNode?: AudioNode): void {
    if (musicOutputNode) {
      try {
        musicOutputNode.disconnect(this.analyser);
      } catch (_) {}
      this.connectedSources.delete(musicOutputNode);
      return;
    }

    this.connectedSources.forEach((node) => {
      try {
        node.disconnect(this.analyser);
      } catch (_) {}
    });
    this.connectedSources.clear();
  }

  /**
   * EMISOR: Inyecta un comando de 4 bits (0x00 - 0x0F) dentro de la pista musical en un instante dado
   */
  public injectCommandIntoMusic(
    destinationBus: AudioNode,
    command: BiopixelCommand,
    startTime: number = this.audioCtx.currentTime
  ): void {
    const safeStart = Math.max(startTime, this.audioCtx.currentTime);
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'sine';
    // Volumen muy bajo (inaudible para el espectador, suficiente para el FFT digital)
    gain.gain.setValueAtTime(0.0, safeStart);
    gain.gain.linearRampToValueAtTime(this.carrierGain, safeStart + 0.004);

    let cursor = safeStart;

    // 1. Pulso de sincronización (Start)
    osc.frequency.setValueAtTime(this.freqSync, cursor);
    cursor += this.bitDuration;

    // 2. Codificar los 4 bits del comando (MSB a LSB)
    const nibble = command & 0x0f;
    for (let bitIdx = 3; bitIdx >= 0; bitIdx--) {
      const bit = (nibble >> bitIdx) & 1;
      const freq = bit === 1 ? this.freqOne : this.freqZero;
      osc.frequency.setValueAtTime(freq, cursor);
      cursor += this.bitDuration;
    }

    // 3. Apagar portadora limpiamente sin clics
    gain.gain.setValueAtTime(this.carrierGain, cursor);
    gain.gain.linearRampToValueAtTime(0.0, cursor + 0.005);

    osc.connect(gain);
    gain.connect(destinationBus);

    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch (_) {}
    };

    osc.start(safeStart);
    osc.stop(cursor + 0.01);
  }

  /**
   * RECEPTOR: Ejecutar a 60 FPS dentro del bucle de la pantalla líquida de biopíxeles.
   * Devuelve un BiopixelCommand cuando decodifica una instrucción oculta en la música.
   */
  public listenFrame(currentTimeSec: number = this.audioCtx.currentTime): BiopixelCommand | null {
    this.analyser.getByteFrequencyData(this.freqData);

    const energySync = this.freqData[this.binSync];
    const energyZero = this.freqData[this.binZero];
    const energyOne = this.freqData[this.binOne];
    const margin = 12;

    // Si retrocede el reloj (ej. reinicio de AudioContext), limpiar estado
    if (currentTimeSec + this.bitDuration < this.nextSampleTime - this.bitDuration * 6) {
      this.reset();
    }

    // Detectar pulso de inicio de instrucción (Start Bit) respetando ventana de enfriamiento
    if (
      !this.isReceiving &&
      currentTimeSec >= this.cooldownUntil &&
      energySync > this.threshold &&
      energySync > energyZero + margin &&
      energySync > energyOne + margin
    ) {
      this.isReceiving = true;
      this.bitBuffer.length = 0;
      // Apuntar al centro aproximado del Bit 3 (t0 + bitDuration .. t0 + 2*bitDuration)
      this.nextSampleTime = currentTimeSec + this.bitDuration;
      return null;
    }

    // Muestrear cada bit según la ventana temporal fija para evitar deriva acumulada
    if (this.isReceiving && currentTimeSec >= this.nextSampleTime) {
      // Si hubo un bloqueo largo del hilo (> 2.2 bits), descartar paquete corrupto
      if (currentTimeSec - this.nextSampleTime > this.bitDuration * 1.2) {
        this.isReceiving = false;
        this.bitBuffer.length = 0;
        return null;
      }

      this.nextSampleTime += this.bitDuration;

      if (energyOne > this.threshold && energyOne > energyZero) {
        this.bitBuffer.push(1);
      } else if (energyZero > this.threshold && energyZero >= energyOne) {
        this.bitBuffer.push(0);
      } else {
        // Señal perdida o ruido: abortar paquete limpiamente
        this.isReceiving = false;
        this.bitBuffer.length = 0;
        return null;
      }

      // Cuando se completan los 4 bits, reconstruir el comando por índice exacto
      if (this.bitBuffer.length === 4) {
        this.isReceiving = false;
        const decodedValue =
          ((this.bitBuffer[0] & 1) << 3) |
          ((this.bitBuffer[1] & 1) << 2) |
          ((this.bitBuffer[2] & 1) << 1) |
          (this.bitBuffer[3] & 1);

        this.bitBuffer.length = 0;
        this.cooldownUntil = currentTimeSec + this.bitDuration * 0.75;
        this.lastDecodedCommand = decodedValue as BiopixelCommand;
        this.packetCount += 1;
        return this.lastDecodedCommand;
      }
    }

    return null;
  }

  public getSpectrumTelemetry(): AcousticModemTelemetry {
    this.analyser.getByteFrequencyData(this.freqData);
    return {
      syncEnergy: this.freqData[this.binSync],
      zeroEnergy: this.freqData[this.binZero],
      oneEnergy: this.freqData[this.binOne],
      isReceiving: this.isReceiving,
      lastDecodedCommand: this.lastDecodedCommand,
      packetCount: this.packetCount,
    };
  }

  public getAnalyserNode(): AnalyserNode {
    return this.analyser;
  }

  public reset(): void {
    this.isReceiving = false;
    this.bitBuffer.length = 0;
    this.nextSampleTime = 0;
    this.cooldownUntil = 0;
  }
}
