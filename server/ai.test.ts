import { test, expect } from 'vitest';
import { parseAnalysis, reason } from './ai.ts';

test('tolerates small format drift from the model', () => {
  const a = parseAnalysis('Here:\n```json\n{"summary":"s","characters":[{"name":"Mim"}],"shots":[{"size":"cu","angle":"eye-level","movement":"Push-In","duration":"5s","lens":50}]}\n```');
  expect(a.characters).toEqual(['Mim']);
  expect(a.shots[0].size).toBe('CU');
  expect(a.shots[0].angle).toBe('Eye level');
  expect(a.shots[0].movement).toBe('Push in');
  expect(a.shots[0].duration).toBe(5);
  expect(a.shots[0].lens).toBe('50');
});

test('names the cause without echoing provider text', () => {
  expect(reason(new Error('Provider 429: secret details'))).toMatch(/429/);
  expect(reason(new Error('Provider 429: secret details'))).not.toMatch(/secret/);
});
