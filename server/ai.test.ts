import { test, expect } from 'vitest';
import { imagePrompt, parseAnalysis, reason, withRetry } from './ai.ts';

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

test('retries a busy model and then uses the spare one', async () => {
  const seen: string[] = [];
  const out = await withRetry(['main', 'spare'], async (m) => {
    seen.push(m);
    if (m === 'main') throw new Error('Provider 503: busy');
    return 'ok';
  }, 1);
  expect(out).toBe('ok');
  expect(seen).toEqual(['main', 'main', 'spare']);
  await expect(withRetry(['main', 'spare'], async () => { throw new Error('Provider 400: bad'); }, 1)).rejects.toThrow('400');
});

test('a drawing asks the image model to keep its composition', () => {
  const p = imagePrompt({ prompt: '', style: 'previs', aspectRatio: '16:9', reference: 'data:image/jpeg;base64,x' }, 'a girl on a roof');
  expect(p).toContain('Image 0');
  expect(p).toContain('a girl on a roof');
});
