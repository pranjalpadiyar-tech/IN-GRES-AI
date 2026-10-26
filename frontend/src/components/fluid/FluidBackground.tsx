import React, { useEffect, useRef } from 'react';

const VERTEX_SRC = `#version 300 es
precision highp float;
const vec2 verts[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(verts[gl_VertexID], 0.0, 1.0);
}`;

const FRAGMENT_SRC = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_pointerStrength;
uniform float u_intensity;

vec3 bg = vec3(0.0314, 0.0353, 0.0353);
vec3 surface = vec3(0.067, 0.075, 0.071);
vec3 water = vec3(0.396, 0.847, 0.909);
vec3 ink = vec3(0.878, 0.878, 0.843);

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbm(vec2 p) {
  float total = 0.0;
  float amplitude = 0.55;
  for (int i = 0; i < 5; i++) {
    total += noise(p) * amplitude;
    p *= 2.05;
    amplitude *= 0.55;
  }
  return total;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv * vec2(u_resolution.x / u_resolution.y, 1.0) * 2.4;

  vec2 pointer = u_pointer * vec2(u_resolution.x / u_resolution.y, 1.0) * 2.4;
  float distToPointer = length(p - pointer);
  float pointerField = exp(-distToPointer * 2.2) * u_pointerStrength;

  vec2 warp = vec2(fbm(p + u_time * 0.035), fbm(p - u_time * 0.028));
  vec2 displaced = p + warp * 0.6 + normalize(p - pointer + 0.0001) * pointerField * 0.5;

  float ink1 = fbm(displaced * 1.3 + vec2(0.0, u_time * 0.02));
  float ink2 = fbm(displaced * 2.1 - vec2(u_time * 0.015, 0.0));
  float combined = smoothstep(-0.2, 0.6, ink1 * 0.6 + ink2 * 0.4 + pointerField * 0.35);

  vec3 col = mix(bg, surface, combined * 0.55);
  float waterVein = smoothstep(0.55, 0.95, combined) * u_intensity;
  col = mix(col, water, waterVein * 0.22);
  float inkHighlight = smoothstep(0.15, 0.3, ink2) * 0.06 * u_intensity;
  col = mix(col, ink, inkHighlight);

  float vignette = smoothstep(1.15, 0.2, length(uv - 0.5) * 1.3);
  col *= mix(0.82, 1.0, vignette);

  fragColor = vec4(col, 1.0);
}`;

function createShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Fluid shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export interface FluidBackgroundProps {
  intensity?: number;
  interactive?: boolean;
  className?: string;
}

export const FluidBackground: React.FC<FluidBackgroundProps> = ({
  intensity = 1,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const prefersReducedMotion =
      window.matchMedia('(prefers-reduce-motion: reduce)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'low-power',
    });

    if (!gl) {
      // Graceful fallback: static CSS radial gradient
      container.classList.add('fluid-fallback');
      return;
    }

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Fluid program link error:', gl.getProgramInfoLog(program));
      return;
    }

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uPointer = gl.getUniformLocation(program, 'u_pointer');
    const uPointerStrength = gl.getUniformLocation(program, 'u_pointerStrength');
    const uIntensity = gl.getUniformLocation(program, 'u_intensity');

    const pointer = { x: 0.5, y: 0.5 };
    let targetPointer = { x: 0.5, y: 0.5 };
    let pointerStrength = 0;
    let targetStrength = 0;

    function handlePointerMove(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      targetPointer = {
        x: (e.clientX - rect.left) / rect.width,
        y: 1 - (e.clientY - rect.top) / rect.height,
      };
      targetStrength = 1;
    }
    function handlePointerLeave() {
      targetStrength = 0;
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    function resize() {
      if (!container || !canvas || !gl) return;
      const { clientWidth, clientHeight } = container;
      canvas.width = Math.max(1, Math.floor(clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(container);

    let raf = 0;
    let visible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    observer.observe(container);

    function handleVisibilityChange() {
      visible = visible && !document.hidden;
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    function handleContextLost(e: Event) {
      e.preventDefault();
      cancelAnimationFrame(raf);
    }
    canvas.addEventListener('webglcontextlost', handleContextLost);

    const start = performance.now();
    let lastFrame = 0;
    const frameInterval = prefersReducedMotion ? 1000 / 12 : 1000 / 45; // throttle for efficiency

    function render(now: number) {
      raf = requestAnimationFrame(render);
      if (!visible || document.hidden) return;
      if (now - lastFrame < frameInterval) return;
      lastFrame = now;

      pointer.x += (targetPointer.x - pointer.x) * 0.06;
      pointer.y += (targetPointer.y - pointer.y) * 0.06;
      pointerStrength += (targetStrength - pointerStrength) * 0.05;

      gl!.useProgram(program);
      gl!.uniform2f(uResolution, canvas!.width, canvas!.height);
      gl!.uniform1f(uTime, prefersReducedMotion ? ((now - start) / 1000) * 0.2 : (now - start) / 1000);
      gl!.uniform2f(uPointer, pointer.x, pointer.y);
      gl!.uniform1f(uPointerStrength, pointerStrength);
      gl!.uniform1f(uIntensity, intensity);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      observer.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas?.removeEventListener('webglcontextlost', handleContextLost);
    };
  }, [intensity]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden [&.fluid-fallback]:bg-[radial-gradient(ellipse_at_30%_20%,#17302f,transparent_60%),radial-gradient(ellipse_at_80%_80%,#10201f,transparent_55%),#080909] ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
};

export default FluidBackground;
