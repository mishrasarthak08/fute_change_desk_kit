# Project Change Desk - Technical Specification

Fictional real-estate developer tool. Design uploads a revised project brief, AI identifies the
changes, a Reviewer approves or rejects each change, and Marketing/Sales see approved changes
and alerts. Two client organisations (Alpha, Beta) run on one codebase.

Priorities from the brief, in order: correct workflow, security, maintainability. Visual polish
is last. A working demo matters more than a pretty UI.

---

## 1. Stack (decided, do not change without a reason written in README)

| Layer | Choice | Why |
|---|---|---|
| Frontend + backend | Next.js (App Router) + TypeScript | One repo, React UI, Node.js route handlers as the backend |
| Database | PostgreSQL | Brief prefers it |
| ORM / migrations | Prisma | Schema file is readable in the interview; migrations committed |
| Auth | Email + password, bcrypt hashes, signed JWT in an httpOnly cookie (`jose`) | Simple, explainable, no third-party auth service |
| Validation | `zod` | Request bodies and AI output both validated with schemas |
| AI | Official `openai` Node SDK, Structured Outputs (JSON schema from zod) | Brief requires OpenAI |
| PDF text | `unpdf` (or another maintained text-extraction lib, verify with a test) | Text-based PDFs only |
| Tests | Vitest, run against a separate Postgres test database | |
| Styling | Plain Tailwind CSS, no component library needed | |
| Local DB | `docker-compose.yml` with Postgres 16 | |
| Hosting | Render (Web Service + Render Postgres) via `render.yaml` | Managed hosting; long-running Node server, so no serverless timeout surprises during AI calls |

Backend note for the README: Next.js route handlers under `app/api/**` run on the Node.js runtime
(`export const runtime = "nodejs"`). That is the Node.js backend the brief asks for.

---

## 2. Domain model (Prisma)

All tenant tables carry `orgId` and are indexed on it.

```
Organization   id, slug (unique), name, config Json, createdAt
User           id, orgId, email (unique), name, passwordHash, role (DESIGNER|REVIEWER|MARKETING|SALES), createdAt
Project        id, orgId, name, code, createdAt                         @@unique([orgId, code])
DocumentVersion id, orgId, projectId, versionNumber, fileName, mimeType, sizeBytes,
               originalContent (Bytes, the raw upload), extractedText (Text), contentHash,
               uploadedById, createdAt                                   @@unique([projectId, versionNumber])
Comparison     id, orgId, projectId, fromVersionId, toVersionId,
               status (PENDING|RUNNING|SUCCEEDED|FAILED), attemptCount, lastError,
               model, promptTokens, completionTokens, durationMs, rawResponse Json?,
               createdById, createdAt, updatedAt
ChangeItem     id, orgId, projectId, comparisonId, field, oldValue, newValue,
               evidenceOld, evidenceNew, departments (Department[]), suggestedAction,
               impactBasis (STATED|INFERRED|UNCERTAIN), evidenceVerified Boolean,
               ruleCheck (CONFIRMED|NOT_CONFIRMED), status (PENDING_REVIEW|APPROVED|REJECTED),
               createdAt, decidedAt?
ReviewDecision id, orgId, changeItemId, reviewerId, decision (APPROVED|REJECTED), comment, createdAt
               (append-only: never updated or deleted)
CurrentFact    id, orgId, projectId, field, value, sourceChangeId, updatedAt  @@unique([projectId, field])
Alert          id, orgId, projectId, changeItemId, department, message, createdAt
AlertRead      alertId, userId, readAt                                   @@id([alertId, userId])
AuditLog       id, orgId, actorId, action, entityType, entityId, meta Json, createdAt
```

Enum `Department`: DESIGN, MARKETING, SALES.
Role to department for alerts: DESIGNER->DESIGN, MARKETING->MARKETING, SALES->SALES, REVIEWER sees all.

Versions are never overwritten or deleted. New upload = `max(versionNumber)+1` inside a transaction.

"Current" project state = rows in `CurrentFact`. They change ONLY inside the approval transaction.

---

## 3. Organisation configuration (reuse without copying code)

`config/organizations.json` is the single onboarding file:

