import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, GripVertical, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import { ANGLES, MOVES, SIZES, STATUSES } from '../../shared/types';
import type { Shot } from '../lib/types';
import { downloadFile, toCsv, uid } from '../lib/utils';
import { Button, Empty, FormModal, Page, Status, type FieldDef } from '../components/ui';
import Frame from '../components/Frame';

export const SHOT_FIELDS: FieldDef[] = [
  { key: 'size', label: 'Shot size', type: 'select', options: SIZES }, { key: 'angle', label: 'Camera angle', type: 'select', options: ANGLES },
  { key: 'movement', label: 'Movement', type: 'select', options: MOVES }, { key: 'lens', label: 'Lens' },
  { key: 'duration', label: 'Duration (seconds)', type: 'number' }, { key: 'status', label: 'Status', type: 'select', options: STATUSES },
  { key: 'description', label: 'Description', type: 'textarea', required: true }, { key: 'composition', label: 'Composition' },
  { key: 'lighting', label: 'Lighting' }, { key: 'depthOfField', label: 'Depth of field' }, { key: 'screenDirection', label: 'Screen direction' },
  { key: 'transition', label: 'Transition' }, { key: 'rationale', label: 'Why this shot', type: 'textarea' },
];

/** Move an item within one scene and renumber that scene. */
export function reorder(shots: Shot[], dragId: string, dropId: string): Shot[] {
  const drag = shots.find((s) => s.id === dragId), drop = shots.find((s) => s.id === dropId);
  if (!drag || !drop || drag.sceneId !== drop.sceneId || dragId === dropId) return shots;
  const list = shots.filter((s) => s.sceneId === drag.sceneId).sort((a, b) => a.order - b.order);
  const from = list.indexOf(drag), to = list.indexOf(drop);
  list.splice(from, 1); list.splice(to, 0, drag);
  const order = new Map(list.map((s, i) => [s.id, i]));
  return shots.map((s) => (order.has(s.id) && order.get(s.id) !== s.order ? { ...s, order: order.get(s.id)! } : s));
}

export function useProjectShots() {
  const { data, project } = useStore();
  const scenes = data.scenes.filter((s) => s.projectId === project?.id).sort((a, b) => a.order - b.order);
  const shots = scenes.flatMap((sc) =>
    data.shots.filter((s) => s.sceneId === sc.id).sort((a, b) => a.order - b.order)
      .map((s, i) => ({ shot: s, scene: sc, code: `${sc.number}${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i / 26) : ''}` })));
  return { scenes, shots };
}

