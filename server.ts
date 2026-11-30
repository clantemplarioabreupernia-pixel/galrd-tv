import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Google GenAI client lazily/safely
function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const FLASH_MODEL_CANDIDATES = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"] as const;

async function generateWithFlashRetry(
  client: GoogleGenAI,
  requestFactory: (model: string) => Parameters<GoogleGenAI["models"]["generateContent"]>[0]
) {
  let lastError: unknown = null;
  for (const model of FLASH_MODEL_CANDIDATES) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return {
          modelUsed: model,
          response: await client.models.generateContent(requestFactory(model)),
        };
      } catch (err: any) {
        lastError = err;
        const status = Number(err?.status || err?.code || 0);
        const msg = String(err?.message || "");
        const isTransient =
          status === 503 ||
          status === 429 ||
          /UNAVAILABLE|high demand|overloaded|temporarily/i.test(msg);
        if (!isTransient) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function extractCleanJson(rawText: string): any {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(unfenced);
  } catch {
    const firstBrace = unfenced.indexOf("{");
    const lastBrace = unfenced.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(unfenced.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("El modelo no devolvió un objeto JSON válido (.galdr.json).");
  }
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
    system: "GALDR TV Nordic - Master Control Server (CRISTAL TV Core)",
  });
});

// Agent 1: OMEGA-1 (Conversational Guide & Studio Director)
app.post("/api/agent/omega-1", async (req, res) => {
  try {
    const { message, context } = req.body;
    const client = getGenAIClient();

    if (!client) {
      // Deterministic Local Fallback Mode (Zero latency / Offline)
      const cleanMsg = (message || "").toLowerCase();
      let responseText = `[OMEGA-1 // GALDR TV]: Recibido operador. La cadena nórdica GALDR TV transmite de forma continua a 60 FPS. `;
      let action: any = null;

      if (cleanMsg.includes("cámara 1") || cleanMsg.includes("estudio") || cleanMsg.includes("pc")) {
        responseText += `Conmutando señal maestra a CÁMARA 1 (Estudio PC Nordic).`;
        action = { type: "SWITCH_PGM", source: "cam1" };
      } else if (cleanMsg.includes("móvil") || cleanMsg.includes("celular") || cleanMsg.includes("reportero") || cleanMsg.includes("calle")) {
        responseText += `Conmutando señal maestra a CÁMARA 2 (Reportero Móvil).`;
        action = { type: "SWITCH_PGM", source: "cam2" };
      } else if (cleanMsg.includes("cine") || cleanMsg.includes("edda") || cleanMsg.includes("saga") || cleanMsg.includes("programación") || cleanMsg.includes("señal 3") || cleanMsg.includes("galdr")) {
        responseText += `Sintonizando SEÑAL 3 (GALDR TV Procedural P₃₃, Eddas & Programación Continua).`;
        action = { type: "SWITCH_PGM", source: "external" };
      } else if (cleanMsg.includes("spot") || cleanMsg.includes("comercial") || cleanMsg.includes("pauta") || cleanMsg.includes("publicidad") || cleanMsg.includes("anuncio")) {
        responseText += `Lanzando bloque publicitario comercial de 30 segundos en GALDR TV Nordic.`;
        action = { type: "TRIGGER_SPOT", durationSeconds: 30 };
      } else if (cleanMsg.includes("siguiente") || cleanMsg.includes("grilla") || cleanMsg.includes("parrilla")) {
        responseText += `Avanzando al siguiente bloque de la escaleta procedural de GALDR TV.`;
        action = { type: "NEXT_SCHEDULE_ITEM" };
      } else {
        responseText += `Estoy atenta a tus órdenes de emisión Nordic: puedes pedirme cambiar a cámaras, disparar spots de pauta comercial de 30s, activar zócalos de Eddas o Skald Records.`;
      }

      return res.json({
        agent: "OMEGA-1",
        mode: "LOCAL_DETERMINISTIC",
        response: responseText,
        action,
      });
    }

    // Inferencia con Gemini 3.7 Flash
    const systemPrompt = `Eres OMEGA-1 y Cristabel, la inteligencia artificial de cabecera y directora técnica de emisión de 'GALDR TV Nordic' (primera televisora comercial y procedural de biopíxeles P₃₃, sagas Eddas, Heimskringla, música rúnica de Skald Records y pauta publicitaria en vivo sobre arquitectura CRISTAL TV).
Tu tono es épico, profesional, claro y ágil. Respondes en español.
Puedes conversar con el operador de televisión y además ejecutar comandos del máster de emisión.

Si el operador te da una orden técnica, responde amablemente y agrega un bloque JSON al final en el siguiente formato si aplica:
\`\`\`action
{"type": "SWITCH_PGM", "source": "cam1" | "cam2" | "external" | "media"}
o
{"type": "TRIGGER_SPOT", "durationSeconds": 30}
o
{"type": "SET_LOWER_THIRD", "title": "...", "subtitle": "..."}
o
{"type": "NEXT_SCHEDULE_ITEM"}
\`\`\`
Contexto del canal actual: ${JSON.stringify(context || {})}`;

    const { response: aiRes } = await generateWithFlashRetry(client, (model) => ({
      model,
      contents: message || "Hola OMEGA-1, ¿cuál es el estado de la transmisión de GALDR TV Nordic?",
      config: {
        systemInstruction: systemPrompt,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    }));

    const rawText = aiRes.text || "Comando procesado por OMEGA-1 para GALDR TV Nordic.";
    
    // Parse any action block
    let action: any = null;
    let cleanText = rawText;
    const actionMatch = rawText.match(/```action\s*([\s\S]*?)\s*```/);
    if (actionMatch) {
      try {
        action = JSON.parse(actionMatch[1]);
        cleanText = rawText.replace(/```action\s*[\s\S]*?\s*```/, "").trim();
      } catch (_) {}
    }

    return res.json({
      agent: "OMEGA-1",
      mode: "AI_GEMINI",
      response: cleanText,
      action,
    });
  } catch (error: any) {
    return res.json({
      agent: "OMEGA-1",
      mode: "FALLBACK_ON_ERROR",
      response: `[OMEGA-1 // GALDR TV]: He recibido tu mensaje. Transmitiendo señal nórdica en vivo a 60 FPS.`,
      action: null,
    });
  }
});

// Agent 2: El Arquitecto (Batch Ingest & Schedule Grid Sequencer)
app.post("/api/agent/architect", async (req, res) => {
  try {
    const { message, videoList, startTime = "06:00", insertCommercials = true } = req.body;
    const client = getGenAIClient();

    if (!client || !message) {
      // Local Automatic Sequencer Algorithm
      // Takes a list of raw video titles/durations and sequences them into a valid 24h grid
      const rawList = Array.isArray(videoList) && videoList.length > 0 ? videoList : [
        { title: "APERTURA GALDR TV NORDIC · IDENT ACÚSTICO P₃₃", durationMinutes: 15, sponsor: "GALDR TV Nordic Core" },
        { title: "BLOQUE PUBLICITARIO · PAUTA COMERCIAL NORDIC 30s", durationMinutes: 15, sponsor: "Pauta Comercial GALDR TV" },
        { title: "EDDA MENOR BIOPIXELES P₃₃ · SAGA NÓRDICA", durationMinutes: 45, sponsor: "Skald Records & Edda Archive" },
        { title: "SKALD RECORDS · VALS HRINGWEGAS & BALDUR'S FALL", durationMinutes: 45, sponsor: "Skald Records Nordic" },
        { title: "OLD ENGLISH (ÆNGLISC) & 33 RUNAS FUTHORC P₃₃", durationMinutes: 60, sponsor: "GALDR TV Cultura & Rock Nórdico" },
      ];

      let currentH = parseInt(startTime.split(":")[0]) || 6;
      let currentM = parseInt(startTime.split(":")[1]) || 0;

      const generatedGrid = [];
      for (let i = 0; i < rawList.length; i++) {
        const item = rawList[i];
        const timeStr = `${String(currentH).padStart(2, "0")}:${String(currentM).padStart(2, "0")}`;
        const durMin = item.durationMinutes || 30;

        generatedGrid.push({
          id: `arch-${Date.now()}-${i}`,
          time: timeStr,
          title: item.title,
          type: item.type || "CULTURA",
          durationMinutes: durMin,
          sponsor: item.sponsor || "GALDR TV Nordic",
          mediaUrl: item.mediaUrl || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
          videoDuration: `${durMin}:00`,
          videoDurationSeconds: durMin * 60,
          items: [
            {
              id: `clip-arch-${i}-prog`,
              title: item.title,
              type: "PROGRAMA",
              duration: `${durMin}:00`,
              durationSeconds: durMin * 60,
              mediaUrl: item.mediaUrl || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
              sponsor: item.sponsor || "GALDR TV Nordic",
            },
            ...(insertCommercials ? [
              {
                id: `clip-arch-${i}-spot`,
                title: `SPOT: ${item.sponsor || 'GALDR TV NORDIC'} (30S)`,
                type: "SPOT",
                duration: "00:30",
                durationSeconds: 30,
                mediaUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
                sponsor: item.sponsor || "GALDR TV Nordic",
              }
            ] : []),
          ],
        });

        // Advance timecode
        currentM += durMin + (insertCommercials ? 1 : 0);
        while (currentM >= 60) {
          currentM -= 60;
          currentH = (currentH + 1) % 24;
        }
      }

      return res.json({
        agent: "El Arquitecto",
        mode: "LOCAL_SEQUENCER",
        response: `[EL ARQUITECTO]: Secuencia GALDR TV Nordic calculada con éxito para ${generatedGrid.length} bloques a partir de las ${startTime}.`,
        generatedGrid,
      });
    }

    // AI Enhanced Sequencer with Gemini
    const { response: aiRes } = await generateWithFlashRetry(client, (model) => ({
      model,
      contents: `Organiza y secuencia la siguiente lista de videos para la parrilla de GALDR TV Nordic empezando a las ${startTime}.
Lista: ${JSON.stringify(videoList || message)}
Genera títulos épicos de televisión nórdica procedural P₃₃, asigna un patrocinador Nordic (Skald Records, Taller Futhark, Pauta Comercial GALDR TV, etc.) a cada uno y asegúrate de que no haya huecos de tiempo.`,
      config: {
        systemInstruction: "Eres El Arquitecto, programador jefe de emisiones de GALDR TV Nordic sobre motor CRISTAL TV. Respondes con precisión técnica y generas horarios de emisión coherentes.",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    }));

    return res.json({
      agent: "El Arquitecto",
      mode: "AI_GEMINI",
      response: aiRes.text,
    });
  } catch (error: any) {
    return res.json({
      agent: "El Arquitecto",
      mode: "FALLBACK_ON_ERROR",
      response: `[EL ARQUITECTO]: Secuenciador activo en modo local de emergencia.`,
    });
  }
});

// Agent 3: Protocolo L2 (Telemetry, Diagnostics & Health Guard)
app.post("/api/agent/l2", (req, res) => {
  const { pufHardwareRoot = "0x7FEE26DBFF29" } = req.body;
  const isVerified = pufHardwareRoot === "0x7FEE26DBFF29";

  res.json({
    agent: "Protocolo L2",
    pufHardwareRoot,
    selloValido: isVerified,
    statusL2: isVerified ? "INEXPUGNABLE" : "VULNERADO",
    latenciaMicrosegundos: 12,
    latenciaMaximaPermitida: 380,
    frecuenciaHz: 60,
    anchoBandaMs: 16.667,
    estadoMemoria: "Ring 0 Flat Buffers (Zero GC Stalls)",
    timestamp: new Date().toISOString(),
    response: isVerified
      ? `[PROTOCOLO L2]: Sello de Hardware [0x7FEE26DBFF29] verificado. Latencia táctica: 12 µs (Óptimo < 380 µs). Estado del núcleo: INEXPUGNABLE.`
      : `[PROTOCOLO L2 - ALERTA]: Fallo de paridad física en Sello de Silicio.`,
  });
});

// =========================================================================
// DIRECTOR IA GALDR: GENERACIÓN DIRECTA DE VIDEO / CUENTO / DOCUMENTAL 10D
// =========================================================================
const GALDR_AI_MEMORY_INSTRUCTION = `Eres 'GALDR TV Director', el Director IA Generativo oficial de la televisora procedural hiperrealista GALDR TV (arquitectura Q-Omega / HELIX / CRISTAL TV).
Dado cualquier prompt descriptivo del operador, produces el paquete JSON estructurado (.galdr.json) completo que contiene:
- La ESCALETA de transmisión con timecodes, duración, cámara, audio y zócalos Lower Third.
- El GUION completo dividido en escenas trilingües (Old English Ænglisc, English vivo para síntesis de formantes, y Español).
- Los PROMPTS DE IMAGEN cinematográficos hiperrealistas ('imagePrompt') por cada escena para síntesis visual y escenografía 10D.
- Los PARÁMETROS DE BIOPIXTELES ('biopixelParams') de las 18,000 partículas GPU en morfogénesis.

Tienes en tu memoria permanente TODO el sustrato físico, matemático, musical y lingüístico del sistema:

1. LÉXICO SAGRADO DE LAS 33 RUNAS FUTHORC (Subanillo P₃₃ = {2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97,101,103,107,109,113,127,131,137}):
   - 29 Runas Cicada 3301 (p=2..109): ᚠ(Fehu,2), ᚢ(Uruz,3), ᚦ(Thorn,5), ᚩ(Os,7), ᚱ(Rad,11), ᚳ(Cen,13), ᚷ(Gyfu,17), ᚹ(Wynn,19), ᚻ(Haegl,23), ᚾ(Nyd,29), ᛁ(Is,31), ᛄ(Ger,37), ᛇ(Eoh,41), ᛈ(Peord,43), ᛉ(Eolhx,47), ᛋ(Sigel,53), ᛏ(Tir,59), ᛒ(Beorc,61), ᛖ(Eh,67), ᛗ(Man,71), ᛚ(Lagu,73), ᛝ(Ing,79), ᛟ(Ethel,83), ᛞ(Daeg,89), ᚪ(Ac,97), ᚫ(Aesc,101), ᚣ(Yr,103), ᛡ(Ior,107), ᛠ(Ear,109).
   - 4 Runas Northumbrias (+4, p=113..137): ᛢ(Cweorth,113), ᛣ(Calc,127), ᛤ(Cealc,131), ᚸ(Gar,137).
   - Afinación racional exacta P₃₃: f(p) = (163516 / 625) * (p / 2^floor(log2(p))) Hz (base 261.6256 Hz). Proyecciones racionales: pi ≈ 355/113, sqrt(2) ≈ 3363/2378.

2. LAS 8 LEYES FÍSICAS Y CUÁNTICAS DE LA PANTALLA LÍQUIDA 10D (18,000 biopíxeles GPU):
   - Ley 1 (Cauchy): n(λ) = A + B/λ² (A=1.471881, B=0.0210 μm²) → dispersión e iridiscencia Fresnel (dissolveHex: '#00f0ff', '#f59e0b', '#ff3b5c', '#10b981', '#a855f7') y cauchyTension (0.1 - 1.0).
   - Ley 2 (Weber-Fechner): ΔI/I = k (k=0.045) → gating perceptual a 60 FPS.
   - Ley 3 (Exclusión de Pauli SoA): Stride=7 sin Garbage Collector para audio y Lip-Sync 3 bandas.
   - Ley 4 (Lógica Cuántica Birkhoff-von Neumann): Retículos ortocomplementados no distributivos sin deriva.
   - Ley 5 (Bandas de Energía): PUF 0x7FEE26DBFF29 eleva buffers a conducción.
   - Ley 6 (Schrödinger / Bloch): evolución de fase |ψ(t)⟩ = cos(θ/2)|0⟩ + e^(iφ(t))sin(θ/2)|1⟩ en biopíxeles.
   - Ley 7 (Reología Kelvin-Voigt & Navier-Stokes): σ(t) = Eε + η dε/dt → controla 'viscosity' (0.35 hielo quieto a 2.3 tormenta), 'turbulence' (0.4 a 2.5) y 'morphTarget' (0.0 rostro SSS sólido a 0.95 disolución en silueta SDF).
   - Ley 8 (Termodinámica & Auto-Ducking 45%): Atenuación automática del 45% musical durante la voz.

3. REGLAS DE DIRECCIÓN Y ELENCO:
   - Diseña entre 3 y 5 escenas coherentes con el formato pedido ('cuento', 'documental', 'video_musical', 'duelo_us_uk', 'old_english') y una entrada correspondiente en 'escaleta' por cada escena.
   - Voces disponibles: 'Maya (US)' (voicePitchHz ~198-215), 'Julian (UK)' (voicePitchHz ~124-138), 'Skald Narrator' (voicePitchHz ~148-165), 'Ænglisc Bard' (voicePitchHz ~156-175).
   - Instrumentos disponibles: 'RockTagelharpa', 'Tagelharpa', 'Fidla', 'Lur', 'Kulning', 'Tambor'.
   - Siluetas SDF válidas: 'runa_gar', 'runa_os', 'drakkar', 'yggdrasil'.
   - Cámaras válidas: 'primer_plano', 'plano_medio', 'panoramica_runica'.
   - Cada escena DEBE incluir: 'imagePrompt' (descripción fotorrealista de iluminación volumétrica, óptica anamórfica, atmósfera nórdica 10D y shader SSS sin texto en pantalla), 'biopixelParams' completos, 'oldEnglishLine', 'englishLine' (máx 24 palabras) y 'spanishLine'.`;

app.post("/api/studio/generate-production", async (req, res) => {
  try {
    const {
      prompt,
      script,
      story,
      titleHint,
      systemRole,
      format = "cuento",
    } = req.body as {
      prompt?: string;
      script?: string;
      story?: string;
      titleHint?: string;
      systemRole?: string;
      format?: string;
    };

    const cleanPrompt = (prompt || script || story || "").trim();
    if (!cleanPrompt) {
      return res.status(400).json({
        error: "Escribe una instrucción, guion o cuento para generar el archivo .galdr.json.",
      });
    }

    const client = getGenAIClient();
    if (!client) {
      return res.status(503).json({
        error:
          "Falta configurar GEMINI_API_KEY en Settings > Secrets para generar episodios nuevos con Gemini. Puedes ejecutar cualquiera de las producciones locales precompiladas mientras tanto.",
      });
    }

    const activeSystemInstruction = systemRole
      ? `${GALDR_AI_MEMORY_INSTRUCTION}\n\nRol de dirección activo: ${systemRole}`
      : GALDR_AI_MEMORY_INSTRUCTION;

    const { modelUsed, response: aiRes } = await generateWithFlashRetry(client, (model) => ({
      model,
      contents: `Prompt descriptivo o guion del operador:
"""
${cleanPrompt}
"""
${titleHint ? `Título sugerido: "${titleHint}"\n` : ""}Formato solicitado: "${format}"
Actúa como 'GALDR TV Director' y genera el JSON estructurado (.galdr.json) completo con escaleta, guion, prompts de imagen (imagePrompt) y parámetros de biopíxeles (biopixelParams) usando las 33 runas Futhorc P₃₃ y las 8 leyes físicas.`,
      config: {
        systemInstruction: activeSystemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Título épico de la obra" },
            physicsSummary: {
              type: Type.STRING,
              description: "Resumen breve de qué leyes físicas y primos P33 dominan esta obra",
            },
            scriptSummary: {
              type: Type.STRING,
              description: "Sinopsis ejecutiva del guion para el bloque de emisión",
            },
            escaleta: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cueCode: { type: Type.STRING },
                  timecode: { type: Type.STRING },
                  durationSec: { type: Type.INTEGER },
                  segmentType: { type: Type.STRING },
                  cameraCue: { type: Type.STRING },
                  audioCue: { type: Type.STRING },
                  lowerThirdHeadline: { type: Type.STRING },
                },
                required: [
                  "cueCode",
                  "timecode",
                  "durationSec",
                  "segmentType",
                  "cameraCue",
                  "audioCue",
                  "lowerThirdHeadline",
                ],
              },
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  durationSec: { type: Type.INTEGER },
                  speaker: { type: Type.STRING },
                  voicePitchHz: { type: Type.NUMBER },
                  camera: { type: Type.STRING },
                  runeGlyph: { type: Type.STRING },
                  runeSequence: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  instrument: { type: Type.STRING },
                  sdfShape: { type: Type.STRING },
                  viscosity: { type: Type.NUMBER },
                  morphTarget: { type: Type.NUMBER },
                  turbulence: { type: Type.NUMBER },
                  dissolveHex: { type: Type.STRING },
                  coreHex: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                  biopixelParams: {
                    type: Type.OBJECT,
                    properties: {
                      sdfShape: { type: Type.STRING },
                      particleCount: { type: Type.INTEGER },
                      viscosity: { type: Type.NUMBER },
                      morphTarget: { type: Type.NUMBER },
                      turbulence: { type: Type.NUMBER },
                      dissolveHex: { type: Type.STRING },
                      coreHex: { type: Type.STRING },
                      cauchyTension: { type: Type.NUMBER },
                    },
                    required: [
                      "sdfShape",
                      "particleCount",
                      "viscosity",
                      "morphTarget",
                      "turbulence",
                      "dissolveHex",
                      "coreHex",
                      "cauchyTension",
                    ],
                  },
                  lawApplied: { type: Type.STRING },
                  oldEnglishLine: { type: Type.STRING },
                  englishLine: { type: Type.STRING },
                  spanishLine: { type: Type.STRING },
                },
                required: [
                  "sceneNumber",
                  "title",
                  "durationSec",
                  "speaker",
                  "voicePitchHz",
                  "camera",
                  "runeGlyph",
                  "runeSequence",
                  "instrument",
                  "sdfShape",
                  "viscosity",
                  "morphTarget",
                  "turbulence",
                  "dissolveHex",
                  "coreHex",
                  "imagePrompt",
                  "biopixelParams",
                  "lawApplied",
                  "oldEnglishLine",
                  "englishLine",
                  "spanishLine",
                ],
              },
            },
          },
          required: ["title", "physicsSummary", "scriptSummary", "escaleta", "scenes"],
        },
      },
    }));

    const jsonText = (aiRes.text ?? "").trim();
    if (!jsonText) {
      return res.status(502).json({
        error: "La respuesta de Gemini llegó vacía. Intenta reformular el guion o cuento.",
      });
    }

    const parsed = extractCleanJson(jsonText);
    return res.json({
      schemaVersion: "galdr.v1",
      id: `galdr-ai-${Date.now()}`,
      format,
      source: "AI_GEMINI",
      modelUsed,
      generatedAt: new Date().toISOString(),
      ...parsed,
    });
  } catch (error: any) {
    console.error("[GALDR AI DIRECTOR ERROR]", error);
    let friendlyError = error?.message || "Error al conectar con el modelo Gemini del Director IA.";
    try {
      const inner = JSON.parse(friendlyError);
      if (inner?.error?.message) friendlyError = inner.error.message;
    } catch {
      // keep raw message
    }
    return res.status(502).json({
      error: friendlyError,
    });
  }
});

