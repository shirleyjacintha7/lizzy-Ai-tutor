import { useEffect, useRef } from 'react';
import { visemeAt } from '../avatar/lipSync';

const STATUS = { idle: 'Ready', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking', paused: 'Paused' };
// Coordinates below are in the artwork's own pixel space (581 x 570), so the overlay always lines up with her face.
const MOUTH = { x: 284, y: 344 };
const EYES = [{ x: 218, y: 247 }, { x: 343, y: 246 }];
const SKIN = '#f6c8b2';
const lerp = (a, b, t) => a + (b - a) * t;

// Lizzy is the supplied artwork. Her mouth is redrawn every frame from the words being spoken (see lipSync.js),
// she blinks, nods while talking, tilts her head when listening, and sways gently when idle.
export default function Avatar({ state = 'idle', expression = 'smile', lip, className = '', label = true }) {
  const head = useRef(), mouth = useRef(), dark = useRef(), tongue = useRef(), teeth = useRef(), lower = useRef(), outline = useRef();
  const clipE = useRef(), lids = useRef([]), lashes = useRef([]);
  const st = useRef({ state, expression, lip }); st.current = { state, expression, lip };

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf; const t0 = performance.now(); let open = 0, round = 0, tilt = 0, nod = 0, dx = 0;
    let nextBlink = t0 + 1800 + Math.random() * 2000, blinkStart = -1e9;
    const tick = (now) => {
      const { state: s, expression: ex, lip: l } = st.current; const t = (now - t0) / 1000;
      const [o, r] = s === 'speaking' && l ? visemeAt(l, now) : [0, 0];
      open = lerp(open, o, 0.5); round = lerp(round, r, 0.4);
      // mouth
      const show = open > 0.07; mouth.current.style.opacity = show ? 1 : 0;
      if (show) {
        const rx = 34 - round * 11 - (1 - Math.min(open, 1)) * 3, ry = 2.5 + open * 14, cy = MOUTH.y + 1 + open * 3.5;
        for (const e of [dark.current, clipE.current]) { e.setAttribute('rx', rx); e.setAttribute('ry', ry); e.setAttribute('cy', cy); }
        outline.current.setAttribute('rx', rx + 2.5); outline.current.setAttribute('ry', ry + 2.5); outline.current.setAttribute('cy', cy);
        teeth.current.setAttribute('height', Math.min(ry * 0.8, 9)); teeth.current.setAttribute('y', cy - ry);
        tongue.current.setAttribute('rx', rx * 0.55); tongue.current.setAttribute('ry', ry * 0.42); tongue.current.setAttribute('cy', cy + ry * 0.62);
        lower.current.setAttribute('cy', cy + ry + 1.5); lower.current.setAttribute('rx', rx * 0.98); lower.current.setAttribute('ry', 4.5 + open * 2.5);
      }
      // blink (a quick close and open, every few seconds)
      if (now > nextBlink) { blinkStart = now; nextBlink = now + 2200 + Math.random() * 3200; }
      const bp = (now - blinkStart) / 150; const closed = bp >= 0 && bp <= 1 ? 1 - Math.abs(bp * 2 - 1) : 0;
      EYES.forEach((e, i) => { const h = closed * 21; lids.current[i].setAttribute('ry', h); lids.current[i].setAttribute('cy', e.y - 19 + h); lashes.current[i].style.opacity = closed > 0.5 ? 1 : 0; });
      // body language
      const speaking = s === 'speaking';
      const tTilt = s === 'listening' ? 3.2 : s === 'thinking' ? -2.4 : ex === 'curious' ? 2.4 : 0;
      const tDx = s === 'thinking' ? -3 : 0;
      tilt = lerp(tilt, tTilt + (reduce ? 0 : Math.sin(t * (speaking ? 2.2 : 0.8)) * (speaking ? 0.9 : 0.5)), 0.07);
      dx = lerp(dx, tDx, 0.06);
      nod = reduce ? 0 : speaking ? Math.sin(t * 5.2) * 1.3 * (0.4 + open) : Math.sin(t * 1.3) * 0.7;
      head.current.style.transform = `translate(${dx}px, ${nod}px) rotate(${tilt}deg) scale(${1 + (speaking ? open * 0.004 : 0)})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`lizzy-stage relative isolate flex items-end justify-center overflow-hidden rounded-3xl ${className}`} role="img" aria-label={`Lizzy, your tutor. ${STATUS[state]}.`}>
      <div className="lizzy-aura" data-state={state} aria-hidden />
      {expression === 'encourage' && state !== 'thinking' && [['12%', '20%', '0s'], ['84%', '30%', '.5s'], ['76%', '10%', '1s']].map(([l, t, d], i) => <span key={i} className="lizzy-spark" style={{ left: l, top: t, animationDelay: d }} aria-hidden>✦</span>)}
      {state === 'thinking' && <div className="lizzy-think" aria-hidden><i /><i /><i /></div>}
      {expression === 'curious' && state !== 'thinking' && <span className="lizzy-q" aria-hidden>?</span>}
      <div ref={head} className="relative z-10" style={{ width: '104%', aspectRatio: '581 / 570', transformOrigin: '50% 96%', willChange: 'transform' }}>
        <img src="/avatar/lizzy.png" alt="" className="absolute inset-0 h-full w-full select-none" draggable="false" />
        <svg viewBox="0 0 581 570" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs><clipPath id="lizzy-mouth"><ellipse ref={clipE} cx={MOUTH.x} cy={MOUTH.y} rx="30" ry="5" /></clipPath></defs>
          {EYES.map((e, i) => (
            <g key={i}>
              <ellipse ref={(n) => (lids.current[i] = n)} cx={e.x} cy={e.y - 19} rx="31" ry="0" fill={SKIN} />
              <path ref={(n) => (lashes.current[i] = n)} d={`M${e.x - 29} ${e.y + 2} Q${e.x} ${e.y + 14} ${e.x + 29} ${e.y + 2}`} fill="none" stroke="#3a2622" strokeWidth="3" strokeLinecap="round" style={{ opacity: 0 }} />
            </g>
          ))}
          <g ref={mouth} style={{ opacity: 0 }}>
            <ellipse ref={outline} cx={MOUTH.x} cy={MOUTH.y} rx="32" ry="6" fill="#d98480" />
            <ellipse ref={dark} cx={MOUTH.x} cy={MOUTH.y} rx="30" ry="5" fill="#5c1c26" />
            <g clipPath="url(#lizzy-mouth)">
              <rect ref={teeth} x={MOUTH.x - 40} y={MOUTH.y - 5} width="80" height="6" fill="#fffaf5" />
              <ellipse ref={tongue} cx={MOUTH.x} cy={MOUTH.y + 8} rx="14" ry="5" fill="#e0707c" />
            </g>
            <ellipse ref={lower} cx={MOUTH.x} cy={MOUTH.y + 8} rx="28" ry="5" fill="#e6918a" />
          </g>
        </svg>
      </div>
      {label && (
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-semibold text-ink shadow-soft backdrop-blur">
          <span className={`h-2 w-2 rounded-full ${state === 'listening' ? 'bg-accent ring-live' : state === 'speaking' ? 'bg-magic ring-live' : state === 'thinking' ? 'bg-amber-500' : 'bg-muted'}`} />{STATUS[state]}
        </div>
      )}
    </div>
  );
}
