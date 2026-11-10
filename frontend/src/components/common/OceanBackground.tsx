import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  alpha: number;
  speedY: number;
  driftPhase: number;
  driftSpeed: number;
  pulseSpeed: number;
  sizeVariance: number;
}

interface SunRay {
  originXRatio: number;
  topWidth: number;
  bottomWidth: number;
  angle: number;
  reachRatio: number;
  baseAlpha: number;
  phase: number;
  speed: number;
}

export const OceanBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(container);

    // Initialize Floating Marine Snow / Micro Plankton
    const PARTICLE_COUNT = 45;
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * (width || 1200),
      y: Math.random() * (height || 800),
      radius: 0.8 + Math.random() * 1.6,
      baseAlpha: 0.12 + Math.random() * 0.28,
      alpha: 0.2,
      speedY: 0.18 + Math.random() * 0.25, // gentle upward drift
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: 0.0008 + Math.random() * 0.0012,
      pulseSpeed: 0.001 + Math.random() * 0.002,
      sizeVariance: Math.random() * 0.5,
    }));

    // Natural Sunlight Rays (God Rays)
    const sunRays: SunRay[] = [
      {
        originXRatio: 0.18,
        topWidth: 60,
        bottomWidth: 260,
        angle: 0.14,
        reachRatio: 0.75,
        baseAlpha: 0.065,
        phase: 0.0,
        speed: 0.00045,
      },
      {
        originXRatio: 0.38,
        topWidth: 90,
        bottomWidth: 380,
        angle: 0.08,
        reachRatio: 0.85,
        baseAlpha: 0.09,
        phase: 1.8,
        speed: 0.00035,
      },
      {
        originXRatio: 0.58,
        topWidth: 80,
        bottomWidth: 320,
        angle: -0.04,
        reachRatio: 0.8,
        baseAlpha: 0.08,
        phase: 3.2,
        speed: 0.0004,
      },
      {
        originXRatio: 0.78,
        topWidth: 70,
        bottomWidth: 300,
        angle: -0.12,
        reachRatio: 0.7,
        baseAlpha: 0.06,
        phase: 4.6,
        speed: 0.0005,
      },
    ];

    let animId = 0;
    let lastTime = performance.now();
    const frameInterval = prefersReducedMotion ? 1000 / 10 : 1000 / 36; // throttled 36 FPS for butter-smooth efficiency
    let isVisible = true;

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const drawFrame = (currentTime: number) => {
      if (!ctx || width === 0 || height === 0) return;

      const elapsed = currentTime;

      // 1. Base Ocean Depth Gradient (#0B222D top to #071923 bottom)
      const depthGradient = ctx.createLinearGradient(0, 0, 0, height);
      depthGradient.addColorStop(0, '#0B222D');    // Subsurface deep ocean blue
      depthGradient.addColorStop(0.35, '#091E28'); // Mid-depth transition
      depthGradient.addColorStop(0.8, '#071923');   // Primary oceanic background
      depthGradient.addColorStop(1, '#041018');     // Abyssal boundary
      ctx.fillStyle = depthGradient;
      ctx.fillRect(0, 0, width, height);

      // 2. Slow Underwater Wave / Subtle Caustic Bands (Harmonic Sine waves)
      ctx.save();
      for (let layer = 0; layer < 3; layer++) {
        const layerPhase = elapsed * 0.00025 + layer * 2.1;
        const baseY = height * (0.15 + layer * 0.22);
        const waveHeight = 16 + layer * 8;

        ctx.beginPath();
        ctx.moveTo(0, baseY);
        const segments = 16;
        const segWidth = width / segments;

        for (let i = 0; i <= segments; i++) {
          const x = i * segWidth;
          const y =
            baseY +
            Math.sin(i * 0.45 + layerPhase) * waveHeight +
            Math.cos(i * 0.25 - layerPhase * 0.8) * (waveHeight * 0.5);
          ctx.lineTo(x, y);
        }

        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        const waveGrad = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 180);
        if (layer === 0) {
          waveGrad.addColorStop(0, 'rgba(54, 201, 189, 0.045)');
          waveGrad.addColorStop(1, 'rgba(7, 25, 35, 0)');
        } else if (layer === 1) {
          waveGrad.addColorStop(0, 'rgba(36, 158, 148, 0.035)');
          waveGrad.addColorStop(1, 'rgba(7, 25, 35, 0)');
        } else {
          waveGrad.addColorStop(0, 'rgba(54, 201, 189, 0.025)');
          waveGrad.addColorStop(1, 'rgba(7, 25, 35, 0)');
        }

        ctx.fillStyle = waveGrad;
        ctx.fill();
      }
      ctx.restore();

      // 3. Natural Sunlight Rays (God Rays)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sunRays.length; i++) {
        const ray = sunRays[i];
        const currentAlpha =
          ray.baseAlpha + Math.sin(elapsed * ray.speed + ray.phase) * (ray.baseAlpha * 0.35);

        const originX = width * ray.originXRatio + Math.sin(elapsed * 0.00015 + ray.phase) * 20;
        const reachY = height * ray.reachRatio;
        const targetX = originX + Math.tan(ray.angle) * reachY;

        const rayGrad = ctx.createLinearGradient(originX, 0, targetX, reachY);
        rayGrad.addColorStop(0, `rgba(54, 201, 189, ${currentAlpha * 1.3})`);
        rayGrad.addColorStop(0.35, `rgba(36, 158, 148, ${currentAlpha * 0.7})`);
        rayGrad.addColorStop(0.7, `rgba(54, 201, 189, ${currentAlpha * 0.2})`);
        rayGrad.addColorStop(1, 'rgba(7, 25, 35, 0)');

        ctx.beginPath();
        ctx.moveTo(originX - ray.topWidth * 0.5, 0);
        ctx.lineTo(originX + ray.topWidth * 0.5, 0);
        ctx.lineTo(targetX + ray.bottomWidth * 0.5, reachY);
        ctx.lineTo(targetX - ray.bottomWidth * 0.5, reachY);
        ctx.closePath();

        ctx.fillStyle = rayGrad;
        ctx.fill();
      }
      ctx.restore();

      // 4. Subtle Floating Particles (Marine Snow / Bioluminescent Plankton)
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Move upward gently
        p.y -= p.speedY;
        p.driftPhase += p.driftSpeed;
        const driftX = Math.sin(p.driftPhase) * 0.6;
        p.x += driftX;

        // Wrap around smoothly
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        // Subtle opacity pulsing
        p.alpha =
          p.baseAlpha + Math.sin(elapsed * p.pulseSpeed + p.driftPhase) * (p.baseAlpha * 0.35);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(168, 187, 200, ${p.alpha * 0.7})`;
        ctx.fill();

        // Tiny halo for larger particles
        if (p.radius > 1.4) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(54, 201, 189, ${p.alpha * 0.18})`;
          ctx.fill();
        }
      }
      ctx.restore();

      // 5. Subtle Dark Vignette Overlay to Guarantee 100% Crisp Content Readability
      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        Math.min(width, height) * 0.3,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      vignette.addColorStop(0, 'rgba(7, 25, 35, 0.35)');
      vignette.addColorStop(0.7, 'rgba(7, 25, 35, 0.75)');
      vignette.addColorStop(1, 'rgba(4, 16, 24, 0.92)');

      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
    };

    // If user prefers reduced motion, render a single pristine frame and stop
    if (prefersReducedMotion) {
      drawFrame(1000);
      return () => {
        resizeObserver.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
      };
    }

    const loop = (time: number) => {
      animId = requestAnimationFrame(loop);
      if (!isVisible) return;

      const delta = time - lastTime;
      if (delta >= frameInterval) {
        lastTime = time - (delta % frameInterval);
        drawFrame(time);
      }
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-ocean-bg select-none"
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
};
