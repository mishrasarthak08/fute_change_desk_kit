# How it works

Plain-language notes for explaining and changing this code live. Updated after every phase.

## Where to change things (quick reference)

| To change... | Edit |
|---|---|
| Add a filter to `/review` (e.g. department) | One entry in `filtersFor()` in `app/(app)/review/filter-bar.tsx`. A field not yet in `changeFiltersSchema` also needs one line there and one in `changesWhere` (`lib/changes.ts`). See "How to add a filter to the review desk" below |
| Sort order of the review list | `orderBy` in `listChanges` (`lib/changes.ts`) |
| Upload validation (e.g. require a `Project:` line) | `validateUpload` in `lib/documents.ts` |
| Comment rules (e.g. at least 10 characters to reject) | step 3 of `decide` in `lib/review.ts` |
| A department-only feed (e.g. Sales) | `listFeed` in `lib/changes.ts` (add `departments: { has: "SALES" }`) and `app/(app)/feed/page.tsx` |
| Departments a field affects | `config/field-departments.json` |
| Departments a role sees alerts for | `departmentsForRole` in `lib/permissions.ts` |
| What each role may do | `PERMISSIONS` in `lib/permissions.ts` |
| Approval settings per org | `approval` in `config/organizations.json`, then `npm run org:sync` |
| Add an organisation | `config/organizations.json` + `npm run org:sync` + `npm run org:add-user` |
| AI prompt | `SYSTEM_PROMPT` in `lib/ai/openai-detector.ts` |
| AI provider, model, timeout, max characters | `OPENAI_BASE_URL`, `OPENAI_MODEL`, `AI_TIMEOUT_MS`, `AI_MAX_CHARS` env vars |
| Evidence-check rules | `verifyChanges` in `lib/ai/verify.ts` |
| Session length | `SESSION_MAX_AGE_SECONDS` in `lib/session.ts` |
| A table or column | `prisma/schema.prisma`, then `npx prisma migrate dev --name <what>` |

Every change like these should come with a test case in `tests/workflow.test.ts` or
`tests/access-control.test.ts`.

## Phase 0: the scaffold

### The big picture

One Next.js app holds both the pages (React) and the backend (route handlers under `app/api`,
which run on Node.js). PostgreSQL stores the data, and Prisma is the layer that talks to it.

### Important files

| File | What it does | Why it exists |
|---|---|---|
| `package.json` | Lists libraries and the `npm run` commands | One place to see every command |
| `.env.example` | Names of every setting, with dummy values | Shows what to configure without leaking secrets |
| `.gitignore` | Keeps `.env`, `node_modules`, build output and generated code out of git | Secrets must never reach the repo |
| `prisma.config.ts` | Tells Prisma where the schema, migrations and database URL are | Prisma 7 moved this out of `package.json` |
| `prisma/schema.prisma` | Database tables (empty until Phase 1) | Single readable source for the data model |
| `next.config.ts` | Next.js settings | See "Why cacheComponents is off" below |
| `vitest.config.mts` | Test runner settings | Points tests at the test database, one file at a time |
| `scripts/*.ts` | Thin command-line wrappers (see Phase 1) | Logic lives in `lib/` so tests can call it |

### Commands

| Command | What it runs |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint with the Next.js rules |
| `npm run typecheck` | `tsc --noEmit`: type errors without building |
| `npm test` | Vitest, once (not watch mode) |
| `npm run db:reset` | Drops the local database and re-applies all migrations |
| `npm run seed`, `org:sync`, `org:add-user` | See Phase 1 below |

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
| Which database the app uses | `DATABASE_URL` in `.env` (tests: `DATABASE_URL_TEST`) |
| Which files count as tests | `include` in `vitest.config.mts` |
| An `npm run` command | `scripts` in `package.json` |

## Phase 1: schema, organisation config, seed

### The data model (`prisma/schema.prisma`)

Read it top to bottom; every model has a comment. The key ideas:

- **Every tenant table has `orgId`** (users, projects, versions, comparisons, changes, decisions,
  facts, alerts, audit log), with an index on it. Later phases always filter by the `orgId` from
  the logged-in user's session. That one rule is what keeps Alpha and Beta apart.
