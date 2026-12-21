# QA report

Every check from the `docs/SPEC.md` acceptance checklist, run against a local production build
and against the live app (https://project-change-desk-04l4.onrender.com). The original brief
PDF is not in the repo, so the checks follow `docs/SPEC.md`, which the kit calls the source of
truth.

## How it was tested

- **Local:** `npm run build && next start` against the `test` schema of the Render Postgres
  (`DATABASE_URL_TEST`), wiped and seeded first, so the live demo data is never touched.
  Real AI (Groq, `openai/gpt-oss-120b`).
- **Live:** the Render deployment, same checks.
- **API checks:** a Node script that logs in each user and calls the API with `fetch`, checking
  status codes and response bodies.
- **Browser checks:** Playwright with Chrome at 1366 x 860: log in through the form, upload
  files through the form, open URLs, and read what the page shows.
- **Automated tests:** `npm test` (Vitest, 22 tests), `npm run lint`, `npm run typecheck`.

## Stage 1: before the UI redesign (2026-12-21)

| # | Check | Local | Live | How |
|---|---|---|---|---|
| 1 | Login works for all 6 seeded accounts; `/api/me` shows the right org and role | PASS | PASS | API script |
| 1 | Logout clears the session cookie (`Max-Age=0`); UI logout goes back to `/login` | PASS | PASS | API script + browser |
| 1 | Wrong password: 401 and "Email or password is incorrect." shown on the form | PASS | PASS | API script + browser |
| 1 | No session: `/api/me` 401, `/projects` redirects to `/login` | PASS | PASS | API script |
| 2 | Alpha Designer uploads V1 and V2: both listed with number, file name, uploader, time | PASS | PASS | API script + browser |
| 2 | V1 text unchanged after V2 upload | PASS | PASS | API: V1 text equals the sample file |
| 3 | `empty.txt` rejected: "The file is empty." (400, no crash) | PASS | PASS | API + browser upload form |
| 3 | `fake.pdf`, `wrong_type.docx` rejected: "Only .txt files are supported." (400) | PASS | PASS | API + browser upload form |
| 4 | Real AI compare gives exactly 3 changes: facade, clubhouse area, sales gallery opening | PASS | PASS | API script |
| 4 | Apartment mix not reported | PASS | PASS | API script |
| 4 | Each change has old/new value, both evidence quotes, suggested action, impact label, verification badge | PASS | PASS | API script |
| 4 | Each change has at least one department | PASS | **FAIL, fixed** | See "Bugs found" |
| 5 | `AI_TIMEOUT_MS=1`: comparison FAILED, reason "AI request timed out", Retry button, both versions still listed | PASS | local only | Browser (restarted the server with the 1 ms timeout) |
| 5 | Retry with the normal timeout: SUCCEEDED (attempt 2), 3 changes | PASS | local only | API retry endpoint |
| 6 | Alpha Reviewer approves one change (no comment), rejects another with a comment; history shows both | PASS | PASS | API script |
| 7 | Approved change in feed and current facts; rejected one in neither | PASS | PASS | API script |
| 8 | Alpha Marketing sees the alert for the approved change | PASS | **FAIL, fixed** | See "Bugs found" |
| 8 | Marketing has no Approve button; sees only APPROVED changes | PASS | PASS | Browser + API |
| 9 | Beta Reviewer opens the Alpha project URL in the browser: 404 page, no Alpha data | PASS | PASS | Browser (status 404) |
| 9 | `scripts/api-denial-demo.sh`: 404 Alpha project, 404 Alpha change decision, 403 Marketing approve | PASS | PASS | Ran the script |
| 10 | Marketing approve 403, Designer approve 403, no cookie 401, second approve 409 | PASS | PASS | API script |
| 11 | Beta approve without comment: 400 "A comment is required to approve in Beta Estates."; with comment: 200 | PASS | PASS | API script (Beta V2 made from the sample with a new clubhouse area) |
| 11 | Alpha approve without comment: 200 | PASS | PASS | API script |
| 12 | No secrets in git history | PASS | n/a | See note below |
| 12 | `openai` imported only in `lib/ai/openai-detector.ts`, which has `import "server-only"` | PASS | n/a | grep |
| 13 | `npm test` (22 passed), `npm run lint`, `npm run typecheck` clean | PASS | n/a | Ran them |
| 14 | README has every item from SPEC section 14 | PASS | n/a | Read the README headings against the list |

**AI failure on live:** AI_TIMEOUT_MS is a server setting, so the failure test runs locally as the
brief says. Live uses the same code.

**Secrets scan:** `git log -p --all | grep -cE "sk-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{20,}"` returns
0, and searching the history for the real Groq key and database password finds nothing. The
literal `git log -p | grep -i "sk-"` from the checklist is not empty, but only because it matches
ordinary words such as "change-**desk-**db", "**task-**" and "queue-micro**task-**"; none of the
matches is a key.

### Bugs found and fixed

1. **Live comparison had no departments, so no alerts (checks 4 and 8).** On one live run the
   model (Groq, `openai/gpt-oss-120b`) returned an empty `affectedDepartments` list for every
   change, even at temperature 0. Approving such a change created no alerts, so Marketing saw
   nothing. A later local run tagged "Sales gallery opening" for Sales only, which again left
   Marketing without an alert. Fix (commits `bb43eed` and `4f2dfc5`): the prompt now says at least
   one department is required, and `lib/ai/verify.ts` adds the departments that
   `config/field-departments.json` (the same table the rule-based parser uses) lists for the field.
   The AI can add departments but can no longer leave out one the org listed. New test in
   `tests/workflow.test.ts`.
2. **Timeout message said "0s" for a 1 ms timeout.** Now "1 ms" under one second (commit `bb43eed`).
3. **Which commit is live was not visible.** `/api/health` now returns `commit` from Render's
   `RENDER_GIT_COMMIT` (commit `69a17fd`).

## Stage 3: after the UI redesign (2026-12-21)

Every Stage 1 check was run again on the redesigned build, locally from a freshly seeded test
schema and live on Render commit `8f09601` (confirmed with `/api/health`). The browser checks
now also click Approve and Reject on the new change cards.

| # | Check | Local | Live |
|---|---|---|---|
| 1 | Login and logout for all 6 accounts; wrong password error on the form; no session 401 / redirect | PASS | PASS |
| 2 | V1 and V2 uploaded and listed with number, file, uploader, time; V1 text unchanged | PASS | PASS |
| 3 | All three invalid files rejected with a friendly message (API and upload form) | PASS | PASS |
| 4 | Real AI: exactly 3 changes, no apartment mix, every field filled, departments always set | PASS | PASS |
| 5 | `AI_TIMEOUT_MS=1`: FAILED card with "AI request timed out after 1 ms." and Retry; retry SUCCEEDED; versions untouched | PASS | local only |
| 6 | Approve one, reject one with a comment; history shows both; UI reject without comment shows the error; UI approve shows a toast | PASS | PASS |
| 7 | Approved change in feed and current facts; rejected one in neither | PASS | PASS |
| 8 | Marketing sees the alert; no Approve button on `/review` or `/feed` | PASS | PASS |
| 9 | Beta opens the Alpha project URL: 404 page; `api-denial-demo.sh`: 404, 404, 403 | PASS | PASS |
| 10 | Marketing 403, Designer 403, no cookie 401, double approve 409 | PASS | PASS |
| 11 | Beta approve without comment 400, with comment 200; Alpha approve without comment 200 | PASS | PASS |
| 12 | No secrets in history; `openai` only in a `server-only` file | PASS | n/a |
| 13 | `npm test` 22 passed, lint and typecheck clean, Linux `npm ci && npm run build` (node:22-slim container) passes | PASS | n/a |
| 14 | README covers SPEC section 14, now with screenshots | PASS | n/a |

Also checked: the layout at 1366 x 860 and at 390 px wide (sidebar turns into a top bar with
a scrolling nav; the approved-facts panel moves above the comparisons).

Nothing is failing. Note: the live database now holds the QA data (Alpha versions 1 to 6,
several comparisons and decisions, and extra Beta versions).

Screenshots of the redesigned app are in `docs/screenshots/` (taken locally from a clean run).

## UI v2 "architect's desk" (2026-12-21)

The whole UI was rebuilt on the branch `ui/v2` (overview page, project page in three zones,
two-pane review desk, editorial feed, alerts inbox, new login and 404). No API route, `lib/`
logic, schema, config or test changed (`git diff main -- app/api lib prisma config tests` shows
only new read-only display helpers in `lib/page-helpers.ts`). Every check below ran on a
production build (`next build` + `next start`) against a freshly seeded test schema, with real
AI calls (Groq, `openai/gpt-oss-120b`).

| # | Check | Local (branch) |
|---|---|---|
| 1 | Login and logout for all 6 accounts; wrong password error on the form; no session 401 / redirect; UI login lands on `/overview` | PASS |
| 2 | V1 and V2 uploaded and listed with number, file, uploader, time; V1 text unchanged | PASS |
| 3 | All three invalid files rejected with a friendly message (API and the new dropzone) | PASS |
| 4 | Real AI: exactly 3 changes, no apartment mix, every field filled, departments always set | PASS |
| 5 | `AI_TIMEOUT_MS=1` on a new version pair: red panel with "AI request timed out after 1 ms.", "Attempt 1" and Retry; all versions still listed; retry with the normal timeout SUCCEEDED on attempt 2 with 3 changes | PASS |
| 6 | API: approve one, reject one with a comment; history shows both. Review desk: Reject without a comment shows the server's message under the decision bar; Approve shows the stamp and a toast, the change leaves the pending list and the next one is selected | PASS |
| 7 | Approved change in feed and current facts ("was: limestone" on the specification sheet); rejected one in neither | PASS |
| 8 | Marketing sees the alert (marked new, badge clears after opening `/alerts`, "Earlier" after a reload); clicking it opens and tints the entry in the feed; no Approve button on `/review` or `/feed` | PASS |
| 9 | Beta opens the Alpha project URL: 404 "This page is not on the plans"; `api-denial-demo.sh`: 404, 404, 403 | PASS |
| 10 | Marketing 403, Designer 403, no cookie 401, double approve 409 | PASS |
| 11 | Beta approve without comment 400, with comment 200; Alpha approve without comment 200 | PASS |
| 12 | `openai` only in a `server-only` file; no secrets added | PASS |
| 13 | `npm test` 22 passed, lint, typecheck and `npm run build` clean | PASS |
| 14 | Overview renders for designer, reviewer and marketing with only the stages each role may see | PASS |

Also checked in a browser:

- **Sizes:** 1366 x 768, 1920 x 1080 and 390 px wide. At 390 px the overview first scrolled
  sideways (a long section label could not wrap) and the pipeline was very tall; both fixed. The
  review desk becomes a list with a full-screen detail sheet (Escape or "All changes" closes it).
- **Review desk:** arrow keys move through the list and keep focus on it; the selected change is
  in the URL (`?change=`) and survives a reload.
- **Reduced motion:** with "reduce motion" on, the pipeline numbers show their final values at
  once, the login and 404 drawings appear fully drawn, nothing slides.
- **Keyboard focus:** tabbing through the review desk, every focused control showed a visible
  outline.
- **Both orgs:** Alpha blue and Beta red on the sidebar, buttons, links and focus rings.
- **Adding a filter:** the one-line department filter described in `docs/HOW_IT_WORKS.md` was
  added, built and tried (`/review?status=all&department=SALES` listed 2 of 3 changes after one
  change was made DESIGN-only), then removed again so it can be added live.

Bugs found while building and fixed before merging: the phone review sheet did not cover the
screen (the page fade left a `transform` behind, see HOW_IT_WORKS "Motion"); alert links did not
tint the feed entry (client navigation does not update CSS `:target`, so alert links are plain
links); Compare was clickable with only one version (now disabled, the API still refuses too);
long values squeezed the dotted leader on the specification sheet.

Screenshots in `docs/screenshots/` were retaken from a clean local run at 1440 x 900.

**Live site after the merge (commit `2f2bdff`, 2026-12-21).** `/api/health` reported the merged
commit with the database up and AI configured. Only read-only checks were run live, so no extra
QA data was created: API login and logout for all 6 accounts, wrong password 401, no session 401
and redirect (15/15 PASS); in a browser, the login error, login lands on `/overview`, logout, the
overview for designer, reviewer and marketing, the project page, the review desk, the Marketing
alerts and feed with no Approve button, and Beta opening an Alpha project URL gets a 404 (12/12 PASS).
