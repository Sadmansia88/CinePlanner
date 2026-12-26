import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { Sparkles, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { analyse, generateImage } from '../lib/api';
import { LANGUAGES, RATIOS, SIZES, type Analysis, type SceneBrief, type ShotPlan } from '../../shared/types';
import type { Shot } from '../lib/types';
import { readImage, uid } from '../lib/utils';
import { Button, Empty, Page } from '../components/ui';
import Frame from '../components/Frame';

const EXAMPLE_BN = 'রাতের বেলা একটি যুবক ছাদে একা বসে আছে। সে শুনতে পায় কেউ তার নাম ধরে ডাকছে এবং ধীরে ধীরে ঘুরে তাকায়।';
const EXAMPLE = 'A young man is sitting alone on a rooftop at night. He hears someone calling his name and slowly turns around.';

export default function Generator() {
  const { data, project, health, update, toast, canEdit } = useStore();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const scenes = data.scenes.filter((s) => s.projectId === project?.id).sort((a, b) => a.order - b.order);
  const start = scenes.find((s) => s.id === params.get('scene'));
  const [sceneId, setSceneId] = useState(start?.id ?? '');
  const [brief, setBrief] = useState<SceneBrief>({
    description: start?.script ?? '', mood: 'Mystery', visualStyle: 'Naturalistic', aspectRatio: '2.39:1', complexity: 'Standard',
    language: 'Auto', instructions: '', characters: start?.characters ?? '', location: start?.location ?? '',
  });
  const [refs, setRefs] = useState<string[]>(start?.references ?? []);
  const [style, setStyle] = useState<'previs' | 'sketch'>('previs');
  const [result, setResult] = useState<(Analysis & { demo: boolean }) | null>(null);
  const [frames, setFrames] = useState<Shot[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const set = (patch: Partial<SceneBrief>) => setBrief((b) => ({ ...b, ...patch }));

  if (!project) return <Page title="AI Shot Generator"><Empty title="Create a project first" /></Page>;

  const toShot = (s: ShotPlan, i: number): Shot => ({ ...s, id: uid(), projectId: project.id, sceneId: '', order: i, status: 'Draft', style, aspectRatio: brief.aspectRatio, notes: [] });

  async function run() {
    if (brief.description.trim().length < 15) return setError('Describe the scene in at least a sentence.');
    setBusy('Reading the scene…'); setError('');
    try {
      const a = await analyse(brief, refs, health);
      setResult(a); setFrames(a.shots.map(toShot));
    } catch (e) { setError((e as Error).message); }
    setBusy('');
  }

  async function renderFrame(f: Shot) {
    const prompt = [f.description, `${f.size} shot, ${f.angle}, ${f.lens}`, f.composition, f.lighting, `Visual style: ${brief.visualStyle}. Mood: ${brief.mood}.`,
      brief.characters && `Characters (keep identical in every frame): ${brief.characters}`, brief.location && `Location (keep identical): ${brief.location}`].filter(Boolean).join('. ');
    const image = await generateImage(prompt, f.style, f.aspectRatio);
    setFrames((l) => l.map((x) => (x.id === f.id ? { ...x, image, imageKind: 'ai' } : x)));
  }
  async function render(list: Shot[]) {
    setError('');
    try {
      for (const [i, f] of list.entries()) { setBusy(`Generating frame ${i + 1} of ${list.length}…`); await renderFrame(f); }
    } catch (e) { setError((e as Error).message); }
    setBusy('');
  }

  function save() {
    const target = scenes.find((s) => s.id === sceneId);
    const id = target?.id ?? uid();
    update((w) => {
      const base = w.shots.filter((s) => s.sceneId === id).length;
      return {
        ...w,
        scenes: target ? w.scenes : [...w.scenes, { id, projectId: project!.id, number: Math.max(0, ...scenes.map((s) => s.number)) + 1, heading: result!.environment, script: brief.description, location: brief.location, characters: brief.characters || result!.characters.join(', '), order: scenes.length, references: refs }],
        shots: [...w.shots, ...frames.map((f, i) => ({ ...f, sceneId: id, order: base + i }))],
      };
    }, `${frames.length} shots added from ${result!.demo ? 'demo engine' : 'AI analysis'}`);
    toast('Saved to shot list');
    nav('/shots');
  }

  const bangla = /[\u0980-\u09FF]/.test(result?.shots[0]?.description ?? '');

  const select = (label: string, key: keyof SceneBrief, options: readonly string[]) => (
    <label className="label">{label}
      <select className="field mt-1" value={brief[key]} onChange={(e) => set({ [key]: e.target.value })}>{options.map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  );

  return (
    // This workspace is always dark, like a grading suite, in either theme.
    <div className="dark min-h-[calc(100vh-3.5rem)] bg-bg text-fg">
      <div className="grid xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="p-4 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-3xl font-semibold">AI Shot Generator</h1>
            <span className={`rounded border px-2 py-1 text-xs font-semibold ${health.ai ? 'border-ok text-ok-text' : 'border-accent text-accent-text'}`}>
              {health.ai && (!auth || auth.currentUser) ? 'AI connected' : 'DEMO MODE — rule-based, no AI model'}
            </span>
          </div>
          <label className="mt-6 block">
            <span className="label">The scene</span>
            <textarea value={brief.description} onChange={(e) => set({ description: e.target.value })} rows={7} maxLength={4000}
              placeholder="Write what happens, as you imagine it…" className="mt-2 w-full resize-y border-0 border-l-4 border-accent bg-transparent py-1 pl-5 font-display text-2xl leading-relaxed placeholder:text-muted/60" />
          </label>
          <div className="mt-2 flex justify-between text-xs text-muted">
            <button className="underline" onClick={() => set({ description: EXAMPLE })}>Use the rooftop example</button>
            <button className="mr-auto ml-4 underline" lang="bn" onClick={() => set({ description: EXAMPLE_BN })}>বাংলা উদাহরণ</button>
            <span>{brief.description.length}/4000</span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="label">Character references<input className="field mt-1" maxLength={600} placeholder="Rayan, 20s, grey shawl" value={brief.characters} onChange={(e) => set({ characters: e.target.value })} /></label>
            <label className="label">Location reference<input className="field mt-1" maxLength={300} placeholder="Old Town rooftop, water tank" value={brief.location} onChange={(e) => set({ location: e.target.value })} /></label>
            <label className="label sm:col-span-2">Cinematic instructions<input className="field mt-1" maxLength={600} placeholder="No handheld. Keep the caller unseen." value={brief.instructions} onChange={(e) => set({ instructions: e.target.value })} /></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-md border border-dashed border-line px-3 py-2 text-sm focus-within:outline-2">
              + Scene reference image
              <input type="file" accept="image/*" className="sr-only" disabled={refs.length >= 4} onChange={(e) => e.target.files?.[0] && readImage(e.target.files[0], 768).then((r) => setRefs((l) => [...l, r])).catch((er) => toast(er.message, true))} />
            </label>
            {refs.map((r, i) => <button key={i} aria-label={`Remove reference ${i + 1}`} title="Remove" onClick={() => setRefs(refs.filter((_, j) => j !== i))}><img src={r} alt={`Reference ${i + 1}`} className="h-12 w-20 rounded object-cover" /></button>)}
          </div>
        </section>

        <aside aria-label="Generation controls" className="flex flex-col gap-4 border-line bg-sidebar p-5 xl:border-l">
          {select('Output language', 'language', LANGUAGES)}
          {!(health.ai && (!auth || auth.currentUser)) && <p className="-mt-2 text-xs text-muted">Demo mode follows the script of your text.</p>}
          {select('Mood', 'mood', ['Mystery', 'Tense', 'Melancholy', 'Romantic', 'Hopeful', 'Comic', 'Calm'])}
          {select('Visual style', 'visualStyle', ['Naturalistic', 'Film noir', 'Documentary', 'Warm nostalgic', 'High contrast', 'Minimalist'])}
          <fieldset><legend className="label mb-1">Aspect ratio</legend>
            <div className="flex flex-wrap gap-1.5">{RATIOS.map((r) => <Button key={r} variant={brief.aspectRatio === r ? 'primary' : 'ghost'} aria-pressed={brief.aspectRatio === r} onClick={() => set({ aspectRatio: r })}>{r}</Button>)}</div>
          </fieldset>
          {select('Shot complexity', 'complexity', ['Simple', 'Standard', 'Complex'])}
          <label className="label">Storyboard style
            <select className="field mt-1" value={style} onChange={(e) => { const v = e.target.value as 'previs' | 'sketch'; setStyle(v); setFrames((l) => l.map((f) => ({ ...f, style: v }))); }}>
              <option value="previs">Cinematic colour</option><option value="sketch">Black-and-white sketch</option>
            </select>
          </label>
          <label className="label">Add to scene
            <select className="field mt-1" value={sceneId} onChange={(e) => setSceneId(e.target.value)}>
              <option value="">Create a new scene</option>{scenes.map((s) => <option key={s.id} value={s.id}>{s.number}. {s.heading}</option>)}
            </select>
          </label>
          <Button variant="creative" className="py-3 text-base" disabled={!!busy} onClick={run}><Sparkles size={18} />{result ? 'Divide again' : 'Divide into shots'}</Button>
          <p role="status" className="text-sm text-accent-text">{busy}</p>
          {error && <p role="alert" className="text-sm text-warn-text">{error}</p>}
        </aside>
      </div>

      {busy && !result && (
        <div aria-hidden className="border-t border-line p-4 sm:p-8">
          <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer aspect-video rounded-sm" />)}</div>
        </div>
      )}
      {result && (
        <section lang={bangla ? 'bn' : 'en'} className="rise border-t border-line p-4 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold">{result.environment}</h2>
              <p className="text-sm text-muted">{result.characters.join(', ')} · {result.emotionalArc} · {frames.reduce((a, f) => a + f.duration, 0)}s</p>
              <ul className="mt-2 text-sm text-info-text">{result.continuityNotes.map((n) => <li key={n}>— {n}</li>)}</ul>
            </div>
            <div className="flex gap-2">
              {health.images && <Button disabled={!!busy} onClick={() => render(frames.filter((f) => !f.image))}>Generate all images</Button>}
              <Button variant="primary" disabled={!frames.length || !canEdit || !!busy} onClick={save}>Save {frames.length} shots</Button>
            </div>
          </div>
          {!health.images && <p className="mt-3 text-xs text-muted">Frames below are drawn blocking diagrams, not AI images. Connect an image API to generate artwork.</p>}
          <ol className="mt-6 grid gap-x-6 gap-y-10 md:grid-cols-2 2xl:grid-cols-3">
            {frames.map((f, i) => (
              <li key={f.id} className="rise" style={{ animationDelay: `${Math.min(i, 12) * 70}ms` }}>
                <div className="rounded-sm border border-line bg-black p-1.5"><Frame shot={f} /></div>
                <div className="mt-2 flex items-center justify-between">
                  <h3 className="font-semibold"><span className="mr-2 text-accent-text">{String(i + 1).padStart(2, '0')}</span>
                    <select aria-label={`Shot ${i + 1} size`} className="bg-bg" value={f.size} onChange={(e) => setFrames((l) => l.map((x) => (x.id === f.id ? { ...x, size: e.target.value as Shot['size'] } : x)))}>{SIZES.map((s) => <option key={s}>{s}</option>)}</select>
                  </h3>
                  <span className="flex gap-1">
                    {health.images && <Button variant="quiet" disabled={!!busy} onClick={() => render([f])}>Image</Button>}
                    <Button variant="quiet" aria-label={`Discard shot ${i + 1}`} onClick={() => setFrames((l) => l.filter((x) => x.id !== f.id))}><Trash2 size={15} /></Button>
                  </span>
                </div>
                <textarea aria-label={`Shot ${i + 1} description`} className="field mt-1" rows={2} value={f.description} onChange={(e) => setFrames((l) => l.map((x) => (x.id === f.id ? { ...x, description: e.target.value } : x)))} />
                <p className="mt-2 text-xs text-info-text">{f.angle} · {f.movement} · {f.lens} · {f.depthOfField} DOF · {f.duration}s · {f.transition}</p>
                <p className="text-xs text-muted">{f.composition}. {f.lighting}. {f.screenDirection}.</p>
                <p className="mt-2 border-l-2 border-creative pl-3 text-sm"><strong>Why: </strong>{f.rationale}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