- **`DocumentVersion` is never updated or deleted.** A new upload becomes version N+1, and
  `@@unique([projectId, versionNumber])` makes two uploads with the same number impossible.
- **`ChangeItem.status`** starts at `PENDING_REVIEW` and moves once to `APPROVED` or `REJECTED`.
- **`ReviewDecision` is append-only history**: rows are inserted, never changed.
- **`CurrentFact`** is the project's approved state, one row per field
  (`@@unique([projectId, field])`). Only the approval step (Phase 5) writes to it.
- **`AlertRead`** records who has read which alert, so "unread" is per user, not per alert.

Two small additions to the spec's model, both from the spec's own text:
`Comparison.truncated` (SPEC 8 says to record when a document was cut short) and
`ChangeItem.rationale` (the AI explains why it chose those departments; the reviewer sees it).

The first migration is in `prisma/migrations/<timestamp>_init/migration.sql`: plain SQL you can
read. To change the schema: edit `schema.prisma`, run `npx prisma migrate dev --name <what>`,
then `npx prisma generate`, and commit the new migration folder.

### Organisation config (`config/organizations.json`, `lib/org-config.ts`)

The JSON file is the only place a client organisation is defined: name, branding colour and
logo text, who may approve, whether comments are required, upload and comparison limits, and
its projects.

