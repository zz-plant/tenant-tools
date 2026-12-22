# Testing guide

This project uses a small command set. Run these checks before you open a PR.

## Local command matrix

| Goal | Command | Expected result |
| --- | --- | --- |
| Run unit + integration tests | `bun run test` | All tests pass. |
| Validate production build | `bun run build` | Build completes with no errors. |
| Local dev server | `bun run dev` | App runs locally for manual QA. |
| Preview production output | `bun run preview` | Built output is served for checks. |

## CI expectations

Cloudflare Workers Builds runs these on every branch, and again on `main` before a deploy:

1. `bun run typecheck`
2. `bun run test`
3. `bun run build`

GitHub blocks the merge if any of them fails. See "Merging" in the README.

`tests/held-paths.test.ts` fails when a new file handles keys, deletes data, or writes a message for someone to send, and `.github/CODEOWNERS` does not hold it for the owner. Add the file to `CODEOWNERS` to fix it.

`tests/hold-check.test.ts` runs the hold check (`scripts/hold-check.mts`) on small Git repositories: held and ordinary changes, renames, deletes, a branch that edits the list, and a branch it cannot compare.

## Required coverage focus

When changes touch sensitive areas, include targeted tests:

- Access control and resident key gating
- Evidence upload/privacy controls
- Notice generator behavior
- Export generation
- Public/private mode restrictions

## Manual QA baseline

Use this baseline checklist for every user-facing change:

- Non-auth users cannot access resident-only building pages.
- Evidence is never publicly readable by default.
- Unit hints and identifying details are hidden where required.
- “Very simple English” copy remains short and literal.
- Small counts do not expose individual participation.