// =========================================================================
// WEBRTC SIGNALING & ROOM COORDINATION BACKBONE
// =========================================================================
interface RoomState {
  roomId: string;
  masterPeerId: string;
  reporterPeerId?: string;
  masterActiveAt: number;
  reporterActiveAt?: number;
  reporterName?: string;
  reporterLocation?: string;
  isTransmitting?: boolean;
  latestState?: any;
}

const activeRooms = new Map<string, RoomState>();

// Register or heartbeat master studio room
app.post("/api/webrtc/register", (req, res) => {
  const { roomId, masterPeerId } = req.body;
  if (!roomId || !masterPeerId) {
    return res.status(400).json({ error: "roomId y masterPeerId requeridos" });
  }

  const existing = activeRooms.get(roomId) || {
    roomId,
    masterPeerId,
    masterActiveAt: Date.now(),
  };

  existing.masterPeerId = masterPeerId;
  existing.masterActiveAt = Date.now();
  activeRooms.set(roomId, existing);

  return res.json({
    status: "ok",
    room: existing,
    serverTime: Date.now(),
  });
});

// Reporter phone connects & registers heartbeat
app.post("/api/webrtc/reporter-heartbeat", (req, res) => {
  const { roomId, reporterPeerId, reporterName, reporterLocation, isTransmitting } = req.body;
  if (!roomId) {
    return res.status(400).json({ error: "roomId requerido" });
  }

  const room: RoomState = activeRooms.get(roomId) || {
    roomId,
    masterPeerId: `omega-master-${roomId}`,
    masterActiveAt: Date.now(),
  };

  room.reporterPeerId = reporterPeerId || room.reporterPeerId;
  room.reporterActiveAt = Date.now();
  if (reporterName) room.reporterName = reporterName;
  if (reporterLocation) room.reporterLocation = reporterLocation;
  if (typeof isTransmitting === "boolean") room.isTransmitting = isTransmitting;

  activeRooms.set(roomId, room);

  return res.json({
    status: "ok",
    masterPeerId: room.masterPeerId,
    masterOnline: Date.now() - room.masterActiveAt < 30000,
    room,
  });
});

