# CLAUDE.md - Project Change Desk (FUTE assessment)

You are building a take-home assessment app. Read these files before writing any code:

1. `docs/SPEC.md` - what to build (source of truth)
2. `docs/BUILD_PLAN.md` - the order to build it in, phase by phase
3. `sample-data/` - the exact synthetic documents from the brief (do not edit them)

## Working rules

- Build ONE phase at a time from `docs/BUILD_PLAN.md`. At the end of each phase:
  run `npm run lint`, `npm run typecheck` and `npm test`, fix failures, then make a git commit
  with the message given in the plan. The reviewer will read the commit history, so keep
  commits small and meaningful. Never squash.
- After each phase, stop and print a short summary: what you built, which files, how to verify it.
  Wait for the human to say "continue" before starting the next phase.
- Keep `docs/HOW_IT_WORKS.md` updated after every phase, in plain language, for a candidate who
  must explain and modify this code live in an interview. For each important file: what it does,
  why it exists, and where to change things (e.g. "to add a status filter, edit X and Y").
- Keep `docs/AI_USAGE.md` updated: which parts were AI-generated, which third-party libraries
  are used and why. The brief requires disclosure.
- Prefer boring, readable code over clever code. The candidate has to explain every line.
  No unnecessary abstractions, no extra frameworks beyond those in SPEC.md.

## Hard security rules (never break these)

- Never put any secret in the repo. Only `.env.example` with variable NAMES and dummy values.
  `.env*` (except `.env.example`) must be in `.gitignore` from the first commit.
- The OpenAI client may only be imported in server-only modules (`import "server-only"`).
  No OpenAI calls from browser code. No `NEXT_PUBLIC_` prefix on any secret.
- Every API route and server action must call `requireUser()` and enforce role and
  organisation checks on the server. UI hiding is cosmetic only.
- Every database query on tenant data must filter by `orgId` taken from the session,
  never from the request body, query string or URL.
- Cross-organisation access returns 404 (do not reveal that the resource exists).
  Wrong role inside the same organisation returns 403.

## Definition of done

Everything in the "Acceptance checklist" at the bottom of `docs/SPEC.md` passes, the app is
deployed, and README.md covers every item in the brief's submission checklist.