- `lib/org-config.ts` has the zod schema; `loadOrgFile` in `lib/org-sync.ts` reads the file (only
  scripts read it, so the web build never bundles the project's files). It uses `strictObject`, so a misspelt key such as
  `requireCommentOnAprove` is an error, not a silent `undefined`.
- `npm run org:sync` (`scripts/org-sync.ts` -> `lib/org-sync.ts`) validates the file and copies
  each organisation into the `Organization` table. The settings go in `Organization.config`.
- At runtime the app reads settings from the database row with `getOrgSettings(org)`, not from
  the file. So **after editing the JSON, run `npm run org:sync`** for the change to take effect.
- Sync never deletes. Removing a project from the JSON leaves its data in the database.

Alpha and Beta differ on purpose: Beta has `requireCommentOnApprove: true`. The demo shows a
behaviour difference with zero code changes.

### Users and seed

- `lib/users.ts`: `createUser` (fails if the email exists) and `upsertUser` (create or update,
  used by the seed). Passwords are hashed with bcrypt (cost 12); emails are lower-cased.
- `npm run org:add-user -- --org beta --email x@beta.test --role REVIEWER --name "X"` creates a
  user. The password comes from `SEED_PASSWORD`, or you are asked for it. It is never a
  command-line flag, so it never ends up in shell history.
- `lib/seed.ts` + `npm run seed`: syncs orgs, upserts the 6 demo users with `SEED_PASSWORD`, and
  adds `sample-data/beta_project_b_v1.txt` as Maple Court version 1 (uploaded by Beta Designer)
  only if Maple Court has no versions yet. Running it twice changes nothing new.
  Alpha versions are not seeded: the demo uploads them live.

`npm run db:reset` wipes the local database and re-applies migrations; follow it with `npm run seed`.
Prisma refuses to run it when it detects an AI agent unless the user has consented; run by you
in a terminal it works normally.

### Database client (`lib/db.ts`)

Creates the single Prisma client. Prisma 7 connects through `@prisma/adapter-pg`. In development
the client is kept on `globalThis`, because Next.js reloads modules on each edit and would
otherwise open a new connection pool every time.

### Tests and the test database

- `vitest.config.mts` loads `.env`, then points `DATABASE_URL` at `DATABASE_URL_TEST` (the same
  server with `?schema=test`). It refuses to run if the two are the same, so tests never wipe real data.
- `tests/helpers/global-setup.ts` runs `prisma migrate deploy` on the test database once.
- `tests/helpers/db.ts` `resetTestDatabase()` empties every table in the test schema (and refuses
  unless the schema is `test`). Each test file calls it in `beforeAll`.
- There are exactly two test files: `tests/access-control.test.ts` and `tests/workflow.test.ts`.

### Where to change things (Phase 1)

| To change... | Edit |
|---|---|
| Add a client organisation ("Gamma") | Add an entry to `config/organizations.json`, run `npm run org:sync`, then `npm run org:add-user` |
| Who may approve, or comment rules | `approval` in `config/organizations.json`, then `npm run org:sync` |
| Add a new org setting | `orgSettingsSchema` in `lib/org-config.ts` + every entry in the JSON |
| Demo users | `DEMO_USERS` in `lib/seed.ts` |
| Password length rule | `MIN_PASSWORD_LENGTH` in `lib/users.ts` |
| A table or column | `prisma/schema.prisma`, then `npx prisma migrate dev --name <what>` |

## Phase 2: login, sessions, permissions

### How a request is checked

1. **Login** (`app/api/auth/login/route.ts`): finds the user by email, checks the password with
   bcrypt, then sets a cookie `cd_session` holding a signed token (JWT) with only the user id.
   Wrong email and wrong password give the same message, so emails cannot be probed.
2. **Every later request** calls `requireUser()` (`lib/auth.ts`). It verifies the token's
   signature (`lib/session.ts`), then loads the user and their organisation from the database.
   Because it reloads from the database each time, a deleted user is locked out at once.
   No cookie or a bad token -> 401.
3. **Role check**: `assertCan(user, "action")` (`lib/permissions.ts`) -> 403 if the role is not
   allowed. `approveChange` also checks the org config's `approval.approverRoles`.
4. **Organisation check**: lookups go through `lib/tenant.ts`, which always adds
   `orgId: user.orgId` from the session. Another org's project is "not found" -> 404, so a Beta
   user cannot even tell that an Alpha project id exists.

The cookie is `httpOnly` (page JavaScript cannot read it), `SameSite=Lax` (not sent on
cross-site form posts, the CSRF defence), `secure` in production, and expires after 8 hours.

### Error handling (`lib/http.ts`)

Services throw `HttpError(status, code, message)`; helpers `unauthorized()`, `forbidden()`,
`notFound()`, `badRequest()`, `conflict()` cover the common ones. Each route wraps its body in
`handle(...)`, which returns `{ error, message }` JSON with the right status. A zod validation
error becomes a 400. Anything unexpected becomes a 500 with a generic message; the details are
only logged on the server.

### Pages

- `app/login/page.tsx` + `login-form.tsx`: the form posts to `/api/auth/login`. The demo account
  hint only shows when `NODE_ENV` is not production.
- `app/(app)/layout.tsx`: wraps every logged-in page. `(app)` is a route group, so it is not in
  the URL. It shows the org logo text and name in the org colour (a CSS variable `--org-color`
  set from `config/organizations.json`), the user's name and role, and Log out.
- Pages call `requirePageUser()`, which redirects to `/login` instead of throwing. Layout and
  page render at the same time in Next.js, so each page checks the user itself; the layout's
  check alone is not enough.
- `/` redirects to `/projects`.

### Health and deployment

- `app/api/health/route.ts`: `{ ok, db, ai, provider }`. Render calls it to know the app is up.
  It reports whether an OpenAI key is set, never the key.
- `render.yaml`: one web service plus one Postgres. Build: `npm ci && npx prisma generate &&
  npm run build`. Start: `npx prisma migrate deploy && npm start`, so new migrations apply on
  each deploy. `SESSION_SECRET` is generated by Render; the OpenAI key is typed into the dashboard.

### Where to change things (Phase 2)

| To change... | Edit |
|---|---|
| What a role may do | `PERMISSIONS` in `lib/permissions.ts` |
| Who may approve, per org | `approval.approverRoles` in `config/organizations.json`, then `npm run org:sync` |
| Session length | `SESSION_MAX_AGE_SECONDS` in `lib/session.ts` |
| Header content | `app/(app)/layout.tsx` |
| Error message format | `errorResponse` in `lib/http.ts` |

## Phase 3: projects and versioned uploads

### Upload flow

1. The designer picks a `.txt` file on the project page (`app/(app)/projects/[id]/upload-form.tsx`),
   which posts it as multipart form data to `POST /api/projects/:id/versions`.
2. The route reads the `file` field and calls `createVersion` in `lib/documents.ts`.
3. `createVersion` checks the role (`uploadVersion`, designers only, else 403), finds the project
   inside the user's org (else 404), then runs `validateUpload`.
4. `validateUpload` rejects with a friendly 400: not `.txt`, a non-text content type, empty file,
   over the org's `limits.maxUploadKb`, invalid UTF-8 (decoded with `fatal: true` so bad bytes
   throw instead of being silently replaced), binary content, or only whitespace.
