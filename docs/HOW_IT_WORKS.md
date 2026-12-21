# How it works

Plain-language notes for explaining and changing this code live. Updated after every phase.

## Phase 0: the scaffold

### The big picture

One Next.js app holds both the pages (React) and the backend (route handlers under `app/api`,
which run on Node.js). PostgreSQL stores the data, and Prisma is the layer that talks to it.

### Important files

| File | What it does | Why it exists |
|---|---|---|
| `package.json` | Lists libraries and the `npm run` commands | One place to see every command |
| `docker-compose.yml` | Starts Postgres 16 on port 5432 | Same database for everyone, no local install |
| `docker/create-test-db.sql` | Creates the `change_desk_test` database on first start | Tests wipe their database, so they get their own |
| `.env.example` | Names of every setting, with dummy values | Shows what to configure without leaking secrets |
| `.gitignore` | Keeps `.env`, `node_modules`, build output and generated code out of git | Secrets must never reach the repo |
| `prisma.config.ts` | Tells Prisma where the schema, migrations and database URL are | Prisma 7 moved this out of `package.json` |
| `prisma/schema.prisma` | Database tables (empty until Phase 1) | Single readable source for the data model |
| `next.config.ts` | Next.js settings | See "Why cacheComponents is off" below |
| `vitest.config.ts` | Test runner settings | Runs `tests/**/*.test.ts` one file at a time |
| `tests/setup-guard.test.ts` | Checks the env template and `.gitignore` | Catches a leaked secret early |
| `scripts/*.ts` | Stubs for `seed`, `org:sync`, `org:add-user` | Filled in during Phase 1 |

### Commands

| Command | What it runs |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint with the Next.js rules |
| `npm run typecheck` | `tsc --noEmit`: type errors without building |
| `npm test` | Vitest, once (not watch mode) |
| `npm run db:reset` | Drops the local database and re-applies all migrations |
| `npm run seed`, `org:sync`, `org:add-user` | Phase 1 |

`npm install` also runs `prisma generate` (the `postinstall` script), which writes the typed
database client to `lib/generated/prisma`. That folder is generated, so it is not committed.

### Decisions that differ from what the spec assumed

1. **Next.js 16 and `cacheComponents`.** New Next 16 apps turn on `cacheComponents`. With it
   on, any page that reads cookies must sit inside a `<Suspense>` boundary or the build fails.
   Every page here reads the session cookie, so this would add a wrapper to every page for no
   benefit. It is switched off, so each page renders fresh on every request, which is what an
   app with logins needs anyway.
2. **Prisma 7.** Prisma 7 needs a `prisma.config.ts` file, uses the `prisma-client` generator
   with an explicit output folder, and connects through a driver adapter (`@prisma/adapter-pg`
   with the `pg` driver). Pinned to 7.10.1 because npm's "latest" tag pointed at an 8.0 release
   candidate.
3. **Security patch override.** The Prisma command-line tool depends on a version of `effect`
   with a known ReDoS issue. `package.json` has an `overrides` entry that forces the patched
   `effect` 3.22.6. It only affects the Prisma CLI, never the running app.
4. **Node types.** Vitest 5 needs `@types/node` 22 or newer, so the scaffold's `^20` was raised.

### Where to change things

| To change... | Edit |
|---|---|
| Local database port (if 5432 is taken) | `DB_PORT` in `.env`, plus the port inside `DATABASE_URL` and `DATABASE_URL_TEST` |
| Database name or user for local dev | `docker-compose.yml` and the URLs in `.env` |
| Which files count as tests | `include` in `vitest.config.ts` |
| An `npm run` command | `scripts` in `package.json` |
