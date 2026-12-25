# Architecture

This document explains how Tenant Tools is organized today, where safety checks happen, and which boundaries contributors must keep intact.

## Runtime and stack

- Astro `5.x` for routes/pages
- React `19.x` for interactive UI islands
- Cloudflare Workers runtime via `@astrojs/cloudflare`
- Cloudflare KV for submission persistence

Source of truth for versions: `package.json`.

## Repository map

- `src/pages`
  - Route pages (`index.astro`, `buildings/[id].astro`, `submissions/[id].astro`)
  - API handlers under `src/pages/api/*`
- `src/layouts`
  - `GatedPage.astro`: the shell of every key-protected page (noindex, key panel while locked)
- `src/components`
  - React components used by pages
- `src/lib`
  - Access control (`src/lib/access`)
  - Validation (`src/lib/validation`)
  - Rate limiting (`src/lib/rateLimit.ts`)
  - Storage helpers (`src/lib/storage/*`)
  - Export/notice/submission helpers
- `src/cities`
  - City pack: the 311 service and request names, where to find the local elected office, and other city links (`src/cities/chicago`). Pages and helpers read the active city from `src/cities/index.ts`.
- `src/data`
  - Static options, notice templates, and rules metadata
- `tests`
  - Node test suite for validation, access, status, export, and report flows

## Trust boundaries

### 1) Browser/UI boundary

UI should never be trusted for enforcement. Client checks are UX-only. Final checks must run on API handlers and gated server routes.

### 2) Access boundary

Resident pages and write endpoints require a resident building key. Steward operations require `STEWARD_KEY`.

Every key-protected page uses `resolvePageAccess` (`src/lib/access/page.ts`) for its check and `GatedPage` for its shell. A new key-protected page should use both, so it cannot show records before the key check or leave out `noindex`. A test fails if a page under `buildings/`, `steward` or `submissions/[id]` does not.

### 3) Storage boundary

KV is treated as internal storage. Evidence metadata and submission records remain private unless explicit public-safe aggregation is implemented.

## Core request flows

### Submission creation

1. `POST /api/submissions`
2. Validate + sanitize input
3. Enforce access key and rate limit
4. Persist `submission:{id}` in `SUBMISSIONS_KV`
5. Return submission link (`/submissions/{id}`)

### “Me too” report increment

1. `POST /api/submissions/:id/report`
2. Validate input, key scope, and rate limit
3. Require a session id (`bl_session_id` cookie, set by middleware)
4. Check `metoo:{submissionId}:{sha256(submissionId:sessionId)}`. If present, return the current count with `alreadyReported: true`
5. Update report count on `submission:{id}` and write the `metoo:` marker (TTL)
6. Write audit entry `report:{submissionId}:{reportId}` (TTL)

### Storage layout

KV (`SUBMISSIONS_KV`):

| Key | Value |
| --- | --- |
| `submission:{id}` | Full record. List metadata holds a summary. |
| `bidx:{buildingHash}:{id}` | Per-building index. Empty value. List metadata holds a summary. |
| `bidx-ready:{buildingHash}` | Set after older records for the building are copied into the index. |
| `metoo:{id}:{sha256(id:sessionId)}` | One "me too" per browser session per record. No TTL. |
| `evidence:{id}:{evidenceId}` | Evidence metadata: random object key, type, size, date. |
| `revt:{id}:{eventId}` | One dated fact on a record (type, date, optional short number). List metadata holds the fact. |
| `canvass:{buildingHash}:{canvassId}` | One canvass: date, households reached, count per issue. No free text. |
| `ops:upkeep` | The daily upkeep run's memory: public page addresses, public page text, and findings not emailed yet. No resident data. |
| `config:building-keys` | Steward-issued building keys, stored as SHA-256 hashes only. |
| `report:*`, `audit:*`, `rate:*` | Report log, audit events, and rate limits (all with TTL). |

`buildingHash` is a one-way hash, so no key shows a street address.
All stored records are read through `parseSubmissionRecord` in `src/lib/submissions.ts`.