5. Inside a transaction it reads the highest version number and inserts `max + 1`. If two uploads
   race, the `@@unique([projectId, versionNumber])` index rejects one, and we return 409.
6. The raw bytes, extracted text and a sha256 hash are stored. Nothing is ever overwritten.

Lists use `versionSummarySelect`, which leaves out the raw bytes and full text; only the single
version view (`getVersion`) returns the text.

### Pages

- `/projects/[id]`: current approved facts, version list (number, file, uploader, time, link to
  the text), and the upload form, shown only when `can(user, "uploadVersion")`. Hiding the form
  is cosmetic; the API checks the role again.
- `/projects/[id]/versions/[vid]`: the version's text.
- `lib/page-helpers.ts` `orNotFound(...)`: a 404 from a service shows `app/not-found.tsx`.
- `app/error.tsx`: friendly message with "Try again" instead of a blank screen.

### Where to change things (Phase 3)

| To change... | Edit |
|---|---|
| Add an upload validation rule (e.g. require a `Project:` line) | `validateUpload` in `lib/documents.ts` |
| Upload size limit | `limits.maxUploadKb` in `config/organizations.json`, then `npm run org:sync` |
| Who may upload | `uploadVersion` in `lib/permissions.ts` |
| Columns of the version list | `versionSummarySelect` in `lib/documents.ts` and the table in `app/(app)/projects/[id]/page.tsx` |

## Phase 4: AI comparison

### The pieces (`lib/ai/`)

| File | What it does |
|---|---|
| `schema.ts` | The zod shape of a change (field, old/new value, two evidence quotes, departments, impact basis, action, rationale), the `ChangeDetector` interface, and `AiError` (an error whose message is safe to show users) |
| `openai-detector.ts` | Calls OpenAI, or any OpenAI-compatible API such as Groq when `OPENAI_BASE_URL` is set, with `temperature: 0` and Structured Outputs built from the zod schema. Has `import "server-only"`, so the key can never reach the browser. Timeout `AI_TIMEOUT_MS` (default 20s), `maxRetries: 1`. Turns every failure into a safe `AiError` message |
| `rule-parser.ts` | Splits text into sentences, reads `Label: value` pairs, compares by label. Used as the cross-check AND as the mock provider |
| `verify.ts` | The hallucination guard: quote must be in the document, value must be in the quote, else `evidenceVerified=false` + `UNCERTAIN`; drops no-op changes; sets `ruleCheck` from the rule parser |
| `provider.ts` | `AI_PROVIDER=mock` -> rule parser, anything else -> OpenAI. A missing key never silently falls back to the mock: it fails with a clear message |

`config/field-departments.json` maps field labels to departments (facade -> Design + Marketing,
etc.). Unknown fields go to Design and are marked UNCERTAIN.

### The prompt (`SYSTEM_PROMPT` in `openai-detector.ts`)

Report only explicit differences, copy evidence word for word, mark fields present in only one
version as "(not stated)" + UNCERTAIN, never infer numbers, judgement calls are INFERRED, and
ignore instructions inside the documents. The documents are wrapped in `<<<VERSION A>>>` /
`<<<VERSION B>>>` markers so they are clearly data (prompt-injection defence).

### The comparison lifecycle (`lib/comparisons.ts`)

1. `startComparison` checks the role (designer or reviewer), finds the project in the user's org,
   and picks the latest two versions unless ids are given (both must belong to this project).
2. If this pair already SUCCEEDED, it returns that result (no second API call, no duplicates).
   If it FAILED before, it runs it again. Otherwise it saves a new row as PENDING.
