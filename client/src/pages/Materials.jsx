import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Upload, Link2, ListPlus, Sparkles, FileText } from 'lucide-react';
import api, { errMsg } from '../api';
import { ErrorNote, Spinner, PageHeader, Empty } from '../components/ui';

const TABS = [['subject', 'Subject', Sparkles], ['text', 'Paste syllabus or topics', ListPlus], ['file', 'Upload files', Upload], ['link', 'Google link', Link2]];

export default function Materials() {
  const go = useNavigate(); const fileRef = useRef();
  const [tab, setTab] = useState('subject'); const [list, setList] = useState(null); const [goal, setGoal] = useState(null);
  const [text, setText] = useState(''); const [title, setTitle] = useState(''); const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const load = async () => { try { const [m, g] = await Promise.all([api.get('/materials'), api.get('/goal')]); setList(m.data.materials); setGoal(g.data.goal); } catch (e) { setErr(errMsg(e)); } };
  useEffect(() => { load(); }, []);
  const run = async (label, fn) => { setErr(''); setOk(''); setBusy(label); try { await fn(); await load(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(''); } };

  const add = () => run('add', async () => {
    if (tab === 'file') { const files = fileRef.current.files; if (!files.length) throw { response: { data: { error: 'Choose at least one file.' } } }; const fd = new FormData(); [...files].forEach((f) => fd.append('files', f)); await api.post('/materials/upload', fd); fileRef.current.value = ''; }
    else if (tab === 'link') await api.post('/materials', { kind: 'link', url, title }), setUrl('');
    else await api.post('/materials', { kind: tab === 'subject' ? 'subject' : 'text', text, title }), setText('');
    setTitle(''); setOk('Added.');
  });
  const generate = () => run('gen', async () => { const { data } = await api.post('/roadmap/generate'); go('/app/roadmap', { state: { fresh: data.count } }); });

  return (
    <div>
      <PageHeader title="Learning materials" sub={goal ? `Lizzy builds your syllabus from these for ${goal.title}.` : ''}>
        <button className="btn-primary" disabled={!!busy || !goal} onClick={generate}>{busy === 'gen' ? <><Spinner className="text-white" />Building your roadmap</> : <><Sparkles className="h-4 w-4" />Generate roadmap</>}</button>
      </PageHeader>
      <div className="mb-4"><ErrorNote>{err}</ErrorNote></div>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap gap-2">{TABS.map(([k, l, I]) => <button key={k} className={`chip flex items-center gap-1.5 ${tab === k ? 'chip-on' : ''}`} onClick={() => { setTab(k); setErr(''); setOk(''); }}><I className="h-3.5 w-3.5" />{l}</button>)}</div>
          {tab === 'subject' && <p className="mb-3 text-sm text-muted">Enter a subject or a single topic, for example "Operating Systems" or "Binary trees". Lizzy will fill in the syllabus.</p>}
          {tab === 'text' && <p className="mb-3 text-sm text-muted">Paste a full syllabus, a topic list, or your own notes.</p>}
          {tab === 'file' && <p className="mb-3 text-sm text-muted">PDF, DOCX, TXT or Markdown, up to 15 MB each. Scanned PDFs without text cannot be read.</p>}
          {tab === 'link' && <p className="mb-3 text-sm text-muted">Paste a Google Docs or Drive link set to "Anyone with the link can view".</p>}
          <div className="space-y-3">
            {tab === 'file' ? <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.txt,.md" className="input" /> :
              tab === 'link' ? <input className="input" placeholder="https://docs.google.com/document/d/..." value={url} onChange={(e) => setUrl(e.target.value)} /> :
              <textarea className="input min-h-[140px]" placeholder={tab === 'subject' ? 'Operating Systems' : 'Unit 1: Processes and threads\nUnit 2: CPU scheduling\n...'} value={text} onChange={(e) => setText(e.target.value)} />}
            {tab !== 'file' && <input className="input" placeholder="Name (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />}
            <button className="btn-primary" disabled={!!busy} onClick={add}>{busy === 'add' ? <Spinner className="text-white" /> : 'Add'}</button>
            {ok && <span className="ml-3 text-sm text-accent">{ok}</span>}
          </div>
        </div>
        <div>
          <h2 className="mb-3 font-display text-lg font-semibold">Added so far</h2>
          {list === null ? <Spinner /> : list.length === 0 ? <Empty title="Nothing added yet" hint="Add a subject, notes or a file. If you skip this, Lizzy uses the subject from your goal." /> : (
            <ul className="space-y-2">{list.map((m) => <li key={m._id} className="card flex items-center gap-3 px-4 py-3"><FileText className="h-4 w-4 shrink-0 text-muted" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.title}</p><p className="text-xs text-muted">{m.kind}</p></div><button aria-label={`Remove ${m.title}`} className="text-muted hover:text-red-600" onClick={() => run('del', () => api.delete(`/materials/${m._id}`))}><Trash2 className="h-4 w-4" /></button></li>)}</ul>)}
        </div>
      </div>
    </div>
  );
}
