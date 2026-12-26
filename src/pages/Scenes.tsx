import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { Scene } from '../lib/types';
import { uid } from '../lib/utils';
import { readScript, splitScenes } from '../lib/script';
import { Button, Empty, FormModal, Page } from '../components/ui';

export default function Scenes() {
  const { data, project, upsert, update, canEdit, toast } = useStore();
  const scenes = data.scenes.filter((s) => s.projectId === project?.id).sort((a, b) => a.order - b.order);
  const [sel, setSel] = useState('');
  const [editing, setEditing] = useState<Scene | null>(null);
  const scene = scenes.find((s) => s.id === sel) ?? scenes[0];
  const shots = data.shots.filter((s) => s.sceneId === scene?.id);

  const blank = (heading = 'INT. LOCATION — DAY', script = '', n = 0): Scene => ({
    id: uid(), projectId: project!.id, number: Math.max(0, ...scenes.map((s) => s.number)) + 1 + n, heading, script, location: '', characters: '', order: scenes.length + n, references: [],
  });
  const swap = (i: number, j: number) => update((w) => ({ ...w, scenes: w.scenes.map((s) => (s.id === scenes[i].id ? { ...s, order: j } : s.id === scenes[j].id ? { ...s, order: i } : s)) }));

  /** Turn a PDF or text screenplay into scenes. */
  async function importScript(file: File) {
    if (file.size > 10_000_000) return toast('Script file must be under 10 MB.', true);
    try {
      const parts = splitScenes(await readScript(file)).slice(0, 200);
      if (!parts.length) return toast('No scene headings found. Start each scene with INT., EXT., Scene 1 or দৃশ্য ১.', true);
      const added = parts.map((p, i) => blank(p.heading, p.script, i));
      update((w) => ({ ...w, scenes: [...w.scenes, ...added] }), `${added.length} scenes imported from script`);
      toast(`Imported ${added.length} scenes`);
    } catch (e) {
      console.error(e);
      toast('Could not read that file.', true);
    }
  }

  return (
    <Page title="Scene Manager" kicker="Script and scene order" actions={project && <>
      <label className="cursor-pointer rounded-md border border-line px-3 py-1.5 text-sm font-semibold focus-within:outline-2">Upload script (PDF / TXT)
        <input type="file" accept=".pdf,.txt,.fountain,text/plain,application/pdf" className="sr-only" disabled={!canEdit} onChange={(e) => { if (e.target.files?.[0]) importScript(e.target.files[0]); e.target.value = ''; }} /></label>
      <Button variant="primary" disabled={!canEdit} onClick={() => setEditing(blank())}><Plus size={16} />New scene</Button>
    </>}>
      {!scene ? <Empty title="No scenes yet">Add a scene, or upload your script as PDF or text.</Empty> : (
        <div className="grid gap-8 md:grid-cols-[18rem_1fr]">
          <ol className="border-t border-line">
            {scenes.map((s, i) => (
              <li key={s.id} className={`flex items-center border-b border-line ${s.id === scene.id ? 'bg-accent/10' : ''}`}>
                <button className="flex flex-1 gap-3 p-3 text-left" onClick={() => setSel(s.id)}><span className="font-display text-lg font-bold text-accent-text">{s.number}</span><span className="text-sm font-semibold">{s.heading}</span></button>
                <span className="flex flex-col pr-1 text-muted">
                  <button aria-label={`Move scene ${s.number} up`} disabled={!i || !canEdit} className="disabled:opacity-30" onClick={() => swap(i, i - 1)}><ArrowUp size={14} /></button>
                  <button aria-label={`Move scene ${s.number} down`} disabled={i === scenes.length - 1 || !canEdit} className="disabled:opacity-30" onClick={() => swap(i, i + 1)}><ArrowDown size={14} /></button>
                </span>
              </li>
            ))}
          </ol>
          {/* Screenplay page */}
          <article className="panel mx-auto w-full max-w-2xl p-8 sm:p-12">
            <h2 className="font-mono text-base font-bold uppercase">{scene.number}. {scene.heading}</h2>
            <p className="mt-6 whitespace-pre-wrap font-mono text-sm leading-7">{scene.script || 'No action written yet.'}</p>
            <dl className="mt-8 grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm">
              <div><dt className="label">Characters</dt><dd>{scene.characters || '—'}</dd></div>
              <div><dt className="label">Location</dt><dd>{scene.location || '—'}</dd></div>
              <div><dt className="label">Shots</dt><dd>{shots.length}</dd></div>
            </dl>
            <div className="mt-6 flex gap-2">
              <Button disabled={!canEdit} onClick={() => setEditing(scene)}>Edit scene</Button>
              <Link to={`/generator?scene=${scene.id}`} className="rounded-md bg-creative px-3 py-1.5 text-sm font-semibold text-on-accent">Divide into shots</Link>
            </div>
          </article>
        </div>
      )}
      {editing && (
        <FormModal title="Scene" initial={editing} onClose={() => setEditing(null)}
          fields={[{ key: 'number', label: 'Scene number', type: 'number' }, { key: 'heading', label: 'Heading', required: true }, { key: 'location', label: 'Shooting location' }, { key: 'characters', label: 'Characters' }, { key: 'script', label: 'Action and dialogue', type: 'textarea' }]}
          onSave={(s) => { upsert('scenes', s, `Scene ${s.number} saved`); setSel(s.id); }}
          onDelete={scenes.some((s) => s.id === editing.id) ? () => update((w) => ({ ...w, scenes: w.scenes.filter((s) => s.id !== editing.id), shots: w.shots.filter((s) => s.sceneId !== editing.id), days: w.days.map((d) => (d.sceneIds.includes(editing.id) ? { ...d, sceneIds: d.sceneIds.filter((x) => x !== editing.id) } : d)) })) : undefined} />
      )}
    </Page>
  );
}
