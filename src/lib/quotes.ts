const QUOTES = [
  ['You’re never going to learn something as profoundly as when it’s purely out of curiosity.', 'Christopher Nolan'],
  ['Drama is life with the dull bits cut out.', 'Alfred Hitchcock'],
  ['If it can be written, or thought, it can be filmed.', 'Stanley Kubrick'],
  ['The enemy of art is the absence of limitations.', 'Orson Welles'],
  ['Photography is truth. The cinema is truth twenty-four times per second.', 'Jean-Luc Godard'],
  ['To be an artist means never to avert one’s eyes.', 'Akira Kurosawa'],
  ['If you want a happy ending, that depends on where you stop your story.', 'Orson Welles'],
] as const;

/** One quote per page load, never the same as the previous load. */
function pick() {
  let last = -1;
  try { last = Number(localStorage.getItem('cp-quote') ?? -1); } catch { /* private mode */ }
  let i = Math.floor(Math.random() * QUOTES.length);
  if (i === last) i = (i + 1) % QUOTES.length;
  try { localStorage.setItem('cp-quote', String(i)); } catch { /* private mode */ }
  return { text: QUOTES[i][0], by: QUOTES[i][1] };
}
export const quote = pick();
