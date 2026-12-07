import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Target, Play, CalendarCheck, Check } from 'lucide-react';
import { BarChart, Bar as RBar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { Loading, ErrorNote, Empty, Ring, Bar, StatusPill, fmtDate } from '../components/ui';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default function Dashboard() {
  const { user } = useAuth(); const go = useNavigate();
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  const load = () => api.get('/dashboard').then((r) => setD(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const toggle = async (t) => { await api.patch(`/plan/tasks/${t._id}`, { done: !t.done }); load(); };
  if (err) return <ErrorNote>{err}</ErrorNote>;
  if (!d) return <Loading />;
  if (!d.goal) return <Empty title="Set your goal first" hint="Answer a few questions so Lizzy can plan for you." action={<Link className="btn-primary" to="/app/onboarding">Start</Link>} />;
  if (!d.total) return <Empty title={`${greet()}, ${user.name.split(' ')[0]}`} hint="Your goal is saved. Add your materials or subject, then generate your roadmap." action={<Link className="btn-primary" to="/app/materials">Add materials</Link>} />;
  const p = d.profile;
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <img src="/avatar/lizzy.png" alt="Lizzy" className="floaty h-24 w-24 shrink-0 rounded-3xl bg-gradient-to-b from-violet-200 to-pink-100 object-cover object-top dark:from-violet-900 dark:to-fuchsia-900" />
        <div className="min-w-[200px] flex-1"><p className="text-sm text-muted">{d.goal.title}{d.daysLeft != null && ` · ${d.daysLeft} days left`}</p><h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl"><span className="gradient-text">{greet()}, {user.name.split(' ')[0]}.</span></h1>
          <p className="mt-1 text-muted">{d.nextLesson ? <>Today is a good day to work on <b className="text-ink">{d.nextLesson.name}</b>.</> : 'You have mastered every topic. Run a mock exam to confirm.'}</p></div>
        {d.nextLesson && <Link to={`/app/tutor/${d.nextLesson._id}`} className="btn-primary"><Play className="h-4 w-4" />Continue learning</Link>}
      </div>
      {d.rescheduled && <div className="card border-brand/40 bg-brand/5 p-4 text-sm">You missed {d.rescheduled.missed} session{d.rescheduled.missed > 1 ? 's' : ''}, so I moved the work forward within your daily time.</div>}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-5 p-5"><Ring value={d.overall} label="overall" /><div><p className="text-sm text-muted">Topics mastered</p><p className="font-display text-3xl font-bold">{d.mastered}<span className="text-lg text-muted"> / {d.total}</span></p></div></div>
        <div className="card flex items-center gap-4 p-5"><Flame className="h-9 w-9 text-amber-500" /><div><p className="text-sm text-muted">Study streak</p><p className="font-display text-3xl font-bold">{p.streak} day{p.streak === 1 ? '' : 's'}</p></div></div>
        <div className="card flex items-center gap-4 p-5"><Target className="h-9 w-9 text-accent" /><div><p className="text-sm text-muted">Average test score</p><p className="font-display text-3xl font-bold">{p.accuracy == null ? 'No tests yet' : `${p.accuracy}%`}</p></div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <h2 className="font-display text-lg font-semibold">Today's plan</h2>
          {d.today.length === 0 ? <p className="mt-3 text-sm text-muted">{d.hasPlan ? 'Nothing scheduled today.' : 'No plan yet.'} <Link to="/app/planner" className="font-semibold text-brand">Open the planner</Link></p> : (
            <ul className="mt-3 divide-y divide-line">{d.today.map((t) => (
              <li key={t._id} className="flex items-center gap-3 py-3">
                <button onClick={() => toggle(t)} aria-label={t.done ? 'Mark as not done' : 'Mark as done'} className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${t.done ? 'border-accent bg-accent text-white' : 'border-line'}`}>{t.done && <Check className="h-4 w-4" />}</button>
                <div className="min-w-0 flex-1"><p className={`truncate text-sm font-medium ${t.done ? 'text-muted line-through' : ''}`}>{t.title}</p><p className="text-xs text-muted">{t.minutes} min</p></div>
                {t.topic && !t.done && <Link className="text-sm font-semibold text-brand" to={t.type === 'test' ? '/app/tests' : `/app/tutor/${t.topic._id}`}>{t.type === 'test' ? 'Test' : 'Open'}</Link>}
              </li>))}</ul>)}
        </div>
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">This week</h2>
          <div className="mt-3 h-44"><ResponsiveContainer><BarChart data={p.weekly}><CartesianGrid vertical={false} stroke="rgb(var(--line))" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'rgb(var(--muted))' }} /><YAxis width={28} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'rgb(var(--muted))' }} /><Tooltip formatter={(v) => [`${Math.round(v)} min`, 'Studied']} contentStyle={{ borderRadius: 12, border: '1px solid rgb(var(--line))', background: 'rgb(var(--surface))' }} /><RBar dataKey="minutes" fill="rgb(var(--brand))" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
          <p className="text-xs text-muted">{Math.round(p.totalMinutes7)} minutes in the last 7 days</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5"><h2 className="font-display text-lg font-semibold">Topic mastery</h2>{d.mastery.length ? <ul className="mt-3 space-y-3">{d.mastery.map((m) => <li key={m.name}><div className="mb-1 flex justify-between text-sm"><span className="truncate pr-2">{m.name}</span><span className="text-muted">{m.mastery}%</span></div><Bar value={m.mastery} /></li>)}</ul> : <p className="mt-3 text-sm text-muted">Take a topic quiz and your mastery shows up here.</p>}</div>
        <div className="card p-5"><h2 className="font-display text-lg font-semibold">Needs attention</h2>
          {p.weakTopics.length ? <ul className="mt-3 space-y-2 text-sm">{p.weakTopics.map((t) => <li key={t._id} className="flex justify-between"><Link className="hover:text-brand" to={`/app/tutor/${t._id}`}>{t.name}</Link><span className="text-muted">{t.mastery}%</span></li>)}</ul> : <p className="mt-3 text-sm text-muted">No weak topics yet.</p>}
          <h3 className="mt-5 flex items-center gap-2 text-sm font-semibold"><CalendarCheck className="h-4 w-4" />Revision coming up</h3>
          {d.upcoming.length ? <ul className="mt-2 space-y-1 text-sm text-muted">{d.upcoming.map((t) => <li key={t._id} className="flex justify-between"><span className="truncate pr-2">{t.name}</span><span>{fmtDate(t.nextRevision)}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">Nothing due soon.</p>}</div>
        <div className="card p-5"><h2 className="font-display text-lg font-semibold">Recent tests</h2>{d.recent.length ? <ul className="mt-3 space-y-3 text-sm">{d.recent.map((t) => <li key={t._id} className="flex items-center justify-between gap-2"><Link to={`/app/tests/${t._id}`} className="truncate hover:text-brand">{t.title}</Link><span className="font-semibold">{t.score}%</span></li>)}</ul> : <p className="mt-3 text-sm text-muted">No tests taken yet.</p>}<Link to="/app/tests" className="mt-4 inline-block text-sm font-semibold text-brand">Take a test</Link></div>
      </div>

      <div className="card p-5"><div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Milestones</h2><Link to="/app/roadmap" className="text-sm font-semibold text-brand">Open roadmap</Link></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{d.chapters.slice(0, 8).map((c) => <div key={c.name} className="rounded-xl border border-line p-3"><div className="flex items-start justify-between gap-2"><p className="text-sm font-medium">{c.name}</p>{c.complete && <Check className="h-4 w-4 shrink-0 text-accent" />}</div><Bar className="mt-3" value={c.progress} /></div>)}</div></div>
    </div>
  );
}
