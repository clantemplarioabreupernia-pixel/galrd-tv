'use client';
import React, { useEffect, useRef } from 'react';

/**
 * CristalTvPC: Motor WebGL de ultra-bajo consumo para PC.
 * Memoria contigua en Float32Array y Shader de Dispersión de Cauchy.
 */
export default function CristalTvPC() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext;
    if (!gl) {
      console.error('WebGL no soportado en este navegador.');
      return;
    }

    // 1. Shaders GLSL (Optimizado para GPUs de escritorio integradas)
    const vsSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision mediump float;
      uniform vec2 u_resolution;
      uniform float u_tension;

      // Ecuación de Cauchy simplificada (pre-calculada)
      const float n_R_base = 1.46638;
      const float n_B_base = 1.47548;

      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution;

        float n_R = n_R_base + (u_tension * 0.02);
        float n_B = n_B_base - (u_tension * 0.02);

        float dispersion = 0.008 * (1.0 + u_tension);

        vec2 offset_R = vec2(dispersion / n_R, 0.0);
        vec2 offset_B = vec2(-dispersion / n_B, 0.0);

        // Muestreo procedural de aberración cromática
        float r = clamp(uv.x + offset_R.x, 0.0, 1.0);
        float g = uv.x;
        float b = clamp(uv.x + offset_B.x, 0.0, 1.0);

        vec3 color = vec3(r * 0.1, g * 0.4, b * 0.8);

        // Borde Glassmorphic
        float bordes = uv.x * (1.0 - uv.x) * uv.y * (1.0 - uv.y);
        float fresnel = pow(1.0 - clamp(bordes * 16.0, 0.0, 1.0), 3.0);
        vec3 cianOmega = vec3(0.0, 0.8, 1.0);

        color = mix(color, cianOmega, fresnel * 0.5);

        gl_FragColor = vec4(color, 0.85);
      }
    `;

    // 2. Compilación de Shaders
    function createShader(gl: WebGLRenderingContext, type: number, source: string) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Error compilando shader:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vertShader = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fragShader = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const program = gl.createProgram();

    if (!program || !vertShader || !fragShader) return;

    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    // 3. Geometría Plana (2 Triángulos para el Viewport)
    const positions = new Float32Array([
      -1.0, -1.0,
       1.0, -1.0,
      -1.0,  1.0,
      -1.0,  1.0,
       1.0, -1.0,
       1.0,  1.0,
    ]);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    // 4. Ubicaciones de Variables
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
    const tensionLocation = gl.getUniformLocation(program, 'u_tension');

    // 5. Memoria Plana en JS (Cero alocaciones por frame)
    const particlesData = new Float32Array(1 * 7); // Stride = 7 (Pos, Rot, Tensión)
    let animationFrameId: number;
    let tensionActual = 0.0;

    // Resizing
    function resizeCanvas() {
      if (!canvas) return;
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Bucle de Renderizado de Ultra-Baja Latencia
    function render() {
      // Disipación elástica simétrica
      if (tensionActual > 0.001) {
        tensionActual -= tensionActual * 0.02;
      } else {
        tensionActual = 0.0;
      }

      gl.useProgram(program);

      gl.enableVertexAttribArray(positionLocation);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(resolutionLocation, canvas!.width, canvas!.height);
      gl.uniform1f(tensionLocation, tensionActual);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animationFrameId = requestAnimationFrame(render);
    }

    render();

    // Limpieza de recursos al desmontar
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: '#050811', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
