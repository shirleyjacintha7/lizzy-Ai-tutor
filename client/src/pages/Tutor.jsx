import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Mic, Send, Pause, Play, Square, RotateCcw, Volume2, VolumeX, Captions, Settings2, ClipboardCheck, Trash2 } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import Avatar from '../components/Avatar';
import { Loading, ErrorNote, Spinner, Empty, PageHeader, StatusPill, Bar } from '../components/ui';
import { useTutorVoice } from '../avatar/useTutorVoice';

const ACTIONS = [['simple', 'Explain simply'], ['detail', 'Explain in more detail'], ['example', 'Give an example'], ['analogy', 'Explain with an analogy'], ['hint', 'Give a hint'], ['practice', 'Give a practice question'], ['ask', 'Ask me a question'], ['flashcards', 'Create flashcards'], ['summarize', 'Summarize'], ['mistake', 'Explain my mistake'], ['tamil', 'தமிழ் / Tanglish']];
const LANGS = [['en-IN', 'English (India)'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['ta-IN', 'Tamil']];

function Picker() {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get('/roadmap').then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  if (err) return <ErrorNote>{err}</ErrorNote>; if (!d) return <Loading />;
  if (!d.chapters.length) return <Empty title="Nothing to learn yet" hint="Generate your roadmap first." action={<Link className="btn-primary" to="/app/materials">Add materials</Link>} />;
  return (<div><PageHeader title="Choose a topic" sub="Lizzy will pick up where you left off." />
    {d.chapters.map((c) => <section key={c.name} className="mb-6"><h2 className="mb-2 font-display text-lg font-semibold">{c.name}</h2><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{c.topics.map((t) => <Link key={t._id} to={`/app/tutor/${t._id}`} className="card p-4 hover:border-brand/60"><div className="flex items-start justify-between gap-2"><p className="font-medium">{t.name}</p><StatusPill status={t.status} /></div><Bar className="mt-3" value={t.mastery} /></Link>)}</div></section>)}</div>);
}

function Flip({ c, onReview }) {
  const [open, setOpen] = useState(false);
  return (<div className="card p-4 text-sm"><button className="w-full text-left" onClick={() => setOpen(!open)} aria-expanded={open}><p className="font-medium">{c.front}</p>{open && <p className="mt-2 text-muted">{c.back}</p>}{!open && <p className="mt-2 text-xs text-brand">Show answer</p>}</button>
    {open && <div className="mt-3 flex gap-2"><button className="btn-ghost flex-1 py-1.5" onClick={() => { onReview(c, false); setOpen(false); }}>Review again</button><button className="btn-primary flex-1 py-1.5" onClick={() => { onReview(c, true); setOpen(false); }}>I knew it</button></div>}</div>);
}

export default function Tutor() {
  const { topicId } = useParams();
  return topicId ? <Workspace key={topicId} topicId={topicId} /> : <Picker />;
}

function Workspace({ topicId }) {
  const { user, savePrefs } = useAuth(); const go = useNavigate();
  const voice = useTutorVoice(user.prefs);
  const [topic, setTopic] = useState(null); const [msgs, setMsgs] = useState(null); const [cards, setCards] = useState([]);
  const [input, setInput] = useState(''); const [err, setErr] = useState(''); const [expr, setExpr] = useState('smile');
  const [captions, setCaptions] = useState(true); const [settings, setSettings] = useState(false); const [busy, setBusy] = useState(false);
  const end = useRef();

  useEffect(() => {
    Promise.all([api.get(`/tutor/${topicId}/history`), api.get(`/tutor/${topicId}/flashcards`)])
      .then(([h, f]) => { setTopic(h.data.topic); setMsgs(h.data.messages); setCards(f.data.flashcards); }).catch((e) => setErr(errMsg(e)));
  }, [topicId]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy]);
  useEffect(() => { // time spent studying, counted only while this tab is visible
    const id = setInterval(() => { if (document.visibilityState === 'visible') api.post(`/tutor/${topicId}/ping`, { seconds: 60 }).catch(() => {}); }, 60000);
    return () => clearInterval(id);
  }, [topicId]);

  const send = async (action, text) => {
    if (busy) return; setErr(''); voice.stop();
    if (text) setMsgs((m) => [...m, { role: 'user', content: text }]);
    else if (action && action !== 'start') setMsgs((m) => [...m, { role: 'user', content: ACTIONS.find((a) => a[0] === action)?.[1] || action, action }]);
    setBusy(true); voice.setState('thinking');
    try {
      const { data } = await api.post(`/tutor/${topicId}/message`, { action, message: text });
      setExpr(data.expression || 'smile'); setMsgs((m) => [...m, { role: 'assistant', content: data.reply }]);
      if (data.flashcards) setCards((c) => [...data.flashcards, ...c]);
      voice.speak(data.reply);
    } catch (e) { setErr(errMsg(e)); voice.setState('idle'); } finally { setBusy(false); }
  };
  const submit = (e) => { e.preventDefault(); const t = input.trim(); if (!t) return; setInput(''); send(undefined, t); };
  const mic = () => (voice.state === 'listening' ? voice.stopListening() : voice.listen((t) => send(undefined, t)));
  const review = async (c, knew) => { const { data } = await api.post(`/tutor/flashcards/${c._id}/review`, { knew }); setCards((cs) => cs.map((x) => (x._id === c._id ? data.flashcard : x))); };
  const mastery = async () => { try { const { data } = await api.post('/assessments', { kind: 'mastery', topicId, count: 6, types: ['mcq', 'truefalse', 'short'] }); go(`/app/tests/${data.assessment._id}`); } catch (e) { setErr(errMsg(e)); } };
  const clear = async () => { if (!confirm('Clear this conversation?')) return; await api.delete(`/tutor/${topicId}/history`); setMsgs([]); voice.stop(); voice.setCaption(''); };

  if (err && !topic) return <ErrorNote>{err}</ErrorNote>;
  if (!topic || !msgs) return <Loading />;
  const p = user.prefs; const speaking = voice.state === 'speaking' || voice.state === 'paused';
  const shownVoices = voice.voices.filter((v) => v.lang.startsWith(p.lang.slice(0, 2)));
  const femaleNote = voice.supportsTTS && shownVoices.length === 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="lg:sticky lg:top-10 lg:self-start">
        <Avatar state={voice.state} lip={voice.lip} expression={expr} className="aspect-[4/5] w-full" />
        <div className="mt-3 flex flex-wrap gap-2" role="toolbar" aria-label="Voice controls">
          <button className="btn-ghost px-3" aria-label="Replay" onClick={voice.replay} disabled={!voice.caption}><RotateCcw className="h-4 w-4" /></button>
          {voice.state === 'paused' ? <button className="btn-ghost px-3" aria-label="Resume" onClick={voice.resume}><Play className="h-4 w-4" /></button> : <button className="btn-ghost px-3" aria-label="Pause" onClick={voice.pause} disabled={voice.state !== 'speaking'}><Pause className="h-4 w-4" /></button>}
          <button className="btn-ghost px-3" aria-label="Stop" onClick={voice.stop} disabled={!speaking}><Square className="h-4 w-4" /></button>
          <button className="btn-ghost px-3" aria-label={p.voiceOn ? 'Turn voice off' : 'Turn voice on'} onClick={() => { voice.stop(); savePrefs({ voiceOn: !p.voiceOn }); }}>{p.voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
          <button className={`btn-ghost px-3 ${captions ? 'border-brand text-brand' : ''}`} aria-label="Toggle captions" aria-pressed={captions} onClick={() => setCaptions(!captions)}><Captions className="h-4 w-4" /></button>
          <button className="btn-ghost px-3" aria-label="Voice settings" aria-expanded={settings} onClick={() => setSettings(!settings)}><Settings2 className="h-4 w-4" /></button>
        </div>
        {settings && (
          <div className="card mt-3 space-y-3 p-4 text-sm">
            <label className="block">Language<select className="input mt-1" value={p.lang} onChange={(e) => savePrefs({ lang: e.target.value, voiceURI: '' })}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="block">Voice<select className="input mt-1" value={p.voiceURI || ''} onChange={(e) => savePrefs({ voiceURI: e.target.value })}><option value="">Automatic</option>{shownVoices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select></label>
            <fieldset>
              <legend className="mb-1">Speech speed</legend>
              <div className="flex gap-2">
                {[1, 1.5, 2].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    className={`btn-ghost flex-1 px-2 py-1.5 ${p.rate === rate ? 'border-brand text-brand' : ''}`}
                    aria-pressed={p.rate === rate}
                    onClick={() => savePrefs({ rate })}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </fieldset>
            {!voice.supportsTTS && <p className="text-muted">This browser cannot speak aloud. Captions and text still work.</p>}
            {femaleNote && <p className="text-muted">No female voice for this language is installed. Lizzy will use the default voice at a higher pitch. Install a voice in your system settings for a better sound.</p>}
          </div>)}
        {captions && (voice.caption || voice.interim) && <p className="card mt-3 p-3 text-sm leading-relaxed" aria-live="polite">{voice.interim ? <span className="text-muted">{voice.interim}</span> : voice.caption}</p>}
      </div>

      <div className="flex min-h-[70vh] flex-col">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><Link to="/app/tutor" className="text-sm text-muted hover:text-brand">All topics</Link><h1 className="font-display text-2xl font-bold tracking-tight">{topic.name}</h1><div className="mt-1 flex items-center gap-2"><StatusPill status={topic.status} /><span className="text-sm text-muted">Mastery {topic.mastery}%</span></div></div>
          <div className="flex gap-2"><button className="btn-ghost" onClick={mastery}><ClipboardCheck className="h-4 w-4" />Mastery check</button><button className="btn-ghost px-3" aria-label="Clear conversation" onClick={clear}><Trash2 className="h-4 w-4" /></button></div>
        </div>
        <div className="card flex-1 space-y-4 overflow-y-auto p-4 md:p-5" style={{ maxHeight: '55vh' }}>
          {msgs.length === 0 && <div className="py-10 text-center"><p className="text-muted">Lizzy will start by checking what you already know about {topic.name}.</p><button className="btn-primary mt-4" disabled={busy} onClick={() => send('start')}>Start lesson</button></div>}
          {msgs.map((m, i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}><div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${m.role === 'user' ? 'bg-brand text-white dark:text-navy' : 'bg-line/50'}`}>{m.content}</div></div>)}
          {busy && <div className="flex items-center gap-2 text-sm text-muted"><Spinner />Lizzy is thinking</div>}
          <div ref={end} />
        </div>
        <div className="mt-3"><ErrorNote>{err || voice.error}</ErrorNote></div>
        <div className="mt-3 flex flex-wrap gap-2">{ACTIONS.map(([k, l]) => <button key={k} className="chip disabled:opacity-50" disabled={busy || (msgs.length === 0 && k !== 'flashcards')} onClick={() => send(k)}>{l}</button>)}</div>
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <button type="button" onClick={mic} disabled={!voice.supportsSTT} title={voice.supportsSTT ? '' : 'Voice input needs Chrome or Edge'} aria-label={voice.state === 'listening' ? 'Stop listening' : 'Answer with your voice'} className={`btn-ghost px-3 ${voice.state === 'listening' ? 'border-accent text-accent ring-live' : ''}`}><Mic className="h-5 w-5" /></button>
          <input className="input" placeholder={voice.state === 'listening' ? 'Listening...' : 'Type your answer or question'} value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} />
          <button className="btn-primary px-4" disabled={busy || !input.trim()} aria-label="Send"><Send className="h-4 w-4" /></button>
        </form>
        {cards.length > 0 && <div className="mt-8"><h2 className="mb-3 font-display text-lg font-semibold">Flashcards</h2><div className="grid gap-3 sm:grid-cols-2">{cards.slice(0, 12).map((c) => <Flip key={c._id} c={c} onReview={review} />)}</div></div>}
      </div>
    </div>
  );
}
