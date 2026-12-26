import type { ShotPlan, ShotStatus } from '../../shared/types';

export interface Note { id: string; x: number; y: number; text: string }
export interface Project {
  videos?: { id: string; name: string; url: string; size: number }[];
  id: string; title: string; genre: string; status: 'Development' | 'Pre-production' | 'Production' | 'Post' | 'Wrapped';
  director: string; dp: string; cover?: string; logline: string; hue: number; currency: string;
}
export interface Scene {
  id: string; projectId: string; number: number; heading: string; script: string; location: string;
  characters: string; order: number; references: string[];
}
export interface Shot extends ShotPlan {
  id: string; projectId: string; sceneId: string; order: number; status: ShotStatus;
  image?: string; imageKind?: 'ai' | 'upload'; style: 'previs' | 'sketch'; aspectRatio: string; notes: Note[];
}
export interface ShootDay {
  id: string; projectId: string; date: string; callTime: string; wrapTime: string; location: string;
  sceneIds: string[]; crewIds: string[]; equipmentIds: string[]; notes: string;
}
export interface Equipment {
  id: string; kind: 'Camera' | 'Lens' | 'Light' | 'Grip' | 'Audio'; name: string; spec: string;
  dayRate: number; available: boolean;
}
export interface BudgetLine { id: string; projectId: string; category: string; estimated: number }
export interface Expense { id: string; projectId: string; date: string; category: string; description: string; amount: number }
export interface Member { id: string; projectId: string; name: string; role: string; email: string; access: 'Editor' | 'Viewer' }
export interface Comment { id: string; projectId: string; author: string; text: string; at: string }
export interface Journal { id: string; projectId: string; kind: 'bts' | 'start' | 'end' | 'learning'; author: string; text: string; at: string; image?: string }
export interface Activity { id: string; projectId: string; text: string; at: string }

export interface Workspace {
  projects: Project[]; scenes: Scene[]; shots: Shot[]; days: ShootDay[]; equipment: Equipment[];
  budget: BudgetLine[]; expenses: Expense[]; members: Member[]; comments: Comment[]; activity: Activity[]; journal: Journal[];
}
export type Collection = keyof Workspace;
export const COLLECTIONS: Collection[] = ['projects', 'scenes', 'shots', 'days', 'equipment', 'budget', 'expenses', 'members', 'comments', 'activity', 'journal'];
export const emptyWorkspace = (): Workspace => ({
  projects: [], scenes: [], shots: [], days: [], equipment: [], budget: [], expenses: [], members: [], comments: [], activity: [], journal: [],
});
