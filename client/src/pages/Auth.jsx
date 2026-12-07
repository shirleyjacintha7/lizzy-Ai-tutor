import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { ErrorNote, Spinner } from '../components/ui';
import Aurora from '../components/Aurora';
import Sparkles from '../components/Sparkles';
import { Logo } from '../components/Layout';

function Shell({ title, sub, children, foot }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]"><Aurora />
      <div className="flex flex-col justify-center px-6 py-12 sm:px-14">
        <Link to="/" className="mb-10 inline-block"><Logo /></Link>
        <div className="w-full max-w-sm"><h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1><p className="mt-2 text-sm text-muted">{sub}</p><div className="mt-8">{children}</div><div className="mt-6 text-sm text-muted">{foot}</div></div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-violet-900 via-indigo-900 to-fuchsia-900 lg:block">
        <Sparkles count={70} className="absolute inset-0 h-full w-full" />
        <div className="absolute left-1/2 top-[38%] h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/30 blur-3xl" />
        <img src="/avatar/lizzy.png" alt="Lizzy" className="floaty absolute left-1/2 top-[38%] w-[26rem] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl" />
        <div className="relative flex h-full items-end p-14"><p className="max-w-md font-display text-3xl font-semibold leading-snug text-white">Learning sticks when someone notices exactly where you got stuck.</p></div>
      </div>
    </div>
  );
}
const Field = ({ label, ...p }) => <label className="mb-4 block"><span className="mb-1.5 block text-sm font-medium">{label}</span><input className="input" {...p} /></label>;
const useForm = (init) => { const [v, setV] = useState(init); return [v, (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))]; };

export function Signup() {
  const [f, on] = useForm({ name: '', email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  const { signIn } = useAuth(); const go = useNavigate();
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const { data } = await api.post('/auth/signup', f); if (data.token) { signIn(data); go('/app/onboarding'); } else setDone(data); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  if (done) return (
    <Shell title="Check your inbox" sub={`We sent a verification link to ${f.email}.`}>
      {done.devLink && <div className="card p-4 text-sm"><p className="font-semibold">Development mode</p><p className="mt-1 text-muted">No email server is set up, so use this link:</p><a className="mt-2 block break-all text-brand underline" href={done.devLink.replace(/^https?:\/\/[^/]+/, '')}>Verify my email</a></div>}
    </Shell>
  );
  return (
    <Shell title="Create your account" sub="Takes under a minute. Lizzy will ask about your goal next." foot={<>Already have an account? <Link className="font-semibold text-brand" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} noValidate><ErrorNote>{err}</ErrorNote><div className="h-3" />
        <Field label="Your name" value={f.name} onChange={on('name')} autoComplete="name" required />
        <Field label="Email" type="email" value={f.email} onChange={on('email')} autoComplete="email" required />
        <Field label="Password" type="password" value={f.password} onChange={on('password')} autoComplete="new-password" placeholder="At least 8 characters" required />
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner className="text-white" /> : 'Create account'}</button>
      </form>
    </Shell>
  );
}

export function Login() {
  const [f, on] = useForm({ email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [unv, setUnv] = useState(false); const [note, setNote] = useState(null);
  const { signIn } = useAuth(); const go = useNavigate();
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setNote(null); setUnv(false); setBusy(true);
    try { const { data } = await api.post('/auth/login', f); signIn(data); go(data.user.onboarded ? '/app' : '/app/onboarding'); }
    catch (x) { setErr(errMsg(x)); setUnv(x.response?.data?.code === 'UNVERIFIED'); } finally { setBusy(false); }
  };
  const resend = async () => { try { const { data } = await api.post('/auth/resend', { email: f.email }); setNote(data); } catch (x) { setErr(errMsg(x)); } };
  return (
    <Shell title="Welcome back" sub="Pick up where you left off." foot={<>New here? <Link className="font-semibold text-brand" to="/signup">Create an account</Link></>}>
      <form onSubmit={submit} noValidate><ErrorNote>{err}</ErrorNote><div className="h-3" />
        <Field label="Email" type="email" value={f.email} onChange={on('email')} autoComplete="email" required />
        <Field label="Password" type="password" value={f.password} onChange={on('password')} autoComplete="current-password" required />
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner className="text-white" /> : 'Sign in'}</button>
        <Link to="/forgot" className="mt-3 block text-center text-sm font-medium text-brand">Forgot your password?</Link>
      </form>
      {unv && <button className="btn-ghost mt-4 w-full" onClick={resend}>Send a new verification link</button>}
      {note && <p className="mt-3 text-sm text-muted">{note.message} {note.devLink && <a className="text-brand underline" href={note.devLink.replace(/^https?:\/\/[^/]+/, '')}>Verify now</a>}</p>}
    </Shell>
  );
}

export function Verify() {
  const { token } = useParams(); const { signIn } = useAuth(); const go = useNavigate(); const [err, setErr] = useState('');
  useEffect(() => { api.post('/auth/verify', { token }).then(({ data }) => { signIn(data); go('/app/onboarding', { replace: true }); }).catch((x) => setErr(errMsg(x))); }, [token]); // eslint-disable-line
  return <Shell title={err ? 'Link not valid' : 'Verifying your email'} sub={err ? '' : 'One moment.'} foot={err && <Link className="font-semibold text-brand" to="/login">Back to sign in</Link>}>{err ? <ErrorNote>{err}</ErrorNote> : <Spinner />}</Shell>;
}

export function Forgot() {
  const [email, setEmail] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { setRes((await api.post('/auth/forgot', { email })).data); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return (
    <Shell title="Reset your password" sub="Enter your email and we will send you a reset link." foot={<Link className="font-semibold text-brand" to="/login">Back to sign in</Link>}>
      {res ? <div className="text-sm"><p>{res.message}</p>{res.devLink && <a className="mt-3 block break-all text-brand underline" href={res.devLink.replace(/^https?:\/\/[^/]+/, '')}>Open reset page (development)</a>}</div> : (
        <form onSubmit={submit} noValidate><ErrorNote>{err}</ErrorNote><div className="h-3" /><Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /><button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner className="text-white" /> : 'Send reset link'}</button></form>
      )}
    </Shell>
  );
}

export function Reset() {
  const { token } = useParams(); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await api.post('/auth/reset', { token, password }); setOk(true); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return (
    <Shell title="Choose a new password" sub="Use at least 8 characters.">
      {ok ? <p className="text-sm">Password updated. <Link className="font-semibold text-brand" to="/login">Sign in</Link></p> : (
        <form onSubmit={submit} noValidate><ErrorNote>{err}</ErrorNote><div className="h-3" /><Field label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required /><button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner className="text-white" /> : 'Update password'}</button></form>
      )}
    </Shell>
  );
}
