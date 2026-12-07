import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Route, GraduationCap, FileText, ClipboardCheck, CalendarDays, UserRound, BookMarked, Moon, Sun, LogOut } from 'lucide-react';
import { useAuth } from '../auth';
import Aurora from './Aurora';

const nav = [
  ['/app', 'Dashboard', LayoutDashboard, true], ['/app/roadmap', 'Roadmap', Route], ['/app/tutor', 'Lizzy', GraduationCap],
  ['/app/materials', 'Materials', FileText], ['/app/tests', 'Tests', ClipboardCheck], ['/app/planner', 'Planner', CalendarDays],
  ['/app/records', 'Records', BookMarked], ['/app/profile', 'Profile', UserRound],
];

export const Logo = ({ text = true }) => (
  <span className="flex items-center gap-2 font-display text-xl font-bold">
    <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-gradient-to-b from-violet-300 to-pink-200 ring-2 ring-brand/40"><img src="/avatar/lizzy.png" alt="" className="h-full w-full object-cover object-top" /></span>
    {text && <span className="gradient-text">Lizzy</span>}
  </span>
);

export default function Layout() {
  const { user, signOut, savePrefs } = useAuth(); const go = useNavigate();
  const dark = document.documentElement.classList.contains('dark');
  return (
    <div className="min-h-screen md:flex">
      <Aurora />
      <aside className="sticky top-0 z-20 flex shrink-0 items-center gap-1 border-b border-line bg-surface/70 px-3 py-2 backdrop-blur-xl md:h-screen md:w-60 md:flex-col md:items-stretch md:border-b-0 md:border-r md:px-4 md:py-6">
        <Link to="/app" className="mr-2 px-2 md:mb-6"><Logo /></Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto md:flex-col" aria-label="Main">
          {nav.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${isActive ? 'bg-gradient-to-r from-brand/20 to-magic/10 text-brand shadow-sm' : 'text-muted hover:bg-line/60 hover:text-ink'}`}>
              <Icon className="h-4 w-4" /><span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1 md:flex-col md:items-stretch md:border-t md:border-line md:pt-4">
          <button className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-line/60 hover:text-ink" onClick={() => savePrefs({ theme: dark ? 'light' : 'dark' })} aria-label="Toggle dark mode">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}<span className="hidden md:inline">{dark ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-line/60 hover:text-ink" onClick={() => { signOut(); go('/'); }}><LogOut className="h-4 w-4" /><span className="hidden md:inline">Sign out{user ? ` (${user.name.split(' ')[0]})` : ''}</span></button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-10"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
    </div>
  );
}
