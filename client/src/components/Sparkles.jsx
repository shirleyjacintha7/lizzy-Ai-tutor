import { useEffect, useRef } from 'react';

// Drifting, twinkling stardust on a canvas. `trail` makes the page sprinkle stars wherever the pointer goes.
export default function Sparkles({ count = 60, trail = false, className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d');
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const COLORS = ['#c4b5fd', '#f9a8d4', '#5eead4', '#fde68a', '#ffffff'];
    let w = 0, h = 0, raf, parts = [];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => { const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const make = (x = Math.random() * w, y = Math.random() * h, burst = false) => ({ x, y, r: burst ? 1.5 + Math.random() * 2.5 : 0.6 + Math.random() * 1.8, vx: burst ? (Math.random() - 0.5) * 1.6 : (Math.random() - 0.5) * 0.15, vy: burst ? Math.random() * -1.2 : -0.05 - Math.random() * 0.25, ph: Math.random() * 6.28, c: COLORS[(Math.random() * COLORS.length) | 0], life: burst ? 1 : 0 });
    size(); parts = Array.from({ length: count }, () => make());
    const move = (e) => { if (!trail) return; const r = cv.getBoundingClientRect(); for (let i = 0; i < 2; i++) parts.push(make(e.clientX - r.left, e.clientY - r.top, true)); };
    const star = (x, y, r) => { ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; ctx.lineTo(x + Math.cos(a) * r * 3, y + Math.sin(a) * r * 3); ctx.lineTo(x + Math.cos(a + Math.PI / 4) * r * 0.7, y + Math.sin(a + Math.PI / 4) * r * 0.7); } ctx.closePath(); ctx.fill(); };
    const tick = (t) => {
      if (document.hidden) { raf = requestAnimationFrame(tick); return; }
      ctx.clearRect(0, 0, w, h);
      parts = parts.filter((p) => !p.life || p.life > 0.02);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy;
        if (p.life) { p.life *= 0.955; p.vy += 0.02; } else { if (p.y < -10) p.y = h + 10; if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10; }
        const a = p.life || 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + p.ph));
        ctx.globalAlpha = a; ctx.fillStyle = p.c; star(p.x, p.y, p.r);
      }
      ctx.globalAlpha = 1; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', size); window.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('pointermove', move); };
  }, [count, trail]);
  return <canvas ref={ref} className={`pointer-events-none ${className}`} aria-hidden />;
}
