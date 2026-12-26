# Architecture

```
src/
  pages/        one layout per module
  components/   Layout, UI primitives, storyboard Frame, Cover, theme switch
  lib/          types, store, repo (IndexedDB | Firestore), api client, firebase
  engine/       demo shot engine
server/         Express: /api/health, /api/analyze, /api/image
shared/         shot types used by both sides
```

**Data flow:** pages → `store` (single workspace state) → `Repo.save(prev, next)` → IndexedDB or Firestore. Secrets exist only in `server/`.

**Firestore:** `projects/{id}` (details, `ownerId`, `memberEmails`, `editorEmails`), sub-collections `scenes, shots, days, budget, expenses, members, comments, activity`, and `users/{uid}/equipment`.

**Design tokens** (`src/styles.css`): amber = primary, burnt orange = creative actions, olive = approved, slate = technical information, rose = warnings. `*-text` variants are darkened or lightened for readable contrast; light-mode secondary text is `#65645F` rather than the brief's `#74736E` for the same reason. Fonts: Space Grotesk (display), Manrope (body).

**Responsive:** sidebar becomes a drawer below 1024px; tables scroll inside their own container; two-column workspaces stack.

## Milestones

| Phase | State |
|---|---|
| 1 Design system, foundation | Done |
| 2 Auth, dashboard | Built; auth not yet tested on a live Firebase project |
| 3 Projects, scenes, shots | Done |
| 4 Scene analyser | Demo engine done; LLM route needs a live test |
| 5 Storyboard studio | Done; image generation needs a live test |
| 6 Schedule, equipment | Done |
| 7 Budget, team | Done; live collaboration untested |
| 8 Reports, advanced AI | Basic report done; advanced AI not started |
| 9 Testing, deployment | Partial |
