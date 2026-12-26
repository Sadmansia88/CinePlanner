import { useStore } from '../lib/store';
import { STATUSES } from '../../shared/types';
import { isoDate, money, niceDate } from '../lib/utils';
import { Bar, Button, Page } from '../components/ui';
import { useBudget } from './Budget';
import { useProjectShots } from './ShotList';

export default function Reports() {
  const { data, project } = useStore();
  const { rows, estimated, actual, currency } = useBudget();
  const { scenes, shots } = useProjectShots();
  const days = data.days.filter((d) => d.projectId === project?.id).sort((a, b) => a.date.localeCompare(b.date));
  const scheduled = new Set(days.flatMap((d) => d.sceneIds));
  const unscheduled = scenes.filter((s) => !scheduled.has(s.id));
  const empty = scenes.filter((s) => !shots.some((r) => r.scene.id === s.id));
  return (
    <Page title="Production Report" kicker={`${project?.title ?? ''} · ${niceDate(isoDate(new Date()))}`} actions={<Button variant="primary" onClick={() => print()}>Print / save as PDF</Button>}>
      <article className="mx-auto max-w-3xl space-y-8">
        <section>
          <h2 className="border-b-2 border-fg pb-1 text-xl font-semibold">Summary</h2>
          <p className="mt-3 text-lg leading-relaxed">{scenes.length} scenes, {shots.length} planned shots ({Math.round(shots.reduce((a, r) => a + r.shot.duration, 0))} seconds of screen time), {days.length} shoot day(s). {money(actual, currency)} spent of {money(estimated, currency)}.</p>
        </section>
        <section>
          <h2 className="mb-3 border-b border-line pb-1 text-xl font-semibold">Shot status</h2>
          {STATUSES.map((s) => { const n = shots.filter((r) => r.shot.status === s).length; return (
            <div key={s} className="mb-2 grid grid-cols-[6rem_1fr_3rem] items-center gap-3 text-sm"><span>{s}</span><Bar value={shots.length ? (n / shots.length) * 100 : 0} label={s} tone={s === 'Approved' || s === 'Shot' ? 'bg-ok' : 'bg-info'} /><span className="text-right">{n}</span></div>
          ); })}
        </section>
        <section>
          <h2 className="mb-2 border-b border-line pb-1 text-xl font-semibold">Attention needed</h2>
          <ul className="list-disc pl-5">
            {empty.map((s) => <li key={'e' + s.id}>Scene {s.number} has no shots.</li>)}
            {unscheduled.map((s) => <li key={'u' + s.id}>Scene {s.number} is not scheduled.</li>)}
            {rows.filter((r) => r.actual > r.line.estimated).map((r) => <li key={r.line.id}>{r.line.category} is over budget by {money(r.actual - r.line.estimated, currency)}.</li>)}
            {!empty.length && !unscheduled.length && !rows.some((r) => r.actual > r.line.estimated) && <li>No open issues found.</li>}
          </ul>
        </section>
        <section>
          <h2 className="mb-2 border-b border-line pb-1 text-xl font-semibold">Budget by category</h2>
          <table className="tbl"><thead><tr><th>Category</th><th>Estimated</th><th>Actual</th></tr></thead><tbody>{rows.map((r) => <tr key={r.line.id}><td>{r.line.category}</td><td>{money(r.line.estimated, currency)}</td><td>{money(r.actual, currency)}</td></tr>)}</tbody></table>
        </section>
        <section>
          <h2 className="mb-2 border-b border-line pb-1 text-xl font-semibold">Schedule</h2>
          <table className="tbl"><tbody>{days.map((d) => <tr key={d.id}><td>{niceDate(d.date)}</td><td>{d.location}</td><td>{d.callTime}</td><td>{d.sceneIds.length} scene(s)</td></tr>)}</tbody></table>
        </section>
      </article>
    </Page>
  );
}
