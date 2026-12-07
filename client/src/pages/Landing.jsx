import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Mic, Volume2, Square, FileText, Map, ClipboardCheck, CalendarClock, BookMarked, Sparkles as Spark, ArrowRight, Check } from 'lucide-react';
import Avatar from '../components/Avatar';
import Aurora from '../components/Aurora';
import Sparkles from '../components/Sparkles';
import { Logo } from '../components/Layout';
import { useTutorVoice } from '../avatar/useTutorVoice';
import { createLip, lipStart, lipStop } from '../avatar/lipSync';

const LINES = [
  ['smile', 'You got the loop right. Before we go on, can you tell me in your own words why the base case matters?'],
  ['curious', 'Interesting. You changed the condition to less than or equal. What do you think happens on the last call?'],
  ['encourage', 'That is the third time pointers tripped you up, so let us try a different picture: a street of numbered houses.'],
];
const HELLO = 'Hi, I am Lizzy. Tell me what you want to learn, and I will build the plan, teach it out loud, and keep track of every step you take.';
const LOOP = ['Check what you already know', 'Explain it simply', 'Break it into small steps', 'Give a real-world analogy', 'Show an example', 'Ask you a practice question', 'Ask you to explain it back', 'Spot the misconception', 'Re-explain a different way', 'Run a mastery check'];
const FEATURES = [
  [Volume2, 'She talks. You answer.', 'A real spoken voice with her mouth moving to the exact words. Answer with your microphone or your keyboard, in English or Tamil.'],
  [FileText, 'Your notes become the course', 'Upload PDFs and DOCX files, paste a syllabus, or share a Google Docs link. Lizzy reads them and builds from them.'],
  [Map, 'A roadmap with stages', 'Chapters, prerequisites, difficulty and time for every topic, unlocking as you master the ones before.'],
  [ClipboardCheck, 'Tests that find the gap', 'Quizzes, mastery checks and timed mock exams. Every wrong answer is traced to the concept behind it.'],
  [CalendarClock, 'A plan that bends, not breaks', 'Miss a day and the work moves forward inside your daily time, with spaced revision slotted in.'],
  [BookMarked, 'A record that stays with you', 'Study time, streaks, scores, mistakes and every topic, kept in one place and downloadable any time.'],
];
const WEEK = [['Mon', 'Learn', 'done'], ['Tue', 'Practice', 'done'], ['Wed', 'Learn', 'missed'], ['Thu', 'Practice', 'moved'], ['Fri', 'Revise', ''], ['Sat', 'Check', '']];
const sample = (i) => { const x = Math.sin(i * 91.7) * 10000; const r = x - Math.floor(x); return r < 0.3 ? 0 : r < 0.5 ? 15 : r < 0.72 ? 35 : r < 0.9 ? 60 : 100; };
const shade = (m) => (m === 0 ? 'bg-line/60' : m < 20 ? 'bg-violet-300 dark:bg-violet-800' : m < 45 ? 'bg-violet-400 dark:bg-violet-600' : m < 90 ? 'bg-fuchsia-500' : 'bg-pink-500');
const reveal = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 0.6 } };

