import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { z } from 'zod';
import { analyseScene, hasImages, hasLlm, reason, renderImage } from './ai.ts';
import { LANGUAGES } from '../shared/types.ts';

const { PORT = '8787', FIREBASE_PROJECT_ID, ALLOWED_ORIGIN, ALLOW_UNAUTHENTICATED } = process.env;
const openLocal = ALLOW_UNAUTHENTICATED === 'true';
if (FIREBASE_PROJECT_ID) initializeApp({ projectId: FIREBASE_PROJECT_ID });

const app = express();
app.set('trust proxy', 1);
if (ALLOWED_ORIGIN) app.use(cors({ origin: ALLOWED_ORIGIN.split(',') }));
app.use(express.json({ limit: '6mb' }));

/** Paid AI calls require a signed-in user, unless explicitly opened for local development. */
async function requireUser(req: Request, res: Response, next: NextFunction) {
  if (openLocal) return next();
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!FIREBASE_PROJECT_ID || !token) return void res.status(401).json({ error: 'Sign in to use AI features.' });
  try {
    const user = await getAuth().verifyIdToken(token);
    if (!user.email_verified) return void res.status(403).json({ error: 'Verify your email to use AI features.' });
    next();
  } catch {
    res.status(401).json({ error: 'Your session expired. Sign in again.' });
  }
}

const limiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });

const image = z.string().max(2_000_000).regex(/^data:image\/(png|jpeg|webp);base64,/);
const briefSchema = z.object({
  description: z.string().min(15).max(4000), mood: z.string().max(40), visualStyle: z.string().max(40),
  aspectRatio: z.string().max(10), complexity: z.enum(['Simple', 'Standard', 'Complex']),
  instructions: z.string().max(600), characters: z.string().max(600), location: z.string().max(300),
  language: z.enum(LANGUAGES).default('Auto'),
  references: z.array(image).max(4).default([]),
});
const imageSchema = z.object({ prompt: z.string().min(10).max(3000), style: z.enum(['previs', 'sketch']), aspectRatio: z.string().max(10), reference: image.optional() });

app.get('/api/health', (_req, res) => void res.json({ ai: hasLlm(), images: hasImages() }));

app.post('/api/analyze', limiter, requireUser, async (req, res) => {
  const body = briefSchema.safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: 'Invalid scene brief.' });
  if (!hasLlm()) return void res.status(503).json({ error: 'LLM API is not configured on the server.' });
  try {
    res.json(await analyseScene(body.data));
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: reason(e) });
  }
});

app.post('/api/image', limiter, requireUser, async (req, res) => {
  const body = imageSchema.safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: 'Invalid image request.' });
  if (!hasImages()) return void res.status(503).json({ error: 'Image API is not configured on the server.' });
  try {
    res.json({ image: await renderImage(body.data) });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: reason(e).replace('LLM_MODEL', 'CF_IMAGE_MODEL').replace('API key', 'image key') });
  }
});

if (existsSync('dist')) app.use(express.static('dist'));

// Unauthenticated mode is only ever reachable from this machine.
const host = openLocal ? '127.0.0.1' : '0.0.0.0';
app.listen(Number(PORT), host, () => console.log(`CinePlanner API on http://${host}:${PORT} (llm: ${hasLlm()}, images: ${hasImages()})`));