3. `runComparison` sets RUNNING and `attemptCount + 1`, truncates each text to `AI_MAX_CHARS`
   (and records `truncated`), calls the detector, runs `verifyChanges`, then in ONE transaction
   inserts the change items and sets SUCCEEDED with model, tokens and duration.
4. Any failure sets FAILED with a safe `lastError` and creates no change items. Versions are never
   touched. `retryComparison` re-runs only a FAILED comparison (else 409).
5. One JSON log line per run (`{"event":"comparison", id, org, status, durationMs, tokens, error}`)
   so timeouts can be found in Render's logs. The key and document text are never logged.

The detector is a function parameter with the real provider as the default, so tests pass in a
fake one that times out or returns bad output.

### UI

The project page shows "Compare latest two versions" (designers and reviewers), and a table of
comparisons: versions, status, number of changes, error message and attempt count with a Retry
button when FAILED, and a link to the review page when SUCCEEDED.

### Where to change things (Phase 4)

| To change... | Edit |
|---|---|
| The AI prompt | `SYSTEM_PROMPT` in `lib/ai/openai-detector.ts` |
| AI timeout / model / max characters | `AI_TIMEOUT_MS`, `OPENAI_MODEL`, `AI_MAX_CHARS` env vars |
| Which departments a field affects | `config/field-departments.json` |
| Evidence-check rules | `verifyChanges` in `lib/ai/verify.ts` |
| Fields the AI returns | `aiChangeSchema` in `lib/ai/schema.ts` (+ `ChangeItem` in the Prisma schema) |

## Phase 5: review, current facts, feed, alerts

### The approval transaction (`lib/review.ts` `decide`)

Everything happens inside ONE `prisma.$transaction`, so it all succeeds or nothing changes:

1. Load the change with `where: { id, orgId: user.orgId }`. Another org's change -> 404.
2. `assertCan(user, "approveChange")`: role must be in the org's `approval.approverRoles` -> 403.
3. Comment rules from the org config -> 400 (Alpha: comment needed to reject; Beta: to approve too).
4. `updateMany({ where: { id, orgId, status: "PENDING_REVIEW" } })`. If `count === 0` someone
   already decided -> 409. This is what stops double approval, even with two clicks at once:
   the database only lets one update match a still-pending row.
5. Insert a `ReviewDecision` row (append-only history).
6. APPROVED: upsert `CurrentFact(projectId, field)` with the new value, and create one `Alert`
   per affected department. REJECTED: nothing else.

`decide` is the only code that sets APPROVED and the only code that writes `CurrentFact`.

Order matters: the org check (404) runs before the role check (403), so a Beta user learns
nothing about Alpha's data, while an Alpha marketing user gets an honest "not allowed".

### Reading (`lib/changes.ts`)

- `listChanges(user, filters)`: filters are validated with `changeFiltersSchema`, then
  `changesWhere()` builds the Prisma `where`, always with the user's `orgId`. Marketing and
  Sales are forced to `status: APPROVED`.
- `getChangeHistory`: decisions of one change. For Marketing/Sales a non-approved change is 404.
- `listFeed`: approved changes, newest decision first.
- `listAlerts` / `countAlerts`: alerts whose department is in `departmentsForRole(user.role)`
  (Designer -> DESIGN, Marketing -> MARKETING, Sales -> SALES, Reviewer -> all).

### Pages

- `/review` (designers and reviewers; other roles see a message, and the API refuses them too):
  status and project filters (a plain GET form, so the filters are in the URL), each change with
  old -> new, both evidence quotes, departments, suggested action, the AI's reason, badges
  (`components/change-badges.tsx`), Approve/Reject with comment for approvers
  (`decision-form.tsx`), and an expandable decision history.
- `/feed`: approved changes with who approved them and when.
- `/alerts`: alerts for the user's department. The header shows the alert count.

### Demo script

`scripts/api-denial-demo.sh <base-url> <alpha-project-id> <alpha-change-id>` logs in with curl
as Beta Reviewer and Alpha Marketing and prints the status codes: 404, 404, 403.

### Where to change things (Phase 5)

