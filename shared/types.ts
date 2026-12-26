export const SIZES = ['EWS', 'WS', 'FS', 'MWS', 'MS', 'MCU', 'CU', 'ECU', 'OTS', 'POV', 'INSERT'] as const;
export const ANGLES = ['Eye level', 'Low angle', 'High angle', 'Overhead', 'Dutch', 'Ground level'] as const;
export const MOVES = ['Static', 'Pan', 'Tilt', 'Push in', 'Pull out', 'Tracking', 'Handheld', 'Arc', 'Crane'] as const;
export const STATUSES = ['Draft', 'Review', 'Approved', 'Shot'] as const;
export const RATIOS = ['16:9', '1.85:1', '2.39:1', '4:3', '9:16'] as const;

export type ShotSize = (typeof SIZES)[number];
export type ShotStatus = (typeof STATUSES)[number];

/** What an analyser (demo or LLM) returns for one shot. */
export interface ShotPlan {
  size: ShotSize;
  angle: (typeof ANGLES)[number];
  movement: (typeof MOVES)[number];
  lens: string;
  description: string;
  composition: string;
  lighting: string;
  depthOfField: string;
  screenDirection: string;
  transition: string;
  duration: number;
  rationale: string;
}

export interface Analysis {
  summary: string;
  characters: string[];
  actions: string[];
  emotionalArc: string;
  environment: string;
  continuityNotes: string[];
  shots: ShotPlan[];
}

export const LANGUAGES = ['Auto', 'বাংলা', 'English'] as const;

export interface SceneBrief {
  language?: (typeof LANGUAGES)[number];
  description: string;
  mood: string;
  visualStyle: string;
  aspectRatio: string;
  complexity: 'Simple' | 'Standard' | 'Complex';
  instructions: string;
  characters: string;
  location: string;
}
