import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Flame, Clock, Trophy, CalendarCheck, MessageCircle, Target } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api, { errMsg } from '../api';
import { Loading, ErrorNote, PageHeader, Bar, StatusPill, fmtDate } from '../components/ui';

const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
const shade = (m) => (m === 0 ? 'bg-line/60' : m < 20 ? 'bg-violet-300 dark:bg-violet-800' : m < 45 ? 'bg-violet-400 dark:bg-violet-600' : m < 90 ? 'bg-fuchsia-500 dark:bg-fuchsia-500' : 'bg-pink-500');
const KIND = { learn: 'Learned', practice: 'Practised', revise: 'Revised', test: 'Test', study: 'Studied with Lizzy', score: 'Scored' };

function Tile({ icon: Icon, k, v, hint }) {
  return <div className="card lift p-4"><Icon className="h-5 w-5 text-brand" /><p className="mt-3 font-display text-2xl font-bold">{v}</p><p className="text-xs text-muted">{k}</p>{hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}</div>;
}

export default function Records() {
  const [r, setR] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get('/records').then((x) => setR(x.data.records)).catch((e) => setErr(errMsg(e))); }, []);
  const exportCsv = async () => {
    try { const { data } = await api.get('/records/export.csv', { responseType: 'blob' }); const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = 'lizzy-student-record.csv'; a.click(); URL.revokeObjectURL(a.href); }
    catch (e) { setErr(errMsg(e)); }
  };
  if (err && !r) return <ErrorNote>{err}</ErrorNote>; if (!r) return <Loading />;
  const t = r.totals; const weeks = []; for (let i = 0; i < r.heatmap.length; i += 7) weeks.push(r.heatmap.slice(i, i + 7));
  return (
    <div className="space-y-6">
      <PageHeader title="Student record" sub={t.since ? `Everything you have done with Lizzy since ${fmtDate(t.since)}. It is kept even when you change goals.` : 'Your study time, tests and mistakes will be kept here.'}>
        <button className="btn-ghost" onClick={exportCsv}><Download className="h-4 w-4" />Download CSV</button>
      </PageHeader>
      <ErrorNote>{err}</ErrorNote>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Tile icon={Clock} k="Total study time" v={hm(t.minutes)} />
        <Tile icon={CalendarCheck} k="Days studied" v={t.activeDays} />
        <Tile icon={Flame} k="Best streak" v={`${t.bestStreak}d`} hint={`Current: ${t.currentStreak}d`} />
        <Tile icon={Target} k="Tests taken" v={t.tests} hint={t.avgScore == null ? '' : `Average ${t.avgScore}%`} />
        <Tile icon={Trophy} k="Best score" v={t.bestScore == null ? 'None yet' : `${t.bestScore}%`} hint={`${t.mastered} of ${t.topics} topics mastered`} />
        <Tile icon={MessageCircle} k="Questions to Lizzy" v={t.questionsAsked} />
      </div>

      <div className="card p-5">
        <h2 className="font-display text-lg font-semibold">Study calendar</h2><p className="mb-3 text-xs text-muted">Last 20 weeks. Darker means more minutes.</p>
        <div className="overflow-x-auto"><div className="flex gap-1">{weeks.map((w, i) => <div key={i} className="flex flex-col gap-1">{w.map((d) => <div key={d.date} title={`${fmtDate(d.date)}: ${d.minutes} min`} className={`h-3.5 w-3.5 rounded-[4px] ${shade(d.minutes)}`} />)}</div>)}</div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Test scores over time</h2>
          {r.scoreTrend.length < 2 ? <p className="mt-3 text-sm text-muted">Take two tests to see your trend.</p> : (
            <div className="mt-3 h-52"><ResponsiveContainer><LineChart data={r.scoreTrend.map((s, i) => ({ ...s, n: i + 1 }))}><CartesianGrid vertical={false} stroke="rgb(var(--line))" /><XAxis dataKey="n" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'rgb(var(--muted))' }} /><YAxis domain={[0, 100]} width={30} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'rgb(var(--muted))' }} />
              <Tooltip formatter={(v) => [`${v}%`, 'Score']} labelFormatter={(n) => r.scoreTrend[n - 1]?.title} contentStyle={{ borderRadius: 12, border: '1px solid rgb(var(--line))', background: 'rgb(var(--surface))' }} />
              <Line type="monotone" dataKey="score" stroke="rgb(var(--brand))" strokeWidth={3} dot={{ r: 4, fill: 'rgb(var(--pink))' }} /></LineChart></ResponsiveContainer></div>)}
        </div>
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Mistakes to fix</h2>
          {r.mistakes.length === 0 ? <p className="mt-3 text-sm text-muted">No mistakes recorded yet.</p> : <ul className="mt-3 max-h-52 space-y-2 overflow-y-auto text-sm">{r.mistakes.map((m, i) => <li key={i} className="flex justify-between gap-2"><span>{m.concept}<span className="block text-xs text-muted">{m.topic}</span></span><span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">x{m.count}</span></li>)}</ul>}
        </div>
      </div>

      <div className="card overflow-x-auto p-5">
        <h2 className="font-display text-lg font-semibold">Topic by topic</h2>
        {r.topics.length === 0 ? <p className="mt-3 text-sm text-muted">No roadmap yet. <Link className="font-semibold text-brand" to="/app/materials">Add materials</Link></p> : (
          <table className="mt-3 w-full min-w-[640px] text-left text-sm"><thead className="text-xs text-muted"><tr><th className="pb-2 font-medium">Topic</th><th className="pb-2 font-medium">Status</th><th className="w-40 pb-2 font-medium">Mastery</th><th className="pb-2 font-medium">Time</th><th className="pb-2 font-medium">Tests</th><th className="pb-2 font-medium">Last studied</th></tr></thead>
            <tbody className="divide-y divide-line">{r.topics.map((x) => <tr key={x.id}><td className="py-2.5 pr-3"><Link className="font-medium hover:text-brand" to={`/app/tutor/${x.id}`}>{x.name}</Link></td><td className="pr-3"><StatusPill status={x.status} /></td><td className="pr-3"><div className="flex items-center gap-2"><Bar className="flex-1" value={x.mastery} /><span className="w-9 text-xs text-muted">{x.mastery}%</span></div></td><td className="text-muted">{x.minutes ? hm(x.minutes) : '-'}</td><td className="text-muted">{x.tests ? `${x.tests} (last ${x.lastScore}%)` : '-'}</td><td className="text-muted">{x.lastStudied ? fmtDate(x.lastStudied) : '-'}</td></tr>)}</tbody></table>)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5"><h2 className="font-display text-lg font-semibold">Recent activity</h2>
          {r.timeline.length === 0 ? <p className="mt-3 text-sm text-muted">Nothing yet. Start a lesson with Lizzy.</p> : <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto text-sm">{r.timeline.map((e, i) => <li key={i} className="flex items-start gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" /><div className="min-w-0 flex-1"><p className="truncate font-medium">{KIND[e.kind] || e.kind}: {e.label}</p><p className="text-xs text-muted">{fmtDate(e.date)}{e.score != null ? ` · ${e.score}%` : e.minutes ? ` · ${e.minutes} min` : ''}</p></div></li>)}</ul>}</div>
        <div className="card p-5"><h2 className="font-display text-lg font-semibold">Goals you have worked on</h2>
          <ul className="mt-3 space-y-3 text-sm">{r.goals.map((g) => <li key={g._id} className="flex items-center justify-between gap-2"><div className="min-w-0"><p className="truncate font-medium">{g.title}</p><p className="text-xs text-muted">Started {fmtDate(g.createdAt)}{g.targetDate ? ` · target ${fmtDate(g.targetDate)}` : ''}</p></div>{g.active && <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">Active</span>}</li>)}</ul></div>
      </div>
    </div>
  );
}
