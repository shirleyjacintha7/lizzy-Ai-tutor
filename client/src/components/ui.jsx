import { Loader2, AlertCircle, Inbox } from 'lucide-react';

export const Spinner = ({ className = '' }) => <Loader2 className={`h-5 w-5 animate-spin text-brand ${className}`} aria-label="Loading" />;
export const Loading = ({ text = 'Loading' }) => <div className="flex items-center justify-center gap-3 py-20 text-sm text-muted"><Spinner />{text}</div>;
export const ErrorNote = ({ children }) => children ? <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-300/60 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-400/30 dark:bg-red-950/40 dark:text-red-200"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{children}</div> : null;
export const Empty = ({ title, hint, action }) => (
  <div className="card flex flex-col items-center px-6 py-14 text-center"><Inbox className="mb-3 h-8 w-8 text-muted" /><h3 className="font-display text-lg font-semibold">{title}</h3>{hint && <p className="mt-1 max-w-sm text-sm text-muted">{hint}</p>}{action && <div className="mt-5">{action}</div>}</div>
);
export const PageHeader = ({ title, sub, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div><div className="flex gap-2">{children}</div></div>
);
export const Bar = ({ value, className = '' }) => <div className={`h-2 overflow-hidden rounded-full bg-line ${className}`}><div className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all" style={{ width: `${Math.max(2, value)}%` }} /></div>;
export function Ring({ value, size = 96, label }) {
  const r = 40, c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="-rotate-90"><circle cx="50" cy="50" r={r} fill="none" stroke="rgb(var(--line))" strokeWidth="9" /><circle cx="50" cy="50" r={r} fill="none" stroke="rgb(var(--brand))" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: 'stroke-dashoffset .8s' }} /></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-xl font-bold">{value}%</span>{label && <span className="text-[11px] text-muted">{label}</span>}</div>
    </div>
  );
}
export const statusStyle = { not_started: 'bg-line text-muted', learning: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200', practicing: 'bg-brand/15 text-brand', mastered: 'bg-accent/15 text-accent' };
export const statusLabel = { not_started: 'Not started', learning: 'Learning', practicing: 'Practicing', mastered: 'Mastered' };
export const StatusPill = ({ status }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle[status]}`}>{statusLabel[status]}</span>;
export const fmtDate = (d) => new Date(d).toLocaleDateString('en', { day: 'numeric', month: 'short' });
