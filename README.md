# Project Change Desk

A fictional real-estate tool. A designer uploads a revised project brief, AI lists what changed,
a reviewer approves or rejects each change, and marketing and sales see the approved changes.
Two client organisations (Alpha and Beta) run on one codebase.

> Work in progress. The full README (architecture, schema, deployment, cost, limitations)
> is written in Phase 7. The spec is in [docs/SPEC.md](docs/SPEC.md).

## Local setup

Needs Node.js 20+ and Docker.

```bash
cp .env.example .env        # then fill in the values (see comments in the file)
docker compose up -d        # Postgres 16 with change_desk and change_desk_test databases
npm install                 # also runs prisma generate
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
