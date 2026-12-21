# Build Plan - one phase at a time, commit after each

Each phase: build, then `npm run lint && npm run typecheck && npm test`, fix, update
`docs/HOW_IT_WORKS.md` and `docs/AI_USAGE.md`, commit with the given message, stop and summarise.

---

## Phase 0 - Scaffold
- `create-next-app` (TypeScript, App Router, Tailwind, ESLint), add Prisma, zod, jose, bcryptjs,
  openai, unpdf, vitest.
- `docker-compose.yml` (Postgres 16 on 5432, plus a `test` database).
- `.gitignore` includes `.env*` except `.env.example`. `.env.example` with names from SPEC section 11.
- Scripts: `dev, build, start, lint, typecheck, test, seed, db:reset, org:sync, org:add-user`.
- Copy `sample-data/` into the repo as-is.
- Verify: `npm run dev` shows the default page; `docker compose up -d` works.
- Commit: `chore: scaffold Next.js app, Prisma, tooling and env template`

## Phase 1 - Schema, org config, seed
- `prisma/schema.prisma` per SPEC section 2; first migration committed.
- `config/organizations.json` + zod validation (`lib/org-config.ts`).
- `scripts/org-sync.ts`, `scripts/add-user.ts`, `scripts/seed.ts` (idempotent, reads SEED_PASSWORD).
- Verify: `npm run db:reset && npm run seed` twice in a row without errors; Prisma Studio shows 2 orgs,
  2 projects, 6 users, Beta V1.
- Commit: `feat(db): schema, migrations, org config and idempotent seed`

## Phase 2 - Auth and permissions
- `lib/session.ts` (sign/verify JWT cookie), `lib/auth.ts` (`requireUser`), login/logout/me routes,
  login rate limit, Origin check helper.
- `lib/permissions.ts` (`can`, approver check from org config), `lib/tenant.ts` (org-scoped finders).
- Common API error handler (`lib/http.ts`).
- `/login` page and header with branding.
- Tests: `tests/access-control.test.ts` (the parts possible now: 401, permission matrix, cross-org 404 on project).
- Commit: `feat(auth): session login, server-side role and org enforcement, access tests`

## Phase 3 - Projects and versioned uploads
- Projects list/detail routes and pages, versions list/detail, upload route with all checks in SPEC section 7.
- Upload form for designers; version text viewer.
- Tests: invalid files -> 400; second upload becomes version 2; version 1 unchanged.
- Commit: `feat(documents): versioned TXT/PDF upload with validation and history`

## Phase 4 - AI comparison
- `lib/ai/schema.ts`, `lib/ai/openai-detector.ts`, `lib/ai/rule-parser.ts` (also mock provider),
  `lib/ai/verify.ts`, `lib/comparisons.ts` (create, run, retry, cap, reuse existing success).
- Routes and UI: compare button, comparison status, error + Retry.
- Tests: `tests/ai-parsing.test.ts` per SPEC; timeout and retry test.
- Manually run once with the real key and paste the measured token usage into README later.
- Commit: `feat(ai): structured OpenAI change detection with evidence verification and retry`

## Phase 5 - Review, current facts, feed, alerts
- `lib/review.ts` `decide()` transaction per SPEC section 9.
- Routes: changes list with filters, history, decision, feed, alerts, mark read.
- Pages: `/review`, `/feed`, `/alerts`, current facts on project page.
- Tests: `tests/workflow.test.ts`; extend access-control tests (Beta decides Alpha change -> 404,
  Marketing/Designer approve -> 403).
- Commit: `feat(review): approval workflow, decision history, current facts and department alerts`

## Phase 6 - Hardening
- Friendly error and empty states on every page, loading states, `/api/health`.
- Structured logs for comparisons, AuditLog writes for upload/compare/decision.
- `scripts/api-denial-demo.sh`.
- Run the full acceptance checklist locally with AI_PROVIDER=openai and with mock.
- Commit: `chore: error handling, health check, audit log and demo scripts`

## Phase 7 - Deploy and document
- `render.yaml`, production build check, deploy, seed on Render, smoke test the demo sequence on the live URL.
- README per SPEC section 14 with Mermaid architecture diagram and Gamma onboarding example.
- Final `docs/HOW_IT_WORKS.md` with a "Where to change things" table (filters, validation rules,
  departments, roles, approval settings, AI prompt, timeout).
- Commit: `docs: README, architecture, deployment and AI usage notes`

---

## After Phase 7: rehearsal branch work (do NOT merge)
Create a branch `practice/live-changes` and, one at a time, implement then revert these so the
candidate can see the exact diff for each:
1. Add a `department` filter to `/review`.
2. Validation: reject comment shorter than 10 characters on reject.
3. Validation: reject uploads with no `Project:` line.
4. Add a `SALES`-only feed filter.
5. Sort pending changes oldest first.
For each, write the diff summary into `docs/PRACTICE_CHANGES.md` (files touched, test added).