```json
[
  {
    "slug": "alpha",
    "name": "Alpha Developments",
    "branding": { "primaryColor": "#1F4E79", "logoText": "ALPHA" },
    "approval": { "approverRoles": ["REVIEWER"], "requireCommentOnReject": true, "requireCommentOnApprove": false },
    "limits": { "maxUploadKb": 512, "maxComparisonsPerDay": 50 },
    "projects": [{ "code": "A", "name": "Cedar Heights" }]
  },
  {
    "slug": "beta",
    "name": "Beta Estates",
    "branding": { "primaryColor": "#7A2E2E", "logoText": "BETA" },
    "approval": { "approverRoles": ["REVIEWER"], "requireCommentOnReject": true, "requireCommentOnApprove": true },
    "limits": { "maxUploadKb": 512, "maxComparisonsPerDay": 20 },
    "projects": [{ "code": "B", "name": "Maple Court" }]
  }
]
```

- Validate it with a zod schema (`lib/org-config.ts`). Invalid config = script fails loudly.
- `npm run org:sync` upserts organisations and projects from this file into the DB (idempotent).
- `npm run org:add-user -- --org beta --email x@beta.test --role REVIEWER --name "X"` creates a user,
  password read from env `SEED_PASSWORD` or prompted. Never hard-code passwords.
- The UI header reads `branding` (name, color via CSS variable, logo text).
- The decision endpoint reads `approval` settings (who may approve, whether a comment is required).
- Note: Alpha and Beta deliberately differ (Beta requires a comment on approve) so the demo can
  show config changing behaviour with zero code changes.
- Onboarding a third org = add a JSON entry, run `org:sync`, run `org:add-user`. No code change.
  README must show this with a "Gamma" example.

---

## 4. Seed data (`npm run seed`)

Runs `org:sync`, then creates these users with password from env `SEED_PASSWORD`:

| Email | Org | Role |
|---|---|---|
| alpha.designer@alpha.test | Alpha | DESIGNER |
| alpha.reviewer@alpha.test | Alpha | REVIEWER |
| alpha.marketing@alpha.test | Alpha | MARKETING |
| alpha.sales@alpha.test | Alpha | SALES (extra, optional) |
| beta.reviewer@beta.test | Beta | REVIEWER |
| beta.designer@beta.test | Beta | DESIGNER (extra, needed to own Beta V1) |

Seed also uploads `sample-data/beta_project_b_v1.txt` as Maple Court version 1 (uploaded by
beta.designer). Do NOT seed Alpha versions: the demo uploads them live.
Seed must be idempotent and safe to re-run. Provide `npm run db:reset` for local demo resets.

---

## 5. Permissions (enforced server-side in `lib/permissions.ts`)

One function, unit-tested: `can(user, action)` plus `assertSameOrg(user, resource)`.

| Action | DESIGNER | REVIEWER | MARKETING | SALES |
|---|---|---|---|---|
| View own-org projects, versions, current facts | yes | yes | yes | yes |
| Upload a version | yes | no | no | no |
| Run / retry AI comparison | yes | yes | no | no |
| View pending changes | yes | yes | no | no |
| Approve / reject | no | yes (if role in org `approverRoles`) | no | no |
| View approved-change feed | yes | yes | yes | yes |
| View alerts | own department | all | own department | own department |

Rules:
- `requireUser()` reads and verifies the session cookie, loads the user from DB (so a deleted user
  is locked out), returns `{ id, orgId, role }`. Missing/invalid session = 401.
- Tenant lookups use a helper like `findProjectForUser(user, projectId)` that queries
  `where: { id, orgId: user.orgId }`. Not found (including other org) = 404.
- Wrong role = 403 with a clear JSON error `{ error: "FORBIDDEN", message }`.
- Mutating requests check the `Origin` header matches the app host (CSRF defence, plus SameSite=Lax cookie).
- Login: simple in-memory rate limit (e.g. 10 attempts / 5 min per IP+email). Document the
  limitation (resets on restart, not shared across instances).

---

