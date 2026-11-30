import { LayoutMode, LowerThirdConfig, SourceId } from '../types';
import { dibujarMoscaGaldrTV } from '../components/GaldrTvLogo';
import omegaLogoUrl from '../assets/images/omega_logo_1786769454829.jpg';
import cristalLogoUrl from '../assets/images/cristal_tv_logo_1786858596787.jpg';

const cristalLogoImg = new Image();
cristalLogoImg.src = cristalLogoUrl;

const omegaWatermarkImg = new Image();
omegaWatermarkImg.src = omegaLogoUrl;

// =========================================================================
// BIO-QUANTUM CRISTABEL LIVING HEARTS ENGINE (PHYSICAL GLASSMORPHISM & CAUCHY DISPERSION)
// =========================================================================
export interface CristabelBioHeart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  colorType: 'magenta' | 'rose_gold' | 'opal_cyan' | 'amethyst' | 'champagne';
  phase: number;
  wobbleSpeed: number;
  rot: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  sparkle: number;
}

let activeHearts: CristabelBioHeart[] = [];
let floatingHeartsEnabled = true;
let lastHeartSpawnTime = 0;

export function setFloatingHeartsEnabled(enabled: boolean) {
  floatingHeartsEnabled = enabled;
}

export function isFloatingHeartsEnabled(): boolean {
  return floatingHeartsEnabled;
}

export function spawnCristabelHearts(count = 8, originX?: number, originY?: number) {
  const colorTypes: CristabelBioHeart['colorType'][] = ['magenta', 'rose_gold', 'opal_cyan', 'amethyst', 'champagne'];
  for (let i = 0; i < count; i++) {
    const x = originX !== undefined ? originX + (Math.random() * 80 - 40) : Math.random() * 1200 + 40;
    const y = originY !== undefined ? originY + (Math.random() * 60 - 30) : 680 + Math.random() * 40;
    activeHearts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 2.8,
      vy: -1.2 - Math.random() * 2.5,
      size: 14 + Math.random() * 22,
      opacity: 0.85 + Math.random() * 0.15,
      colorType: colorTypes[Math.floor(Math.random() * colorTypes.length)],
      phase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.02 + Math.random() * 0.04,
      rot: (Math.random() - 0.5) * 0.4,
      rotSpeed: (Math.random() - 0.5) * 0.02,
      life: 0,
      maxLife: 240 + Math.random() * 180,
      sparkle: Math.random() * Math.PI * 2,
    });
  }
  if (activeHearts.length > 80) {
    activeHearts.splice(0, activeHearts.length - 80);
  }
}

