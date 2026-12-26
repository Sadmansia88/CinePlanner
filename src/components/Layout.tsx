import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Aperture, Bell, CalendarDays, Camera, ClapperboardIcon as Clapper, FileText, Film, Frame as FrameIcon, LayoutDashboard,
  ListOrdered, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, Sparkles, Users, Wallet, X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { useGuest } from '../lib/guest';
import { percentOf, projectTasks } from '../lib/progress';
import { auth, logout } from '../lib/firebase';
import { isoDate, niceDate } from '../lib/utils';
import ThemeSwitch from './theme';
import { Button } from './ui';

const NAV = [
  ['', [['/', 'Dashboard', LayoutDashboard], ['/projects', 'My Projects', Film]]],
  ['Plan', [['/scenes', 'Scene Manager', Clapper], ['/generator', 'AI Shot Generator', Sparkles], ['/shots', 'Shot Lists', ListOrdered], ['/storyboards', 'Storyboards', FrameIcon]]],
  ['Shoot', [['/schedule', 'Shooting Schedule', CalendarDays], ['/equipment', 'Equipment', Camera], ['/team', 'Team', Users]]],
  ['Money & reports', [['/budget', 'Budget', Wallet], ['/reports', 'Reports', FileText]]],
  ['', [['/settings', 'Settings', Settings]]],
] as const;

