import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import type { User } from 'firebase/auth';
import { db, storage } from './firebase';
import { COLLECTIONS, emptyWorkspace, type Member, type Project, type Workspace } from './types';
import { seedWorkspace } from './seed';
import { uid } from './utils';

export interface Repo {
  load(): Promise<Workspace>;
  /** Persist the difference between two states. */
  save(prev: Workspace, next: Workspace): Promise<void>;
}

/* ---------- Demo mode: IndexedDB in this browser ---------- */
function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('cineplanner', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', mode);
      const req = run(tx.objectStore('kv'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = () => reject(tx.error);
    };
  });
}

export const localRepo: Repo = {
  async load() {
    const saved = await idb<Workspace | undefined>('readonly', (s) => s.get('ws'));
    return saved ? { ...emptyWorkspace(), ...saved } : seedWorkspace();
  },
  async save(_prev, next) {
    await idb('readwrite', (s) => s.put(next, 'ws'));
  },
};

/* ---------- Firebase mode ----------
 * projects/{projectId}            project + access lists
 * projects/{projectId}/{coll}/{id}
 * users/{uid}/equipment/{id}      personal equipment database
 */
export function firestoreRepo(user: User): Repo {
  const database = db!;
  const email = user.emailVerified ? (user.email ?? '').toLowerCase() : '';
  const owners = new Map<string, string>();
  const childColls = COLLECTIONS.filter((c) => c !== 'projects' && c !== 'equipment');
  const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

  async function uploadImages(value: unknown, projectId: string): Promise<unknown> {
    if (typeof value === 'string' && value.startsWith('data:image/')) {
      const r = ref(storage!, `projects/${projectId}/${uid()}`);
      await uploadString(r, value, 'data_url');
      return getDownloadURL(r);
    }
    if (Array.isArray(value)) return Promise.all(value.map((v) => uploadImages(v, projectId)));
    if (value && typeof value === 'object')
      return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await uploadImages(v, projectId)])));
    return value;
  }

  const accessFields = (p: Project, members: Member[]) => {
    const mine = members.filter((m) => m.projectId === p.id && m.email);
    const all = mine.map((m) => m.email.toLowerCase());
    return { ownerId: owners.get(p.id) ?? user.uid, memberEmails: all, editorEmails: mine.filter((m) => m.access === 'Editor').map((m) => m.email.toLowerCase()) };
  };

  return {
    async load() {
      const w = emptyWorkspace();
      const base = collection(database, 'projects');
      const snaps = await Promise.all([
        getDocs(query(base, where('ownerId', '==', user.uid))),
        ...(email ? [getDocs(query(base, where('memberEmails', 'array-contains', email)))] : []),
      ]);
      const found = new Map(snaps.flatMap((s) => s.docs.map((d) => [d.id, d.data()] as const)));
      for (const [id, data] of found) {
        const { ownerId, memberEmails, editorEmails, ...project } = data;
        owners.set(id, ownerId);
        w.projects.push(project as Project);
        await Promise.all(childColls.map(async (c) => {
          const s = await getDocs(collection(database, 'projects', id, c));
          (w[c] as unknown[]).push(...s.docs.map((d) => d.data()));
        }));
      }
      const eq = await getDocs(collection(database, 'users', user.uid, 'equipment'));
      w.equipment = eq.docs.map((d) => d.data()) as Workspace['equipment'];
      return w;
    },
    async save(prev, next) {
      // Projects first: child rules depend on the parent document.
      for (const p of next.projects) {
        const before = prev.projects.find((x) => x.id === p.id);
        const access = accessFields(p, next.members);
        if (before === p && JSON.stringify(accessFields(p, prev.members)) === JSON.stringify(access)) continue;
        const isOwner = access.ownerId === user.uid;
        // The cover stays inline in the document, so it works without Cloud Storage.
        const { cover, ...rest } = p;
        const body = clean({ ...((await uploadImages(rest, p.id)) as object), ...(cover !== undefined && { cover }) });
        if (!owners.has(p.id)) {
          await setDoc(doc(database, 'projects', p.id), { ...body, ...access });
          owners.set(p.id, user.uid);
        } else {
          await setDoc(doc(database, 'projects', p.id), isOwner ? { ...body, ...access } : body, { merge: true });
        }
      }
      for (const c of COLLECTIONS) {
        if (c === 'projects') continue;
        const before = new Map(prev[c].map((x) => [x.id, x]));
        const path = (x: { id: string; projectId?: string }) =>
          c === 'equipment' ? doc(database, 'users', user.uid, 'equipment', x.id) : doc(database, 'projects', x.projectId!, c, x.id);
        for (const item of next[c]) {
          if (before.get(item.id) !== item) {
            // Journal photos are small and stay inline, so they work without Cloud Storage.
            const body = c === 'journal' ? item : await uploadImages(item, (item as { projectId?: string }).projectId ?? 'shared');
            await setDoc(path(item), clean(body) as object);
          }
          before.delete(item.id);
        }
        for (const gone of before.values()) await deleteDoc(path(gone));
      }
      for (const gone of prev.projects.filter((p) => !next.projects.some((x) => x.id === p.id)))
        await deleteDoc(doc(database, 'projects', gone.id));
    },
  };
}