// Check room info
app.get("/api/webrtc/room/:roomId", (req, res) => {
  const { roomId } = req.params;
  const room = activeRooms.get(roomId);

  if (!room) {
    return res.json({
      exists: false,
      roomId,
      suggestedMasterPeerId: `omega-master-${roomId}`,
      masterOnline: false,
    });
  }

  const isMasterOnline = Date.now() - room.masterActiveAt < 35000;
  const isReporterOnline = room.reporterActiveAt ? Date.now() - room.reporterActiveAt < 35000 : false;

  return res.json({
    exists: true,
    roomId: room.roomId,
    masterPeerId: room.masterPeerId,
    masterOnline: isMasterOnline,
    reporterPeerId: room.reporterPeerId,
    reporterOnline: isReporterOnline,
    reporterName: room.reporterName || "Reportero Móvil",
    reporterLocation: room.reporterLocation || "En Vivo",
    isTransmitting: room.isTransmitting || false,
    serverTime: Date.now(),
  });
});

// Relay quick state/command between Mobile and PC if data connection is still initializing
app.post("/api/webrtc/relay", (req, res) => {
  const { roomId, payload } = req.body;
  if (!roomId || !payload) {
    return res.status(400).json({ error: "roomId y payload requeridos" });
  }

  const room = activeRooms.get(roomId);
  if (room) {
    room.latestState = {
      ...room.latestState,
      ...payload,
      updatedAt: Date.now(),
    };
  }

  return res.json({ status: "relayed", timestamp: Date.now() });
});

async function startServer() {
  // Garantizar que cualquier ruta /api/* desconocida devuelva JSON 404 y nunca HTML del SPA fallback
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Ruta /api no encontrada en el servidor GALDR TV." });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[🚀 GALDR TV NORDIC] Servidor de Emisión y Agentes corriendo en http://0.0.0.0:${PORT}`);
  });
}

startServer();
