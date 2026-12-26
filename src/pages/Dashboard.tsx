import { Link } from 'react-router-dom';
import { useStore } from '../lib/store';
import { isoDate, money, niceDate } from '../lib/utils';
import { Bar, Status } from '../components/ui';
import Cover from '../components/Cover';
import Quote from '../components/Quote';

export default function Dashboard() {
  const { data, project, userName, setProjectId } = useStore();
  const today = isoDate(new Date());
  const upcoming = data.days.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const shots = data.shots.filter((s) => s.projectId === project?.id);
  const ready = shots.filter((s) => s.status === 'Approved' || s.status === 'Shot').length;
  const est = data.budget.filter((b) => b.projectId === project?.id).reduce((a, b) => a + b.estimated, 0);
  const spent = data.expenses.filter((e) => e.projectId === project?.id).reduce((a, e) => a + e.amount, 0);
  const active = data.projects.filter((p) => p.status !== 'Wrapped');

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-8">
      <section className="grid gap-8 border-b border-line pb-8 lg:grid-cols-[1fr_1.25fr]">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm text-muted">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">Welcome back,<br />{userName}.</h1>
            <Quote className="mt-4 max-w-md" />
            <p className="mt-4 max-w-sm text-muted">From imagination to cinematic reality. {upcoming[0] ? `Next shoot: ${niceDate(upcoming[0].date)}.` : 'No shoot dates scheduled yet.'}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <Link className="border-b-2 border-creative pb-0.5" to="/generator">Break down a scene →</Link>
            <Link className="border-b-2 border-accent pb-0.5" to="/schedule">Plan a shoot day →</Link>
            <Link className="border-b-2 border-info pb-0.5" to="/budget">Log an expense →</Link>
          </div>
        </div>
        {project && (
          <Link to={`/projects/${project.id}`} className="group block overflow-hidden rounded-xl border border-line bg-card">
            <div className="sprockets bg-fg/80" />
            <Cover project={project} className="h-52 sm:h-64" />
            <div className="sprockets bg-fg/80" />
            <div className="flex items-center justify-between gap-3 p-4">
              <div><h2 className="text-xl font-semibold group-hover:text-accent-text">{project.title}</h2><p className="text-sm text-muted">{project.genre} · Dir. {project.director}</p></div>
              <Status value={project.status} />
            </div>
          </Link>
        )}
      </section>

      <dl className="grid grid-cols-2 border-b border-line lg:grid-cols-4">
        {[
          ['Active films', String(active.length), 'in slate'],
          ['Shots approved', `${ready}/${shots.length}`, 'current project'],
          ['Spent', money(spent, project?.currency ?? 'USD'), `of ${money(est, project?.currency ?? 'USD')}`],
          ['Shoot days ahead', String(data.days.filter((d) => d.date >= today).length), 'all projects'],
        ].map(([k, v, s]) => (
          <div key={k} className="border-line px-1 py-5 lg:border-r lg:px-5 lg:last:border-r-0">
            <dt className="label">{k}</dt><dd className="font-display text-2xl font-semibold">{v}</dd><dd className="text-xs text-muted">{s}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-3 text-xl font-semibold">Project progress</h2>
          {active.map((p) => {
            const list = data.shots.filter((s) => s.projectId === p.id);
            const done = list.filter((s) => s.status === 'Approved' || s.status === 'Shot').length;
            const pct = list.length ? (done / list.length) * 100 : 0;
            return (
              <Link key={p.id} to={`/projects/${p.id}`} onClick={() => setProjectId(p.id)} className="flex items-center gap-4 border-b border-line py-3">
                <Cover project={p} className="h-14 w-24 shrink-0 rounded" />
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex justify-between gap-2 text-sm"><strong className="truncate">{p.title}</strong><span className="text-muted">{Math.round(pct)}% of shots approved</span></div>
                  <Bar value={pct} label={`${p.title} progress`} tone="bg-ok" />
                </div>
              </Link>
            );
          })}
          <h2 className="mb-3 mt-8 text-xl font-semibold">Recent activity</h2>
          <ul className="space-y-2 text-sm">
            {[...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((a) => (
              <li key={a.id} className="flex gap-3"><time className="w-16 shrink-0 text-muted">{new Date(a.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</time>{a.text}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-semibold">Upcoming shoot dates</h2>
          {upcoming.length === 0 && <p className="text-sm text-muted">Nothing scheduled.</p>}
          {upcoming.map((d) => (
            <Link to="/schedule" key={d.id} onClick={() => setProjectId(d.projectId)} className="mb-2 flex gap-4 rounded-lg border-l-4 border-accent bg-card p-3">
              <div className="w-12 text-center"><div className="font-display text-2xl font-semibold">{Number(d.date.slice(8))}</div><div className="text-xs text-muted">{new Date(d.date + 'T00:00').toLocaleString('en', { month: 'short' })}</div></div>
              <div className="text-sm"><strong>{d.location}</strong><p className="text-muted">Call {d.callTime} · {d.sceneIds.length} scene(s) · {d.crewIds.length} crew</p></div>
            </Link>
          ))}
          <h2 className="mb-3 mt-8 text-xl font-semibold">Budget overview</h2>
          <Bar value={est ? (spent / est) * 100 : 0} label="Budget used" tone={spent > est ? 'bg-warn' : 'bg-accent'} />
          <p className="mt-2 text-sm text-muted">{est ? `${Math.round((spent / est) * 100)}% of the ${project?.title} budget used.` : 'No budget set for this project.'}</p>
        </section>
      </div>
    </div>
  );
}