function updateAndDrawHearts(ctx: CanvasRenderingContext2D, width: number, height: number) {
  if (!floatingHeartsEnabled && activeHearts.length === 0) return;

  const now = performance.now();
  // Ambient continuous generation of delicate crystal hearts
  if (floatingHeartsEnabled && activeHearts.length < 22 && now - lastHeartSpawnTime > 450) {
    lastHeartSpawnTime = now;
    spawnCristabelHearts(1, Math.random() * (width - 160) + 80, height - 90);
  }

  for (let i = activeHearts.length - 1; i >= 0; i--) {
    const h = activeHearts[i];
    h.life++;
    h.phase += h.wobbleSpeed;
    h.sparkle += 0.08;
    h.rot += h.rotSpeed;

    // Fluid Navier-Stokes oscillation & upward drift
    h.x += h.vx + Math.sin(h.phase) * 1.1;
    h.y += h.vy;

    // Soft border containment (Reversible hysteresis bounce)
    if (h.x < 30) { h.x = 30; h.vx = Math.abs(h.vx) * 0.8; }
    if (h.x > width - 30) { h.x = width - 30; h.vx = -Math.abs(h.vx) * 0.8; }

    // Fade out near end of life or top edge
    let currentAlpha = h.opacity;
    if (h.y < 80) currentAlpha *= Math.max(0, h.y / 80);
    if (h.life > h.maxLife - 60) currentAlpha *= (h.maxLife - h.life) / 60;

    if (h.life >= h.maxLife || h.y < -40 || currentAlpha <= 0.01) {
      activeHearts.splice(i, 1);
      continue;
    }

    // DRAW LIVING CRYSTAL HEART
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot + Math.sin(h.phase * 0.5) * 0.15);
    ctx.globalAlpha = Math.max(0, Math.min(1, currentAlpha));

    const s = h.size * (0.92 + Math.sin(h.phase * 2) * 0.08); // Subtle heartbeat elasticity

    // Glassmorphic Cauchy spectral gradient
    const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.1, 0, 0, s * 1.3);
    if (h.colorType === 'magenta') {
      grad.addColorStop(0, 'rgba(255, 230, 245, 0.95)');
      grad.addColorStop(0.4, 'rgba(244, 114, 182, 0.7)');
      grad.addColorStop(0.8, 'rgba(219, 39, 119, 0.5)');
      grad.addColorStop(1, 'rgba(131, 24, 67, 0.2)');
    } else if (h.colorType === 'rose_gold') {
      grad.addColorStop(0, 'rgba(255, 245, 235, 0.95)');
      grad.addColorStop(0.4, 'rgba(251, 191, 36, 0.65)');
      grad.addColorStop(0.8, 'rgba(244, 63, 94, 0.5)');
      grad.addColorStop(1, 'rgba(159, 18, 57, 0.2)');
    } else if (h.colorType === 'opal_cyan') {
      grad.addColorStop(0, 'rgba(235, 254, 255, 0.95)');
      grad.addColorStop(0.4, 'rgba(56, 189, 248, 0.7)');
      grad.addColorStop(0.8, 'rgba(168, 85, 247, 0.45)');
      grad.addColorStop(1, 'rgba(14, 116, 144, 0.2)');
    } else if (h.colorType === 'amethyst') {
      grad.addColorStop(0, 'rgba(250, 232, 255, 0.95)');
      grad.addColorStop(0.4, 'rgba(192, 132, 252, 0.7)');
      grad.addColorStop(0.8, 'rgba(147, 51, 234, 0.5)');
      grad.addColorStop(1, 'rgba(88, 28, 135, 0.2)');
    } else {
      // Champagne
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.4, 'rgba(253, 224, 71, 0.65)');
      grad.addColorStop(0.8, 'rgba(244, 114, 182, 0.45)');
      grad.addColorStop(1, 'rgba(202, 138, 4, 0.2)');
    }

    // Outer Glow / Dispersion
    ctx.shadowColor = h.colorType === 'opal_cyan' ? 'rgba(56, 189, 248, 0.6)' : 'rgba(244, 114, 182, 0.7)';
    ctx.shadowBlur = 12;

    // Draw Vector Path for Heart
    ctx.beginPath();
    ctx.moveTo(0, s * 0.4);
    ctx.bezierCurveTo(-s * 0.9, -s * 0.2, -s * 0.9, -s * 0.9, 0, -s * 0.5);
    ctx.bezierCurveTo(s * 0.9, -s * 0.9, s * 0.9, -s * 0.2, 0, s * 0.4);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();

    // Refractive Glass Border (Cauchy edge)
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.stroke();

    // Specular Highlight Glint
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.35, -s * 0.55, s * 0.18, s * 0.08, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Star sparkle at tip
    if (Math.sin(h.sparkle) > 0.6) {
      const spSize = s * 0.25 * (Math.sin(h.sparkle) - 0.6) * 2.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * 0.25, -s * 0.6, spSize, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function getSourceLabel(id: SourceId): string {
  switch (id) {
    case 'cam1':
      return 'CAM 1: ESTUDIO / MASTER';
    case 'cam2':
      return 'CAM 2: REPORTERO MÓVIL';
    case 'external':
      return 'SEÑAL 3: CANAL NOTICIAS / TV';
    case 'media':
      return 'SEÑAL 4: ARCHIVO LOCAL / ADS';
    default:
      return String(id).toUpperCase();
  }
}

// Image Cache for LowerThird and Ads photos
const mediaImageCache = new Map<string, HTMLImageElement>();
function getOrLoadMediaImage(url: string): HTMLImageElement | null {
  if (!url) return null;
  let img = mediaImageCache.get(url);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    mediaImageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawMiniQRCode(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, text: string) {
  ctx.save();
  // White background rounded box
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 4);
  ctx.fill();

  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // High contrast stylized QR pattern
  ctx.fillStyle = '#000000';
  const margin = 3;
  const s = size - margin * 2;
  const cell = s / 7;

  // 3 Corner finder patterns
  // Top-left
  ctx.fillRect(x + margin, y + margin, cell * 2.2, cell * 2.2);
  ctx.clearRect(x + margin + cell * 0.5, y + margin + cell * 0.5, cell * 1.2, cell * 1.2);
  ctx.fillRect(x + margin + cell * 0.8, y + margin + cell * 0.8, cell * 0.6, cell * 0.6);

  // Top-right
  ctx.fillRect(x + margin + s - cell * 2.2, y + margin, cell * 2.2, cell * 2.2);
  ctx.clearRect(x + margin + s - cell * 1.7, y + margin + cell * 0.5, cell * 1.2, cell * 1.2);
  ctx.fillRect(x + margin + s - cell * 1.4, y + margin + cell * 0.8, cell * 0.6, cell * 0.6);

  // Bottom-left
  ctx.fillRect(x + margin, y + margin + s - cell * 2.2, cell * 2.2, cell * 2.2);
  ctx.clearRect(x + margin + cell * 0.5, y + margin + s - cell * 1.7, cell * 1.2, cell * 1.2);
  ctx.fillRect(x + margin + cell * 0.8, y + margin + s - cell * 1.4, cell * 0.6, cell * 0.6);

  // Data blocks
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if ((r < 3 && c < 3) || (r < 3 && c > 3) || (r > 3 && c < 3)) continue;
      const charCode = text ? text.charCodeAt((r * 7 + c) % text.length) : 65;
      if ((charCode + r * 3 + c * 5) % 2 === 0) {
        ctx.fillRect(x + margin + c * cell, y + margin + r * cell, cell * 0.85, cell * 0.85);
      }
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Helper: Draw New Official CRISTAL TV Faceted Diamond Vector Logo
// ---------------------------------------------------------------------------
export function drawFacetedDiamondLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  // Outer Diamond geometry
  // Top center facet (table)
  ctx.fillStyle = '#00b4d8';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.25, y);
  ctx.lineTo(x + w * 0.75, y);
  ctx.lineTo(x + w * 0.65, y + h * 0.38);
  ctx.lineTo(x + w * 0.35, y + h * 0.38);
  ctx.closePath();
  ctx.fill();

  // Top left facet
  ctx.fillStyle = '#0077b6';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.38);
  ctx.lineTo(x + w * 0.25, y);
  ctx.lineTo(x + w * 0.35, y + h * 0.38);
  ctx.closePath();
  ctx.fill();

  // Top right facet
  ctx.fillStyle = '#48cae4';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.75, y);
  ctx.lineTo(x + w, y + h * 0.38);
  ctx.lineTo(x + w * 0.65, y + h * 0.38);
  ctx.closePath();
  ctx.fill();

  // Lower center facet
  ctx.fillStyle = '#90e0ef';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, y + h * 0.38);
  ctx.lineTo(x + w * 0.65, y + h * 0.38);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.closePath();
  ctx.fill();

  // Lower left facet
  ctx.fillStyle = '#0096c7';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.38);
  ctx.lineTo(x + w * 0.35, y + h * 0.38);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.closePath();
  ctx.fill();

  // Lower right facet
  ctx.fillStyle = '#023e8a';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.65, y + h * 0.38);
  ctx.lineTo(x + w, y + h * 0.38);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.closePath();
  ctx.fill();

  // Crystal facet lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = Math.max(0.8, w * 0.015);
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.38);
  ctx.lineTo(x + w, y + h * 0.38);
  ctx.moveTo(x + w * 0.35, y + h * 0.38);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.moveTo(x + w * 0.65, y + h * 0.38);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.moveTo(x + w * 0.25, y);
  ctx.lineTo(x + w * 0.35, y + h * 0.38);
  ctx.moveTo(x + w * 0.75, y);
  ctx.lineTo(x + w * 0.65, y + h * 0.38);
  ctx.stroke();

  // Inset TV screen inside diamond
  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = Math.max(1.8, w * 0.045);
  ctx.shadowColor = '#00ffff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.roundRect(x + w * 0.26, y + h * 0.22, w * 0.48, h * 0.44, Math.max(2, w * 0.06));
  ctx.stroke();

  // Notch / stand
  ctx.beginPath();
  ctx.moveTo(x + w * 0.68, y + h * 0.5);
  ctx.lineTo(x + w * 0.74, y + h * 0.5);
  ctx.stroke();

  ctx.restore();
}

