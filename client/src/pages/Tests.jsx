import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Timer, Check, X } from 'lucide-react';
import api, { errMsg } from '../api';
import { Loading, ErrorNote, Spinner, Empty, PageHeader, fmtDate } from '../components/ui';

const TYPES = [['mcq', 'Multiple choice'], ['truefalse', 'True or false'], ['short', 'Short answer'], ['problem', 'Problem solving'], ['coding', 'Coding']];

export function Tests() {
  const go = useNavigate(); const loc = useLocation();
  const [list, setList] = useState(null); const [topics, setTopics] = useState([]); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ kind: 'quiz', topicId: loc.state?.topicId || '', count: 6, types: ['mcq', 'truefalse', 'short'], timed: false, minutes: 15 });
  useEffect(() => { Promise.all([api.get('/assessments'), api.get('/roadmap')]).then(([a, r]) => { setList(a.data.assessments); setTopics(r.data.chapters.flatMap((c) => c.topics)); }).catch((e) => setErr(errMsg(e))); }, []);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const create = async (e) => {
    e.preventDefault(); setErr('');
    if (f.kind !== 'mock' && !f.topicId) return setErr('Choose a topic.');
    if (!f.types.length) return setErr('Pick at least one question type.');
    setBusy(true);
    try { const { data } = await api.post('/assessments', f); go(`/app/tests/${data.assessment._id}`); } catch (x) { setErr(errMsg(x)); setBusy(false); }
  };
  if (!list) return err ? <ErrorNote>{err}</ErrorNote> : <Loading />;
  return (
    <div>
      <PageHeader title="Tests" sub="Quizzes, mastery checks and full mock exams built from your syllabus." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <form onSubmit={create} className="card space-y-4 p-5">
          <ErrorNote>{err}</ErrorNote>
          <div className="flex gap-2">{[['quiz', 'Topic quiz'], ['mastery', 'Mastery check'], ['mock', 'Mock exam']].map(([k, l]) => <button type="button" key={k} className={`chip ${f.kind === k ? 'chip-on' : ''}`} aria-pressed={f.kind === k} onClick={() => set('kind', k)}>{l}</button>)}</div>
          {f.kind !== 'mock' ? <label className="block text-sm font-medium">Topic<select className="input mt-1.5" value={f.topicId} onChange={(e) => set('topicId', e.target.value)}><option value="">Choose a topic</option>{topics.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select></label> : <p className="text-sm text-muted">A mock exam covers your most important topics and is always timed.</p>}
          <div><p className="mb-2 text-sm font-medium">Question types</p><div className="flex flex-wrap gap-2">{TYPES.map(([k, l]) => { const on = f.types.includes(k); return <button type="button" key={k} className={`chip ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => set('types', on ? f.types.filter((x) => x !== k) : [...f.types, k])}>{l}</button>; })}</div></div>
          <div className="grid grid-cols-2 gap-3"><label className="block text-sm font-medium">Questions<input type="number" min="3" max={f.kind === 'mock' ? 30 : 15} className="input mt-1.5" value={f.count} onChange={(e) => set('count', e.target.value)} /></label>
            <label className="block text-sm font-medium">Time limit (min)<input type="number" min="1" max="180" disabled={!f.timed && f.kind !== 'mock'} className="input mt-1.5 disabled:opacity-50" value={f.minutes} onChange={(e) => set('minutes', e.target.value)} /></label></div>
          {f.kind !== 'mock' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.timed} onChange={(e) => set('timed', e.target.checked)} className="h-4 w-4 accent-[rgb(var(--brand))]" />Timed</label>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? <><Spinner className="text-white" />Writing your questions</> : 'Create test'}</button>
        </form>
        <div><h2 className="mb-3 font-display text-lg font-semibold">History</h2>
          {list.length === 0 ? <Empty title="No tests yet" hint="Your results and weak concepts will show up here." /> : <ul className="space-y-2">{list.map((a) => <li key={a._id}><Link to={`/app/tests/${a._id}`} className="card flex items-center justify-between gap-3 px-4 py-3 hover:border-brand/60"><div className="min-w-0"><p className="truncate text-sm font-medium">{a.title}</p><p className="text-xs text-muted">{fmtDate(a.createdAt)}{a.timed ? ' · timed' : ''}</p></div><span className={`text-sm font-semibold ${a.status === 'submitted' ? '' : 'text-brand'}`}>{a.status === 'submitted' ? `${a.score}%` : 'Resume'}</span></Link></li>)}</ul>}
        </div>
      </div>
    </div>
  );
}

export function TakeTest() {
  const { id } = useParams(); const [a, setA] = useState(null); const [err, setErr] = useState(''); const [ans, setAns] = useState([]); const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(null); const [conf, setConf] = useState(3); const started = useRef(Date.now()); const sent = useRef(false);
  useEffect(() => { api.get(`/assessments/${id}`).then(({ data }) => { setA(data.assessment); setAns(data.assessment.questions.map(() => '')); if (data.assessment.timeLimitSec) setLeft(data.assessment.timeLimitSec); }).catch((e) => setErr(errMsg(e))); }, [id]);
  const submit = async () => {
    if (sent.current) return; sent.current = true; setBusy(true); setErr('');
    try { const { data } = await api.post(`/assessments/${id}/submit`, { answers: ans, seconds: Math.round((Date.now() - started.current) / 1000), confidence: conf }); setA(data.assessment); window.scrollTo(0, 0); }
    catch (e) { setErr(errMsg(e)); sent.current = false; } finally { setBusy(false); }
  };
  useEffect(() => { if (left == null || a?.status === 'submitted') return; if (left <= 0) { submit(); return; } const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left, a?.status]); // eslint-disable-line
  if (err && !a) return <ErrorNote>{err}</ErrorNote>; if (!a) return <Loading />;
  const done = a.status === 'submitted'; const set = (i, v) => setAns((x) => x.map((y, j) => (j === i ? v : y)));
  const mm = left != null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={a.title} sub={done ? `Submitted ${fmtDate(a.submittedAt)}` : `${a.questions.length} questions`}>{!done && mm && <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${left < 60 ? 'border-red-400 text-red-600' : 'border-line'}`}><Timer className="h-4 w-4" />{mm}</span>}</PageHeader>
      {done && (
        <div className="card mb-6 p-6">
          <div className="flex flex-wrap items-center gap-6"><div><p className="font-display text-5xl font-bold">{a.score}%</p><p className="text-sm text-muted">{a.graded.filter((g) => g.correct).length} of {a.questions.length} correct</p></div>
            <div className="min-w-[200px] flex-1 text-sm">{a.analysis?.feedback && <p className="leading-relaxed">{a.analysis.feedback}</p>}</div></div>
          {a.analysis?.weakConcepts?.length > 0 && <div className="mt-4"><p className="text-sm font-semibold">Concepts to revisit</p><div className="mt-2 flex flex-wrap gap-2">{a.analysis.weakConcepts.map((c) => <span key={c} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">{c}</span>)}</div></div>}
          <div className="mt-4 flex gap-2">{a.topic && <Link className="btn-primary" to={`/app/tutor/${a.topic}`}>Review with Lizzy</Link>}<Link className="btn-ghost" to="/app/tests">All tests</Link></div>
        </div>)}
      <div className="space-y-4">
        {a.questions.map((q, i) => {
          const g = a.graded?.[i];
          return (
            <div key={i} className={`card p-5 ${done ? (g?.correct ? 'border-accent/50' : 'border-red-300/70') : ''}`}>
              <p className="mb-3 flex gap-2 font-medium"><span className="text-muted">{i + 1}.</span><span className="whitespace-pre-wrap">{q.prompt}</span></p>
              {(q.type === 'mcq' || q.type === 'truefalse') ? (
                <div className="space-y-2">{q.options.map((o) => { const on = ans[i] === o; return <label key={o} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${on ? 'border-brand bg-brand/10' : 'border-line'} ${done ? 'pointer-events-none' : 'hover:border-brand/50'}`}><input type="radio" name={`q${i}`} checked={on} disabled={done} onChange={() => set(i, o)} className="accent-[rgb(var(--brand))]" />{o}</label>; })}</div>
              ) : <textarea className={`input min-h-[90px] ${q.type === 'coding' ? 'font-mono text-[13px]' : ''}`} spellCheck={q.type !== 'coding'} disabled={done} value={ans[i] || ''} onChange={(e) => set(i, e.target.value)} placeholder={q.type === 'coding' ? 'Write your code here' : 'Write your answer'} />}
              {done && <div className="mt-3 border-t border-line pt-3 text-sm"><p className={`flex items-center gap-1.5 font-semibold ${g?.correct ? 'text-accent' : 'text-red-600 dark:text-red-400'}`}>{g?.correct ? <><Check className="h-4 w-4" />Correct</> : <><X className="h-4 w-4" />Not quite</>}</p>{!g?.correct && <p className="mt-1"><b>Answer:</b> <span className="whitespace-pre-wrap text-muted">{q.answer}</span></p>}{(g?.feedback || q.explanation) && <p className="mt-1 text-muted">{g?.feedback || q.explanation}</p>}</div>}
            </div>);
        })}
      </div>
      {!done && <div className="card mt-6 p-5"><label className="block text-sm font-medium">How confident do you feel? {conf}/5<input type="range" min="1" max="5" value={conf} onChange={(e) => setConf(Number(e.target.value))} className="mt-2 w-full accent-[rgb(var(--brand))]" /></label><div className="mt-4"><ErrorNote>{err}</ErrorNote></div>
        <button className="btn-primary mt-4" disabled={busy} onClick={() => { if (ans.some((x) => !x) && !confirm('Some questions are blank. Submit anyway?')) return; submit(); }}>{busy ? <><Spinner className="text-white" />Marking your answers</> : 'Submit test'}</button></div>}
    </div>
  );
}
