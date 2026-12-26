import type { Analysis, SceneBrief, ShotPlan } from '../../shared/types';
import { analyseBangla, isBangla } from './banglaEngine';

/**
 * DEMO MODE analyser. Rule-based (English here, Bangla in banglaEngine.ts), no AI model involved.
 * It splits a description into narrative beats and applies standard coverage grammar.
 * The UI must always label its output as demo output.
 */
type Beat = 'action' | 'perception' | 'turn' | 'dialogue' | 'movement' | 'emotion' | 'detail';

const RULES: [Beat, RegExp][] = [
  ['dialogue', /["“”]|\b(says?|asks?|replies|shouts|whispers|tells)\b/i],
  ['perception', /\b(hears?|sees?|notices?|watches|looks? at|reali[sz]es|discovers?|finds?)\b/i],
  ['turn', /\b(turns?|reveals?|appears?|stops?|freezes?)\b/i],
  ['movement', /\b(walks?|runs?|enters?|leaves?|follows?|chases?|drives?|climbs?|approaches|crosses)\b/i],
  ['emotion', /\b(cries|smiles?|trembles?|laughs|afraid|angry|sad|shocked|tears|breathes)\b/i],
  ['detail', /\b(picks? up|holds?|opens?|phone|letter|key|photo|door handle|ring|gun|knife)\b/i],
];
const beatOf = (s: string): Beat => RULES.find(([, r]) => r.test(s))?.[0] ?? 'action';

export function splitBeats(text: string): string[] {
  return (text.match(/[^.!?।]+[.!?।]*["”]?/g) ?? [])
    .flatMap((s) => s.split(/\s+(?:and then|then|but suddenly|suddenly)\s+|;\s*|,\s*(?=then\b)|\s+and\s+(?=(?:slowly\s+)?(?:turns|sees|hears|walks|runs|opens)\b)/i))
    .map((s) => s.trim().replace(/[.]$/, ''))
    .filter((s) => s.length > 3);
}

function findCharacters(text: string, given: string): string[] {
  const named = given.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  if (named.length) return named;
  const found = text.match(/\b(?:a|an|the)\s+(?:young |old |little |tall )?(man|woman|boy|girl|child|stranger|detective|soldier|mother|father|couple|teacher|student|driver)\b/gi) ?? [];
  const unique = [...new Set(found.map((s) => s.replace(/^(a|an|the)\s+/i, '').toLowerCase()))];
  return unique.length ? unique : ['Protagonist'];
}

const PLACES = /\b(rooftop|room|bedroom|kitchen|office|street|alley|forest|beach|car|train|station|hospital|classroom|library|cafe|market|river|field|bridge|warehouse|corridor|house|village|road)\b/i;

export function analyseDemo(brief: SceneBrief): Analysis {
  const text = brief.description.trim();
  if (isBangla(text)) return analyseBangla(brief);
  const sentences = splitBeats(text);
  const characters = findCharacters(text, brief.characters);
  const lead = characters[0];
  const night = /\b(night|midnight|moon|dark)\b/i.test(text);
  const dusk = /\b(evening|dusk|sunset|dawn|sunrise)\b/i.test(text);
  const place = brief.location.trim() || text.match(PLACES)?.[0] || 'the location';
  const time = night ? 'night' : dusk ? 'golden hour' : 'day';
  const exterior = /\b(rooftop|street|alley|forest|beach|river|field|bridge|road|market|village)\b/i.test(place);
  const tense = /tense|thrill|horror|mystery|suspense/i.test(brief.mood);
  const key = night
    ? 'Cool low-key moonlight with a warm practical as motivated accent'
    : dusk ? 'Low warm sun as key, long shadows, gentle fill'
    : exterior ? 'Soft daylight, negative fill on the shadow side' : 'Window-motivated soft key, restrained fill';

  const shot = (p: Partial<ShotPlan> & Pick<ShotPlan, 'size' | 'description' | 'rationale'>): ShotPlan => ({
    angle: 'Eye level', movement: 'Static', lens: '35mm', composition: 'Rule of thirds, lead room toward the eyeline',
    lighting: key, depthOfField: 'Medium', screenDirection: `${lead} faces frame right`, transition: 'Cut', duration: 4, ...p,
  });

  const shots: ShotPlan[] = [
    shot({
      size: exterior ? 'EWS' : 'WS', lens: '24mm', depthOfField: 'Deep', duration: 5,
      angle: /alone|lonely|small|isolated/i.test(text) ? 'High angle' : 'Eye level',
      composition: 'Figure held small on a third line with open space around',
      description: `Establish ${place} at ${time}; ${lead} is placed in the space.`,
      rationale: 'The audience needs geography and time of day before closer coverage; scale sets the emotional starting point.',
    }),
  ];

  const Lead = lead.charAt(0).toUpperCase() + lead.slice(1);
  sentences.forEach((raw, i) => {
    // A clause split off after "and" has lost its subject; give it back.
    const s = /^[a-z]/.test(raw) ? `${Lead} ${raw}` : raw;
    const beat = beatOf(s);
    const late = i >= sentences.length / 2;
    if (beat === 'perception') {
      shots.push(shot({
        size: 'CU', lens: '85mm', depthOfField: 'Shallow', movement: 'Push in', duration: 3,
        description: `${s}. Hold on ${lead}'s face as the information lands.`,
        rationale: 'A slow push-in on a long lens isolates the moment of awareness before showing its cause.',
      }));
      if (brief.complexity !== 'Simple')
        shots.push(shot({
          size: 'POV', lens: '50mm', movement: 'Pan', duration: 3, transition: 'Eyeline match',
          description: `${lead}'s point of view searches for the source.`,
          screenDirection: 'Pan continues in the direction of the head turn',
          rationale: 'Answering the look with what is seen ties the audience to the character’s knowledge.',
        }));
    } else if (beat === 'turn') {
      shots.push(shot({
        size: 'MCU', lens: '50mm', depthOfField: 'Shallow', movement: tense ? 'Arc' : 'Static', duration: 5,
        angle: tense ? 'Low angle' : 'Eye level', transition: 'Match on action',
        description: `${s}. Let the action play fully in frame.`,
        rationale: 'A turn is a reveal; medium close-up keeps both the gesture and the changing expression readable.',
      }));
    } else if (beat === 'dialogue') {
      const other = characters[1] ?? 'the other voice';
      shots.push(shot({
        size: 'OTS', lens: '50mm', description: `${s}. Over ${other}'s shoulder onto ${lead}.`,
        rationale: 'Over-the-shoulder establishes the eyeline and axis for shot-reverse-shot.',
      }));
      shots.push(shot({
        size: 'OTS', lens: '50mm', description: `Reverse: over ${lead}'s shoulder onto ${other}.`,
        screenDirection: `${other} faces frame left (stay on the same side of the 180° line)`,
        rationale: 'The matched reverse preserves screen direction and gives the edit a reaction to cut to.',
      }));
    } else if (beat === 'movement') {
      shots.push(shot({
        size: 'FS', lens: '32mm', movement: 'Tracking', duration: 5, description: `${s}.`,
        screenDirection: 'Travel left to right; keep it consistent in the next shot',
        rationale: 'A full shot shows body movement; tracking keeps speed and direction continuous.',
      }));
    } else if (beat === 'detail') {
      shots.push(shot({
        size: 'INSERT', lens: '100mm macro', depthOfField: 'Very shallow', duration: 2, description: `${s}.`,
        rationale: 'An insert makes sure a story-critical object is read, and gives the editor a clean cut point.',
      }));
    } else if (beat === 'emotion') {
      shots.push(shot({
        size: 'CU', lens: '85mm', depthOfField: 'Shallow', description: `${s}.`,
        rationale: 'The beat is internal, so the face carries it.',
      }));
    } else {
      shots.push(shot({
        size: late ? 'MCU' : 'MS', lens: late ? '50mm' : '35mm', description: `${s}.`,
        rationale: late
          ? 'Tighter framing as the scene develops raises involvement.'
          : 'A medium shot connects the character’s behaviour with the surroundings.',
      }));
    }
  });

  if (brief.complexity === 'Complex')
    shots.push(shot({
      size: 'MS', lens: '28mm', movement: 'Handheld', description: `Safety angle: cover the whole beat from a three-quarter position on ${lead}.`,
      rationale: 'Extra coverage gives the edit a way to adjust timing or hide a continuity problem.',
    }));
  shots.push(shot({
    size: 'ECU', lens: '100mm', depthOfField: 'Very shallow', duration: 3,
    description: `${lead}'s eyes react. Hold, then out.`,
    rationale: 'Ending on the reaction carries the question into the next scene.',
  }));

  const limit = brief.complexity === 'Simple' ? 5 : brief.complexity === 'Standard' ? 9 : 16;
  const trimmed = shots.length > limit ? [...shots.slice(0, limit - 1), shots[shots.length - 1]] : shots;

  return {
    summary: sentences.join('. ') + '.',
    characters,
    actions: sentences,
    emotionalArc: tense ? 'Stillness → alertness → unease' : `${brief.mood || 'Quiet'} opening → a change → reaction`,
    environment: `${exterior ? 'EXT' : 'INT'}. ${place.toUpperCase()} — ${time.toUpperCase()}`,
    continuityNotes: [
      'Draw the 180° line along the lead’s eyeline and keep the camera on one side.',
      'Match posture and head position across the turn.',
      night ? 'Lock the moonlight direction for every setup.' : 'Watch the sun angle; shoot wides first.',
      ...(brief.instructions ? [`Your instruction (apply manually in demo mode): ${brief.instructions}`] : []),
    ],
    shots: trimmed,
  };
}
