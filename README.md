# Project Change Desk

A fictional real-estate tool. A designer uploads a revised project brief, AI lists what changed,
a reviewer approves or rejects each change, and marketing and sales see the approved changes.
Two client organisations (Alpha and Beta) run on one codebase.

> Work in progress. The full README (architecture, schema, deployment, cost, limitations)
> is written in Phase 7. The spec is in [docs/SPEC.md](docs/SPEC.md).

## Local setup

Needs Node.js 20+ and a PostgreSQL database (for example a Render Postgres).

```bash
cp .env.example .env        # fill in DATABASE_URL, DATABASE_URL_TEST (same URL + ?schema=test), secrets
npm install                 # also runs prisma generate
npx prisma migrate deploy   # create the tables
npm run seed                # demo orgs, users and Beta V1
npm run dev                 # http://localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
```

## More

- How the code is organised and where to change things: [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md)
- AI usage and third-party libraries: [docs/AI_USAGE.md](docs/AI_USAGE.md)
