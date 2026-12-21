# Project Change Desk

A fictional real-estate developer tool. A designer uploads a revised project brief, AI lists the
changes with evidence, a reviewer approves or rejects each change, and marketing and sales see
approved changes and alerts. Two client organisations (Alpha Developments and Beta Estates) run on
one codebase; their differences come from one config file.

- Live app: https://project-change-desk-04l4.onrender.com (free plan: the first request after a
  quiet period takes about a minute while the service wakes up)
- Spec: [docs/SPEC.md](docs/SPEC.md)
- How the code works and where to change things: [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md)
- AI usage disclosure: [docs/AI_USAGE.md](docs/AI_USAGE.md)

## Local setup

Needs Node.js 20+ and a PostgreSQL database (a Render Postgres works; use its External URL).

```bash
cp .env.example .env        # fill in the values, see the comments in the file
npm install                 # also runs prisma generate
npx prisma migrate deploy   # create the tables
npm run seed                # demo orgs, users and Beta V1 (safe to re-run)
npm run dev                 # http://localhost:3000
```

### Environment variables

Names only; values never go in the repo (`.env` is git-ignored, `.env.example` has dummies).

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (Render External URL + `?sslmode=verify-full` from outside Render) |
| `DATABASE_URL_TEST` | Same server with `?schema=test`; tests empty this schema |
| `SESSION_SECRET` | Signs the session cookie (32+ random characters) |
| `OPENAI_API_KEY` | API key for OpenAI or an OpenAI-compatible provider (Groq), server-side only |
| `OPENAI_BASE_URL` | Empty = OpenAI. Groq: `https://api.groq.com/openai/v1` |
| `OPENAI_MODEL` | Model name: `gpt-4.1-mini` on OpenAI, `openai/gpt-oss-120b` on Groq |
| `AI_PROVIDER` | `openai` (real) or `mock` (rule-based, for tests and offline demos) |
| `AI_TIMEOUT_MS` | AI request timeout, default 20000 |
| `AI_MAX_CHARS` | Max characters per document sent to the AI, default 20000 |
| `SEED_PASSWORD` | Password given to the seeded demo users |

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>React pages] -->|cookie session| N[Next.js on Node.js<br/>pages + app/api route handlers]
  N --> A[lib/auth + lib/permissions + lib/tenant<br/>401 / 403 / 404 checks]
  A --> S[Services<br/>documents, comparisons, review, changes]
  S --> P[(PostgreSQL<br/>via Prisma)]
  S --> D{AI_PROVIDER}
  D -->|openai| O[OpenAI-compatible API<br/>Groq gpt-oss-120b, JSON schema output]
  D -->|mock| R[Rule-based parser]
  O --> V[verify.ts<br/>evidence + rule check]
  R --> V
  C[config/organizations.json] -->|npm run org:sync| P
