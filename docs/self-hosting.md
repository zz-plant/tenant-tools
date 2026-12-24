# Run your own copy

This guide is for a tenant union or building group that wants to run Tenant Tools on its own Cloudflare account. Then the union holds the data and the keys.

Cost: the Cloudflare free plan is enough for a few buildings. Check current Cloudflare limits before you start.

The free plan allows 1,000 KV writes a day. Each resident action (a new record, a "me too", a dated fact) uses a few writes. That is enough for a few hundred actions a day. If your union runs many buildings, or a large 311 day, consider the Workers Paid plan. When the free limit is reached, saving fails until 00:00 UTC.

## What you need

- A Cloudflare account (free).
- A GitHub account, to copy the code.
- A computer with [Bun](https://bun.sh) 1.4.5+ and Node 22.22+.
- About one hour.

## 1. Copy the code

```bash
git clone https://github.com/zz-plant/tenant-tools.git
cd tenant-tools
bun install
npx wrangler login
```

## 2. Create storage

Records live in Cloudflare KV. Photos live in a private R2 bucket.

```bash
npx wrangler kv namespace create SUBMISSIONS_KV
npx wrangler r2 bucket create building-ledger-evidence
```

The first command prints an `id`. Put it in `wrangler.jsonc` under `kv_namespaces` → `id`.

Never turn on public access for the R2 bucket.

## 3. Edit `wrangler.jsonc`

- `name`: a name for your Worker, such as `our-union-ledger`.
- `routes`: replace `tenants.kanav.net` with your own domain, and remove the `galina.kanav.net` entry. Your domain must be on Cloudflare.
- `src/lib/canonicalHost.ts`: empty the `legacyHosts` list. It only redirects this project's old address.
- No domain? Remove `routes` and set `"workers_dev": true`. Cloudflare then gives you a `*.workers.dev` address.
- `kv_namespaces[0].id`: the id from step 2.
- `triggers` and `send_email`: a daily check of links and rule pages, with an email to you (README, "Upkeep email"). Point `MAIN_FEED_URL` in `src/lib/upkeep/mainBranch.ts` at your own repository. The free plan allows 5 cron triggers for each account. To leave the check out, remove both settings.
- `ratelimits`: each `namespace_id` must be unique in your Cloudflare account. If another Worker in your account already uses 47104 to 47160, change these numbers.

Leave these settings as they are:

- `"keep_vars": true`: a deploy keeps variables you set in the Cloudflare dashboard. Without it, each deploy deletes them.
- `"preview_urls": false`: old versions are not served at public preview addresses.
- `"invocation_logs": false`: Cloudflare does not save request URLs. A first visit URL can hold a building key or the steward key. The app logs only failed routes and error names.

## 4. Set secrets

Secrets are stored by Cloudflare and are not in the code.

```bash
npx wrangler secret put STEWARD_KEY
npx wrangler secret put EVIDENCE_SIGNING_KEY
```

- `STEWARD_KEY`: a long random value for stewards. Share it only with stewards.
- `EVIDENCE_SIGNING_KEY`: a long random value used to sign photo links. No one needs to type it.

You do not need to set building keys here. Stewards issue them on the site (step 6). If you already use `BUILDING_KEYS_JSON`, it keeps working. A key issued on the site replaces the settings key for that building.

`SITE_URL` is your full address, such as `https://ledger.example.org`. It is used for page links, link previews, and the sitemap. It is read when the site is built, not in the Cloudflare dashboard. Set it every time you build (step 5). Without it, links point to `tenants.kanav.net`.

## 5. Deploy

### From your computer

```bash
bun run test
SITE_URL=https://ledger.example.org bun run deploy
```

### From Cloudflare Workers Builds

Cloudflare builds and deploys `main` itself. You do not make or store an API token. Deploy once from your computer first, so the Worker exists.

1. In Cloudflare, open **Workers & Pages**, then your Worker. Go to **Settings → Builds → Connect**.
2. Choose GitHub, then your copy of the repository. Set the branch to `main`.
3. Build command: `bun install --frozen-lockfile && bun run typecheck && bun run test && bun run build`
4. Deploy command: `bun run release`. It deploys, opens the main pages at `SITE_URL`, and puts the last version back if one broke.
5. Under **Build variables**, add `SITE_URL` (your full address), `BUN_VERSION` = `1.4.5`, and `SKIP_DEPENDENCY_INSTALL` = `1`. The build command installs with Bun itself.
6. Builds for other branches: leave them off unless you want Cloudflare to test pull requests. If you turn them on, keep `"preview_urls": false` in `wrangler.jsonc`. A branch version uses the same KV namespace and photo bucket as your live site, so it must not have a public address.

After this, every merge to `main` deploys. If a check fails, nothing is deployed. Build logs are under the Worker's **Deployments** tab.

## 6. Add buildings and keys

1. Open `https://YOUR-ADDRESS/steward?stewardKey=YOUR-STEWARD-KEY`. The key moves into a private cookie for 15 minutes.
2. Under "Add a building", type the street address, with no unit number.
3. Copy the new key or the resident link. It is shown only once.
4. Note the check code. After 5 minutes, reload `/steward`. The building should show the same check code. If it is different, issue a new key again.
5. Share the link with residents in person or in a private group chat.

### Add several buildings at once

Under "Add several buildings", paste up to 20 street addresses, one on each line, with no unit numbers. Each new building gets its own key and resident link. A building that already has a key keeps its key. Select "Copy all keys and resident links" and save them somewhere private. They are shown only once.

New buildings from this box stay out of the public building menu unless you tick "Show these buildings in the public building menu now". Residents with a key still see their building.

### Show or hide a building in the public menu

The "Public menu" column says if a building shows in the building menu on the home page. Select "Hide from public menu" or "Show in public menu" to change it. The key does not change. Buildings from deploy settings always show.

### Compare buildings

Open `/steward/compare` to see counts for every building on one page, and the problem types open in more than one building. It has counts only. It does not say who owns or manages a building. Do not give it to management.

**Only one steward should issue keys at a time.** Agree in your group who does it. All issued keys are saved together. If two stewards issue keys within a few minutes, one change can replace the other. The check code can show you that this happened, but it can miss it: Cloudflare can take more than a minute to show a change everywhere. The one-steward rule is the real protection.

## If a key reaches management

1. Open `/steward`.
2. Select "Issue a new key" for the building.
3. After 5 minutes, reload `/steward` and compare the check code. If it is different, issue a new key again. If the codes do not match, the old key may still work.
4. Share the new key with residents. The old key stops working within about a minute.

## Keep your own copy of the data

On `/steward`, under "Export data", download a CSV (for spreadsheets) or JSON (full data) file for each building. Exports have records and dated facts. They have no names, keys, or photos.

## Emergency wipe

If a building's records are no longer safe, use "Emergency wipe" on `/steward`. It deletes every record, dated fact, "me too" count, canvass, and photo for that building. It cannot be undone. Export first if you want a copy. Then issue a new key.

## Updates

If you deploy from Workers Builds, merge the update into `main`. The checks run, then it deploys.

From your computer:

```bash
git pull
bun install
bun run test
SITE_URL=https://ledger.example.org bun run deploy
```

Read `CHANGELOG.md` before you update. Keep `AGENTS.md` rules if you change the code: no names, no public evidence, no comments.