R2 (`EVIDENCE_BUCKET`): `ev/{uuid}` holds stripped image bytes. The bucket is never public.

### Daily upkeep

`src/worker.ts` is the Worker's entry: the Astro site plus a `scheduled` handler. A cron trigger in `wrangler.jsonc` runs it once a day. It visits a few help links and rule pages, compares the live commit with GitHub's `main`, saves `ops:upkeep`, and emails the maintainer if something new needs a look (README, "Upkeep email").

### Dashboard listing

1. Hash the building id.
2. If `bidx-ready:{hash}` exists, list `bidx:{hash}:` and build rows from list metadata (no per-record reads).
3. Otherwise scan `submission:` once, write index entries for this building, and set `bidx-ready:{hash}`.

### Dated facts

`POST /api/submissions/{id}/events` (resident key for the record's building, rate limited, audited) adds one fact from a fixed list, such as "Portal request marked complete, but not fixed" or "Rent increase notice received". There is no free text. Two types take a short number (work order, inspection or 311 number), checked for phone numbers.

The notice builder adds `follow_up_sent` or `final_notice_sent` when a resident sends a follow-up from a saved record (`/?record={id}`) and taps "I sent it". The builder reads the record with `GET /api/submissions/{id}`, which also returns `nextNotice` (the step and, if locked, its unlock date), and posts the fact to the same record, so a follow-up never makes a second record. The link carries no stage, and the builder offers "I sent it" only for an unlocked step.

Unlocks use only notices sent on time (`countedNotices` in `src/lib/followUp.ts`): a follow-up from day 3, a final reminder from day 6 and at least 3 days after a counted follow-up. A fact dated earlier stays on the timeline as the resident reported it, but it unlocks nothing. So the events API does not check unlock timing, and does not need to.

Each fact has its own `revt:` key, so a fact never overwrites the record JSON and a concurrent "me too" cannot drop it. Facts show on the record timeline and, for follow-up types, in the printable building summary. `DELETE` on the same path is steward-only housekeeping. Facts are never edited.

### "Me too" counts

KV has no atomic increment. The count is rebuilt from `baseReportCount + mergedReportCount + number of metoo markers`.
Concurrent taps each write their own marker, so none are lost. A stale stored count heals on the next tap or on a record page view.

### Steward merge

`POST /api/submissions/:id/merge` with `{ "into": "<main id>" }`, steward key required.
Same building only. The duplicate becomes `archived` with `mergedInto`. Its report count moves to `mergedReportCount` on the main record.

### Evidence upload and viewing

1. The browser re-encodes the photo on a canvas (drops EXIF), then `POST /api/submissions/:id/evidence` with the image bytes.
2. The server checks the resident key and building, rate limit, type (`image/jpeg` or `image/png`) by magic bytes, and 5 MB limit.
3. The server strips metadata again, stores the bytes at `ev/{uuid}` in R2, and saves `evidence:{id}:{evidenceId}`.
4. `GET /api/submissions/:id/evidence` returns signed links (5-minute expiry) to residents of the building.
5. `GET /api/submissions/:id/evidence/:evidenceId?exp&sig` needs a valid signature and the resident key. Responses are `private, no-store` with `nosniff` and a sandbox CSP.
6. `DELETE` on the same path is steward-only.

### Export

`/buildings/:id/export` is a print view for inspectors and legal aid. It shows issue type, start date, days open, bucketed counts, 311 ticket, and evidence count. It leaves out free text, zones, evidence files, and merged duplicates.

### Resident session

Middleware moves `?key=` into the httpOnly `bl_resident_key` cookie (14 days) and removes it from the URL.
`?forget=1` clears the resident and steward cookies.
The builder gets only the building ids the cookie unlocks, never the key.

### Status update (steward)

1. `POST /api/submissions/:id/status`
2. Validate status enum + steward key
3. Update `submission:{id}`

### Building keys issued by a steward

1. `POST /api/steward/keys` with `{ "building": "<id>" }`, steward key required. Returns a new key once, with `Cache-Control: no-store`.
2. Only `sha256("building-key:v1:" + KEY)` is saved in `config:building-keys`.
3. Middleware hashes each key the request presents (cookie, `?key=`, `x-building-key`) and compares it with the registry. It gives that request its own copy of env with a `BUILDING_KEYS_JSON` overlay. The shared env is never changed.
4. A registry entry always wins over deploy settings. If no presented key matches, the building gets a random value no one can present. So an issued key also rotates out the settings key.
5. The registry is read with a 60-second edge cache. A rotation takes effect within about a minute.
   If the registry cannot be read, no resident key works for that request (fail closed), so a replaced key cannot come back.
6. The registry is one KV value, written with read-modify-write. KV has no compare-and-swap, so two stewards issuing keys within about a minute can overwrite each other. The POST returns a check code (first 6 hex characters of the stored hash), and `/steward` shows the code for each issued key. The steward reloads after 5 minutes and compares. This check is best-effort: a location can keep showing its own write for 60 seconds or more after another location's write, so a matching code does not prove the write survived. The self-hosting guide makes "one steward issues keys at a time" the main rule.
7. `DELETE /api/steward/keys` removes an issued key. The building goes back to its deploy-settings key, if it has one.

### Export and emergency wipe (steward)

- `GET /api/steward/export?building=<id>&format=csv|json` returns records, dated facts, and canvass counts. No keys, "me too" markers, or evidence files. CSV cells that start with `= + - @` get a leading quote.
- `POST /api/steward/wipe` with `{ "building": "<id>", "confirm": "<id>" }` deletes up to 5 records per call: evidence (R2 and KV), facts, "me too" markers, report log, the record, and its index entry. The steward page calls it until `remaining` is false. Canvass counts are deleted last. Audit entries keep only the building hash.

### Canvass (steward)

`POST /api/buildings/canvass` saves one canvass for a building: date, households reached, and a count per issue (whole numbers 0 to 999, no count above households reached). `DELETE` removes one. Both are steward-only, rate limited, and audited. Residents see counts bucketed (`<3`).

### City records

`/city-records` shows the City's open data for one address. There is no key, no API route, and nothing is stored.

1. The address stays after `#` in the page address, which browsers do not send to a server. `src/scripts/cityRecords.ts` runs in the browser and asks `data.cityofchicago.org` directly. So there is no route here to rate limit, and no lookup in this site's logs. The City's site sees the visitor's address lookup, and the page says so.
2. `findStreet` checks the street against the City's street list, and asks when more than one street fits.
3. `findBuilding` joins addresses by `property_group` on violations, by the address range of the building outline, and by the short list in `src/cities/chicago/linkedAddresses.ts`. It never joins a nearby address by distance alone. It lists those, and the resident decides. Add a building to the list only after checking it in the City's permits, one building at a time. Each entry has the reason the page shows, and the permit for the present building. Violations, complaints, and hearings from before that permit are marked as older than the building and are not in its count of open violations. An entry never says who owns a building or that two buildings are related.
4. `readRecords` reads named columns only. Do not add the inspector's comments or id, hearing respondents, permit contacts, or permit work descriptions: they can name a person or an apartment. `tests/city-records.test.ts` fails if a query asks for them.
5. A table that does not answer shows as "Not loaded", never as 0. If violations do not load, the page shows no result.

The City's Data Terms of Use require its disclaimer on the page, word for word (`openData.disclaimer`). A test keeps it there.

The page is about one building at a time. It has no list, ranking, or search by owner, and must not get one (AGENTS.md section 7).

### Translations

Catalogs in `src/data/i18n/catalog.<lang>.json` store each string with `status` (`draft` or `reviewed`) and a hash of the English source. Residents see only `reviewed` text whose source hash still matches. `?preview=drafts` shows drafts with a banner and `noindex`. See `docs/translations.md`.

## Security and privacy controls

- Enum/date/length validation for structured inputs
- Sensitive-content warnings on optional free text
- IP/session rate limiting on write endpoints (see "Cloudflare setup")
- Resident-key gating on protected pages and APIs

## Cloudflare setup

`wrangler.jsonc` is the source of truth. The tests check it (`tests/cloudflare-setup.test.ts`).

- **Release check.** The deploy command is `bun run check && bun run release`. `scripts/release.ts` does the second part: deploy, open the main pages, and put the last version back if one broke. Every response has an `X-Release` header with the version id.
- **Dashboard variables are kept.** `keep_vars` is on, so a deploy does not delete variables set in the Cloudflare dashboard, such as `BUILDING_KEYS_JSON`.
- **One address.** `workers_dev` and `preview_urls` are off. The Worker is served only at the custom domain.
- **Rate limits.** Write routes declare a limit per minute. `requestGuard` uses the Rate Limiting binding `RATE_LIMIT_<limit>_PER_MINUTE` for that limit, keyed by route, IP, and session. Counts stay at each Cloudflare location and use no KV writes. A limit with no binding (the 10-minute evidence upload limit, and tests) uses the KV counter in `src/lib/rateLimit.ts`. If the binding fails, the request is allowed. If the KV counter cannot be saved (KV allows one write per second to a key), the request gets a 429 with `Retry-After: 1`, so a burst cannot skip the limit.
- **Headers.** Middleware adds HSTS, `nosniff`, no framing (`X-Frame-Options: DENY`, `frame-ancestors 'none'`), `Referrer-Policy: same-origin`, and a `Permissions-Policy` with no camera, microphone, or location. A route's own header wins (evidence responses keep their sandbox CSP). Static files in `dist/` are served by Cloudflare without the Worker and do not get these headers. The redirect from an address with a trailing slash (`/rights/` to `/rights`) is sent by Astro before middleware runs, so it does not get them either.
- **Logs.** Workers Logs is on, with invocation logs off, because request URLs can hold keys. Middleware writes one JSON line for a failed request: route pattern (such as `/buildings/[id]`), method, status, and a short error. No URL, no address, no key.
- **Deploys.** Cloudflare Workers Builds runs typecheck, tests, and the build on each push to `main`, then the release check above. A failed check stops the deploy. It runs the same checks on every other branch, without a deploy to the live site, and GitHub needs that check to merge a pull request. A second project, `tenant-tools-hold`, deploys nothing and has no bindings. Its check holds changes to the paths in `.github/CODEOWNERS` (README, "Merging"). `SITE_URL` is read at build time.

## Environment variables

- `SUBMISSIONS_KV`
- `BUILDING_KEYS_JSON`
- `BUILDING_ACCESS_KEY`
- `STEWARD_KEY`
- `DEFAULT_BUILDINGS` (optional)
- `EVIDENCE_BUCKET` (R2 binding, optional)
- `EVIDENCE_SIGNING_KEY` (secret, optional)

## Change guidance for contributors

When changing architecture-sensitive areas (`access`, `validation`, `storage`, `api`):

1. Keep enforcement server-side.
2. Reuse existing helper modules instead of duplicating checks.
3. Add or update tests for the touched boundary.
4. Re-check copy for ESL-first and neutral wording.

### Adding a problem type

Each problem type has one file in `src/data/notice/issues/`. It sets the label, the short label, the form fields, the notices, and whether the type shows the rent warning or the canvass counter. Add the file, then list it in `issueOptions.ts`. Add an icon in `src/components/noticeBuilder/issueIcons.tsx` and a color (`--issue-<id>` in light and dark mode in `src/styles/base.css`, plus the `[data-issue]` line in `components.css`). `tests/issue-registry.test.ts` fails until all of these are there.

### Adding a city

Copy `src/cities/chicago` to a new folder and fill in each part of `CityPack` (`src/cities/types.ts`): the 311 phone, portal and request lookup, the 311 request names for each problem type, the elected office lookup, any rights links, and the open data tables for City records. Then pick the new pack in `src/cities/index.ts`. `tests/city-pack.test.ts` checks that every part is filled in and that no city web address is left outside `src/cities` and `src/data/rules`. Still Chicago-only and not in the pack yet: the law data in `src/data/rules/chicago`, the help lines in `help_resources.json`, and the letter wording (ward 1 to 50, Chicago Housing Authority).
