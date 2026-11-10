import React, { useEffect, useRef } from 'react';

interface Dot {
  x: number;
  y: number;
  alpha: number;
  radius: number;
  decay: number;
  color: string;
}

export const RisographCursor: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Only enable on pointer-capable devices
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const dots: Dot[] = [];
    const colors = [
      'rgba(54, 201, 189, 0.55)', // Aqua
      'rgba(167, 182, 184, 0.45)', // Muted Slate
      'rgba(244, 241, 232, 0.35)', // Warm Ivory
    ];

    let lastX = 0;
    let lastY = 0;

    const onMouseMove = (e: MouseEvent) => {
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (dist < 8) return; // Throttled distance to create authentic risograph dot spacing

      lastX = e.clientX;
      lastY = e.clientY;

      dots.push({
        x: e.clientX,
        y: e.clientY,
        alpha: 0.65,
        radius: 1.8 + Math.random() * 2.2,
        decay: 0.02 + Math.random() * 0.015,
        color: colors[Math.floor(Math.random() * colors.length)],
      });

      if (dots.length > 60) {
        dots.shift();
      }
    };

    window.addEventListener('mousemove', onMouseMove);

    let animId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.alpha -= d.decay;

        if (d.alpha <= 0.01) {
          dots.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fillStyle = d.color.replace(/[\d\.]+\)$/, `${d.alpha})`);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 transition-opacity duration-300"
      aria-hidden="true"
    />
  );
};

export default RisographCursor;
