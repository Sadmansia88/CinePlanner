import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { generateImage } from '../lib/api';
import { auth } from '../lib/firebase';
import { readImage, uid } from '../lib/utils';
import { Button, Empty, Modal, Page, Status } from '../components/ui';
import Frame from '../components/Frame';
import { reorder, useProjectShots } from './ShotList';

export default function Storyboards() {
  const { upsert, update, health, toast, canEdit } = useStore();
  const { scenes, shots } = useProjectShots();
  const [sceneId, setSceneId] = useState('');
  const [sel, setSel] = useState('');
  const [full, setFull] = useState<number | null>(null);
  const [drag, setDrag] = useState('');
  const [busy, setBusy] = useState(false);
  const scene = scenes.find((s) => s.id === sceneId) ?? scenes[0];
  const list = shots.filter((r) => r.scene.id === scene?.id);
  const current = list.find((r) => r.shot.id === sel) ?? list[0];
  // The hosted AI server only accepts signed-in people.
  const canImage = health.images && (!auth || !!auth.currentUser);

  useEffect(() => {
    if (full === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setFull((i) => Math.min(list.length - 1, i! + 1));
      if (e.key === 'ArrowLeft') setFull((i) => Math.max(0, i! - 1));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [full, list.length]);

  const annotate = (e: MouseEvent<HTMLDivElement>) => {
    if (!canEdit || !current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const note = { id: uid(), x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, text: '' };
    upsert('shots', { ...current.shot, notes: [...current.shot.notes, note] });
  };

  async function generate(drawing?: File) {
    const s = current!.shot;
    setBusy(true);
    try {
      // The image model needs reference pictures under 512px.
      const reference = drawing && await readImage(drawing, 511);
      const made = await generateImage(`${s.description}. ${s.size}, ${s.angle}, ${s.lens}. ${s.composition}. ${s.lighting}. Characters: ${scene.characters}. Location: ${scene.location}`, s.style, s.aspectRatio, reference);
      // Re-compress so the frame stays small enough to save with the project.
      const image = await readImage(new File([await (await fetch(made)).blob()], 'frame', { type: made.slice(5, made.indexOf(';')) }), 1024);
      upsert('shots', { ...s, image, imageKind: 'ai' }, `Frame ${current!.code} generated`);
    } catch (e) { toast((e as Error).message, true); }
    setBusy(false);
  }
  const addReference = (file: File) => readImage(file, 960).then((r) => upsert('scenes', { ...scene, references: [...scene.references, r] })).catch((e) => toast(e.message, true));

  return (
    <Page title="Storyboard Studio" kicker={scene?.heading} actions={<>
      <select aria-label="Scene" className="field w-auto" value={scene?.id ?? ''} onChange={(e) => setSceneId(e.target.value)}>{scenes.map((s) => <option key={s.id} value={s.id}>{s.number}. {s.heading}</option>)}</select>
      <Button disabled={!list.length} onClick={() => setFull(0)}><Maximize2 size={15} />Present</Button>
      <Button disabled={!list.length} onClick={() => print()}>Print board</Button>
    </>}>
      {!current ? <Empty title="No frames yet"><Link to="/generator" className="underline">Generate shots for a scene</Link></Empty> : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div>
            <div className="no-print rounded-lg bg-black p-3">
              <div className="relative cursor-crosshair" onClick={annotate} title="Click to pin a note">
                <Frame shot={current.shot} />
                {current.shot.notes.map((n, i) => <span key={n.id} style={{ left: `${n.x}%`, top: `${n.y}%` }} className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-xs font-bold text-on-accent">{i + 1}</span>)}
              </div>
            </div>
            <ol className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {list.map((r, i) => (
                <li key={r.shot.id} draggable={canEdit} onDragStart={() => setDrag(r.shot.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => update((w) => ({ ...w, shots: reorder(w.shots, drag, r.shot.id) }))}>
                  <button onClick={() => setSel(r.shot.id)} aria-pressed={r.shot.id === current.shot.id} aria-label={`Select frame ${r.code}`} className={`block w-full border-2 ${r.shot.id === current.shot.id ? 'border-accent' : 'border-line'}`}><Frame shot={r.shot} /></button>
                  <p className="mt-1 flex justify-between text-xs"><strong>{r.code} · {r.shot.size}</strong>
                    <span className="no-print"><button aria-label={`Move ${r.code} earlier`} disabled={!i || !canEdit} className="px-1 disabled:opacity-30" onClick={() => update((w) => ({ ...w, shots: reorder(w.shots, r.shot.id, list[i - 1].shot.id) }))}><ChevronLeft size={14} /></button>
                      <button aria-label={`Move ${r.code} later`} disabled={i === list.length - 1 || !canEdit} className="px-1 disabled:opacity-30" onClick={() => update((w) => ({ ...w, shots: reorder(w.shots, r.shot.id, list[i + 1].shot.id) }))}><ChevronRight size={14} /></button></span>
                  </p>
                  <p className="text-xs text-muted">{r.shot.description}</p>
                </li>
              ))}
            </ol>
          </div>
          <aside className="no-print space-y-5 lg:border-l lg:border-line lg:pl-6">
            <div>
              <div className="flex items-center justify-between"><h2 className="text-2xl font-semibold">{current.code}</h2><Status value={current.shot.status} /></div>
              <p className="mt-1 text-sm">{current.shot.description}</p>
              <p className="mt-2 text-xs text-info-text">{current.shot.size} · {current.shot.angle} · {current.shot.movement} · {current.shot.lens} · {current.shot.duration}s</p>
              <p className="mt-2 text-xs text-muted">{current.shot.rationale}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!canEdit} onClick={() => upsert('shots', { ...current.shot, status: 'Approved' }, `Frame ${current.code} approved`)}>Approve</Button>
              <Button disabled={!canEdit} onClick={() => upsert('shots', { ...current.shot, style: current.shot.style === 'sketch' ? 'previs' : 'sketch' })}>{current.shot.style === 'sketch' ? 'Colour' : 'Sketch'}</Button>
              {canImage && <Button variant="creative" disabled={busy || !canEdit} onClick={() => generate()}>{busy ? 'Generating…' : 'Generate image'}</Button>}
              {canImage && <label className={`rounded-md border border-accent px-3 py-1.5 text-sm font-semibold focus-within:outline-2 ${busy ? 'opacity-50' : 'cursor-pointer'}`}>My drawing → Image
                <input type="file" accept="image/*" className="sr-only" disabled={busy || !canEdit} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) generate(f); }} />
              </label>}
              <label className="cursor-pointer rounded-md border border-line px-3 py-1.5 text-sm font-semibold focus-within:outline-2">Upload frame
                <input type="file" accept="image/*" className="sr-only" disabled={!canEdit} onChange={(e) => e.target.files?.[0] && readImage(e.target.files[0]).then((image) => upsert('shots', { ...current.shot, image, imageKind: 'upload' })).catch((er) => toast(er.message, true))} />
              </label>
              {current.shot.image && <Button variant="quiet" disabled={!canEdit} onClick={() => { const { image: _i, imageKind: _k, ...rest } = current.shot; upsert('shots', rest); }}>Remove image</Button>}
            </div>
            <div>
              <h3 className="label mb-2">Annotations (click the large frame to add)</h3>
              {current.shot.notes.map((n, i) => (
                <div key={n.id} className="mb-2 flex items-center gap-2 text-sm"><span className="font-bold text-accent-text">{i + 1}</span>
                  <input aria-label={`Note ${i + 1}`} className="field" maxLength={300} value={n.text} placeholder="Note…" onChange={(e) => upsert('shots', { ...current.shot, notes: current.shot.notes.map((x) => (x.id === n.id ? { ...x, text: e.target.value } : x)) })} />
                  <button aria-label={`Delete note ${i + 1}`} onClick={() => upsert('shots', { ...current.shot, notes: current.shot.notes.filter((x) => x.id !== n.id) })}>×</button>
                </div>
              ))}
            </div>
            <div>
              <h3 className="label mb-2">Scene reference images</h3>
              <div className="grid grid-cols-2 gap-2">
                {scene.references.map((r, i) => (
                  <div key={i} className="relative"><img src={r} alt={`Reference ${i + 1}`} className="aspect-video w-full rounded object-cover" />
                    <button aria-label={`Remove reference ${i + 1}`} className="absolute right-1 top-1 rounded bg-black/70 px-1.5 text-white" onClick={() => upsert('scenes', { ...scene, references: scene.references.filter((_, j) => j !== i) })}>×</button></div>
                ))}
                <label className="grid aspect-video cursor-pointer place-items-center rounded border border-dashed border-line text-sm text-muted focus-within:outline-2">+ Add
                  <input type="file" accept="image/*" className="sr-only" disabled={!canEdit} onChange={(e) => e.target.files?.[0] && addReference(e.target.files[0])} /></label>
              </div>
            </div>
          </aside>
        </div>
      )}
      {full !== null && list[full] && (
        <Modal wide title={`${list[full].code} — ${full + 1} of ${list.length}`} onClose={() => setFull(null)}>
          <Frame shot={list[full].shot} />
          <p className="mt-3">{list[full].shot.description}</p>
          <div className="mt-3 flex justify-between"><Button disabled={!full} onClick={() => setFull(full - 1)}>Previous</Button><Button disabled={full === list.length - 1} onClick={() => setFull(full + 1)}>Next</Button></div>
        </Modal>
      )}
    </Page>
  );
}
