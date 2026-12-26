import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Collection, Project, Workspace } from './types';
import { localRepo, type Repo } from './repo';
import { getHealth, type Health } from './api';
import { uid } from './utils';

interface Store {
  data: Workspace;
  project: Project | undefined;
  setProjectId(id: string): void;
  health: Health;
  userName: string;
  canEdit: boolean;
  toasts: { id: string; text: string; bad?: boolean }[];
  toast(text: string, bad?: boolean): void;
  update(fn: (w: Workspace) => Workspace, activity?: string): void;
  upsert<K extends Collection>(k: K, item: Workspace[K][number], activity?: string): void;
  remove(k: Collection, id: string): void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ repo = localRepo, userName = 'Demo filmmaker', userEmail = '', children }: { repo?: Repo; userName?: string; userEmail?: string; children: ReactNode }) {
  const [data, setData] = useState<Workspace | null>(null);
  const [error, setError] = useState('');
  const [projectId, setPid] = useState(() => { try { return localStorage.getItem('cp-project') ?? ''; } catch { return ''; } });
  const [health, setHealth] = useState<Health>({ ai: false, images: false });
  const [toasts, setToasts] = useState<Store['toasts']>([]);
  const saved = useRef<Workspace | null>(null);
  const queue = useRef(Promise.resolve());

  const toast = useCallback((text: string, bad?: boolean) => {
    const id = uid();
    setToasts((t) => [...t, { id, text, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  useEffect(() => {
    repo.load().then((w) => { saved.current = w; setData(w); }).catch((e) => setError(String(e.message ?? e)));
    getHealth().then(setHealth);
  }, [repo]);

  useEffect(() => {
    if (!data || data === saved.current) return;
    const prev = saved.current!;
    saved.current = data;
    // Saves run one after another so an older write never overtakes a newer one.
    queue.current = queue.current.then(() => repo.save(prev, data)).catch((e) => toast(`Not saved: ${e.message ?? e}`, true));
  }, [data, repo, toast]);

  if (error) return <p role="alert" className="p-10 text-warn-text">Could not load your workspace: {error}</p>;
  if (!data) return <p className="p-10 text-muted" role="status">Loading your workspace…</p>;

  const project = data.projects.find((p) => p.id === projectId) ?? data.projects[0];
  const me = data.members.find((m) => m.projectId === project?.id && userEmail && m.email.toLowerCase() === userEmail.toLowerCase());
  const canEdit = me?.access !== 'Viewer';

  const update: Store['update'] = (fn, activity) =>
    setData((w) => {
      const next = fn(w!);
      if (!activity || !project) return next;
      return { ...next, activity: [{ id: uid(), projectId: project.id, text: activity, at: new Date().toISOString() }, ...next.activity] };
    });

  const store: Store = {
    data, project, health, userName, canEdit, toasts, toast, update,
    setProjectId(id) { setPid(id); try { localStorage.setItem('cp-project', id); } catch { /* private mode */ } },
    upsert(k, item, activity) {
      update((w) => {
        const list = w[k] as { id: string }[];
        const exists = list.some((x) => x.id === item.id);
        return { ...w, [k]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item] };
      }, activity);
    },
    remove(k, id) {
      update((w) => ({ ...w, [k]: (w[k] as { id: string }[]).filter((x) => x.id !== id) }));
    },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
