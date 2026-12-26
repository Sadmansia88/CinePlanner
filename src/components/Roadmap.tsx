import { Link } from 'react-router-dom';
import type { Project } from '../lib/types';
import { useStore } from '../lib/store';
import { percentOf, PHASES, projectTasks } from '../lib/progress';
import { Bar } from './ui';

export default function Roadmap({ project }: { project: Project }) {
  const { data, setProjectId } = useStore();
  const tasks = projectTasks(data, project);
  const total = percentOf(tasks);
  const pending = tasks.filter((t) => t.done < 1);
  return (
    <section aria-label="Progress and roadmap" className="panel space-y-5 p-5">
      <div className="flex flex-wrap items-center gap-5">
        <div role="img" aria-label={`${total}% complete`} className="grid size-24 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(var(--accent) ${total * 3.6}deg, var(--line) 0)` }}>
          <div className="grid size-[4.6rem] place-items-center rounded-full bg-card font-display text-2xl font-semibold">{total}%</div>
        </div>
        <div><h2 className="text-2xl font-semibold">Progress &amp; Roadmap</h2>
          <p className="text-sm text-muted">{pending.length ? `${pending.length} task(s) still pending.` : 'Everything is complete. That’s a wrap!'}</p></div>
      </div>
      <ol className="grid gap-3 sm:grid-cols-4">
        {PHASES.map((phase, i) => {
          const value = percentOf(tasks.filter((t) => t.phase === phase));
          return (
            <li key={phase} className={`rounded-lg border-t-4 p-3 ${value === 100 ? 'border-ok' : value ? 'border-accent' : 'border-line'}`}>
              <p className="label">Step {i + 1}</p><p className="font-semibold">{phase}</p>
              <p className="mb-1 font-display text-xl">{value}%</p><Bar value={value} label={`${phase} progress`} tone={value === 100 ? 'bg-ok' : 'bg-accent'} />
            </li>
          );
        })}
      </ol>
      <div className="space-y-2" aria-label="Roadmap graph">
        {tasks.map((t) => (
          <div key={t.label} className="grid grid-cols-[8.5rem_1fr_2.75rem] items-center gap-3 text-sm">
            <span className="truncate">{t.label}</span><Bar value={t.done * 100} label={t.label} tone={t.done === 1 ? 'bg-ok' : 'bg-accent'} /><span className="text-right tabular-nums text-muted">{Math.round(t.done * 100)}%</span>
          </div>
        ))}
      </div>
      {pending.length > 0 && (
        <div><h3 className="mb-1 font-semibold">Pending</h3>
          <ul className="divide-y divide-line text-sm">
            {pending.map((t) => <li key={t.label}><Link to={t.to} onClick={() => setProjectId(project.id)} className="flex justify-between gap-3 py-2 hover:underline"><span>{t.todo}</span><span aria-hidden="true">→</span></Link></li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
