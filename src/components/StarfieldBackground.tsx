import { useEffect, useRef } from 'react';

/** Subtle deep-space ambient starfield rendered on a fixed background canvas */
export function StarfieldBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const starCount = Math.min(180, Math.floor((width * height) / 9000));
    const stars = Array.from({ length: starCount }, (_, i) => {
      // Deterministic distribution
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const s3 = Math.sin(i * 39.425) * 28471.719;
      const rx = s1 - Math.floor(s1);
      const ry = s2 - Math.floor(s2);
      const rz = s3 - Math.floor(s3);
      return {
        x: rx * width,
        y: ry * height,
        r: 0.6 + rz * 1.4,
        baseAlpha: 0.2 + rz * 0.55,
        phase: rz * Math.PI * 2,
        speed: 0.35 + rx * 0.85,
        hue: i % 5 === 0 ? '165, 243, 252' : i % 7 === 0 ? '216, 180, 254' : '226, 232, 240',
      };
    });

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      draw(0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const twinkle = prefersReduced
          ? 1
          : 0.72 + 0.28 * Math.sin(t * 0.001 * st.speed + st.phase);
        ctx.fillStyle = `rgba(${st.hue}, ${(st.baseAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x % width, st.y % height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw(0);
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    if (!prefersReduced) {
      let last = 0;
      const loop = (ts: number) => {
        if (ts - last > 80) {
          draw(ts);
          last = ts;
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 opacity-75"
    />
  );
}
