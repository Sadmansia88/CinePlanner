import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import type { Project } from '../lib/types';
import { readCover, uid } from '../lib/utils';
import { Videos } from '../components/Videos';
import Roadmap from '../components/Roadmap';
import { Bts, Motivation } from '../components/Journal';
import { Bar, Button, Empty, FormModal, Page, Status, type FieldDef } from '../components/ui';
import Cover from '../components/Cover';

const FIELDS: FieldDef[] = [
  { key: 'title', label: 'Title', required: true }, { key: 'genre', label: 'Genre' },
  { key: 'status', label: 'Production status', type: 'select', options: ['Development', 'Pre-production', 'Production', 'Post', 'Wrapped'] },
  { key: 'currency', label: 'Currency', type: 'select', options: ['BDT', 'USD', 'EUR', 'GBP', 'INR'] },
  { key: 'director', label: 'Director' }, { key: 'dp', label: 'Cinematographer' },
  { key: 'logline', label: 'Logline', type: 'textarea' },
];
const blank = (): Project => ({ id: uid(), title: '', genre: '', status: 'Development', director: '', dp: '', logline: '', hue: Math.floor(Math.random() * 360), currency: 'BDT' });

function ProjectForm({ initial, isNew, onClose }: { initial: Project; isNew: boolean; onClose(): void }) {
  const { upsert, update, setProjectId, toast } = useStore();
  const nav = useNavigate();
  return (
    <FormModal title={isNew ? 'New project' : 'Edit project'} fields={FIELDS} initial={initial} onClose={onClose}
      onSave={(p) => { upsert('projects', p, isNew ? `Project “${p.title}” created` : undefined); setProjectId(p.id); }}
      onDelete={isNew ? undefined : () => {
        update((w) => {
          const keep = <T extends { projectId: string }>(l: T[]) => l.filter((x) => x.projectId !== initial.id);
          return { ...w, projects: w.projects.filter((p) => p.id !== initial.id), scenes: keep(w.scenes), shots: keep(w.shots), days: keep(w.days), budget: keep(w.budget), expenses: keep(w.expenses), members: keep(w.members), comments: keep(w.comments), activity: keep(w.activity), journal: keep(w.journal) };
        });
        nav('/projects');
      }}>
      {(v, set) => (
        <label className="label">Cover image
          <input type="file" accept="image/*" className="field mt-1" onChange={(e) => e.target.files?.[0] && readCover(e.target.files[0]).then((cover) => set({ cover })).catch((er) => toast(er.message, true))} />
          {v.cover && <img src={v.cover} alt="Cover preview" className="mt-2 h-28 w-full rounded object-cover" />}
        </label>
      )}
    </FormModal>
  );
}

export function Projects() {
  const { data, setProjectId } = useStore();
  const [creating, setCreating] = useState<Project | null>(null);
  return (
    <Page title="My Projects" kicker={`${data.projects.length} on your slate`} actions={<Button variant="primary" onClick={() => setCreating(blank())}><Plus size={16} />New project</Button>}>
      {data.projects.length === 0 && <Empty title="No films yet">Create your first project to start planning.</Empty>}
      <div className="space-y-8">
        {data.projects.map((p, i) => (
          <Link key={p.id} to={`/projects/${p.id}`} onClick={() => setProjectId(p.id)} className="group grid gap-5 border-b border-line pb-8 md:grid-cols-2">
            <Cover project={p} className={`h-56 rounded-lg ${i % 2 ? 'md:order-2' : ''}`} />
            <div className="self-center">
              <Status value={p.status} />
              <h2 className="mt-2 text-3xl font-semibold group-hover:text-accent-text">{p.title}</h2>
              <p className="text-sm text-muted">{p.genre}</p>
              <p className="mt-3 max-w-md">{p.logline}</p>
              <p className="mt-3 text-sm text-muted">Director {p.director || '—'} · DP {p.dp || '—'}</p>
            </div>
          </Link>
        ))}
      </div>
      {creating && <ProjectForm initial={creating} isNew onClose={() => setCreating(null)} />}
    </Page>
  );
}

