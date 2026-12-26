import type { Project, Workspace } from './types';

export interface Task { label: string; phase: 'Development' | 'Pre-production' | 'Production' | 'Wrap'; done: number; todo: string; to: string }

/** What is finished and what is pending, worked out from the project's own data. */
export function projectTasks(data: Workspace, p: Project): Task[] {
  const mine = <T extends { projectId: string }>(l: T[]) => l.filter((x) => x.projectId === p.id);
  const scenes = mine(data.scenes), shots = mine(data.shots), days = mine(data.days);
  const share = (n: number, of: number) => (of ? n / of : 0);
  const filled = [p.logline, p.director, p.dp].filter(Boolean).length;
  const withShots = scenes.filter((s) => shots.some((x) => x.sceneId === s.id)).length;
  const scheduled = scenes.filter((s) => days.some((d) => d.sceneIds.includes(s.id))).length;
  const approved = shots.filter((s) => s.status === 'Approved' || s.status === 'Shot').length;
  const shot = shots.filter((s) => s.status === 'Shot').length;
  const wrapped = p.status === 'Wrapped';
  return [
    { label: 'Project details', phase: 'Development', done: filled / 3, todo: 'Add logline, director and cinematographer', to: `/projects/${p.id}` },
    { label: 'Scenes', phase: 'Development', done: scenes.length ? 1 : 0, todo: 'Add scenes or upload your script', to: '/scenes' },
    { label: 'Shot list', phase: 'Pre-production', done: share(withShots, scenes.length), todo: scenes.length ? `${scenes.length - withShots} scene(s) have no shots yet` : 'Add scenes first, then divide them into shots', to: '/generator' },
    { label: 'Shot approval', phase: 'Pre-production', done: share(approved, shots.length), todo: shots.length ? `${shots.length - approved} shot(s) waiting for approval` : 'No shots to approve yet', to: '/shots' },
    { label: 'Crew', phase: 'Pre-production', done: mine(data.members).length ? 1 : 0, todo: 'Add your team members', to: '/team' },
    { label: 'Budget', phase: 'Pre-production', done: mine(data.budget).some((b) => b.estimated > 0) ? 1 : 0, todo: 'Set a budget', to: '/budget' },
    { label: 'Shoot schedule', phase: 'Production', done: share(scheduled, scenes.length), todo: scenes.length ? `${scenes.length - scheduled} scene(s) not scheduled` : 'Schedule shoot days', to: '/schedule' },
    { label: 'Shooting', phase: 'Production', done: wrapped ? 1 : share(shot, shots.length), todo: shots.length ? `${shots.length - shot} shot(s) still to film` : 'Nothing filmed yet', to: '/shots' },
    { label: 'Final video', phase: 'Wrap', done: (p.videos?.length || wrapped) ? 1 : 0, todo: 'Upload the video or mark the project Wrapped', to: `/projects/${p.id}` },
  ];
}

export const percentOf = (tasks: Task[]) => (tasks.length ? Math.round((tasks.reduce((a, t) => a + t.done, 0) / tasks.length) * 100) : 0);
export const PHASES = ['Development', 'Pre-production', 'Production', 'Wrap'] as const;