interface RenderOptions {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  pgmSourceId: SourceId;
  pvwSourceId: SourceId;
  layoutMode: LayoutMode;
  pipSourceId: SourceId;
  sourcesMap: Map<SourceId, HTMLVideoElement | null>;
  lowerThird: LowerThirdConfig;
  tickerText: string;
  tickerOffset: number;
  showBugLogo: boolean;
  stationName: string;
  isPanicMode?: boolean;
  commercialCountdown?: number;
  ecuadorTimeStr?: string;
  weatherText?: string;
  showSafeAreas?: boolean;
}

export function renderProgramCanvas(options: RenderOptions) {
  const {
    canvas,
    ctx,
    pgmSourceId,
    layoutMode,
    pipSourceId,
    sourcesMap,
    lowerThird,
    tickerText,
    tickerOffset,
    showBugLogo,
    stationName,
    isPanicMode = false,
    commercialCountdown = 0,
    ecuadorTimeStr,
    weatherText = '❄️ NORDIC P₃₃ · 60 FPS',
    showSafeAreas = false,
  } = options;

  const width = canvas.width;
  const height = canvas.height;

  // Clear Background
  ctx.fillStyle = '#02040a';
  ctx.fillRect(0, 0, width, height);

  // IF EMERGENCY PANIC MODE IS ACTIVE, DRAW EMERGENCY STANDBY PLATE
  if (isPanicMode) {
    drawEmergencyPlate(ctx, width, height, ecuadorTimeStr);
    return;
  }

  const primaryVideo = sourcesMap.get(pgmSourceId);
  const secondaryVideo = sourcesMap.get(pipSourceId);

  // 1. DRAW VIDEO LAYOUT
  if (layoutMode === 'full') {
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.drawImage(primaryVideo, 0, 0, width, height);
    } else {
      drawNoSignal(ctx, width, height, `SEÑAL ${pgmSourceId.toUpperCase()} SINTONIZANDO...`);
    }
  } else if (layoutMode === 'split') {
    // 50/50 Split Screen
    const halfWidth = width / 2;
    // Left Video
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, halfWidth - 2, height);
      ctx.clip();
      drawCoverVideo(ctx, primaryVideo, 0, 0, halfWidth - 2, height);
      ctx.restore();
    } else {
      drawNoSignal(ctx, halfWidth - 2, height, `SEÑAL A`, 0, 0);
    }

    // Divider Line (Cyan & Emerald Cyber Glow)
    ctx.fillStyle = '#00d2ff';
    ctx.fillRect(halfWidth - 3, 0, 3, height);
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(halfWidth, 0, 3, height);

    // Right Video
    if (secondaryVideo && secondaryVideo.readyState >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(halfWidth + 3, 0, halfWidth - 3, height);
      ctx.clip();
      drawCoverVideo(ctx, secondaryVideo, halfWidth + 3, 0, halfWidth - 3, height);
      ctx.restore();
    } else {
      drawNoSignal(ctx, halfWidth - 3, height, `SEÑAL B (CALLE / EXTERNA)`, halfWidth + 3, 0);
    }

    // Split labels overlay
    const primaryLabel = getSourceLabel(pgmSourceId);
    const secondaryLabel = getSourceLabel(pipSourceId);
    drawLabel(ctx, primaryLabel, 20, 40, '#00d2ff', '#000000');
    drawLabel(ctx, secondaryLabel, halfWidth + 20, 40, '#00ff88', '#000000');
  } else if (layoutMode === 'pip') {
    // Main video full
    if (primaryVideo && primaryVideo.readyState >= 2) {
      ctx.drawImage(primaryVideo, 0, 0, width, height);
    } else {
      drawNoSignal(ctx, width, height, `SEÑAL PRINCIPAL (${getSourceLabel(pgmSourceId)})`);
    }

    // Picture-in-Picture window (Top Right)
    const pipW = width * 0.32;
    const pipH = height * 0.32;
    const pipX = width - pipW - 30;
    const pipY = 50;

    // Cyber frame
    ctx.fillStyle = '#050a14';
    ctx.fillRect(pipX - 4, pipY - 4, pipW + 8, pipH + 8);
    ctx.strokeStyle = '#00d2ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(pipX - 2, pipY - 2, pipW + 4, pipH + 4);

    if (secondaryVideo && secondaryVideo.readyState >= 2) {
      ctx.drawImage(secondaryVideo, pipX, pipY, pipW, pipH);
    } else {
      drawNoSignal(ctx, pipW, pipH, `REPORTERO`, pipX, pipY);
    }
    const secondaryLabel = getSourceLabel(pipSourceId);
    drawLabel(ctx, secondaryLabel, pipX + 10, pipY + 25, '#00ff88', '#000000');
  }

  // COMMERCIAL COUNTDOWN OVERLAY (IF ON AIR HAS A TIMER)
  if (commercialCountdown > 0) {
    const timerW = 280;
    const timerH = 50;
    const timerX = 40;
    const timerY = 40;

    ctx.fillStyle = 'rgba(5, 10, 20, 0.95)';
    ctx.fillRect(timerX, timerY, timerW, timerH);
    ctx.strokeStyle = commercialCountdown <= 5 ? '#ef4444' : '#00d2ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(timerX, timerY, timerW, timerH);

    ctx.fillStyle = commercialCountdown <= 5 ? '#ef4444' : '#00ff88';
    ctx.fillRect(timerX, timerY, 8, timerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('PAUSA COMERCIAL // RETORNO EN:', timerX + 16, timerY + 20);

    ctx.fillStyle = commercialCountdown <= 5 ? '#ef4444' : '#00ff88';
    ctx.font = '900 18px monospace';
    ctx.fillText(`⏱️ 00:${commercialCountdown < 10 ? '0' + commercialCountdown : commercialCountdown} SEG`, timerX + 16, timerY + 41);
  }

  // =========================================================================
  // 2. UNIFIED SINGLE AMPLIFIED BROADCAST RIBBON (CINTA ÚNICA AMPLIADA CON PRODUCTOS/FOTOS/QR)
  // =========================================================================
  // Una sola cinta ampliada de 108px de altura con 100% de opacidad y diseño de alta gama
  const ribbonHeight = 108;
  const ribbonY = height - ribbonHeight;

  // Solid 100% Opacity Deep Velvet Gradient Background
  const ribbonGrad = ctx.createLinearGradient(0, ribbonY, 0, height);
  ribbonGrad.addColorStop(0, '#040714');
  ribbonGrad.addColorStop(0.5, '#070c22');
  ribbonGrad.addColorStop(1, '#03050d');
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, ribbonY, width, ribbonHeight);

  // Metallic Circuit Top Glow Accent (Gold / Magenta / Cyan)
  const borderGrad = ctx.createLinearGradient(0, ribbonY, width, ribbonY);
  if (lowerThird.theme === 'gold' || lowerThird.priceTag) {
    borderGrad.addColorStop(0, '#fbbf24');
    borderGrad.addColorStop(0.3, '#f59e0b');
    borderGrad.addColorStop(0.7, '#ec4899');
    borderGrad.addColorStop(1, '#fbbf24');
  } else {
    borderGrad.addColorStop(0, '#00d2ff');
    borderGrad.addColorStop(0.5, '#00ff88');
    borderGrad.addColorStop(1, '#00d2ff');
  }
  ctx.fillStyle = borderGrad;
  ctx.fillRect(0, ribbonY - 4, width, 4);

  // --- SECCIÓN IZQUIERDA: LOGO Y BADGE DE GALDR TV NORDIC ---
  const stationBadgeWidth = 250;
  const stationGrad = ctx.createLinearGradient(0, ribbonY, stationBadgeWidth, ribbonY);
  stationGrad.addColorStop(0, '#05080f');
  stationGrad.addColorStop(1, '#0b1830');
  ctx.fillStyle = stationGrad;
  ctx.fillRect(0, ribbonY, stationBadgeWidth, ribbonHeight);

  // Emblema geométrico nórdico + facetas Cristal Core
  drawFacetedDiamondLogo(ctx, 14, ribbonY + 24, 72, 54);

  // Official GALDR TV Typography in Ribbon
  const ribbonTextGrad = ctx.createLinearGradient(96, ribbonY + 38, 240, ribbonY + 38);
  ribbonTextGrad.addColorStop(0, '#fde68a');
  ribbonTextGrad.addColorStop(0.55, '#f59e0b');
  ribbonTextGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = ribbonTextGrad;
  ctx.font = '900 17px "Cinzel", Georgia, serif';
  ctx.shadowColor = 'rgba(245, 158, 11, 0.7)';
  ctx.shadowBlur = 8;
  ctx.fillText('GALDR TV', 96, ribbonY + 40);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 10px monospace';
  ctx.fillText('NORDIC P₃₃ · CRISTAL CORE', 96, ribbonY + 58);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 9.5px monospace';
  ctx.fillText((lowerThird.location || 'NORDIC MCR · PAUTA ABIERTA').slice(0, 26), 96, ribbonY + 76);

  // Divider Line
  ctx.fillStyle = borderGrad;
  ctx.fillRect(stationBadgeWidth, ribbonY, 3, ribbonHeight);

  // --- SECCIÓN CENTRAL: PRODUCTO / FOTO / TITULARES / WHATSAPP ---
  let contentStartX = stationBadgeWidth + 16;
  const availableWidth = width - stationBadgeWidth - 280; // Reserve room for right QR/Catalog block

  // Check if product image exists
  const productImg = lowerThird.imageUrl ? getOrLoadMediaImage(lowerThird.imageUrl) : null;
  if (productImg) {
    const imgSize = 88;
    const imgX = contentStartX;
    const imgY = ribbonY + 10;

    // Glowing Image Frame
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.roundRect(imgX - 2, imgY - 2, imgSize + 4, imgSize + 4, 8);
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgSize, imgSize, 6);
    ctx.clip();
    ctx.drawImage(productImg, imgX, imgY, imgSize, imgSize);
    ctx.restore();

    contentStartX += imgSize + 16;
  }

  // Row 1: Badges + Price Tag
  let tagY = ribbonY + 28;
  let currentTagX = contentStartX;

  if (lowerThird.productBadge) {
    const badgeText = lowerThird.productBadge.toUpperCase();
    ctx.font = '900 11px monospace';
    const bWidth = ctx.measureText(badgeText).width + 16;
    ctx.fillStyle = '#db2777';
    ctx.beginPath();
    ctx.roundRect(currentTagX, tagY - 14, bWidth, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(badgeText, currentTagX + 8, tagY);
    currentTagX += bWidth + 10;
  }

  if (lowerThird.priceTag) {
    const priceText = `PRECIO: ${lowerThird.priceTag}`;
    ctx.font = '900 13px "Arial Black", sans-serif';
    const pWidth = ctx.measureText(priceText).width + 20;
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.roundRect(currentTagX, tagY - 15, pWidth, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(priceText, currentTagX + 10, tagY + 1);
    currentTagX += pWidth + 10;
  }

  // Row 2: Main Title (Headline / Product Name)
  const titleText = lowerThird.enabled && lowerThird.title
    ? lowerThird.title
    : 'GALDR TV NORDIC · SEÑAL COMERCIAL EN VIVO';

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px "Arial Black", sans-serif';
  ctx.fillText(titleText, contentStartX, ribbonY + 58);

  // Row 3: Subtitle / WhatsApp / Marquee info
  const subtitleText = lowerThird.enabled && lowerThird.subtitle
    ? lowerThird.subtitle
    : 'Sagas Eddas, Música Rúnica P₃₃ & Espacios Publicitarios para Marcas Nórdicas';

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(subtitleText, contentStartX, ribbonY + 84);

  // --- SECCIÓN DERECHA: WHATSAPP DIRECTO + CÓDIGO QR ESCANEABLE ---
  const rightBoxWidth = 260;
  const rightBoxX = width - rightBoxWidth - 10;
  const qrSize = 76;
  const qrX = rightBoxX + rightBoxWidth - qrSize - 10;
  const qrY = ribbonY + 16;

  // WhatsApp & Catalog Box
  const wsNumber = lowerThird.whatsapp || '+47 900 33 880';
  const qrData = lowerThird.catalogUrl || `https://wa.me/${wsNumber.replace(/[^0-9]/g, '')}`;

  // Mini QR code on screen
  drawMiniQRCode(ctx, qrX, qrY, qrSize, qrData);

  // Contact Info next to QR
  const infoX = rightBoxX;
  ctx.fillStyle = '#22c55e';
  ctx.font = '900 12px "Arial Black", sans-serif';
  ctx.fillText('📱 PEDIDOS WHATSAPP:', infoX, ribbonY + 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14px monospace';
  ctx.fillText(wsNumber, infoX, ribbonY + 54);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('📷 ESCANEA EL QR EN VIVO', infoX, ribbonY + 76);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '8px monospace';
  ctx.fillText('CATÁLOGO & COMPRA DIRECTA', infoX, ribbonY + 90);

  // =========================================================================
  // 3. MAIN OFFICIAL STATION IDENTIFIER (TOP-RIGHT CORNER BUG ON CANVAS)
  // Direct High-Resolution 1080p Canvas Rendering of GALDR TV Nordic Bug
  // =========================================================================
  if (showBugLogo) {
    dibujarMoscaGaldrTV(ctx, width - 210, 24, true, performance.now() / 1000);
  }

  // =========================================================================
  // 4. BIO-QUANTUM CRISTABEL LIVING HEARTS INJECTION
  // =========================================================================
  updateAndDrawHearts(ctx, width, height);

  // =========================================================================
  // 5. BROADCAST SAFE AREA OVERLAY (ACTION SAFE 90% & TITLE SAFE 80%)
  // =========================================================================
  if (showSafeAreas) {
    ctx.save();
    // Action Safe (90% - outer 5% margin)
    const asX = width * 0.05;
    const asY = height * 0.05;
    const asW = width * 0.90;
    const asH = height * 0.90;

    ctx.strokeStyle = 'rgba(234, 179, 8, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(asX, asY, asW, asH);

    ctx.fillStyle = '#eab308';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('ACTION SAFE (90%)', asX + 10, asY + 16);

    // Title Safe (80% - outer 10% margin)
    const tsX = width * 0.10;
    const tsY = height * 0.10;
    const tsW = width * 0.80;
    const tsH = height * 0.80;

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(tsX, tsY, tsW, tsH);

    ctx.fillStyle = '#10b981';
    ctx.fillText('TITLE SAFE (80%)', tsX + 10, tsY + 16);

    // Center Crosshair
    const cx = width / 2;
    const cy = height / 2;
    ctx.strokeStyle = 'rgba(0, 210, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx - 25, cy);
    ctx.lineTo(cx + 25, cy);
    ctx.moveTo(cx, cy - 25);
    ctx.lineTo(cx, cy + 25);
    ctx.stroke();

    ctx.restore();
  }
}

function drawEmergencyPlate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeStr?: string
) {
  // Deep cyber broadcast backdrop with cyan and emerald grid
  ctx.fillStyle = '#02040a';
  ctx.fillRect(0, 0, width, height);

  // Animated background cyber grid
  ctx.strokeStyle = 'rgba(236, 72, 153, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Central Standby Card
  const cardW = Math.min(840, width * 0.82);
  const cardH = Math.min(380, height * 0.6);
  const cardX = (width - cardW) / 2;
  const cardY = (height - cardH) / 2;

  ctx.fillStyle = 'rgba(8, 12, 26, 0.94)';
  ctx.fillRect(cardX, cardY, cardW, cardH);

  ctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  // Top Header Banner
  ctx.fillStyle = '#03172e';
  ctx.fillRect(cardX, cardY, cardW, 48);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 16px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ᚱ GALDR TV NORDIC // SEÑAL PROCEDURAL P₃₃ EN ESPERA', width / 2, cardY + 31);

  // Cristal Faceted Diamond Vector Logo in Center
  drawFacetedDiamondLogo(ctx, width / 2 - 50, cardY + 68, 100, 75);

  // Clean Standby Text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('CADENA NÓRDICA DE BIOPIXTELES P₃₃ & PAUTA COMERCIAL', width / 2, cardY + 180);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 14px monospace';
  ctx.fillText('BLOQUES: SAGAS EDDAS • SKALD RECORDS • ROCK P₃₃ • ÆNGLISC', width / 2, cardY + 215);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('MOTOR BROADCAST CRISTAL TV COMMERCIAL CORE // 24/7', width / 2, cardY + 255);

  // Executive info
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('PRIMER NODO COMERCIAL NORDIC · BIOPIXELES 3D + GOERTZEL SYNC', width / 2, cardY + 295);

  // Live Clock
  const currentTime = timeStr || new Date().toLocaleTimeString('es-ES');
  ctx.fillStyle = '#00ff88';
  ctx.font = '900 16px monospace';
  ctx.fillText(`🕒 NORDIC MCR: ${currentTime}`, width / 2, cardY + 335);

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('© GALDR TV NORDIC — MOTOR CRISTAL TV', width / 2, cardY + 365);

  ctx.textAlign = 'left';
}

function drawNoSignal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label: string,
  x = 0,
  y = 0
) {
  ctx.save();
  ctx.fillStyle = '#030712';
  ctx.fillRect(x, y, w, h);

  // Grid lines
  ctx.strokeStyle = 'rgba(0, 210, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 40) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i, y + h);
    ctx.stroke();
  }

  // Center text
  ctx.fillStyle = '#00d2ff';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 - 10);

  ctx.fillStyle = '#00ff88';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SISTEMA SIMBIÓTICO EN ESPERA DE SEÑAL', x + w / 2, y + h / 2 + 20);

  ctx.restore();
}

function drawCoverVideo(
  ctx: CanvasRenderingContext2D,
  img: HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const vw = img.videoWidth || 1280;
  const vh = img.videoHeight || 720;
  const scale = Math.max(w / vw, h / vh);
  const nw = vw * scale;
  const nh = vh * scale;
  const nx = x + (w - nw) / 2;
  const ny = y + (h - nh) / 2;
  ctx.drawImage(img, nx, ny, nw, nh);
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor = '#ffffff'
) {
  ctx.save();
  ctx.font = 'bold 13px monospace';
  const tw = ctx.measureText(text).width + 20;

  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y - 18, tw, 24);

  ctx.fillStyle = textColor;
  ctx.fillText(text, x + 10, y);
  ctx.restore();
}