export default function ShotList() {
  const { project, upsert, remove, update, canEdit } = useStore();
  const { scenes, shots } = useProjectShots();
  const [scene, setScene] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: 'order' | 'size' | 'duration' | 'status' | 'lens'; dir: 1 | -1 }>({ key: 'order', dir: 1 });
  const [editing, setEditing] = useState<Shot | null>(null);
  const [drag, setDrag] = useState('');

  let rows = shots.filter((r) => (!scene || r.scene.id === scene) && (!status || r.shot.status === status) && `${r.shot.description} ${r.shot.size} ${r.shot.lens}`.toLowerCase().includes(q.toLowerCase()));
  if (sort.key !== 'order') {
    const rank = (s: Shot) => (sort.key === 'size' ? SIZES.indexOf(s.size) : sort.key === 'status' ? STATUSES.indexOf(s.status) : sort.key === 'duration' ? s.duration : parseInt(s.lens) || 0);
    rows = [...rows].sort((a, b) => (rank(a.shot) - rank(b.shot)) * sort.dir);
  }
  const manual = sort.key === 'order' && !status && !q && canEdit;
  const move = (a: string, b?: string) => b && update((w) => ({ ...w, shots: reorder(w.shots, a, b) }));
  const th = (label: string, key: typeof sort.key) => (
    <th aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button className="font-semibold" onClick={() => setSort({ key, dir: sort.key === key && sort.dir === 1 ? -1 : 1 })}>{label}{sort.key === key && key !== 'order' ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button>
    </th>
  );
  const blank = (): Shot => {
    const sceneId = scene || scenes[0].id;
    return { id: uid(), projectId: project!.id, sceneId, order: shots.filter((r) => r.scene.id === sceneId).length, status: 'Draft', style: 'previs', aspectRatio: '2.39:1', notes: [], size: 'MS', angle: 'Eye level', movement: 'Static', lens: '35mm', description: '', composition: '', lighting: '', depthOfField: 'Medium', screenDirection: '', transition: 'Cut', duration: 4, rationale: '' };
  };

  return (
    <Page title="Shot List" kicker={`${rows.length} shots · ${rows.reduce((a, r) => a + r.shot.duration, 0)}s`} actions={<>
      <Button onClick={() => downloadFile(`${project?.title}-shot-list.csv`, toCsv([['Shot', 'Scene', 'Size', 'Angle', 'Movement', 'Lens', 'Description', 'Seconds', 'Status'], ...rows.map((r) => [r.code, r.scene.heading, r.shot.size, r.shot.angle, r.shot.movement, r.shot.lens, r.shot.description, r.shot.duration, r.shot.status])]), 'text/csv')}>Export CSV</Button>
      <Button variant="primary" disabled={!scenes.length || !canEdit} onClick={() => setEditing(blank())}><Plus size={16} />Add shot</Button>
    </>}>
      <div className="mb-4 flex flex-wrap gap-2">
        <input aria-label="Filter shots" className="field w-52" placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Scene" className="field w-auto" value={scene} onChange={(e) => setScene(e.target.value)}><option value="">All scenes</option>{scenes.map((s) => <option key={s.id} value={s.id}>{s.number}. {s.heading}</option>)}</select>
        <select aria-label="Status" className="field w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        {sort.key !== 'order' && <Button variant="quiet" onClick={() => setSort({ key: 'order', dir: 1 })}>Back to story order</Button>}
      </div>
      {rows.length === 0 ? <Empty title="No shots here"><Link className="underline" to="/generator">Break down a scene with the generator</Link></Empty> : (
        <div className="panel overflow-x-auto">
          <table className="tbl">
            <thead><tr><th><span className="sr-only">Reorder</span></th>{th('Shot ID', 'order')}<th>Frame</th>{th('Size', 'size')}<th>Angle</th><th>Movement</th>{th('Lens', 'lens')}<th>Description</th>{th('Sec', 'duration')}{th('Status', 'status')}</tr></thead>
            <tbody>
              {rows.map(({ shot: s, code }, i) => (
                <tr key={s.id} draggable={manual} onDragStart={() => setDrag(s.id)} onDragOver={(e) => manual && e.preventDefault()} onDrop={() => move(drag, s.id)} className="hover:bg-raised">
                  <td className="whitespace-nowrap text-muted">{manual && <span className="flex items-center"><GripVertical size={15} className="cursor-grab" />
                    <button aria-label={`Move ${code} up`} className="p-0.5" onClick={() => move(s.id, rows[i - 1]?.shot.id)}><ArrowUp size={13} /></button>
                    <button aria-label={`Move ${code} down`} className="p-0.5" onClick={() => move(s.id, rows[i + 1]?.shot.id)}><ArrowDown size={13} /></button></span>}</td>
                  <td><button className="font-display font-bold text-accent-text underline-offset-2 hover:underline" onClick={() => setEditing(s)} aria-label={`Edit shot ${code}`}>{code}</button></td>
                  <td><div className="w-24"><Frame shot={s} className="rounded-sm" /></div></td>
                  <td className="font-semibold">{s.size}</td><td>{s.angle}</td><td>{s.movement}</td><td className="whitespace-nowrap">{s.lens}</td>
                  <td className="min-w-64">{s.description}</td><td>{s.duration}</td>
                  <td><button disabled={!canEdit} title="Click to advance status" onClick={() => upsert('shots', { ...s, status: STATUSES[(STATUSES.indexOf(s.status) + 1) % STATUSES.length] }, `Shot ${code} status changed`)}><Status value={s.status} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <FormModal title="Shot" fields={SHOT_FIELDS} initial={editing} onClose={() => setEditing(null)} onSave={(s) => upsert('shots', s, 'Shot list updated')} onDelete={() => remove('shots', editing.id)} />}
    </Page>
  );
}
