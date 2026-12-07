const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

// Lizzy is a woman, so her voice must be female. Browsers do not say a voice's gender, so we go by voice names
// (Windows, macOS, Android and Chrome) and never pick a voice that looks male.
const FEMALE = /female|zira|heera|hazel|susan|samantha|aria|jenny|neerja|pallavi|sonia|libby|ava\b|emma|nova|karen|moira|tessa|veena|fiona|catherine|linda|sara\b|michelle|natasha|clara|swara|lekha|kanya|vani|kalpana|shruti|priya|yuna|serena|allison|joanna|kendra|kimberly|salli|ivy|google (us|uk) english(?! male)/i;
const MALE = /\bmale\b|david|mark\b|james|guy\b|ravi|prabhat|valluvar|george|rishi|ryan|brian|daniel|alex\b|fred|thomas|christopher|eric|roger|steffan|sean|liam|oliver|rocko|matthew|joey|justin|kevin|aaron|arthur|gordon|rishi|hemant|madhur|mohan/i;
export const isMale = (v) => MALE.test(v.name) && !/female/i.test(v.name);

export function pickVoice(voices, lang, voiceURI) {
  const exact = voices.find((v) => v.voiceURI === voiceURI);
  if (exact && !isMale(exact)) return { voice: exact, female: true };
  let pool = voices.filter((v) => v.lang.replace('_', '-') === lang);
  if (!pool.length) pool = voices.filter((v) => v.lang.startsWith(lang.slice(0, 2)));
  const ok = pool.filter((v) => !isMale(v));
  const score = (v) => (FEMALE.test(v.name) ? 4 : 0) + (/natural|online/i.test(v.name) ? 1 : 0);
  const best = [...(ok.length ? ok : [])].sort((a, b) => score(b) - score(a))[0] || null;
  return { voice: best, female: !!best && FEMALE.test(best.name) };
}

export function createBrowserProvider() {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let pending = 0;
  return {
    name: 'browser', supportsTTS: !!synth, supportsSTT: !!SR,
    voices: () => (synth ? synth.getVoices().filter((v) => !isMale(v)) : []),
    speak(text, { lang = 'en-IN', rate = 1, voiceURI, onStart, onEnd, onBoundary } = {}) {
      if (!synth) { onEnd?.(); return; }
      synth.cancel();
      const id = ++pending;
      const u = new SpeechSynthesisUtterance(text);
      const { voice, female } = pickVoice(synth.getVoices(), lang, voiceURI);
      u.lang = lang; u.rate = rate; u.voice = voice;
      u.pitch = female ? 1.1 : 1.35; // a higher pitch keeps an unnamed default voice sounding female
      u.onstart = () => id === pending && onStart?.();
      u.onboundary = (e) => id === pending && onBoundary?.(e);
      u.onend = () => id === pending && onEnd?.();
      u.onerror = () => id === pending && onEnd?.();
      synth.speak(u);
    },
    pause: () => synth?.pause(), resume: () => synth?.resume(),
    stop() { pending++; synth?.cancel(); },
    listen({ lang = 'en-IN', onInterim, onFinal, onEnd, onError }) {
      if (!SR) { onError?.('Voice input is not supported in this browser. Try Chrome or Edge, or type instead.'); return () => {}; }
      const rec = new SR(); rec.lang = lang; rec.interimResults = true; rec.continuous = false;
      rec.onresult = (e) => { let t = ''; for (const r of e.results) t += r[0].transcript; (e.results[e.results.length - 1].isFinal ? onFinal : onInterim)?.(t); };
      rec.onerror = (e) => onError?.(e.error === 'not-allowed' ? 'Microphone access is blocked. Allow it in your browser settings.' : e.error === 'no-speech' ? 'I did not hear anything. Try again.' : 'Voice input stopped unexpectedly.');
      rec.onend = () => onEnd?.();
      try { rec.start(); } catch { onError?.('Voice input is already running.'); }
      return () => { try { rec.stop(); } catch { /* already stopped */ } };
    },
  };
}