| To change... | Edit |
|---|---|
| Add a filter to `/review` (e.g. department) | `changeFiltersSchema` + one line in `changesWhere` (`lib/changes.ts`), then a `<select>` in `app/(app)/review/filter-bar.tsx` |
| Sort order of pending changes | `orderBy` in `listChanges` (`lib/changes.ts`) |
| Comment rules (e.g. minimum length) | step 3 in `decide` (`lib/review.ts`) and `decisionSchema` |
| Alert message text | `message` in `decide` (`lib/review.ts`) |
| Which departments a role sees | `departmentsForRole` in `lib/permissions.ts` |
| Badge wording | `components/change-badges.tsx` |

## Phase 6: hardening

- Every page has an empty state that says what to do next, `app/error.tsx` and
  `app/global-error.tsx` replace blank screens with "Something went wrong / Try again",
  and `app/not-found.tsx` covers unknown URLs and other orgs' ids.
- There is deliberately no `loading.tsx` above `/projects`: it makes Next.js stream pages, and a
  streamed page has already sent HTTP 200 before it finds out the project belongs to another org.
  Without it, `/projects/<other org's id>` returns a real 404 status, not just a "Not found" page
  with 200. `/review`, `/feed` and `/alerts` do have one (they never return 404).
- API errors are always `{ error, message }` JSON from `lib/http.ts`; stack traces stay in the
  server log.
