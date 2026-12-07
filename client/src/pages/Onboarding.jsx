import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, ArrowLeft, ArrowRight } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import Avatar from '../components/Avatar';
import { ErrorNote, Spinner } from '../components/ui';
import { useTutorVoice } from '../avatar/useTutorVoice';

const GOALS = ['Clear a competitive exam', 'Pass a university exam', 'Learn a subject from scratch', 'Gain practical knowledge', 'Build a project', 'Learn programming', 'Prepare for interviews', 'Get a certification'];
const LEVELS = ['Complete beginner', 'Know the basics', 'Intermediate', 'Advanced'];
const TARGETS = ['Understand the fundamentals', 'Confident and job-ready', 'Exam-ready', 'Expert level'];
const PREFS = ['Short explanations', 'Detailed explanations', 'Real-world analogies', 'Lots of practice questions', 'Examples first', 'Visual thinking', 'Step-by-step'];
const STEPS = [
  { key: 'type', say: (n) => `What are you here to achieve, ${n}?`, kind: 'single', options: GOALS },
  { key: 'subject', say: () => 'What subject or skill do you want to learn?', kind: 'text', ph: 'For example: Java, Data Structures, GATE Computer Science' },
  { key: 'examName', say: () => 'Is there a specific exam, interview or project name? You can skip this.', kind: 'text', ph: 'Optional', optional: true },
  { key: 'currentLevel', say: () => 'How would you describe your level today?', kind: 'single', options: LEVELS },
  { key: 'targetLevel', say: () => 'Where do you want to get to?', kind: 'single', options: TARGETS },
  { key: 'targetDate', say: () => 'By when do you want to reach that?', kind: 'date', optional: true },
  { key: 'dailyMinutes', say: () => 'How much time can you study on a normal day?', kind: 'single', options: [['30 minutes', 30], ['1 hour', 60], ['90 minutes', 90], ['2 hours', 120], ['3 hours', 180]] },
  { key: 'preferences', say: () => 'How do you like to learn? Pick as many as you like.', kind: 'multi', options: PREFS, optional: true },
  { key: 'difficultTopics', say: () => 'Which topics have felt difficult before?', kind: 'text', ph: 'Optional', optional: true },
  { key: 'experience', say: () => 'Tell me about any experience you already have.', kind: 'text', ph: 'Optional', optional: true },
  { key: 'language', say: () => 'Which language should I teach in?', kind: 'single', options: ['English', 'Tamil', 'Tanglish'] },
];

export default function Onboarding() {
  const { user, setUser, savePrefs } = useAuth(); const go = useNavigate();
  const voice = useTutorVoice(user.prefs);
  const [started, setStarted] = useState(false); const [i, setI] = useState(0);
  const [a, setA] = useState({ preferences: [], dailyMinutes: 60, language: 'English' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const step = STEPS[i]; const first = user.name.split(' ')[0];

  useEffect(() => { if (started) voice.speak(step.say(first)); }, [i, started]); // eslint-disable-line
  const set = (v) => setA((s) => ({ ...s, [step.key]: v }));
  const val = a[step.key];
  const ok = step.optional || (step.kind === 'multi' ? true : !!val);
  const next = async () => {
    setErr('');
    if (i < STEPS.length - 1) { setI(i + 1); return; }
    setBusy(true); voice.stop();
    try {
      const payload = { ...a, targetDate: a.targetDate || undefined };
      await api.post('/goal', payload); setUser({ ...user, onboarded: true }); go('/app/materials');
    } catch (x) { setErr(errMsg(x)); setBusy(false); }
  };
  const toggleVoice = () => { voice.stop(); savePrefs({ voiceOn: !user.prefs.voiceOn }); };

  if (!started) return (
    <div className="mx-auto grid max-w-3xl items-center gap-8 py-6 md:grid-cols-2">
      <Avatar state={voice.state} lip={voice.lip} className="aspect-[4/5] w-full" />
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Hi {first}, I am Lizzy.</h1>
        <p className="mt-3 text-muted">I will ask you eleven short questions, one at a time, so I can build a plan around you. I will read each question aloud. You can turn my voice off at any time.</p>
        <button className="btn-primary mt-6" onClick={() => { setStarted(true); }}>Start</button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[280px_1fr]">
      <div className="md:sticky md:top-10 md:self-start">
        <Avatar state={voice.state} lip={voice.lip} expression="smile" className="aspect-[4/5] w-full max-w-[280px]" />
        <div className="mt-3 flex gap-2">
          <button className="btn-ghost flex-1" onClick={toggleVoice}>{user.prefs.voiceOn ? <><Volume2 className="h-4 w-4" />Voice on</> : <><VolumeX className="h-4 w-4" />Voice off</>}</button>
          <button className="btn-ghost" onClick={() => voice.replay()} disabled={!user.prefs.voiceOn}>Replay</button>
        </div>
      </div>
      <div className="card p-6 md:p-8">
        <div className="mb-6 flex items-center gap-3 text-sm text-muted"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>{i + 1} of {STEPS.length}</div>
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }}>
            <h2 className="font-display text-2xl font-semibold">{step.say(first)}</h2>
            <div className="mt-6">
              {step.kind === 'single' && <div className="grid gap-2 sm:grid-cols-2">{step.options.map((o) => { const [label, v] = Array.isArray(o) ? o : [o, o]; const on = val === v; return <button key={label} onClick={() => set(v)} className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${on ? 'border-brand bg-brand/10 text-brand' : 'border-line hover:border-brand/50'}`} aria-pressed={on}>{label}</button>; })}</div>}
              {step.kind === 'multi' && <div className="flex flex-wrap gap-2">{step.options.map((o) => { const on = val.includes(o); return <button key={o} className={`chip ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => set(on ? val.filter((x) => x !== o) : [...val, o])}>{o}</button>; })}</div>}
              {step.kind === 'text' && <textarea className="input min-h-[96px]" placeholder={step.ph} value={val || ''} onChange={(e) => set(e.target.value)} maxLength={600} autoFocus />}
              {step.kind === 'date' && <div><input type="date" className="input max-w-xs" min={new Date().toISOString().slice(0, 10)} value={val || ''} onChange={(e) => set(e.target.value)} /><p className="mt-2 text-sm text-muted">No fixed date? Skip this and I will plan on a steady pace.</p></div>}
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-6"><ErrorNote>{err}</ErrorNote></div>
        <div className="mt-8 flex justify-between">
          <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft className="h-4 w-4" />Back</button>
          <button className="btn-primary" disabled={!ok || busy} onClick={next}>{busy ? <Spinner className="text-white" /> : i === STEPS.length - 1 ? 'Finish' : step.optional && !val?.length ? 'Skip' : 'Next'}{!busy && <ArrowRight className="h-4 w-4" />}</button>
        </div>
      </div>
    </div>
  );
}