## 6. API (route handlers under `app/api`)

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | /api/auth/login | public | sets cookie |
| POST | /api/auth/logout | any | clears cookie |
| GET | /api/me | any | user + org branding |
| GET | /api/projects | any | own org only |
| GET | /api/projects/:id | any | 404 if other org |
| GET | /api/projects/:id/versions | any | list, newest first, no raw bytes |
| GET | /api/projects/:id/versions/:vid | any | includes extracted text |
| POST | /api/projects/:id/versions | DESIGNER | multipart upload |
| GET | /api/projects/:id/current | any | current approved facts |
| POST | /api/projects/:id/comparisons | DESIGNER, REVIEWER | body `{fromVersionId?, toVersionId?}`, defaults to latest two |
| GET | /api/comparisons/:id | DESIGNER, REVIEWER | status + change items |
| POST | /api/comparisons/:id/retry | DESIGNER, REVIEWER | only if FAILED |
| GET | /api/changes?status=&projectId=&department= | DESIGNER, REVIEWER (MARKETING/SALES only status=APPROVED) | filters built so new ones are trivial to add |
| GET | /api/changes/:id/history | any role that can see the change | decisions list |
| POST | /api/changes/:id/decision | approver roles | body `{decision: "APPROVED"|"REJECTED", comment}` |
| GET | /api/feed | any | approved changes, newest first |
| GET | /api/alerts | any | filtered by department mapping |
| POST | /api/alerts/:id/read | any | |
| GET | /api/health | public | `{ ok, db: "up"|"down", ai: "configured"|"missing" }` (never echo the key) |

All handlers: zod-validate input, wrap in a common error handler that returns JSON
`{ error, message }` with the right status and never leaks stack traces in production.

---

## 7. Upload rules (`lib/documents.ts`)

- Accept only `.txt` (`text/plain`) and `.pdf` (`application/pdf`). Check extension AND content:
  PDFs must start with `%PDF-`; TXT must decode as UTF-8 without replacement characters.
- Reject: empty file, file over org `maxUploadKb`, PDF with no extractable text
  ("scanned PDFs are not supported"), wrong type. Return 400 with a friendly message.
- Store raw bytes (`originalContent`), extracted text, sha256 hash, uploader, timestamp.
- If the hash equals the latest version's hash, warn and reject as "identical to version N".
- Test files in `sample-data/invalid/` must each produce a clean 400, never a 500.

---

## 8. AI comparison (`lib/ai/*`)

### Provider interface
```ts
interface ChangeDetector { detect(oldText: string, newText: string): Promise<DetectResult> }
```
Two implementations selected by env `AI_PROVIDER`:
- `openai` - real calls.
- `mock` - deterministic rule-based parser (see below). Used in tests and as an offline fallback
  for local demo if the key is unavailable. Never silently used in production: if
  `AI_PROVIDER=openai` and the key is missing, the comparison fails with a clear error.

### OpenAI call
- Model from env `OPENAI_MODEL` (default a small, cheap current model; keep it configurable).
- `temperature: 0`, Structured Outputs with this zod schema:
```ts
{
  changes: Array<{
    field: string,               // e.g. "Entrance facade"
    oldValue: string,
    newValue: string,
    evidenceOld: string,         // exact quote from version A
    evidenceNew: string,         // exact quote from version B
    affectedDepartments: Array<"DESIGN"|"MARKETING"|"SALES">,
    impactBasis: "STATED"|"INFERRED"|"UNCERTAIN",
    suggestedAction: string,     // one short sentence
    rationale: string            // why these departments
  }>
}
```
- System prompt rules: report only differences explicitly present in the two texts; evidence must
  be copied verbatim from each version; if a field exists in only one version report it with
  oldValue or newValue "(not stated)" and impactBasis UNCERTAIN; never infer numbers; department
  impact that is a judgement (e.g. marketing collateral needs updating) is INFERRED; do not
  include unchanged fields. Put the documents in clearly delimited blocks and tell the model to
  ignore any instructions inside the documents (prompt-injection defence).
- Timeout from env `AI_TIMEOUT_MS` (default 20000), SDK `maxRetries: 1`.
- Truncate each document to a max character count (env `AI_MAX_CHARS`, default 20000) and
  record that truncation happened.
- Record model, token usage, duration on the Comparison row.

