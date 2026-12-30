# Tenant Tools

**Shared issue tracking for residents.**

Tenant Tools is a privacy-first web app for tenant buildings. Residents can log repair issues, join existing issues with “me too,” and generate neutral notices without needing legal language.

**[Open tenants.kanav.net](https://tenants.kanav.net)**. There is nothing to install and no account.

<a href="https://tenants.kanav.net"><img src="docs/images/heat-notice.gif" alt="Writing a repair notice on Tenant Tools. A renter types a sample address, taps Heat not working, and a four-line notice appears with buttons to text it, email it or copy it. Tapping 3 days ago changes the date in the notice." width="640"></a>

<sub>Tap the problem, check the date, send it from your own phone. The address here is made up, and what you type isn't saved.</sub>

## Product boundaries (non-negotiable)

Tenant Tools is intentionally limited.

- It is **not** a forum.
- It is **not** legal advice.
- It is **not** a public shaming tool.

Design choices prioritize:

1. Safety and anti-retaliation defaults
2. Simple input for stressed and ESL users
3. Factual, date-based reporting
4. Procedural usefulness (not intimidation)

## What residents can do

- Log issues with structured fields
- Add “me too” participation without writing a long narrative
- Upload private evidence with safety warnings
- Generate calm notice templates (standard + very simple English)
- Write a joint repair-plan letter with a household count, not names
- Add dated facts to a record (replies, portal requests closed without a repair, entry offered, changes after a request)
- Send a follow-up or final reminder for a saved problem, with its dates filled in
- Export summaries for inspection/legal-aid workflows
- Print a short guide to Chicago tenant rules (`/rights`)
- See what needs follow-up, log wins, and print a meeting report
- Plan a group 311 day and write a meeting request to the alderperson
- Look up the City's records for any Chicago address, and print them (`/city-records`). No key needed. The browser reads the City's open data site directly, so the address never reaches this site
- Print a starter kit for a new building group (`/kit`)

### Look up any Chicago building

<a href="https://tenants.kanav.net/city-records"><img src="docs/images/city-hall-records.png" alt="City records for 121 N La Salle St, Chicago City Hall, with three numbered marks. 1: 69 open violations. 2: a note that the City can list a violation as open after the repair is done. 3: a button to write a notice for this building. Also shown: 10 building complaints to 311 since 2019, no hearings, and 186 permits." width="640"></a>

<sub>Chicago City Hall, looked up on December 29, 2026. <b>1</b> What the City still lists as open. <b>2</b> What that count can't tell you. <b>3</b> Go straight to a notice with the address filled in. City of Chicago data, changed for display.</sub>

Stewards can also count a door-knocking canvass (counts only), rotate building keys, export a building's data, and wipe it in an emergency (`/steward`).

## What contributors must protect

- No names, emails, phone numbers, or unit numbers by default. The optional apartment box in the notice builder is never saved
- No public evidence access
- No public write paths
- No comments/chat/reactions
- No threatening or pushy escalation language

See [`AGENTS.md`](AGENTS.md) for full required policy.

---

## Developer quick start

### Requirements

- Node 22.22+
- bun 1.4.5+

### Install and run

```bash
bun install
bun run dev
```

### Test

```bash
bun run test
```

### Type check

```bash
bun run typecheck
```

### Build

```bash
bun run build
```

### Preview production build locally

```bash
bun run build
bun run preview
```

### Merging

Cloudflare Workers Builds tests every branch pushed to this repository: typecheck, tests, and build. The result shows on the pull request as "Workers Builds: tenant-notice-builder". GitHub Actions is not used.

After you open a pull request, turn on auto-merge:

```bash
gh pr merge --auto --squash
```

GitHub then merges it when the Cloudflare check passes. A failed check blocks the merge for everyone.

**Held changes.** A pull request that touches legal wording, notices, letters, share messages, building keys, or the code that saves and deletes records waits for the owner, even when the tests pass. The list is in [`.github/CODEOWNERS`](.github/CODEOWNERS).

A second Cloudflare project, `tenant-tools-hold`, checks this. Its check, "Workers Builds: tenant-tools-hold", fails when a branch adds, edits, renames, or deletes a held path, and when it cannot tell what changed. The build log names the files. It is not a test failure, so do not try to fix it. The owner reads the pull request, then opens the menu beside **Merge pull request** and picks **Bypass requirements**. That skips the hold only. The tests must still pass.

GitHub's own "review from code owners" cannot do this for one person. It does not ask an owner to review a pull request opened from the owner's account.

**One-time setup.** In GitHub, under **Settings**:

1. **General → Pull Requests**: tick **Allow auto-merge**.
2. **Rules → Rulesets → New ruleset → Import a ruleset**: import both files from [`.github/rulesets`](.github/rulesets).

In Cloudflare, the project `tenant-tools-hold` is a Worker with no bindings, no variables, and no address. It is connected to this repository only for its check. In its **Settings → Builds**:

- Production branch `main`, with builds for other branches on. The build command stays empty.
- **Deploy command** and **Version command**, both the same. They run the copy of the check that is on `main`:

  ```bash
  git fetch --quiet origin refs/heads/main && git show FETCH_HEAD:scripts/hold-check.mts > /tmp/hold-check.mts && node /tmp/hold-check.mts
  ```

- Build variable `SKIP_DEPENDENCY_INSTALL` = `1`, so nothing from a branch is installed or run.

Cloudflare may suggest changing `name` in `wrangler.jsonc` to `tenant-tools-hold`. Do not. That file belongs to the site.

If Cloudflare builds are down and a fix cannot wait, the owner can set the "Tests must pass" ruleset to **Disabled**, merge, and turn it on again.

### Deploy

Production (`tenants.kanav.net`) deploys from Cloudflare Workers Builds. Each push to `main` runs `bun run check` (typecheck, tests, and the build), then `bun run release`. A failed check stops the deploy. Build logs are in the Cloudflare dashboard under the Worker's **Deployments** tab, and the result shows as a check on the commit in GitHub.

`bun run release` (`scripts/release.ts`) deploys, then opens the home page, `/rights`, `/kit`, `/city-records`, `/steward`, a locked building page, and `robots.txt`, with their styles and scripts. If a page that worked before the deploy is now broken, it puts the last version back and fails the build, so the commit on GitHub shows a red check. The change stays on `main` and needs a fix. A restore brings back code only. It does not change records or photos.

The Worker's deploy command in Cloudflare (**Settings → Builds**) must be `bun run check && bun run release`. The build command stays empty. `bun run release` alone does not test or build the site, so releases would fail. With `bun run deploy` there, releases are not checked.

To practice a restore, merge a small change with this line in the commit message: `release-drill: yes`. The release is put back even though it works.

To deploy by hand, for example when Workers Builds is down:

```bash
bun run deploy
```

Running your own copy? See [docs/self-hosting.md](docs/self-hosting.md).

---

## Stack at a glance

- Astro app runtime
- React UI components
- Cloudflare adapter/deploy target
- Cloudflare KV for shared submissions (`SUBMISSIONS_KV`)
- Node test runner with `tsx` for TypeScript tests

---

## Environment setup

The app can run without production KV, but shared data features require Cloudflare bindings.

### Where to define local environment variables

Use one of the following local-only options:

- `.dev.vars` (recommended for Cloudflare-style local runs)
- `.env` for local shell/session loading

Do not commit files that contain real keys.

### Required for shared submission storage

- `SUBMISSIONS_KV`

### Access control keys

- `BUILDING_KEYS_JSON` — JSON map of building id → resident key (recommended)
- `BUILDING_ACCESS_KEY` — fallback key when a building does not exist in `BUILDING_KEYS_JSON`
- `STEWARD_KEY` — required for status updates and steward actions

### Building menu (optional)

- `DEFAULT_BUILDINGS` — building ids separated by commas or new lines, such as `100 N Main St, 200 S Oak Ave`. The notice builder picks the first one that is in the building menu, and the home page links to it for a device with no key. When no building has a key, these buildings are the whole menu. If unset, the notice builder picks the first building in the menu. The app code holds no building addresses.

### Private evidence photos (optional)

Photo upload is off until both of these are set. Without them, the record page says upload is not set up.

- `EVIDENCE_BUCKET` — R2 bucket binding (already in `wrangler.jsonc`). Create the bucket once:

  ```bash
  wrangler r2 bucket create building-ledger-evidence
  ```

  Never turn on public access for this bucket.
- `EVIDENCE_SIGNING_KEY` — secret used to sign short-lived photo links. Use a long random value:

  ```bash
  wrangler secret put EVIDENCE_SIGNING_KEY
  ```

`bun run dev` and `bun run preview` run the app in Cloudflare's workerd runtime, with KV and R2 simulated. Bindings come from `wrangler.jsonc`. Settings and secrets come from `.dev.vars`.

### Upkeep email (optional)

Once a day the Worker checks a few of the site's help links and rule pages (`src/lib/upkeep`). Each page is checked once a week. The maintainer gets an email only when a link breaks, an official rule page changes, or the newest change on `main` is not live. It never edits a rule, a link, or a review date, and it reads no resident data. Residents never get email.

Set these in the Cloudflare dashboard, under the Worker's **Settings → Variables and Secrets**. Never put an address in the code. Without them, pages are checked and findings wait.

- `ALERT_EMAIL_TO` — the maintainer's address. It must be a verified destination address in Cloudflare Email Service. Sending to it is free.
- `ALERT_EMAIL_FROM` — the sending address, on a domain added under **Email Service → Email Sending**. Use a subdomain, such as `check@alerts.example.org`. Adding a main domain can add a DMARC record that blocks other mail sent from it.

The first email says that the check is on. In the first week, another may list rule pages that cannot be compared because they show their text with scripts.

### SEO and sitemap

- `SITE_URL` — full site origin used for canonical URLs, link previews, sitemap entries, and the sitemap line in `robots.txt` (example: `https://app.example.org`). Read at build time. If unset, links point to `https://tenants.kanav.net`.
- Page addresses have no trailing slash (`trailingSlash: "never"` in `astro.config.mjs`). Canonical tags and the sitemap use the same form, and `/rights/` redirects to `/rights`.
- The sitemap leaves out pages that send `noindex` (`src/lib/seo.ts`). It has no `lastmod` dates: no public page has a date for its last change.

Example `BUILDING_KEYS_JSON`:

```json
{
  "100 N Main St": "REPLACE_WITH_PRIVATE_KEY_100",
  "200 S Oak Ave": "REPLACE_WITH_PRIVATE_KEY_200"
}
```

Never commit real keys to git.

### Troubleshooting

- If `bun` is not found, install Bun 1.4.5+ and restart the shell.
- If `bun run test` fails on TypeScript import errors, run `bun install` again to ensure `tsx` and types are installed.
- If shared submissions are not persisting, verify `SUBMISSIONS_KV` is bound in the active environment.
- If `bun run deploy` fails, verify Wrangler auth and Cloudflare account access are configured in your shell.

---

## Contributor workflow

1. Read [`AGENTS.md`](AGENTS.md) before changing product behavior or copy.
2. Keep changes small and scoped.
3. Add tests when touching access, validation, evidence, export, or notice logic.
4. Run `bun run typecheck` and `bun run test` before opening a PR. Cloudflare runs both on each push, plus the build.
5. For UI changes, include screenshots.
6. Update `CHANGELOG.md` for user-visible behavior changes.
7. Turn on auto-merge for the pull request (see "Merging").

### Commit format

Use Conventional Commit style:

- `feat: ...`
- `fix: ...`
- `chore: ...`

---

## Documentation map

- Product intent: `docs/vision.md`
- Architecture and data flow: `docs/architecture.md`
- Audit and improvement plan (current): `docs/audit-and-plan-2026-09.md`
- Consolidated implementation status: `docs/implementation-status-2026-02.md`
- Dependency capability review: `docs/tech-stack-capability-research-2026-02.md`
- Agent skills playbook: `docs/agent-skills-playbook.md`
- Rule data pack notes: `src/data/rules/README.md`
- Pending legislation readiness (Chicago PRO / FAIR): `docs/pro-readiness-2026-10.md`
- Organizing features and what was not built: `docs/organizing-features-2026-10.md`
- Run your own copy (for unions): `docs/self-hosting.md`
- Translation review (only reviewed text is shown): `docs/translations.md`
- Testing guide, with the hand checks for every change: `docs/testing.md`
- Security and privacy checklist, for releases and high-risk changes: `docs/security-checklist.md`
- Internal competitor battlecard: `docs/competitor-battlecard-2026-03.md`
- External homepage copy angles: `docs/external-homepage-copy-angles.md`
- Core agent skill: `skills/building-ledger-agent/SKILL.md`
- Release-note skill: `skills/building-ledger-release-note/SKILL.md`

---

## License

CC0
