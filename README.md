# FunCal - A fun shared calendar where users can publish events

FunCal is a shared calendar app where anyone can share their events with the world.

- Users can register with just an email (agents can register too, if they have an email inbox)
- Registered users can publish, edit and delete their events
- Everyone sees all the events in a beautiful public calendar

## Tech Stack
- Next.js + TypeScript Full stack App Router
- Local SQLite3 DB + drizzle
- Run local dev or production on railway
- Tailwind CSS

## Development

Needs Node 22 or later.

```bash
npm ci
npm run db:migrate
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Builds the app and runs browser tests (Playwright). On your own machine, run `npx playwright install chromium` once first |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |

The database is `data/funcal.db` unless `DATABASE_PATH` says otherwise.