export function ProjectWorkspace() {
  const { id } = useParams();
  const { data, setProjectId, upsert, toast, canEdit } = useStore();
  const [editing, setEditing] = useState(false);
  const p = data.projects.find((x) => x.id === id);
  if (!p) return <Page title="Project not found"><Link to="/projects" className="underline">Back to projects</Link></Page>;
  const changeCover = (file: File) =>
    readCover(file).then((cover) => { upsert('projects', { ...p, cover }, `Cover picture changed for “${p.title}”`); toast('Picture updated'); }).catch((e) => toast(e.message, true));
  const count = (l: { projectId: string }[]) => l.filter((x) => x.projectId === p.id).length;
  const shots = data.shots.filter((s) => s.projectId === p.id);
  const pct = shots.length ? (shots.filter((s) => s.status === 'Approved' || s.status === 'Shot').length / shots.length) * 100 : 0;
  return (
    <div className="project-page">
      <div className="ambient no-print" aria-hidden="true"><Cover project={p} className="h-full" /></div>
      <div className="relative">
        <Cover project={p} className="h-64 sm:h-80" />
        {canEdit && (
          <div className="no-print absolute right-3 top-3 flex gap-2">
            <label className="cursor-pointer rounded-md bg-black/70 px-3 py-1.5 text-sm font-semibold text-white focus-within:outline-2">
              Change picture
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { if (e.target.files?.[0]) changeCover(e.target.files[0]); e.target.value = ''; }} />
            </label>
            {p.cover && <button className="rounded-md bg-black/70 px-3 py-1.5 text-sm font-semibold text-white" onClick={() => upsert('projects', { ...p, cover: '' })}>Remove</button>}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-4 pt-16 text-white sm:px-8">
          <h1 className="text-4xl font-semibold sm:text-5xl">{p.title}</h1>
          <p className="text-sm opacity-90">{p.genre}</p>
        </div>
      </div>
      <Page title="Project workspace" actions={<Button onClick={() => setEditing(true)}>Edit project</Button>}>
        <p className="max-w-2xl text-lg">{p.logline}</p>
        <dl className="mt-6 grid gap-4 border-y border-line py-4 sm:grid-cols-4">
          <div><dt className="label">Status</dt><dd><Status value={p.status} /></dd></div>
          <div><dt className="label">Director</dt><dd>{p.director || '—'}</dd></div>
          <div><dt className="label">Cinematographer</dt><dd>{p.dp || '—'}</dd></div>
          <div><dt className="label">Shots approved: {Math.round(pct)}%</dt><dd className="pt-2"><Bar value={pct} label="Progress" tone="bg-ok" /></dd></div>
        </dl>
        <nav aria-label="Project" className="mt-6 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
          {([['/scenes', 'Scenes', count(data.scenes)], ['/shots', 'Shot list', shots.length], ['/storyboards', 'Storyboard', shots.length], ['/schedule', 'Shoot days', count(data.days)], ['/budget', 'Expenses', count(data.expenses)], ['/team', 'Crew', count(data.members)]] as const).map(([to, label, n]) => (
            <Link key={to} to={to} onClick={() => setProjectId(p.id)} className="flex items-baseline justify-between bg-card p-4 hover:bg-raised">
              <span className="font-semibold">{label}</span><span className="font-display text-2xl text-muted">{n}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-10 space-y-10">
          <Roadmap project={p} />
          <Motivation key={`m-${p.id}`} project={p} />
          <Bts key={`b-${p.id}`} project={p} />
          <Videos key={p.id} project={p} />
        </div>
      </Page>
      {editing && <ProjectForm initial={p} isNew={false} onClose={() => setEditing(false)} />}
    </div>
  );
}
