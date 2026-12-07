import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { getProvider } from './providers';
import { createLip, lipStart, lipBoundary, lipPause, lipResume, lipStop } from './lipSync';

// state: idle | listening | thinking | speaking | paused
// `lip` is a ref-like object the avatar reads every frame, so the mouth follows the words being spoken.
export function useTutorVoice(prefs = {}) {
  const provider = useMemo(() => getProvider('browser'), []);
  const lip = useRef(createLip()).current;
  const [state, setState] = useState('idle');
  const [caption, setCaption] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const [voices, setVoices] = useState([]);
  const last = useRef(''); const stopListen = useRef(null);
  const p = { voiceOn: true, lang: 'en-IN', rate: 1, ...prefs };

  useEffect(() => {
    const load = () => setVoices(provider.voices());
    load(); window.speechSynthesis?.addEventListener?.('voiceschanged', load);
    return () => { window.speechSynthesis?.removeEventListener?.('voiceschanged', load); provider.stop(); lipStop(lip); stopListen.current?.(); };
  }, [provider, lip]);

  const speak = useCallback((text) => {
    last.current = text; setCaption(text); setError('');
    if (!p.voiceOn || !provider.supportsTTS) { setState('idle'); return; }
    provider.speak(text, {
      lang: p.lang, rate: p.rate, voiceURI: p.voiceURI,
      onStart: () => { lipStart(lip, text, p.rate); setState('speaking'); },
      onBoundary: (e) => { if (e.name === 'word' || e.name === undefined) lipBoundary(lip, e.charIndex); },
      onEnd: () => { lipStop(lip); setState('idle'); },
    });
  }, [provider, lip, p.voiceOn, p.lang, p.rate, p.voiceURI]);

  const stop = useCallback(() => { provider.stop(); lipStop(lip); stopListen.current?.(); setState('idle'); }, [provider, lip]);
  const pause = useCallback(() => { provider.pause(); lipPause(lip); setState('paused'); }, [provider, lip]);
  const resume = useCallback(() => { provider.resume(); lipResume(lip); setState('speaking'); }, [provider, lip]);
  const replay = useCallback(() => last.current && speak(last.current), [speak]);
  const listen = useCallback((onFinal) => {
    provider.stop(); lipStop(lip); // the student can interrupt the tutor at any time
    setInterim(''); setError(''); setState('listening');
    stopListen.current = provider.listen({ lang: p.lang, onInterim: setInterim, onFinal: (t) => { setInterim(''); onFinal(t); }, onEnd: () => setState((s) => (s === 'listening' ? 'idle' : s)), onError: (m) => { setError(m); setState('idle'); } });
  }, [provider, lip, p.lang]);
  const stopListening = useCallback(() => { stopListen.current?.(); setState('idle'); }, []);

  return { state, setState, lip, caption, setCaption, interim, error, voices, speak, stop, pause, resume, replay, listen, stopListening, supportsSTT: provider.supportsSTT, supportsTTS: provider.supportsTTS };
}