```

- One Next.js app: React pages and the backend. Route handlers under `app/api/**` run on the
  Node.js runtime (`export const runtime = "nodejs"`); that is the Node.js backend.
- Every request: `requireUser()` (valid session, user reloaded from the database) ->
  `assertCan()` (role, 403) -> org-scoped lookup with `orgId` from the session (other org = 404).
- AI output is never trusted on its own: every evidence quote is checked against the real
  document, and a separate rule-based parser confirms each change. The reviewer sees badges.
- Approval is one database transaction with a conditional update, so a change can only be
  decided once (second attempt = 409).

## Database

Schema: [prisma/schema.prisma](prisma/schema.prisma). Migrations: [prisma/migrations/](prisma/migrations/).

| Table | Holds |
|---|---|
| `Organization` | Org slug, name, and its config (branding, approval rules, limits) |
| `User` | Email, bcrypt password hash, role (DESIGNER, REVIEWER, MARKETING, SALES) |
| `Project` | Projects per org |
| `DocumentVersion` | Every upload: raw bytes, extracted text, sha256, uploader. Never overwritten |
| `Comparison` | One AI run between two versions: status, attempts, error, model, tokens, duration |
| `ChangeItem` | One detected change: old/new value, both quotes, departments, badges, review status |
| `ReviewDecision` | Append-only decision history with reviewer and comment |
| `CurrentFact` | The approved value of each field per project; written only by the approval step |
| `Alert` | One per affected department when a change is approved |

Every tenant table has an indexed `orgId`, and every query filters on it.

## Tests

```bash
npm test            # Vitest against the test schema (DATABASE_URL_TEST)
npm run lint
npm run typecheck
```

- `tests/access-control.test.ts`: no session -> 401, forged token -> 401, Beta reviewer on the
  Alpha project -> 404, Beta reviewer deciding an Alpha change -> 404 (change stays pending),
  Alpha marketing / designer approving -> 403.
- `tests/workflow.test.ts`: rule parser finds exactly the 3 Alpha changes (not the apartment mix),
  invented evidence is flagged, invalid AI output and timeouts -> FAILED with no change items,
  retry -> SUCCEEDED with versions untouched, invalid uploads -> 400, approve updates current
  facts and creates department alerts, second approve -> 409, reject changes nothing.

`scripts/api-denial-demo.sh <base-url> <alpha-project-id> <alpha-change-id>` shows the same
denials over HTTP with curl (expected 404, 404, 403).

## Seeded accounts

`npm run seed` creates these users. The password is `SEED_PASSWORD` and is shared separately.

| Email | Org | Role |
|---|---|---|
| alpha.designer@alpha.test | Alpha | DESIGNER |
| alpha.reviewer@alpha.test | Alpha | REVIEWER |
| alpha.marketing@alpha.test | Alpha | MARKETING |
| alpha.sales@alpha.test | Alpha | SALES |
| beta.reviewer@beta.test | Beta | REVIEWER |
| beta.designer@beta.test | Beta | DESIGNER |

It also uploads `sample-data/beta_project_b_v1.txt` as Maple Court V1. Alpha versions are not
seeded; the demo uploads them live.

## Onboarding a new organisation (no code change)

Alpha and Beta already differ only through config: Beta requires a comment to approve.
To add "Gamma":

1. Add an entry to `config/organizations.json`:

   ```json
   {
     "slug": "gamma",
     "name": "Gamma Homes",
     "branding": { "primaryColor": "#2F5D50", "logoText": "GAMMA" },
     "approval": { "approverRoles": ["REVIEWER"], "requireCommentOnReject": true, "requireCommentOnApprove": false },
     "limits": { "maxUploadKb": 512, "maxComparisonsPerDay": 30 },
     "projects": [{ "code": "G", "name": "Willow Park" }]
   }
   ```

2. `npm run org:sync` (validates the file and creates the org and its projects).
3. `npm run org:add-user -- --org gamma --email reviewer@gamma.test --role REVIEWER --name "Gamma Reviewer"`
   (the password comes from `SEED_PASSWORD` or is asked for).

Gamma users then log in and see a green GAMMA header and only Gamma's projects.

## Deployment (Render)

`render.yaml` is a Render Blueprint for one Node web service (Singapore). It uses an existing
Render Postgres in the same region: paste its **Internal** Database URL as `DATABASE_URL`.

- Build: `npm ci && npx prisma generate && npm run build`
- Start: `npx prisma migrate deploy && npm start` (applies new migrations on each deploy)
- Health check: `/api/health` returns `{ ok, db, ai, provider }`, never the key
- `SESSION_SECRET` is generated by Render. `DATABASE_URL` and `OPENAI_API_KEY` are typed into the dashboard.
  `SEED_PASSWORD` is only needed where you run the seed. Nothing secret is in the repo.
- Seed once from a machine with the database's External URL (the free plan has no shell):
  `DATABASE_URL="<external url>?sslmode=verify-full" SEED_PASSWORD=... npm run seed`.
  Render requires SSL from outside its network; the internal URL used by the web service does not.
- Logs: each comparison writes one JSON line (`event`, `id`, `org`, `status`, `durationMs`,
  tokens, `error`) so AI timeouts can be found in Render's logs. Keys and document text are never logged.

## AI usage and disclosure

The app detects changes with the official `openai` Node SDK and Structured Outputs (a JSON schema
built from zod). It is deployed against Groq's OpenAI-compatible API with `openai/gpt-oss-120b`,
set by `OPENAI_BASE_URL` and `OPENAI_MODEL`; pointing it at OpenAI itself is a config change only
(unset `OPENAI_BASE_URL`, set `OPENAI_MODEL=gpt-4.1-mini` and an OpenAI key). Parts of this code
were written with an AI coding assistant; see [docs/AI_USAGE.md](docs/AI_USAGE.md) for what was
generated and which third-party libraries are used and why.

## API cost

Method: tokens per comparison x the model's current price per token (see OpenAI's pricing page).

Measured on Alpha V1 -> V2 with real calls (21 Dec 2026):

| Model (Groq) | Prompt tokens | Completion tokens | Time |
|---|---|---|---|
| `openai/gpt-oss-120b` (deployed) | 625 | 1,247 | 2.1 s |
| `openai/gpt-oss-20b` | 625 | 1,524 | 2.0 s |

Both returned exactly the 3 expected changes with verified evidence. Completion tokens include
the model's reasoning tokens, which is why they exceed the short JSON answer. Look up the current
per-million-token prices for the model in the Groq console (console.groq.com) and apply:

Cost per comparison = prompt tokens x input price + completion tokens x output price. A pair
that already succeeded is never sent again, so each version pair is paid for once.

## Screenshots

Backup in case the live demo is slow (free Render plan). Taken from a clean local run; the QA
results are in [docs/QA_REPORT.md](docs/QA_REPORT.md).

| | |
|---|---|
| ![Login](docs/screenshots/01-login.jpg) Login: the elevation draws itself once | ![Overview](docs/screenshots/07-overview.jpg) Overview for a reviewer: pipeline and changes waiting |
| ![Project detail](docs/screenshots/02-project-detail.jpg) Project: specification sheet, version timeline, comparisons | ![Review](docs/screenshots/03-review-three-changes.jpg) Review desk: the 3 changes found by AI, with both documents |
| ![Feed](docs/screenshots/04-feed.jpg) Feed of approved changes | ![Marketing alerts](docs/screenshots/05-marketing-alerts.jpg) Alerts inbox for Alpha Marketing |
| ![Beta denied](docs/screenshots/06-beta-denied.jpg) Beta Reviewer opening an Alpha project: not found | |

## Known limitations

Cut for time, in order to deliver every required workflow end to end:

- **PDF uploads:** only `.txt` is accepted (the brief allows TXT). `unpdf` is not wired in.
- **Audit log:** the `AuditLog` table exists but only the seed writes to it. Decisions are still
  fully recorded in `ReviewDecision`, and AI runs in structured logs.
- **Read/unread alerts:** the `AlertRead` table exists but is not used. "New" alerts are the
  ones since this browser last opened `/alerts` (a cookie), so a second browser shows them as new
  again.
- **Login rate limiting:** not implemented.
- **CSRF:** relies on the `SameSite=Lax` session cookie; there is no extra Origin header check.
- **Daily comparison cap:** `maxComparisonsPerDay` is in the config but not enforced.
- **Duplicate upload check:** the sha256 hash is stored but identical re-uploads are accepted.
- Comparisons run inside the request (no job queue). Fine for short briefs and a long-running
  Render server; long documents would need a background worker.
- The free Render plan sleeps when idle, so the first request after a pause is slow.
- The AI's answer varies a little between runs even at temperature 0 (wording, impact label,
  departments). The evidence check and the department table in `config/field-departments.json`
  keep the result safe, but the suggested action text will not be identical every time.

## Time spent

_To be filled in by the candidate._
