import { analyseDemo } from '../engine/demoEngine';
import { emptyWorkspace, type Workspace } from './types';
import { isoDate } from './utils';

/** Sample production so a first-time visitor sees a working app. All fictional. */
export function seedWorkspace(): Workspace {
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDate(d); };
  const w = emptyWorkspace();
  w.projects = [
    { id: 'p1', title: 'The Last Call', genre: 'Mystery drama', status: 'Pre-production', director: 'Nadia Rahman', dp: 'Arif Chowdhury', logline: 'A voice on a rooftop pulls a young man back to a night he has tried to forget.', hue: 215, currency: 'BDT' },
    { id: 'p2', title: 'Monsoon Letters', genre: 'Romance', status: 'Development', director: 'Nadia Rahman', dp: 'Unassigned', logline: 'Unsent letters surface during the rains.', hue: 28, currency: 'BDT' },
  ];
  const script = 'A young man is sitting alone on a rooftop at night. He hears someone calling his name and slowly turns around.';
  w.scenes = [
    { id: 's1', projectId: 'p1', number: 1, heading: 'EXT. ROOFTOP — NIGHT', script, location: 'Old Town rooftop', characters: 'Rayan', order: 0, references: [] },
    { id: 's2', projectId: 'p1', number: 2, heading: 'INT. STAIRWELL — NIGHT', script: 'Rayan runs down the stairs. He stops when he sees an open door.', location: 'Stairwell', characters: 'Rayan', order: 1, references: [] },
  ];
  const a = analyseDemo({ description: script, mood: 'Mystery', visualStyle: 'Naturalistic', aspectRatio: '2.39:1', complexity: 'Standard', instructions: '', characters: 'Rayan', location: 'rooftop' });
  w.shots = a.shots.map((s, i) => ({ ...s, id: `sh${i}`, projectId: 'p1', sceneId: 's1', order: i, status: i < 2 ? 'Approved' : 'Draft', style: 'previs', aspectRatio: '2.39:1', notes: [] }));
  w.members = [
    { id: 'm1', projectId: 'p1', name: 'Nadia Rahman', role: 'Director', email: '', access: 'Editor' },
    { id: 'm2', projectId: 'p1', name: 'Arif Chowdhury', role: 'Cinematographer', email: '', access: 'Editor' },
    { id: 'm3', projectId: 'p1', name: 'Sadia Karim', role: '1st Assistant Director', email: '', access: 'Editor' },
  ];
  w.equipment = [
    { id: 'e1', kind: 'Camera', name: 'Sony FX3', spec: 'Full frame, 4K 120p, dual base ISO', dayRate: 6000, available: true },
    { id: 'e2', kind: 'Camera', name: 'Blackmagic Pocket 6K Pro', spec: 'Super 35, EF mount, built-in ND', dayRate: 4000, available: true },
    { id: 'e3', kind: 'Lens', name: '24mm T1.5 cine prime', spec: 'Wide, establishing', dayRate: 1500, available: true },
    { id: 'e4', kind: 'Lens', name: '50mm T1.5 cine prime', spec: 'Normal, dialogue', dayRate: 1500, available: true },
    { id: 'e5', kind: 'Lens', name: '85mm T1.5 cine prime', spec: 'Portrait, close-ups', dayRate: 1700, available: false },
    { id: 'e6', kind: 'Light', name: 'Aputure 300d', spec: 'Daylight LED, Bowens mount', dayRate: 2500, available: true },
  ];
  w.days = [{ id: 'd1', projectId: 'p1', date: day(6), callTime: '17:00', wrapTime: '23:30', location: 'Old Town rooftop', sceneIds: ['s1'], crewIds: ['m1', 'm2', 'm3'], equipmentIds: ['e1', 'e3', 'e4'], notes: 'Check roof access and safety rail before rigging.' }];
  w.budget = [['Cast', 80000], ['Crew', 120000], ['Equipment', 90000], ['Locations', 30000], ['Art & wardrobe', 25000], ['Post-production', 60000]]
    .map(([category, estimated], i) => ({ id: `b${i}`, projectId: 'p1', category: category as string, estimated: estimated as number }));
  w.expenses = [
    { id: 'x1', projectId: 'p1', date: day(-9), category: 'Locations', description: 'Rooftop permission fee', amount: 12000 },
    { id: 'x2', projectId: 'p1', date: day(-4), category: 'Art & wardrobe', description: 'Lead costume, two sets', amount: 9500 },
    { id: 'x3', projectId: 'p1', date: day(-2), category: 'Equipment', description: 'Lens test rental', amount: 4200 },
  ];
  w.activity = [{ id: 'a1', projectId: 'p1', text: 'Scene 1 shot division created (demo engine)', at: new Date().toISOString() }];
  return w;
}