export default function Layout({ children }: { children: ReactNode }) {
  const { data, project, setProjectId, userName, toasts, canEdit } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState<'' | 'bell' | 'user'>('');
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<string[]>([]);
  const signUp = useGuest();
  const nav = useNavigate();
  const { pathname } = useLocation();

  const today = isoDate(new Date());
  const pending = project ? projectTasks(data, project).filter((t) => t.done < 1) : [];
  const notices = [
    ...data.days.filter((d) => d.projectId === project?.id && d.date >= today).slice(0, 3).map((d) => ({ text: `Shoot on ${niceDate(d.date)} at ${d.location}`, to: '/schedule' })),
    ...data.budget.filter((b) => b.projectId === project?.id && data.expenses.filter((e) => e.projectId === b.projectId && e.category === b.category).reduce((a, e) => a + e.amount, 0) > b.estimated)
      .map((b) => ({ text: `${b.category} is over budget`, to: '/budget' })),
    ...pending.map((t) => ({ text: `Pending: ${t.todo}`, to: t.to })),
  ];

  const term = q.trim().toLowerCase();
  const results = term.length < 2 ? [] : [
    ...data.projects.filter((p) => p.title.toLowerCase().includes(term)).map((p) => ({ id: p.id, pid: p.id, label: p.title, kind: 'Project', to: `/projects/${p.id}` })),
    ...data.scenes.filter((s) => `${s.heading} ${s.script}`.toLowerCase().includes(term)).map((s) => ({ id: s.id, pid: s.projectId, label: s.heading, kind: 'Scene', to: '/scenes' })),
    ...data.shots.filter((s) => s.description.toLowerCase().includes(term)).map((s) => ({ id: s.id, pid: s.projectId, label: s.description, kind: 'Shot', to: '/shots' })),
  ].slice(0, 7);

  const go = (to: string) => { setMenu(''); setQ(''); setMobile(false); nav(to); };

  return (
    <div className="flex min-h-screen" onKeyDown={(e) => e.key === 'Escape' && (setMenu(''), setQ(''), setMobile(false))}>
      {mobile && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMobile(false)} />}
      <aside className={`fixed inset-y-0 z-40 flex flex-col border-r border-line bg-sidebar transition-all lg:sticky lg:top-0 lg:h-screen ${mobile ? 'left-0' : '-left-72 lg:left-0'} ${collapsed ? 'w-16' : 'w-60'}`}>
        <Link to="/" onClick={() => setMobile(false)} className="flex h-14 items-center gap-2 border-b border-line px-5">
          <Aperture className="shrink-0 text-accent" size={22} />
          {!collapsed && <span className="font-display text-lg font-bold tracking-[0.08em]">CINEPLANNER</span>}
        </Link>
        <nav aria-label="Main" className="flex-1 overflow-y-auto py-3">
          {NAV.map(([group, items], g) => {
            const open = !group || collapsed || !closed.includes(group);
            return (
              <div key={g} className={g ? 'mt-2' : ''}>
                {group && !collapsed && (
                  <button aria-expanded={open} onClick={() => setClosed(open ? [...closed, group] : closed.filter((x) => x !== group))} className="label flex w-full items-center justify-between px-5 py-1 uppercase tracking-wider">
                    {group}<span aria-hidden="true">{open ? '−' : '+'}</span>
                  </button>
                )}
                {open && items.map(([to, label, Icon]) => (
                  <NavLink key={to} to={to} end={to === '/'} title={label} onClick={() => setMobile(false)}
                    className={({ isActive }) => `flex items-center gap-3 border-l-[3px] px-4 py-2 text-sm transition ${isActive ? 'border-accent bg-accent/10 font-semibold text-fg' : 'border-transparent text-muted hover:bg-raised hover:text-fg'}`}>
                    <Icon size={17} className="shrink-0" />{collapsed ? <span className="sr-only">{label}</span> : label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
        <Button variant="quiet" className="m-2 hidden lg:flex" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <PanelLeftOpen size={17} /> : <><PanelLeftClose size={17} /> Collapse</>}
        </Button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-line bg-bg px-2 sm:gap-2 sm:px-6">
          <Button variant="quiet" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu size={19} /></Button>
          <select aria-label="Current project" className="field w-auto min-w-0 max-w-[7.5rem] shrink font-semibold sm:max-w-[16rem]" value={project?.id ?? ''} onChange={(e) => setProjectId(e.target.value)}>
            {data.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <div className="relative ml-auto hidden max-w-xs flex-1 md:block">
            <Search size={15} className="absolute left-2.5 top-3 text-muted" />
            <input aria-label="Search projects, scenes and shots" placeholder="Search…" className="field pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
            {term.length >= 2 && (
              <ul className="panel absolute right-0 top-11 w-full min-w-72 py-1 shadow-xl">
                {results.length === 0 && <li className="px-3 py-2 text-sm text-muted">No matches.</li>}
                {results.map((r) => (
                  <li key={r.kind + r.id}><button className="w-full truncate px-3 py-2 text-left text-sm hover:bg-raised" onClick={() => { setProjectId(r.pid); go(r.to); }}>
                    <span className="mr-2 text-xs text-info-text">{r.kind}</span>{r.label}
                  </button></li>
                ))}
              </ul>
            )}
          </div>
          <div className="ml-auto flex items-center gap-1 md:ml-2">
            <div className="relative">
              <Button variant="quiet" aria-label={`Notifications (${notices.length})`} aria-expanded={menu === 'bell'} onClick={() => setMenu(menu === 'bell' ? '' : 'bell')}>
                <Bell size={17} />{notices.length > 0 && <span className="rounded-full bg-creative px-1.5 text-xs font-bold text-on-accent">{notices.length}</span>}
              </Button>
              {menu === 'bell' && (
                <div className="panel fixed right-2 top-14 max-h-[70vh] w-72 overflow-auto py-1 shadow-xl">
                  {project && <p className="border-b border-line px-3 py-2 text-sm font-semibold">{project.title}: {percentOf(projectTasks(data, project))}% complete</p>}
                  {notices.length === 0 && <p className="px-3 py-2 text-sm text-muted">You are all caught up.</p>}
                  {notices.map((n) => <button key={n.text} className="block w-full px-3 py-2 text-left text-sm hover:bg-raised" onClick={() => go(n.to)}>{n.text}</button>)}
                </div>
              )}
            </div>
            <ThemeSwitch />
            <div className="relative">
              <button aria-label="User menu" aria-expanded={menu === 'user'} onClick={() => setMenu(menu === 'user' ? '' : 'user')} className="ml-1 grid size-8 place-items-center rounded-full bg-info/25 text-sm font-bold text-info-text">{userName[0]?.toUpperCase()}</button>
              {menu === 'user' && (
                <div className="panel absolute right-0 top-11 w-52 p-2 text-sm shadow-xl">
                  <p className="px-2 py-1 font-semibold">{userName}</p>
                  <Button variant="quiet" className="w-full !justify-start" onClick={() => go('/settings')}>Settings</Button>
                  {auth && <Button variant="quiet" className="w-full !justify-start" onClick={() => logout()}>Sign out</Button>}
                </div>
              )}
            </div>
          </div>
        </header>
        {signUp && <p className="flex flex-wrap items-center gap-2 bg-accent/15 px-4 py-1.5 text-sm">You are trying CinePlanner. Data stays in this browser only.<button className="font-semibold underline" onClick={signUp}>Sign up to save it online</button></p>}
        {!canEdit && <p className="bg-info/20 px-6 py-1.5 text-sm text-info-text">You have view-only access to this project. Changes will not be saved.</p>}
        <main key={pathname.split('/')[1]}>{children}</main>
      </div>

      <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`panel flex items-center gap-2 px-4 py-2.5 text-sm shadow-xl ${t.bad ? 'text-warn-text' : ''}`}>{t.bad && <X size={14} />}{t.text}</div>
        ))}
      </div>
    </div>
  );
}