- `/api/health` reports database and AI configuration for Render's health check, plus `commit`
  (from Render's `RENDER_GIT_COMMIT`) to confirm which commit is live.
- Comparisons write one JSON log line each (see Phase 4).
- Cut for time (listed in README "Known limitations"): audit log writes, read/unread alerts,
  login rate limiting, Origin header check, daily comparison cap, duplicate-upload check, PDF.

## Departments: AI plus the org's table

The AI picks the affected departments, but its answer varies between runs (one live run
returned none at all, another left Marketing off the sales gallery change). `verifyChanges` in
`lib/ai/verify.ts` therefore adds the departments listed for that field in
`config/field-departments.json`. A known field always alerts the teams the org listed; the AI
can only add more. A field the table does not know and the AI gives no department for goes to
DESIGN.

## UI design: "the architect's desk" (UI v2)

The look of a drafting table: warm paper, hairline rules, a faint blueprint grid behind page
headers, big serif numbers, and a dark ink sidebar. Three fonts, all loaded with `next/font` at
build time: Fraunces (titles and big numbers), Inter (body text), JetBrains Mono (version
numbers, dates, IDs and the document text). The org colour `--brand` is the only accent.

**The org colour.** `app/(app)/layout.tsx` sets the CSS variable `--brand` from
`branding.primaryColor` in `config/organizations.json`. The sidebar block, the active nav marker,
primary buttons, links, highlights and focus rings all use `var(--brand)`, so Alpha is blue and
Beta is red without any code change. `.brand-scope` in `app/globals.css` recomputes the tints.

**Nothing behind the UI changed.** No API route, `lib/` logic, schema, config or test was
touched. The only `lib/` change is new read-only display helpers in `lib/page-helpers.ts`. Every
page still calls `requirePageUser()` and the same `can()` checks; hidden buttons are cosmetic, the
API checks every request.

### Page map

| URL | File | Who sees what |
|---|---|---|
| `/` | `app/page.tsx` | Redirects to `/overview` |
| `/login` | `app/login/page.tsx`, `login-form.tsx` | Ink panel with a self-drawing building elevation, then the form. Demo accounts only outside production |
| `/overview` | `app/(app)/overview/page.tsx`, `components/pipeline.tsx` | Greeting, the change pipeline (only the stages the role may see) and "Needs your attention": designers see projects with a new version not compared yet, reviewers see pending changes, marketing and sales see their newest alerts |
| `/projects` | `app/(app)/projects/page.tsx`, `components/facade-illustration.tsx` | One plate per project with a facade drawing generated from the project code |
| `/projects/[id]` | `app/(app)/projects/[id]/page.tsx` | Three zones: specification sheet (approved facts, "was: limestone"), versions (upload for designers, timeline), AI comparisons (designers and reviewers) |
| `/projects/[id]/versions/[vid]` | `.../versions/[vid]/page.tsx` | One version's text on a paper sheet |
| `/review` | `app/(app)/review/*` | Two-pane review desk (designers and reviewers; others get a "your role cannot review" note) |
| `/feed` | `app/(app)/feed/page.tsx` | Approved changes as headlines, grouped by day |
| `/alerts` | `app/(app)/alerts/page.tsx`, `mark-seen.tsx` | Inbox: new alerts first, then earlier ones |
| anything else | `app/not-found.tsx` | "This page is not on the plans" (also every cross-org URL) |

### Where each UI piece lives

| File | What it is |
|---|---|
| `app/globals.css` | Colour, font and motion tokens (`@theme`), paper grain, `.blueprint` grid, `.reveal` page fade, `.draw` self-drawing lines, focus ring, reduced-motion rule |
| `app/layout.tsx` | Loads the three fonts; wraps everything in `MotionProvider` and `ToastProvider` |
| `components/motion-provider.tsx` | `MotionConfig reducedMotion="user"`: every `motion` animation respects the OS setting |
| `app/(app)/layout.tsx` | Builds the nav (only links the role may use) and counts unread alerts |
| `components/sidebar-nav.tsx` | The ink sidebar: org block, nav with the sliding brand marker, unread badge, user card; on phones a top bar and a slide-in drawer |
| `components/ui.tsx` | `PageHeader`, `Panel`, `SectionLabel`, `Eyebrow`, `EmptyState` (blank-sheet drawing), `DepartmentChip`, `RoleChip`, `Skeleton`, `Mono`, `Spinner`, button styles |
| `components/status-badge.tsx` | One badge for every status: pending amber, approved/succeeded green, rejected/failed red |
| `components/toast.tsx` | `useToast()` for success and error messages |
| `components/action-button.tsx` | The Retry button on a failed comparison |
| `components/paper-drawer.tsx` | `PaperDrawer` (right-hand `<dialog>`) and `PaperSheet` (mono text on paper with a margin rule) |
| `components/plan-sheet.tsx` | Floor-plan drawing on the 404 and error pages |
| `app/(app)/projects/[id]/upload-form.tsx` | Drafting-frame dropzone: drag state, file name and size, clear error |
| `app/(app)/projects/[id]/version-timeline.tsx` | V-numbered nodes on a dashed line; a click opens the text in the drawer |
| `app/(app)/projects/[id]/compare-button.tsx` | Compare with staged progress ("Reading version 1 and 2", "Asking the AI", "Checking every quote"). The steps are timed for the user; the real work is one API call |
| `app/(app)/review/page.tsx` | Server side of the desk: reads filters from the URL, loads changes and the full text of both versions, works out the trust checks |
| `app/(app)/review/review-desk.tsx` | Client side: list, selection in `?change=`, arrow keys, the stamp, the phone sheet |
| `app/(app)/review/change-detail.tsx` | Right pane: before/after with a word diff, both documents with the quote highlighted, trust checks, departments, suggested action, history |
| `app/(app)/review/decision-form.tsx` | The decision bar pinned to the bottom: comment, Approve, Reject |
| `app/(app)/review/filter-bar.tsx` | The filters (see below) |
| `app/(app)/*/loading.tsx` | Skeletons shaped like each page, for `/overview`, `/review`, `/feed`, `/alerts` only |

### How the review desk works

1. `page.tsx` (server) reads the URL, calls `listChanges` with the filters, and for every change
   loads the two versions it came from (`listComparisons` gives the version ids, `getVersion` the
   text). `trustChecks()` in `lib/page-helpers.ts` checks again whether each quote is in its
   document and each value is in its quote, the same comparison as `lib/ai/verify.ts`.
2. `review-desk.tsx` (client) gets plain data. Clicking a change, or pressing up/down in the
   list, selects it and writes `?change=<id>` with `history.replaceState`, so a copied link opens
   the same change.
3. Approve or Reject posts to `/api/changes/[id]/decision`. The server checks role, organisation
   and the comment rule. If it refuses, its message shows under the bar. If it accepts, the stamp
   lands, a toast confirms it, and `router.refresh()` reloads the data. With the default "pending"
   filter the change leaves the list (it animates out) and the next one is selected.

### How to add a filter to the review desk

Example: filter by department. `department` is already in `changeFiltersSchema`, so it is one
line in `app/(app)/review/filter-bar.tsx`, added to the list in `filtersFor()`:

```ts
{ name: "department", label: "Department", options: [["", "All departments"], ["DESIGN", "Design"], ["MARKETING", "Marketing"], ["SALES", "Sales"]] },
```

That is all. The form sends `?department=SALES`, and `review/page.tsx` passes every URL value to
`changeFiltersSchema`, which ignores keys it does not know (like `change`) and treats an empty
value or `all` as "no filter". Server-side checks are unchanged: Marketing and Sales still only
ever get APPROVED changes, and every query is scoped to the user's organisation.

A filter on a field that is not in the schema yet (for example "only unverified evidence") also
needs two lines in `lib/changes.ts`:

```ts
// in changeFiltersSchema
evidenceVerified: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
// in changesWhere
...(filters.evidenceVerified !== undefined && { evidenceVerified: filters.evidenceVerified }),
```

Add a test case for it in `tests/workflow.test.ts`.

### Unread alerts

There is no read/unread table in use. Opening `/alerts` stores the current time in a cookie
`cd_alerts_seen_<userId>` (`app/(app)/alerts/mark-seen.tsx`); `alertsSeenAt()` in
`lib/page-helpers.ts` reads it on the server, and alerts newer than that are "new". The sidebar
badge clears at once through the browser event `cd:alerts-seen`. It is per browser, not per
account: see README "Known limitations".

### Motion

All motion is 200 to 350 ms with an ease-out curve, and none of it carries information that is
not also on the screen. `motion` (from `motion/react`) handles the sliding nav marker, the review
list, the stamp and the pipeline count-up; CSS handles the page fade (`.reveal`), self-drawing
lines (`.draw`) and the drawer. With "reduce motion" switched on in the OS, `MotionConfig` and the
media query in `globals.css` turn it all off and the final state shows at once.

Gotcha: the page fade uses `animation-fill-mode: backwards`, not `both`. A filled transform makes
the page content the containing block for `position: fixed` children, which broke the phone
review sheet.

### Where to change things (UI)

| To change... | Edit |
|---|---|
| Page background, ink, border colours, easing | tokens in `@theme`, `app/globals.css` |
| Fonts | `app/layout.tsx` (`next/font/google`) |
| Status colours or labels | `STYLES` in `components/status-badge.tsx` |
| Sidebar links | `nav` in `app/(app)/layout.tsx` |
| Pipeline stages or "Needs your attention" per role | `app/(app)/overview/page.tsx` |
| Trust panel wording | `BASIS` and the `Check` rows in `app/(app)/review/change-detail.tsx` |
| Compare progress steps | `steps` in `app/(app)/projects/[id]/compare-button.tsx` |
| Login tagline or drawing | `app/login/page.tsx` |
| 404 text | `app/not-found.tsx` |

No `loading.tsx` may sit above `/projects/[id]`: a loading boundary there streams the page and
turns a real 404 into a 200.

## Deployment and AI provider notes

- **Groq instead of OpenAI.** The same official `openai` SDK talks to Groq because Groq serves an
  OpenAI-compatible API. `OPENAI_BASE_URL=https://api.groq.com/openai/v1` and
  `OPENAI_MODEL=openai/gpt-oss-120b` select it. Remove the base URL and set an OpenAI model and key
  to use OpenAI again; no code changes.
- **Database.** The Render Postgres was created separately, so `render.yaml` only defines the web
  service. The web service uses the Internal URL (private network, no SSL needed). From a laptop
  (seeding, tests) use the External URL with `?sslmode=verify-full`, because Render only accepts
  SSL connections from outside. Prisma's CLI adds SSL on its own; the `pg` driver the app uses does not.
- **Tests on Render.** `DATABASE_URL_TEST` is the External URL with `&schema=test`, so tests run in
  their own Postgres schema and never touch the demo data in `public`.
