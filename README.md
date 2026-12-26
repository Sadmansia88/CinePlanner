# CINEPLANNER

**From Imagination to Cinematic Reality.**

Cinematography and film production management: scene breakdown into shots, storyboards, shot lists, shooting schedule, call sheets, equipment, budget, team and reports. Light, dark and system themes.

## Modes

| | Demo mode (no keys) | Connected mode |
|---|---|---|
| Scene breakdown | Rule-based engine, **not AI**, English and Bangla, labelled in the UI | Any OpenAI-compatible LLM |
| Storyboard frames | Drawn blocking diagrams, or your uploads | AI images from an image API |
| Data | This browser (IndexedDB), with backup/restore | Firebase Auth, Firestore, Storage |

## Run locally

Needs Node 22+.

```bash
npm install
npm run dev          # http://localhost:5173  (demo mode)
```

With AI locally: `cp .env.example .env`, fill `LLM_API_KEY` and `LLM_MODEL` (and `IMAGE_*` for images), set `ALLOW_UNAUTHENTICATED=true`, then `npm run dev:full`.

## Publish the demo on GitHub Pages

1. Create an empty GitHub repository.
2. In this folder:
   ```bash
   git init
   git add .
   git commit -m "CinePlanner foundation"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
3. In the repository: **Settings → Pages → Source: GitHub Actions**.
4. Open the **Actions** tab and wait for "Deploy to GitHub Pages" (re-run it if the first run started before step 3). The site is at `https://<you>.github.io/<repo>/`.

## Connected mode (Firebase + AI)

GitHub Pages serves static files only, so the API server must be hosted elsewhere (Render, Railway, Cloud Run, a VPS).

1. Create a Firebase project. Enable **Authentication** (Email/Password and Google), **Firestore** and **Storage** (Storage requires the Blaze plan).
2. Deploy the rules: `npx firebase-tools deploy --only firestore:rules,storage --project <project-id>`
3. Add your site's domain under Authentication → Settings → Authorized domains.
4. Set the `VITE_FIREBASE_*` values as GitHub repository **Variables** (Settings → Secrets and variables → Actions). These are public identifiers; access is controlled by the rules.
5. Host the server (`npm ci && npm start`) with `LLM_*`, `IMAGE_*`, `FIREBASE_PROJECT_ID` and `ALLOWED_ORIGIN=https://<you>.github.io`. Set the `VITE_API_URL` Variable to the server's URL and re-run the workflow.

**Never** commit `.env` or put an AI key in a `VITE_` variable. Set a spending limit with your AI provider: any verified account can call the AI routes (rate limited to 30 requests per minute per IP).

## Scripts

`npm run dev` · `npm run server` · `npm test` · `npm run typecheck` · `npm run build`

## Known limitations

- Firebase mode (sign-in, Firestore sync, Storage, security rules) has not been run against a real project or the emulator. Test with two accounts before trusting it.
- AI routes were tested only with a stand-in provider, not a live model.
- No live sync: reload to see a teammate's changes; concurrent edits to one item keep the last write.
- Character and location consistency relies on repeating their descriptions in each image prompt; reference photos go to scene analysis, not to image generation.
- Demo engine uses simple English and Bangla keyword rules. Romanized Bangla is not recognised in demo mode. Review every suggestion.
- The interface itself is in English; Bangla applies to scene input and shot breakdowns.
- The 180° rule is advised in notes, not verified.
- Automated tests cover the demo engine and CSV safety only.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). No licence file is included yet; add one if you want others to reuse the code.
