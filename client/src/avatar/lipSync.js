// Text-driven lip sync. The browser tells us when each word starts (boundary events); between words we
// walk through the letters at the measured speaking speed and turn each one into a mouth shape.
// Vowels open the mouth, o/u/w round it, m/b/p close it, and the mouth rests at word ends and punctuation.
const VOWEL = { a: [0.95, 0], e: [0.62, 0.05], i: [0.42, 0], o: [0.82, 0.85], u: [0.5, 1], y: [0.35, 0] };
const SHUT = 'mbp', LIP_TEETH = 'fv', SOFT = 'szcxjtdnlrkghq', REST = '.,!?;:\u0964\u2014-';

export const createLip = () => ({ text: '', speaking: false, paused: false, startAt: 0, anchor: 0, anchorAt: 0, pausedAt: 0, msPerChar: 68, gotBoundary: false });

export function lipStart(l, text, rate = 1) {
  const now = performance.now();
  Object.assign(l, { text, speaking: true, paused: false, startAt: now, anchor: 0, anchorAt: now, msPerChar: 68 / (rate || 1), gotBoundary: false });
}
export function lipBoundary(l, index) {
  const now = performance.now(); l.gotBoundary = true;
  if (index > 24) l.msPerChar = l.msPerChar * 0.6 + ((now - l.startAt) / index) * 0.4; // learn this voice's real speed
  l.anchor = index; l.anchorAt = now;
}
export const lipPause = (l) => { if (!l.paused) { l.paused = true; l.pausedAt = performance.now(); } };
export function lipResume(l) { if (l.paused) { const d = performance.now() - l.pausedAt; l.anchorAt += d; l.startAt += d; l.paused = false; } }
export const lipStop = (l) => { l.speaking = false; l.paused = false; };

function shape(ch, pos) {
  const c = ch.toLowerCase();
  const wobble = 0.88 + 0.12 * Math.sin(pos * 2.3);
  if (VOWEL[c]) return [VOWEL[c][0] * wobble, VOWEL[c][1]];
  if (SHUT.includes(c)) return [0.02, 0];
  if (c === 'w') return [0.3, 0.9];
  if (LIP_TEETH.includes(c)) return [0.16, 0];
  if (SOFT.includes(c)) return [0.26 * wobble, 0];
  if (c === ' ' || REST.includes(c)) return [0.03, 0];
  const code = c.charCodeAt(0); // digits and non-Latin scripts (Tamil): a steady talking rhythm
  return [0.28 + 0.5 * ((code % 5) / 4) * wobble, code % 7 === 0 ? 0.6 : 0];
}

export function visemeAt(l, now = performance.now()) {
  if (!l || !l.speaking || l.paused || !l.text) return [0, 0];
  let pos = l.anchor + (now - l.anchorAt) / l.msPerChar;
  if (l.gotBoundary) { // do not run ahead of the real voice: wait at the end of the current word
    let end = Math.floor(l.anchor); while (end < l.text.length && l.text[end] !== ' ') end++;
    pos = Math.min(pos, end);
  }
  if (pos >= l.text.length) return [0, 0];
  return shape(l.text[Math.floor(pos)] || ' ', pos);
}
