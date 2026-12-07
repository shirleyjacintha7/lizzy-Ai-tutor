import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Plus, Clock, Star, Gauge } from 'lucide-react';
import api, { errMsg } from '../api';
import { Loading, ErrorNote, Empty, PageHeader, Bar, StatusPill, fmtDate } from '../components/ui';

const dot = { not_started: 'border-line bg-surface text-muted', learning: 'border-amber-400 bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200', practicing: 'border-brand bg-brand/15 text-brand', mastered: 'border-accent bg-accent text-white' };

export default function Roadmap() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [sel, setSel] = useState(null); const [adding, setAdding] = useState(false); const [name, setName] = useState('');
  const load = () => api.get('/roadmap').then((r) => setData(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const add = async (e) => { e.preventDefault(); if (!name.trim()) return; try { await api.post('/topics', { name }); setName(''); setAdding(false); load(); } catch (x) { setErr(errMsg(x)); } };
  if (err && !data) return <ErrorNote>{err}</ErrorNote>;
  if (!data) return <Loading />;
  if (!data.chapters.length) return <Empty title="No roadmap yet" hint="Add your materials, then Lizzy will turn them into stages and topics." action={<Link to="/app/materials" className="btn-primary">Add materials</Link>} />;
  const all = data.chapters.flatMap((c) => c.topics); const topic = all.find((t) => t._id === sel);
  return (
    <div>
      <PageHeader title="Your roadmap" sub={`${all.filter((t) => t.status === 'mastered').length} of ${all.length} topics mastered`}>
        <button className="btn-ghost" onClick={() => setAdding(!adding)}><Plus className="h-4 w-4" />Add topic</button>
      </PageHeader>
      <ErrorNote>{err}</ErrorNote>
      {adding && <form onSubmit={add} className="card mb-4 flex gap-2 p-3"><input className="input" autoFocus placeholder="Topic name" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn-primary">Add</button></form>}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="relative space-y-8 pl-6 before:absolute before:bottom-2 before:left-[9px] before:top-2 before:w-px before:bg-line">
          {data.chapters.map((c, ci) => (
            <section key={c.name} className="relative">
              <span className={`absolute -left-6 top-0.5 grid h-[19px] w-[19px] place-items-center rounded-full border-2 ${c.complete ? 'border-accent bg-accent text-white' : 'border-brand bg-bg'}`}>{c.complete && <Flag className="h-2.5 w-2.5" />}</span>
              <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-display text-lg font-semibold">Stage {ci + 1}: {c.name}</h2><span className="w-28 shrink-0"><Bar value={c.progress} /></span></div>
              <div className="flex flex-wrap gap-2">
                {c.topics.map((t) => <button key={t._id} onClick={() => setSel(t._id)} className={`rounded-xl border-2 px-3 py-2 text-left text-sm font-medium transition-shadow hover:shadow-soft ${dot[t.status]} ${sel === t._id ? 'ring-2 ring-brand ring-offset-2 ring-offset-bg' : ''}`} title={!t.ready && t.status === 'not_started' ? 'Some prerequisites are not mastered yet' : ''}>{t.name}{!t.ready && t.status === 'not_started' && <span className="ml-1.5 text-xs opacity-60">needs prerequisites</span>}</button>)}
              </div>
            </section>
          ))}
        </div>
        <aside className="lg:sticky lg:top-10 lg:self-start">
          {!topic ? <div className="card p-5 text-sm text-muted">Select a topic to see its details.</div> : (
            <div className="card space-y-4 p-5">
              <div><StatusPill status={topic.status} /><h3 className="mt-2 font-display text-xl font-semibold">{topic.name}</h3><p className="mt-1 text-sm text-muted">{topic.description}</p></div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-lg bg-line/50 p-2"><Gauge className="mx-auto mb-1 h-4 w-4" />Difficulty {topic.difficulty}/5</div><div className="rounded-lg bg-line/50 p-2"><Star className="mx-auto mb-1 h-4 w-4" />Importance {topic.importance}/5</div><div className="rounded-lg bg-line/50 p-2"><Clock className="mx-auto mb-1 h-4 w-4" />{topic.estMinutes} min</div></div>
              <div><div className="mb-1 flex justify-between text-sm"><span>Mastery</span><span className="font-semibold">{topic.mastery}%</span></div><Bar value={topic.mastery} /></div>
              {topic.objectives?.length > 0 && <div><p className="mb-1 text-sm font-semibold">You will be able to</p><ul className="list-disc space-y-1 pl-5 text-sm text-muted">{topic.objectives.map((o) => <li key={o}>{o}</li>)}</ul></div>}
              {topic.prerequisites?.length > 0 && <p className="text-sm"><b>Prerequisites:</b> <span className="text-muted">{topic.prerequisites.join(', ')}</span></p>}
              {topic.nextRevision && <p className="text-sm"><b>Next revision:</b> <span className="text-muted">{fmtDate(topic.nextRevision)}</span></p>}
              {topic.results?.length > 0 && <p className="text-sm"><b>Last test:</b> <span className="text-muted">{topic.results[topic.results.length - 1].score}%</span></p>}
              <div className="flex gap-2"><Link className="btn-primary flex-1" to={`/app/tutor/${topic._id}`}>Learn</Link><Link className="btn-ghost flex-1" to="/app/tests" state={{ topicId: topic._id }}>Test</Link></div>
            </div>)}
        </aside>
      </div>
    </div>
  );
}