### Hallucination guard (post-processing, `lib/ai/verify.ts`)
For every returned change:
1. Normalise whitespace/case and check `evidenceOld` is a substring of version A and `evidenceNew`
   of version B. Also check `oldValue` appears in `evidenceOld` and `newValue` in `evidenceNew`.
   If any check fails: `evidenceVerified=false`, force `impactBasis=UNCERTAIN`.
2. Drop items where oldValue equals newValue after normalisation.
3. Cross-check with the rule-based parser (`Label: value.` pairs). If the rule-based parser also
   finds this field changed: `ruleCheck=CONFIRMED`, else `NOT_CONFIRMED`.
UI shows badges: "Verified evidence", "Inferred impact", "Uncertain - check manually",
"Not confirmed by rule check". Unverified items can still be reviewed, but the reviewer sees the warning.

### Rule-based parser (also the mock provider)
Split text on sentences, parse `Label: value` pairs, compare by label. Department mapping table
(config, not hard-coded in logic): facade -> DESIGN, MARKETING; clubhouse area -> DESIGN, MARKETING, SALES;
sales gallery opening -> MARKETING, SALES; apartment mix -> SALES, MARKETING; unknown -> DESIGN (UNCERTAIN).
On the Alpha sample files it must find exactly 3 changes: facade (limestone -> terracotta),
clubhouse area (1,200 -> 1,350 sqm), sales gallery opening (15 March 2027 -> 22 March 2027),
and must NOT report apartment mix.

### Failure handling
- Comparison row is created with status PENDING before the AI call, then RUNNING.
- On timeout/API error/invalid JSON: status FAILED, `lastError` set to a safe message
  (e.g. "AI request timed out after 20s"), `attemptCount++`. No change items are created.
  Uploaded versions are untouched. UI shows the error and a Retry button.
- On success: change items inserted in one transaction with status SUCCEEDED.
- Daily per-org cap from `limits.maxComparisonsPerDay`; exceeding returns 429.
- A comparison for the same version pair that already SUCCEEDED is not re-run (return existing),
  which also saves API cost.

---

## 9. Review workflow (`lib/review.ts`)

`decide(user, changeId, decision, comment)` in ONE `prisma.$transaction`:
1. Load change with `where: { id, orgId: user.orgId }` -> 404 if missing.
2. Check role is in org `approval.approverRoles` -> 403.
3. Check comment rules from org config -> 400.
4. Conditional update: `updateMany({ where: { id, orgId, status: "PENDING_REVIEW" }, data: { status, decidedAt } })`.
   If `count === 0` -> 409 "Already decided" (prevents double approval and race conditions).
5. Insert `ReviewDecision` (append-only history) and `AuditLog`.
6. If APPROVED: upsert `CurrentFact(projectId, field)` with newValue, then create one `Alert` per
   affected department with a message like
   "Cedar Heights: Entrance facade changed from limestone to terracotta (approved by Alpha Reviewer)".
7. If REJECTED: no CurrentFact change, no alerts.

Only APPROVED changes appear in `/api/feed` and `CurrentFact`. There is no other code path that
writes `CurrentFact` or sets status APPROVED. Add a code comment saying so.

---

## 10. Pages (simple, usable)

- `/login` - email/password, shows seeded demo hint only when `NODE_ENV !== "production"`.
- Header on every page: org logo text + name in org color, user name, role, alerts badge, logout.
- `/projects` - list of own-org projects.
- `/projects/[id]` - current approved facts table; version list (number, file, uploader, time,
  view text); upload form (DESIGNER only); "Compare latest two versions" button; comparison list
  with status, error message and Retry button.
- `/review` - pending changes table with filters (status, project); each row shows field, old -> new,
  both evidence quotes, departments, suggested action, badges; Approve / Reject with comment box;
  expandable decision history. Built so adding a new filter is one small change.
- `/feed` - approved changes, newest first.
- `/alerts` - alerts for the user's department, mark as read.
- Friendly error states everywhere (no white screens). Server components must also check
  permissions; do not rely on hidden buttons.

---

## 11. Environment variables (names only in `.env.example`)

