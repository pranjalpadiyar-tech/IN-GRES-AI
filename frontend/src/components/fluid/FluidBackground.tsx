import React, { useEffect, useRef } from 'react';

interface FluidBackgroundProps {
  intensity?: number;
  interactive?: boolean;
  className?: string;
}

export const FluidBackground: React.FC<FluidBackgroundProps> = ({
  intensity = 0.8,
  interactive = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      // Static or extremely subtle background
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const grad = ctx.createRadialGradient(
          canvas.width * 0.5, canvas.height * 0.4, 50,
          canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.8
        );
        grad.addColorStop(0, '#111516');
        grad.addColorStop(0.5, '#0B0D0D');
        grad.addColorStop(1, '#080909');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    // Try WebGL2 first
    let gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
    let animationFrameId: number;

    if (gl) {
      // WebGL2 Fluid Ink Shader
      const vsSource = `#version 300 es
        in vec2 a_position;
        out vec2 v_uv;
        void main() {
          v_uv = (a_position + 1.0) * 0.5;
          gl_Position = vec4(a_position, 0.0, 1.0);
        }
      `;

      const fsSource = `#version 300 es
        precision highp float;
        in vec2 v_uv;
        out vec4 fragColor;

        uniform vec2 u_resolution;
        uniform vec2 u_pointer;
        uniform float u_time;
        uniform float u_intensity;

        // Simplex-inspired organic noise function
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

        float snoise(vec2 v) {
          const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
          vec2 i  = floor(v + dot(v, C.yy) );
          vec2 x0 = v -   i + dot(i, C.xx);
          vec2 i1;
          i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
          vec4 x12 = x0.xyxy + C.xxzz;
          x12.xy -= i1;
          i = mod289(i);
          vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
          vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
          m = m*m ;
          m = m*m ;
          vec3 x = 2.0 * fract(p * C.www) - 1.0;
          vec3 h = abs(x) - 0.5;
          vec3 ox = floor(x + 0.5);
          vec3 a0 = x - ox;
          m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
          vec3 g;
          g.x  = a0.x  * x0.x  + h.x  * x0.y;
          g.yz = a0.yz * x12.xz + h.yz * x12.yw;
          return 130.0 * dot(m, g);
        }

        void main() {
          vec2 st = gl_FragCoord.xy / u_resolution.xy;
          st.x *= u_resolution.x / u_resolution.y;

          vec2 pointer = u_pointer / u_resolution.xy;
          pointer.x *= u_resolution.x / u_resolution.y;

          float d = distance(st, pointer);
          vec2 mouseDistort = vec2(0.0);
          if (d < 0.4) {
            float strength = (1.0 - d / 0.4) * 0.15 * u_intensity;
            mouseDistort = normalize(st - pointer) * strength;
          }

          float t = u_time * 0.12;
          vec2 pos = st * 1.8 + mouseDistort;

          float n1 = snoise(pos + vec2(t * 0.3, t * 0.2));
          float n2 = snoise(pos * 2.2 + vec2(-t * 0.4, t * 0.5) + vec2(n1 * 0.5));
          float n3 = snoise(pos * 4.0 + vec2(t * 0.2, -t * 0.3) + vec2(n2 * 0.3));

          float fluid = (n1 * 0.5 + n2 * 0.3 + n3 * 0.2) * 0.5 + 0.5;

          // Water & Ink monochromatic color gradation
          vec3 deepBlack = vec3(0.031, 0.035, 0.035);   // #080909
          vec3 charcoal  = vec3(0.067, 0.075, 0.071);   // #111312
          vec3 inkMist   = vec3(0.12, 0.13, 0.125);     // subtle gray
          vec3 waterCyan = vec3(0.39, 0.84, 0.91);      // #65D8E8 cyan accent

          vec3 color = mix(deepBlack, charcoal, fluid);
          color = mix(color, inkMist, pow(fluid, 3.0) * 0.6);

          // Restrained cyan highlights on high-curvature swirl edges
          float edge = abs(n2 - n1);
          color += waterCyan * pow(edge, 4.0) * 0.18 * u_intensity;

          // Vignette
          vec2 uv = gl_FragCoord.xy / u_resolution.xy;
          float vignette = uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y);
          vignette = clamp(pow(16.0 * vignette, 0.25), 0.0, 1.0);
          color *= (0.7 + 0.3 * vignette);

          fragColor = vec4(color, 1.0);
        }
      `;

      const createShader = (type: number, source: string) => {
        const shader = gl!.createShader(type);
        if (!shader) return null;
        gl!.shaderSource(shader, source);
        gl!.compileShader(shader);
        if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
          gl!.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vertShader = createShader(gl.VERTEX_SHADER, vsSource);
      const fragShader = createShader(gl.FRAGMENT_SHADER, fsSource);

      if (vertShader && fragShader) {
        const program = gl.createProgram()!;
        gl.attachShader(program, vertShader);
        gl.attachShader(program, fragShader);
        gl.linkProgram(program);
        gl.useProgram(program);

        // Quad positions
        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );

        const posLoc = gl.getAttribLocation(program, 'a_position');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        const resLoc = gl.getUniformLocation(program, 'u_resolution');
        const pointerLoc = gl.getUniformLocation(program, 'u_pointer');
        const timeLoc = gl.getUniformLocation(program, 'u_time');
        const intensityLoc = gl.getUniformLocation(program, 'u_intensity');

        let pointerX = window.innerWidth * 0.5;
        let pointerY = window.innerHeight * 0.5;
        let targetPointerX = pointerX;
        let targetPointerY = pointerY;

        const onMouseMove = (e: MouseEvent) => {
          if (!interactive) return;
          targetPointerX = e.clientX;
          targetPointerY = window.innerHeight - e.clientY;
        };

        const onTouchMove = (e: TouchEvent) => {
          if (!interactive || e.touches.length === 0) return;
          targetPointerX = e.touches[0].clientX;
          targetPointerY = window.innerHeight - e.touches[0].clientY;
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('touchmove', onTouchMove);

        const handleResize = () => {
          if (!canvas || !gl) return;
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = window.innerWidth * dpr;
          canvas.height = window.innerHeight * dpr;
          gl.viewport(0, 0, canvas.width, canvas.height);
        };

        handleResize();
        window.addEventListener('resize', handleResize);

        let startTime = performance.now();

        const render = () => {
          // Smooth inertia on pointer
          pointerX += (targetPointerX - pointerX) * 0.05;
          pointerY += (targetPointerY - pointerY) * 0.05;

          const elapsed = (performance.now() - startTime) * 0.001;

          gl!.uniform2f(resLoc, canvas.width, canvas.height);
          gl!.uniform2f(pointerLoc, pointerX * (canvas.width / window.innerWidth), pointerY * (canvas.height / window.innerHeight));
          gl!.uniform1f(timeLoc, elapsed);
          gl!.uniform1f(intensityLoc, intensity);

          gl!.drawArrays(gl!.TRIANGLES, 0, 6);
          animationFrameId = requestAnimationFrame(render);
        };

        animationFrameId = requestAnimationFrame(render);

        return () => {
          cancelAnimationFrame(animationFrameId);
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('touchmove', onTouchMove);
          window.removeEventListener('resize', handleResize);
        };
      }
    }

    // Fallback: 2D Canvas Fluid Particles
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
    }

    const particles: Particle[] = Array.from({ length: 35 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: Math.random() * 120 + 80,
      alpha: Math.random() * 0.05 + 0.02,
    }));

    const render2D = () => {
      ctx.fillStyle = '#080909';
      ctx.fillRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -p.radius) p.x = width + p.radius;
        if (p.x > width + p.radius) p.x = -p.radius;
        if (p.y < -p.radius) p.y = height + p.radius;
        if (p.y > height + p.radius) p.y = -p.radius;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        grad.addColorStop(0, `rgba(101, 216, 232, ${p.alpha * intensity})`);
        grad.addColorStop(1, 'rgba(8, 9, 9, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render2D);
    };

    animationFrameId = requestAnimationFrame(render2D);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', onResize);
    };
  }, [intensity, interactive]);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 pointer-events-none -z-10 w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
};
