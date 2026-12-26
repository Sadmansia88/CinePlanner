import type { Analysis, SceneBrief } from '../../shared/types';
import { analyseDemo } from '../engine/demoEngine';
import { auth } from './firebase';

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export interface Health { ai: boolean; images: boolean }

export async function getHealth(): Promise<Health> {
  try {
    const r = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(BASE ? 70_000 : 4000) });
    if (!r.ok) throw new Error();
    const j = await r.json();
    return { ai: j.ai === true, images: j.images === true };
  } catch {
    return { ai: false, images: false };
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const token = await auth?.currentUser?.getIdToken();
  const r = await fetch(`${BASE}/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `Request failed (${r.status})`);
  return j as T;
}

export async function analyse(brief: SceneBrief, references: string[], health: Health): Promise<Analysis & { demo: boolean }> {
  // A hosted AI server only accepts signed-in people, so guests get the demo engine.
  if (health.ai && (!auth || auth.currentUser)) return { ...(await post<Analysis>('analyze', { ...brief, references })), demo: false };
  await new Promise((r) => setTimeout(r, 500));
  return { ...analyseDemo(brief), demo: true };
}

export const generateImage = (prompt: string, style: string, aspectRatio: string, reference?: string) =>
  post<{ image: string }>('image', { prompt, style, aspectRatio, reference }).then((r) => r.image);
