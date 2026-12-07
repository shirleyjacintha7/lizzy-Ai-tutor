import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { Loading, ErrorNote, PageHeader, Bar } from '../components/ui';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name); const [pw, setPw] = useState({ current: '', next: '' }); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/profile').then((r) => setData(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  const save = async (e) => { e.preventDefault(); setErr(''); setMsg(''); try { const r = await api.patch('/auth/me', { name }); setUser(r.data.user); setMsg('Profile saved.'); } catch (x) { setErr(errMsg(x)); } };
  const change = async (e) => { e.preventDefault(); setErr(''); setMsg(''); try { await api.post('/auth/me/password', pw); setPw({ current: '', next: '' }); setMsg('Password changed.'); } catch (x) { setErr(errMsg(x)); } };
  const p = data?.profile;
  const Stat = ({ k, v, hint }) => <div className="rounded-xl border border-line p-4"><p className="text-xs text-muted">{k}</p><p className="mt-1 font-display text-2xl font-bold">{v}</p>{hint && <p className="mt-1 text-xs text-muted">{hint}</p>}</div>;
  return (
    <div>
      <PageHeader title="Profile" sub={user.email} />
      <div className="mb-4"><ErrorNote>{err}</ErrorNote>{msg && <p className="text-sm text-accent">{msg}</p>}</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-4 p-5"><h2 className="font-display text-lg font-semibold">Your details</h2><label className="block text-sm font-medium">Name<input className="input mt-1.5" value={name} onChange={(e) => setName(e.target.value)} /></label><button className="btn-primary">Save changes</button></form>
        <form onSubmit={change} className="card space-y-4 p-5"><h2 className="font-display text-lg font-semibold">Change password</h2>
          <label className="block text-sm font-medium">Current password<input type="password" autoComplete="current-password" className="input mt-1.5" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
          <label className="block text-sm font-medium">New password<input type="password" autoComplete="new-password" className="input mt-1.5" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></label><button className="btn-primary">Update password</button></form>
      </div>
      <h2 className="mb-1 mt-10 font-display text-xl font-semibold">How you learn</h2>
      <p className="mb-4 text-sm text-muted">Calculated from your own activity and test results. Lizzy uses it to adjust lessons and plans.</p>
      {!data ? <Loading /> : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat k="Average test accuracy" v={p.accuracy == null ? 'None yet' : `${p.accuracy}%`} />
            <Stat k="Study consistency" v={`${p.consistency}%`} hint="Active days in the last 14" />
            <Stat k="Topics mastered per week" v={p.learningSpeed} />
            <Stat k="Average confidence" v={p.avgConfidence == null ? 'None yet' : `${p.avgConfidence} / 5`} hint="Self-rated before each test" />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5"><h3 className="font-semibold">Strong topics</h3>{p.strongTopics.length ? <ul className="mt-3 space-y-2 text-sm">{p.strongTopics.map((t) => <li key={t._id} className="flex justify-between"><span>{t.name}</span><span className="text-muted">{t.mastery}%</span></li>)}</ul> : <p className="mt-3 text-sm text-muted">Mastering a topic adds it here.</p>}</div>
            <div className="card p-5"><h3 className="font-semibold">Weak topics</h3>{p.weakTopics.length ? <ul className="mt-3 space-y-2 text-sm">{p.weakTopics.map((t) => <li key={t._id} className="flex justify-between"><span>{t.name}</span><span className="text-muted">{t.mastery}%</span></li>)}</ul> : <p className="mt-3 text-sm text-muted">None right now.</p>}</div>
            <div className="card p-5"><h3 className="font-semibold">Repeated mistakes</h3>{p.repeatedMistakes.length ? <ul className="mt-3 space-y-2 text-sm">{p.repeatedMistakes.map((m, i) => <li key={i} className="flex justify-between gap-2"><span>{m.concept}<span className="block text-xs text-muted">{m.topic}</span></span><span className="text-muted">x{m.count}</span></li>)}</ul> : <p className="mt-3 text-sm text-muted">No pattern yet.</p>}</div>
          </div>
          {p.quizHistory.length > 0 && <div className="card p-5"><h3 className="font-semibold">Quiz history</h3><ul className="mt-3 space-y-3">{p.quizHistory.map((q) => <li key={q.id}><div className="mb-1 flex justify-between text-sm"><span className="truncate pr-2">{q.title}</span><span className="text-muted">{q.score}%</span></div><Bar value={q.score} /></li>)}</ul></div>}
          {p.revisionPerformance.length > 0 && <div className="card p-5"><h3 className="font-semibold">Revision performance</h3><ul className="mt-3 space-y-2 text-sm">{p.revisionPerformance.map((r) => <li key={r.name} className="flex justify-between"><span>{r.name}</span><span className="text-muted">{r.revisions} checks, now {r.mastery}%</span></li>)}</ul></div>}
        </div>)}
    </div>
  );
}