// Hero: Lizzy types a lesson (silent demo), or really speaks when you press the button.
function LiveLizzy() {
  const voice = useTutorVoice({ voiceOn: true, lang: 'en-IN', rate: 1 });
  const demoLip = useRef(createLip()).current;
  const [n, setN] = useState(0); const [shown, setShown] = useState(0);
  const [expr, text] = LINES[n];
  const talking = voice.state === 'speaking' || voice.state === 'paused';
  useEffect(() => { lipStart(demoLip, text, 1); demoLip.msPerChar = 30; return () => lipStop(demoLip); }, [n, text, demoLip]);
  useEffect(() => {
    if (talking) return;
    if (shown < text.length) { const t = setTimeout(() => setShown(shown + 1), 30); return () => clearTimeout(t); }
    lipStop(demoLip);
    const t = setTimeout(() => { setN((n + 1) % LINES.length); setShown(0); }, 2600); return () => clearTimeout(t);
  }, [shown, n, text, talking, demoLip]);
  const demoTalking = !talking && shown < text.length;
  const hear = () => { if (talking) { voice.stop(); return; } voice.speak(HELLO); };
  return (
    <div className="relative">
      <div className="floaty"><Avatar state={talking ? voice.state : demoTalking ? 'speaking' : 'listening'} lip={talking ? voice.lip : demoLip} expression={talking ? 'smile' : expr} className="aspect-[5/5] w-full" /></div>
      <div className="card -mt-10 ml-auto mr-2 max-w-[92%] p-4 shadow-glow sm:-mt-14">
        <p className="min-h-[72px] text-[15px] leading-relaxed">{talking ? voice.caption : text.slice(0, shown)}<span className="opacity-40">{demoTalking ? '|' : ''}</span></p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
          <span>Recursion · mastery 64%</span>
          <button onClick={hear} className="btn-primary px-3 py-1.5 text-xs">{talking ? <><Square className="h-3.5 w-3.5" />Stop</> : <><Volume2 className="h-3.5 w-3.5" />Hear Lizzy</>}</button>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const heroRef = useRef(); const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const heat = useMemo(() => Array.from({ length: 20 }, (_, w) => Array.from({ length: 7 }, (_, d) => sample(w * 7 + d))), []);
  return (
    <div className="relative overflow-x-clip">
      <Aurora /><Sparkles count={50} trail className="fixed inset-0 -z-[5] h-full w-full" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2"><Link className="btn text-ink hover:bg-line/60" to="/login">Sign in</Link><Link className="btn-primary" to="/signup">Start learning</Link></nav>
      </header>

      <section ref={heroRef} className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-24 pt-8 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
        <motion.div style={{ y }} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"><Spark className="h-3.5 w-3.5" />Your personal AI tutor</span>
          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">Meet Lizzy. She finds <span className="gradient-text">exactly where you got stuck.</span></h1>
          <p className="mt-6 max-w-xl text-lg text-muted">Lizzy learns your goal, builds your syllabus from your own notes, teaches every topic out loud, tests you, and rewrites your plan when life gets in the way. Every step goes into your student record.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/signup" className="btn-primary px-6 py-3 text-base">Meet Lizzy<ArrowRight className="h-4 w-4" /></Link><Link to="/login" className="btn-ghost px-6 py-3 text-base">I have an account</Link></div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Mic className="h-4 w-4 text-accent" />Speaks and listens in English and Tamil. Works with PDFs, pasted syllabi and Google Docs links.</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }}><LiveLizzy /></motion.div>
      </section>

      <div className="overflow-hidden border-y border-line bg-surface/50 py-3 backdrop-blur" aria-hidden>
        <div className="marquee gap-10 whitespace-nowrap text-sm font-medium text-muted">{[0, 1].map((k) => <div key={k} className="flex shrink-0 gap-10 pr-10">{['Voice lessons', 'Syllabus from your notes', 'Adaptive tests', 'Spaced revision', 'Mock exams', 'Mistake tracking', 'Study streaks', 'English and Tamil', 'Student record'].map((t) => <span key={t} className="flex items-center gap-10">{t}<span className="text-magic">✦</span></span>)}</div>)}</div>
      </div>

      <section className="mx-auto max-w-6xl px-5 py-24">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center"><h2 className="font-display text-3xl font-bold tracking-tight md:text-5xl">A tutor, a planner and a <span className="gradient-text">memory</span> in one.</h2><p className="mt-4 text-muted">Everything you need to go from "where do I start" to "I know this".</p></motion.div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, t, d], i) => (
            <motion.div key={t} {...reveal} transition={{ duration: 0.5, delay: (i % 3) * 0.08 }} className="card lift p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-glow"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-display text-lg font-semibold">{t}</h3><p className="mt-1.5 text-sm text-muted">{d}</p>
            </motion.div>))}
        </div>
      </section>

      <section className="border-y border-line bg-surface/40 backdrop-blur">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 py-24 lg:grid-cols-2 lg:items-center">
          <motion.div {...reveal}><h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">She asks before she <span className="gradient-text">teaches.</span></h2><p className="mt-4 max-w-md text-muted">Onboarding is a short, spoken quiz about your goal, level, deadline and the topics that scare you. Everything after that is built from your answers, not from a generic course.</p></motion.div>
          <motion.div {...reveal} className="card p-6"><p className="font-display text-lg font-semibold">How would you describe your level today?</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{['Complete beginner', 'Know the basics', 'Intermediate', 'Advanced'].map((o, i) => <div key={o} className={`rounded-xl border px-4 py-3 text-sm font-medium ${i === 1 ? 'border-brand bg-brand/10 text-brand' : 'border-line'}`}>{o}</div>)}</div></motion.div>
        </div>
        <div className="mx-auto grid max-w-6xl gap-14 px-5 pb-24 lg:grid-cols-2 lg:items-center">
          <motion.div {...reveal} className="card order-2 p-6 lg:order-1"><ol className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{LOOP.map((s, i) => <motion.li key={s} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="flex gap-3"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-[11px] font-bold text-white">{i + 1}</span>{s}</motion.li>)}</ol></motion.div>
          <motion.div {...reveal} className="order-1 lg:order-2"><h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Every topic follows the same <span className="gradient-text">ten steps.</span></h2><p className="mt-4 max-w-md text-muted">She will not hand you the answer to a practice question. She waits, reads your reasoning, and changes her explanation when the first one did not land.</p></motion.div>
        </div>
        <div className="mx-auto grid max-w-6xl gap-14 px-5 pb-24 lg:grid-cols-2 lg:items-center">
          <motion.div {...reveal}><h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Miss a day. The plan <span className="gradient-text">adjusts.</span></h2><p className="mt-4 max-w-md text-muted">Skipped sessions are moved forward within your daily limit, so you never come back to a pile of overdue work.</p></motion.div>
          <motion.div {...reveal} className="card p-6"><div className="grid grid-cols-6 gap-2 text-center text-xs">{WEEK.map(([d, t, s]) => <div key={d}><p className="mb-2 font-semibold text-muted">{d}</p><div className={`rounded-xl border px-1 py-3 font-medium ${s === 'done' ? 'border-accent/40 bg-accent/10 text-accent' : s === 'missed' ? 'border-red-300/60 bg-red-50 text-red-700 line-through dark:bg-red-950/30 dark:text-red-300' : s === 'moved' ? 'border-brand bg-brand/10 text-brand' : 'border-line'}`}>{s === 'done' ? <Check className="mx-auto mb-0.5 h-3.5 w-3.5" /> : null}{t}</div></div>)}</div><p className="mt-4 text-xs text-muted">Wednesday was missed, so Thursday picked up the work.</p></motion.div>
        </div>
        <div className="mx-auto grid max-w-6xl gap-14 px-5 pb-24 lg:grid-cols-2 lg:items-center">
          <motion.div {...reveal} className="card order-2 p-6 lg:order-1"><div className="flex gap-1 overflow-x-auto">{heat.map((w, i) => <div key={i} className="flex flex-col gap-1">{w.map((m, j) => <div key={j} className={`h-3.5 w-3.5 rounded-[4px] ${shade(m)}`} />)}</div>)}</div><div className="mt-4 grid grid-cols-3 gap-3 text-center">{[['42h', 'studied'], ['12 days', 'best streak'], ['78%', 'avg score']].map(([v, k]) => <div key={k} className="rounded-xl bg-line/50 p-3"><p className="font-display text-xl font-bold">{v}</p><p className="text-xs text-muted">{k}</p></div>)}</div><p className="mt-3 text-xs text-muted">Example record</p></motion.div>
          <motion.div {...reveal} className="order-1 lg:order-2"><h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Your whole journey, <span className="gradient-text">kept safe.</span></h2><p className="mt-4 max-w-md text-muted">Every minute, score, mistake and mastered topic goes into your student record. It survives a new roadmap and a new goal, and you can download it whenever you like.</p></motion.div>
        </div>
      </section>

      <section className="relative mx-auto max-w-3xl px-5 py-28 text-center">
        <motion.div {...reveal}>
          <img src="/avatar/lizzy.png" alt="" className="floaty mx-auto mb-6 h-32 w-32 rounded-full bg-gradient-to-b from-violet-300 to-pink-200 object-cover object-top shadow-glow" />
          <h2 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Tell Lizzy what you are <span className="gradient-text">working toward.</span></h2>
          <Link to="/signup" className="btn-primary mt-8 px-8 py-3 text-base">Create your free account<ArrowRight className="h-4 w-4" /></Link>
        </motion.div>
      </section>
      <footer className="border-t border-line py-8 text-center text-sm text-muted">Lizzy, your personal AI tutor</footer>
    </div>
  );
}
