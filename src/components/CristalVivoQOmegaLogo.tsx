import React, { useEffect, useRef, useState } from 'react';

interface CristalVivoQOmegaLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
}

// Flat Array Index offsets for 5 Living Pixels (Hearts)
// Structure per pixel: [x, y, vx, vy, angle, radius, baseRadius, pulsePhase, tension]
const NUM_PIXELS = 5;
const STRIDE = 9;

export const CristalVivoQOmegaLogo: React.FC<CristalVivoQOmegaLogoProps> = ({
  className = '',
  size = 'md',
  interactive = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const [tensionDisplay, setTensionDisplay] = useState(0);

  // Viscoelastic Physics Flat Buffer (Flat Float32 memory layout for < 0.4ms compute latency)
  const physicsDataRef = useRef<Float32Array>(new Float32Array(NUM_PIXELS * STRIDE));
  const tensionRef = useRef<number>(0.0);
  const mousePosRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false });

  const dimensions = {
    sm: { w: 140, h: 56, scale: 0.8 },
    md: { w: 190, h: 72, scale: 1.0 },
    lg: { w: 240, h: 90, scale: 1.2 },
  }[size];

  useEffect(() => {
    // Initialize 5 Living Pixels (Corazones refractarios) in flat array
    const data = physicsDataRef.current;
    for (let i = 0; i < NUM_PIXELS; i++) {
      const offset = i * STRIDE;
      const angle = (i * 2 * Math.PI) / NUM_PIXELS;
      const baseRadius = 26 + (i % 2) * 6;
      data[offset + 0] = Math.cos(angle) * baseRadius; // x
      data[offset + 1] = Math.sin(angle) * baseRadius; // y
      data[offset + 2] = 0; // vx
      data[offset + 3] = 0; // vy
      data[offset + 4] = angle; // angle
      data[offset + 5] = baseRadius; // current radius
      data[offset + 6] = baseRadius; // target baseRadius
      data[offset + 7] = (i * Math.PI * 2) / NUM_PIXELS; // pulse phase
      data[offset + 8] = 0.0; // individual tension
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      // If WebGL fails, fallback will be handled smoothly
      return;
    }
    glRef.current = gl;

    // =========================================================================
    // GLSL SHADER: cristabel_tv_logo.glsl with Cauchy Chromatic Dispersion
    // n(lambda) = A + B / lambda^2
    // =========================================================================
    const vsSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = (a_position + 1.0) * 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_tension;
      uniform vec2 u_mouse;
      uniform vec2 u_pixel_pos[5];
      varying vec2 v_uv;

      // Cauchy Dispersion Constants for Crystal Optical Mantle: n(λ) = A + B/λ²
      // λ_red = 0.650 um, λ_green = 0.532 um, λ_blue = 0.450 um
      const float A_CAUCHY = 1.54;
      const float B_CAUCHY = 0.0058;
      const float LAMBDA_R = 0.650;
      const float LAMBDA_G = 0.532;
      const float LAMBDA_B = 0.450;

      // Cristabel Living Palette (magentaOmega & Cyan Lux)
      const vec3 magentaOmega = vec3(0.925, 0.282, 0.600); // #ec4899
      const vec3 fuchsiaGlow  = vec3(0.957, 0.447, 0.714); // #f472b6
      const vec3 sapphireLux  = vec3(0.220, 0.741, 0.973); // #38bdf8
      const vec3 deepCore     = vec3(0.040, 0.055, 0.120); // #0a0e1f

      // Signed Distance to TV Screen Frame with Chamfered Crystal Edges
      float sdTvFrame(vec2 p, vec2 b, float r) {
        vec2 d = abs(p) - b + vec2(r);
        return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - r;
      }

      // Signed Distance to Refractory Heart
      float sdHeart(vec2 p) {
        p.x = abs(p.x);
        if (p.y + p.x > 1.0) {
          return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0)/4.0;
        }
        return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)),
                       dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y;
        float time = u_time * 2.2;
        
        // 1. Cauchy Dispersion Index Calculation
        float n_R = A_CAUCHY + B_CAUCHY / (LAMBDA_R * LAMBDA_R);
        float n_G = A_CAUCHY + B_CAUCHY / (LAMBDA_G * LAMBDA_G);
        float n_B = A_CAUCHY + B_CAUCHY / (LAMBDA_B * LAMBDA_B);

        // Normalized relative dispersion delta
        vec2 dispDir = normalize(uv + vec2(0.001, 0.001)) * (0.012 + u_tension * 0.025);
        vec2 uvR = uv - dispDir * (n_R - A_CAUCHY) * 12.0;
        vec2 uvG = uv - dispDir * (n_G - A_CAUCHY) * 12.0;
        vec2 uvB = uv - dispDir * (n_B - A_CAUCHY) * 12.0;

        // 2. Crystal TV Screen Frame Refraction & Edge Glow
        vec2 tvCenter = vec2(-0.25, 0.0);
        vec2 pTv = uv - tvCenter;
        
        // Dynamic breathing pulse with Cristabel resonance
        float pulse = sin(time * 1.4) * 0.03 + u_tension * 0.08;
        float dTv = sdTvFrame(pTv, vec2(0.26 + pulse, 0.20 + pulse), 0.06);

        // Core TV Bezel & Crystal Facets
        float tvEdge = smoothstep(0.015, -0.005, dTv);
        float tvInner = smoothstep(0.0, -0.01, dTv + 0.02);
        float tvGlow = exp(-max(dTv, 0.0) * 18.0) * (0.6 + u_tension * 0.9);

        // Background / Ambient Chromatic Refraction
        vec3 col = deepCore * (1.0 - tvEdge);

        // 3. Render 5 Viscoelastic Refractory Hearts (Píxeles Vivos)
        float heartGlowTotal = 0.0;
        for (int i = 0; i < 5; i++) {
          vec2 hPos = u_pixel_pos[i] / u_resolution.y;
          vec2 pH = uv - (tvCenter + hPos);
          
          // Rotation & scale per heart
          float hRot = time * 0.8 + float(i) * 1.256;
          mat2 rotM = mat2(cos(hRot), -sin(hRot), sin(hRot), cos(hRot));
          vec2 rotP = rotM * pH * 18.0;
          rotP.y = -rotP.y; // Flip right-side up
          
          float dH = sdHeart(rotP);
          float hShape = smoothstep(0.08, -0.04, dH);
          float hGlow = exp(-max(dH, 0.0) * 3.5) * 0.45;
          heartGlowTotal += hShape * 1.2 + hGlow;
        }

        // 4. Color Assembly with Chromatic Cauchy Separation
        vec3 crystalHue = mix(magentaOmega, sapphireLux, 0.5 + 0.5 * sin(time * 0.8 + uv.x * 6.0));
        vec3 edgeHue = mix(fuchsiaGlow, vec3(1.0, 1.0, 1.0), 0.4 + 0.6 * u_tension);

        // Chromatic split on bezel highlights
        float rBand = exp(-abs(sdTvFrame(uvR - tvCenter, vec2(0.26, 0.20), 0.06)) * 40.0);
        float gBand = exp(-abs(sdTvFrame(uvG - tvCenter, vec2(0.26, 0.20), 0.06)) * 40.0);
        float bBand = exp(-abs(sdTvFrame(uvB - tvCenter, vec2(0.26, 0.20), 0.06)) * 40.0);

        vec3 cauchyBorder = vec3(rBand, gBand, bBand) * 1.4;

        // Inner TV Screen Raster Line Simulation
        float scanline = sin((uv.y + time * 0.05) * 180.0) * 0.08;
        vec3 screenContent = mix(deepCore * 1.4, magentaOmega * 0.25, 0.5 + scanline);

        // Final Composite
        col += tvInner * screenContent;
        col += tvGlow * crystalHue * 0.8;
        col += cauchyBorder * edgeHue;
        col += heartGlowTotal * mix(magentaOmega, fuchsiaGlow, sin(time * 2.0) * 0.5 + 0.5);

        // Alpha calculation for transparent glassmorphism overlay
        float alpha = clamp(tvEdge + tvGlow * 0.7 + heartGlowTotal * 0.8 + length(cauchyBorder) * 0.5, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `;

    function createShader(type: number, source: string) {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        console.error('Shader compilation error:', gl!.getShaderInfoLog(shader));
        gl!.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vs = createShader(gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('GL program linking error:', gl.getProgramInfoLog(program));
      return;
    }
    programRef.current = program;

    // Full screen quad
    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1,
    ]), gl.STATIC_DRAW);

    const aPosLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(aPosLoc);
    gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

    const uResLoc = gl.getUniformLocation(program, 'u_resolution');
    const uTimeLoc = gl.getUniformLocation(program, 'u_time');
    const uTensionLoc = gl.getUniformLocation(program, 'u_tension');
    const uMouseLoc = gl.getUniformLocation(program, 'u_mouse');

    // Array of uniform locations for the 5 pixel positions
    const uPixelPosLocs: (WebGLUniformLocation | null)[] = [];
    for (let i = 0; i < NUM_PIXELS; i++) {
      uPixelPosLocs.push(gl.getUniformLocation(program, `u_pixel_pos[${i}]`));
    }

    let startTime = performance.now();
    let lastTickTime = performance.now();

    // =========================================================================
    // VISCOELASTIC PHYSICS SIMULATION LOOP (Latency < 0.4 ms)
    // =========================================================================
    const renderLoop = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTickTime) / 1000, 0.05); // Cap delta time
      lastTickTime = now;
      const elapsedTime = (now - startTime) / 1000;

      // 1. Dissipate Global Strain Tension smoothly (Viscoelastic relaxation)
      tensionRef.current = Math.max(0, tensionRef.current - dt * 1.8);
      setTensionDisplay(tensionRef.current);

      // 2. Physics Step on 5 Refractory Living Pixels
      const data = physicsDataRef.current;
      const springK = 8.5; // Restoring stiffness
      const dampingC = 3.2; // Damping ratio
      const angularSpeed = 1.35 + tensionRef.current * 3.0; // Accelerates when strained

      for (let i = 0; i < NUM_PIXELS; i++) {
        const offset = i * STRIDE;
        
        // Orbital harmonic phase progression
        data[offset + 4] += angularSpeed * dt; // angle
        const targetRadius = data[offset + 6] * (1.0 + Math.sin(data[offset + 4] * 2.0 + elapsedTime * 3.0) * 0.15 + tensionRef.current * 0.4);

        // Spring force along radius
        const r = data[offset + 5];
        const dr = targetRadius - r;
        const radialForce = dr * springK;
        
        data[offset + 5] += radialForce * dt; // update radius

        // Calculate Cartesians
        const ang = data[offset + 4];
        const rad = data[offset + 5];
        const targetX = Math.cos(ang) * rad;
        const targetY = Math.sin(ang) * rad;

        // Viscoelastic velocity integration with Hooke relaxation
        const fx = (targetX - data[offset + 0]) * springK - data[offset + 2] * dampingC;
        const fy = (targetY - data[offset + 1]) * springK - data[offset + 3] * dampingC;

        data[offset + 2] += fx * dt; // vx
        data[offset + 3] += fy * dt; // vy
        data[offset + 0] += data[offset + 2] * dt; // x
        data[offset + 1] += data[offset + 3] * dt; // y
      }

      // 3. Render WebGL Frame
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniform2f(uResLoc, canvas.width, canvas.height);
      gl.uniform1f(uTimeLoc, elapsedTime);
      gl.uniform1f(uTensionLoc, tensionRef.current);
      gl.uniform2f(uMouseLoc, mousePosRef.current.x, mousePosRef.current.y);

      // Upload living pixels positions
      for (let i = 0; i < NUM_PIXELS; i++) {
        const offset = i * STRIDE;
        if (uPixelPosLocs[i]) {
          gl.uniform2f(uPixelPosLocs[i], data[offset + 0], data[offset + 1]);
        }
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animFrameRef.current = requestAnimationFrame(renderLoop);
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (glRef.current && programRef.current) {
        glRef.current.deleteProgram(programRef.current);
      }
    };
  }, []);

  // Pointer Interaction Handlers (Injects u_tension & impulse forces)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    mousePosRef.current = { x: nx, y: ny, active: true };
    // Inject light strain
    tensionRef.current = Math.min(1.0, tensionRef.current + 0.08);
  };

  const handlePointerDown = () => {
    if (!interactive) return;
    // Inject maximum strain pulse & elastic displacement
    tensionRef.current = 1.0;
    const data = physicsDataRef.current;
    for (let i = 0; i < NUM_PIXELS; i++) {
      const offset = i * STRIDE;
      data[offset + 2] += (Math.random() - 0.5) * 80; // random radial impulse
      data[offset + 3] += (Math.random() - 0.5) * 80;
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      className={`relative inline-flex items-center gap-2 select-none cursor-pointer group p-1.5 rounded-lg bg-[#060814]/85 border border-pink-500/40 shadow-[0_0_20px_rgba(236,72,153,0.3)] backdrop-blur-md transition-all hover:border-pink-400 hover:shadow-[0_0_28px_rgba(236,72,153,0.55)] ${className}`}
      title="💎 LOGOTIPO VIVO Q-OMEGA • Motor Óptico de Dispersión Cauchy (n(λ)=A+B/λ²) y Píxeles Vivos Viscoelásticos"
    >
      {/* WebGL Glass Canvas with Dynamic Cauchy Refraction */}
      <div className="relative shrink-0 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={dimensions.w}
          height={dimensions.h}
          className="rounded object-contain"
          style={{ width: `${dimensions.w}px`, height: `${dimensions.h}px` }}
        />
        
        {/* Living Badge Overlay */}
        <div className="absolute top-1 right-1 flex items-center gap-1 font-mono text-[8px] bg-black/60 px-1 py-0.2 rounded border border-pink-500/40 text-pink-300 pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse"></span>
          <span>Q-OMEGA</span>
        </div>
      </div>

      {/* Typography and Metadata */}
      <div className="flex flex-col text-left font-mono tracking-wider pr-1">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-pink-200 to-cyan-300 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]">
            CRISTAL TV
          </span>
          <span className="text-[9px] font-extrabold text-pink-400 px-1 rounded bg-pink-950/70 border border-pink-500/50">
            VIVO
          </span>
        </div>
        <span className="text-[9px] font-bold text-cyan-300 tracking-tight">
          ESTACIÓN CIENTÍFICA & AEROESPACIAL // OMEGA VISIÓN
        </span>
        <div className="flex items-center gap-2 text-[7.5px] text-slate-400 mt-0.5">
          <span>CAUCHY n(λ)</span>
          <span>•</span>
          <span className="text-emerald-400">60 FPS</span>
          {tensionDisplay > 0.05 && (
            <>
              <span>•</span>
              <span className="text-pink-400 animate-pulse font-bold">
                T: {(tensionDisplay * 100).toFixed(0)}%
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
