import { describe, expect, it } from 'vitest';
import { analyseDemo } from './demoEngine';
import { toCsv } from '../lib/utils';

const brief = {
  description: 'A young man is sitting alone on a rooftop at night. He hears someone calling his name and slowly turns around.',
  mood: 'Mystery', visualStyle: 'Naturalistic', aspectRatio: '2.39:1', complexity: 'Standard' as const,
  instructions: '', characters: '', location: '',
};

describe('demo shot engine', () => {
  const a = analyseDemo(brief);
  it('reads character and environment', () => {
    expect(a.characters).toEqual(['young man']);
    expect(a.environment).toBe('EXT. ROOFTOP — NIGHT');
  });
  it('covers establish, perception, turn and reaction', () => {
    expect(a.shots[0].size).toBe('EWS');
    expect(a.shots.map((s) => s.size)).toEqual(expect.arrayContaining(['CU', 'POV', 'MCU', 'ECU']));
    expect(a.shots.every((s) => s.rationale && s.duration > 0)).toBe(true);
  });
  it('respects complexity limits', () => {
    expect(analyseDemo({ ...brief, complexity: 'Simple' }).shots.length).toBeLessThanOrEqual(5);
  });
});

describe('csv export', () => {
  it('neutralises spreadsheet formulas', () => {
    expect(toCsv([['=1+1', -5]])).toBe('"\'=1+1","-5"');
  });
});

describe('split clauses', () => {
  it('keep their subject and adverb', () => {
    expect(analyseDemo(brief).shots.some((s) => s.description.startsWith('Young man slowly turns around'))).toBe(true);
  });
});

describe('bangla scripts', () => {
  const b = analyseDemo({ ...brief, description: 'রাতের বেলা একটি যুবক ছাদে একা বসে আছে। সে শুনতে পায় কেউ তার নাম ধরে ডাকছে এবং ধীরে ধীরে ঘুরে তাকায়।' });
  it('reads character and place in Bangla', () => {
    expect(b.characters).toEqual(['যুবক']);
    expect(b.environment).toBe('EXT. ছাদ — রাত'.normalize('NFC'));
  });
  it('covers perception and turn', () => {
    expect(b.shots.map((s) => s.size)).toEqual(expect.arrayContaining(['EWS', 'CU', 'POV', 'MCU', 'ECU']));
  });
});