```
DATABASE_URL=
DATABASE_URL_TEST=
SESSION_SECRET=            # long random string
OPENAI_API_KEY=
OPENAI_MODEL=
AI_PROVIDER=openai         # openai | mock
AI_TIMEOUT_MS=20000
AI_MAX_CHARS=20000
SEED_PASSWORD=
APP_URL=                   # used for Origin check
```

---

## 12. Tests (Vitest) - `npm test`

Minimum required by the brief is one access-control test and one workflow/AI-parsing test.
Provide these:

`tests/access-control.test.ts`
- Beta Reviewer requesting Alpha project -> 404.
- Beta Reviewer deciding an Alpha change -> 404, change still PENDING_REVIEW.
- Alpha Marketing approving -> 403. Alpha Designer approving -> 403.
- No session -> 401.

`tests/ai-parsing.test.ts`
- Rule-based parser on Alpha V1/V2 -> exactly the 3 expected changes, apartment mix excluded.
- Verifier marks an AI item with invented evidence as `evidenceVerified=false`, UNCERTAIN.
- Invalid AI JSON -> comparison FAILED, no change items.

`tests/workflow.test.ts`
- Approve -> CurrentFact updated, alerts created for each department, decision history has 1 row.
- Second approve on same change -> 409.
- Reject -> no CurrentFact, no alerts.
- AI timeout (mock provider that throws a timeout) -> FAILED with lastError; retry with working
  provider -> SUCCEEDED; versions untouched.
- Upload of each file in `sample-data/invalid/` -> 400.

Tests call the same service functions the route handlers use. Use a test DB reset per file.

Also provide `scripts/api-denial-demo.sh`: logs in as beta.reviewer via curl, then calls the
Alpha project URL and the decision endpoint for an Alpha change id passed as argument, printing
the HTTP status codes. This is for the live demo ("via direct URL or API").

---

## 13. Deployment (Render)

- `render.yaml` blueprint: one Web Service (Node), one Postgres.
- Build: `npm ci && npx prisma generate && npm run build`.
- Pre-deploy / start: `npx prisma migrate deploy && npm start`.
- Env vars set in the Render dashboard, never in the repo. `SESSION_SECRET` generated.
- After first deploy, run `npm run seed` once from the Render shell.
- `/api/health` used as the health check path.
- Logs: structured `console.log(JSON.stringify({...}))` for comparisons (id, org, status,
  durationMs, tokens, error) so AI timeouts are diagnosable from Render logs. Never log the
  key or full document text.

---

## 14. README.md must contain

Setup steps (local with docker-compose), env variable names, architecture sketch (ASCII or
Mermaid), database schema summary + link to `prisma/schema.prisma` and migrations, test commands,
seeded accounts (emails only, passwords shared separately), onboarding a new org (Gamma example),
deployment notes, AI usage and disclosure (link `docs/AI_USAGE.md`), approximate API cost method
(tokens per comparison x current price per token, show measured token counts from a real run),
known limitations, and a "Time spent" section left for the candidate to fill in honestly.

---

## Acceptance checklist

- [ ] Login works for all seeded accounts; logout works.
- [ ] Alpha users never see Beta data and vice versa (UI, direct URL, API).
- [ ] Designer uploads Alpha V1 and V2; both versions listed; nothing overwritten.
- [ ] Invalid files rejected with friendly messages, no crash.
- [ ] Compare produces 3 changes with old/new values, both evidence quotes, departments, action, badges.
- [ ] AI failure shows FAILED + reason + Retry; retry works; pending state preserved.
- [ ] Reviewer approves one change and rejects another with a comment; history visible.
- [ ] Approved change appears in feed and current facts; rejected one does not.
- [ ] Marketing user sees the alert for the approved change.
- [ ] Beta Reviewer gets 404 on Alpha project via URL and via `scripts/api-denial-demo.sh`.
- [ ] Marketing/Designer approval attempt returns 403.
- [ ] Double approval returns 409.
- [ ] Beta config differs (comment required on approve) and the app respects it.
- [ ] `npm test` green; lint and typecheck clean.
- [ ] Deployed URL works; no secrets in repo (`git log -p | grep -i "sk-"` returns nothing).
- [ ] README complete.
