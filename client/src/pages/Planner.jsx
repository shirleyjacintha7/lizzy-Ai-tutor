import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, RefreshCw, Bell } from 'lucide-react';
import api, { errMsg } from '../api';
import { Loading, ErrorNote, Empty, PageHeader, Spinner } from '../components/ui';

const tone = { learn: 'bg-brand/10 text-brand', practice: 'bg-accent/15 text-accent', revise: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200', test: 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200' };
const label = (d, today) => { const diff = Math.round((new Date(`${d}T12:00:00`) - new Date(`${today}T12:00:00`)) / 864e5); return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : diff === -1 ? 'Yesterday' : new Date(`${d}T12:00:00`).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'short' }); };

export default function Planner() {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [info, setInfo] = useState(null);
  const [notif, setNotif] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  const load = () => api.get('/plan').then((r) => { setD(r.data); if (r.data.rescheduled) setInfo(r.data.rescheduled); }).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const generate = async () => { setBusy(true); setErr(''); try { const { data } = await api.post('/plan/generate'); setInfo(data); await load(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); } };
  const toggle = async (t) => { try { await api.patch(`/plan/tasks/${t._id}`, { done: !t.done }); load(); } catch (e) { setErr(errMsg(e)); } };
  const enable = async () => { const p = await Notification.requestPermission(); setNotif(p); };
  // Browser reminder: fires once when the app is open and today still has unfinished tasks.
  useEffect(() => {
    if (notif !== 'granted' || !d) return;
    const open = d.tasks.filter((t) => t.date === d.today && !t.done);
    const key = `reminded-${d.today}`; if (!open.length || localStorage[key]) return;
    const t = setTimeout(() => { localStorage[key] = '1'; new Notification('Study time with Lizzy', { body: `${open.length} task${open.length > 1 ? 's' : ''} left today: ${open[0].title}` }); }, 4000);
    return () => clearTimeout(t);
  }, [notif, d]);

  if (err && !d) return <ErrorNote>{err}</ErrorNote>; if (!d) return <Loading />;
  const groups = {}; d.tasks.forEach((t) => (groups[t.date] ||= []).push(t));
  const dates = Object.keys(groups).sort();
  return (
    <div>
      <PageHeader title="Study planner" sub="Daily tasks sized to your available time. Missed work moves forward automatically.">
        {notif === 'default' && <button className="btn-ghost" onClick={enable}><Bell className="h-4 w-4" />Enable reminders</button>}
        <button className="btn-primary" disabled={busy} onClick={generate}>{busy ? <Spinner className="text-white" /> : <RefreshCw className="h-4 w-4" />}{dates.length ? 'Rebuild plan' : 'Create my plan'}</button>
      </PageHeader>
      <ErrorNote>{err}</ErrorNote>
      {info?.missed && <div className="card mb-4 border-brand/40 bg-brand/5 p-4 text-sm">You missed {info.missed} session{info.missed > 1 ? 's' : ''}. I moved them forward and kept each day within your limit.</div>}
      {info?.overloaded && <div className="card mb-4 border-amber-400/60 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">Your syllabus needs about {Math.round(info.neededMinutes / 60)} hours but your time until the target date allows about {Math.round(info.capacityMinutes / 60)}. I shortened the sessions. Consider more daily time or a later date.</div>}
      {notif === 'granted' && <p className="mb-4 text-xs text-muted">Reminders appear while Lizzy is open in a browser tab.</p>}
      {dates.length === 0 ? <Empty title="No plan yet" hint="Create a plan from your roadmap. You need a roadmap first." action={<button className="btn-primary" onClick={generate} disabled={busy}>Create my plan</button>} /> : (
        <div className="space-y-6">{dates.map((dt) => (
          <section key={dt}><h2 className={`mb-2 font-display text-lg font-semibold ${dt === d.today ? 'text-brand' : ''}`}>{label(dt, d.today)}<span className="ml-2 text-sm font-normal text-muted">{groups[dt].reduce((s, t) => s + t.minutes, 0)} min</span></h2>
            <ul className="card divide-y divide-line">{groups[dt].map((t) => (
              <li key={t._id} className="flex items-center gap-3 px-4 py-3">
                <button onClick={() => toggle(t)} aria-label={t.done ? 'Mark as not done' : 'Mark as done'} className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${t.done ? 'border-accent bg-accent text-white' : 'border-line'}`}>{t.done && <Check className="h-4 w-4" />}</button>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone[t.type]}`}>{t.type}</span>
                <p className={`min-w-0 flex-1 truncate text-sm ${t.done ? 'text-muted line-through' : ''}`}>{t.title}</p><span className="text-xs text-muted">{t.minutes} min</span>
                {!t.done && t.topic && <Link className="text-sm font-semibold text-brand" to={t.type === 'test' ? '/app/tests' : `/app/tutor/${t.topic._id}`}>Start</Link>}
              </li>))}</ul></section>))}</div>)}
    </div>
  );
}
