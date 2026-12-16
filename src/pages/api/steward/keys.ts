import type { APIRoute } from "astro";
import { guardApiRequest } from "../../../lib/api/requestGuard";
import {
  generateBuildingKey,
  hashBuildingKey,
  keyCheckCode,
  loadKeyRegistry,
  saveKeyRegistry,
} from "../../../lib/access/registry";
import { jsonError, jsonResponse } from "../../../lib/http";
import { getSubmissionsKv, hashBuildingId } from "../../../lib/storage/submissions";
import { validateBuildingId } from "../../../lib/validation";
import { parseBuildingKeys } from "../../../lib/access";
import { foldBuildingId } from "../../../lib/buildingLines";

export const prerender = false;

type BuildingPayload = { building: string };
type IssuePayload = { buildings: string[]; listed?: boolean; onlyNew: boolean };
type ListedPayload = { building: string; listed: boolean };

/** Most buildings one request can add. Enough for a landlord's other buildings, small enough to check by eye. */
export const MAX_BUILDINGS_PER_REQUEST = 20;

const validateBuilding = (payload: { building?: unknown } | null) => {
  const result = validateBuildingId(payload?.building);
  return result.ok
    ? ({ ok: true, data: { building: result.building } } as const)
    : ({ ok: false, message: result.message } as const);
};

/** One building (`building`) or a list (`buildings`). Duplicates are removed, case and spaces ignored. */
const validateIssue = (payload: { building?: unknown; buildings?: unknown; listed?: unknown } | null) => {
  const raw = Array.isArray(payload?.buildings) ? payload.buildings : [payload?.building];
  if (raw.length === 0) {
    return { ok: false, message: "Building is required." } as const;
  }
  if (raw.length > MAX_BUILDINGS_PER_REQUEST) {
    return { ok: false, message: `Add at most ${MAX_BUILDINGS_PER_REQUEST} buildings at a time.` } as const;
  }
  const buildings: string[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    const result = validateBuildingId(value);
    if (!result.ok) {
      return { ok: false, message: result.message } as const;
    }
    const folded = foldBuildingId(result.building);
    if (!seen.has(folded)) {
      seen.add(folded);
      buildings.push(result.building);
    }
  }
  if (payload?.listed !== undefined && typeof payload.listed !== "boolean") {
    return { ok: false, message: "Listed must be true or false." } as const;
  }
  return {
    ok: true,
    data: {
      buildings,
      // A list adds new buildings only. Rotating a key is a separate step, one building at a time.
      onlyNew: Array.isArray(payload?.buildings),
      ...(typeof payload?.listed === "boolean" ? { listed: payload.listed } : {}),
    },
  } as const;
};

const validateListed = (payload: { building?: unknown; listed?: unknown } | null) => {
  const building = validateBuildingId(payload?.building);
  if (!building.ok) {
    return { ok: false, message: building.message } as const;
  }
  if (typeof payload?.listed !== "boolean") {
    return { ok: false, message: "Listed must be true or false." } as const;
  }
  return { ok: true, data: { building: building.building, listed: payload.listed } } as const;
};

/**
 * Stewards issue a new key for one building, or for several in one step. Each key is shown once
 * and only its hash is stored. Issuing a key again rotates it: the old key stops working.
 * All buildings are saved in one registry write, so a list cannot be half saved by a second request.
 * `listed: false` keeps new buildings out of the public building menu. Without `listed`, a new
 * building is listed and a rotated key keeps the building's current setting.
 */
export const POST: APIRoute = async ({ request, locals }) => {
  const kv = getSubmissionsKv(locals.env ?? {});
  if (!kv) {
    return jsonError("Ledger storage is not configured.", 500);
  }

  const guarded = await guardApiRequest<{ building?: unknown; buildings?: unknown; listed?: unknown }, IssuePayload>(
    request,
    locals,
    kv,
    {
      auth: { mode: "steward" },
      parseBody: { fallback: {} },
      validate: validateIssue,
      rateLimit: () => ({
        kv,
        keyPrefix: "rate:key-issue",
        limit: 5,
        windowMs: 60_000,
        message: "Too many key changes. Try again soon.",
      }),
      audit: { kv, action: "building.key.issue", scope: "steward", logRejected: true },
    }
  );
  if (!guarded.ok) {
    return guarded.response;
  }
  const payload = guarded.context.payload;
  if (!payload || payload.buildings.length === 0) {
    return jsonError("Building is required.", 400);
  }

  const registry = await loadKeyRegistry(kv, { fresh: true });
  // locals.env holds deploy-settings keys and issued keys (see middleware), so this covers both.
  const known = new Map(
    [...Object.keys(parseBuildingKeys(locals.env?.BUILDING_KEYS_JSON)), ...Object.keys(registry.buildings)].map((id) => [
      foldBuildingId(id),
      id,
    ])
  );
  const issuedAt = new Date().toISOString();
  const issued = [];
  const skipped: string[] = [];
  for (const building of payload.buildings) {
    const existing = known.get(foldBuildingId(building));
    if (payload.onlyNew && existing) {
      skipped.push(existing);
      continue;
    }
    const key = generateBuildingKey();
    const hash = await hashBuildingKey(key);
    const listed = payload.listed ?? registry.buildings[building]?.listed !== false;
    registry.buildings[building] = { hash, issuedAt, ...(listed ? {} : { listed: false as const }) };
    issued.push({ building, key, issuedAt, checkCode: keyCheckCode(hash), listed });
  }
  if (issued.length > 0) {
    await saveKeyRegistry(kv, registry);
  }
  for (const entry of issued) {
    await guarded.context.logAuditSuccess(await hashBuildingId(entry.building));
  }

  // The first key stays at the top level so older steward pages keep working.
  return jsonResponse({ ...(issued[0] ?? {}), issued, skipped }, issued.length > 0 ? 201 : 200, { "Cache-Control": "no-store" });
};

/** Stewards show or hide a building in the public building menu. Its key does not change. */
export const PATCH: APIRoute = async ({ request, locals }) => {
  const kv = getSubmissionsKv(locals.env ?? {});
  if (!kv) {
    return jsonError("Ledger storage is not configured.", 500);
  }

  const guarded = await guardApiRequest<{ building?: unknown; listed?: unknown }, ListedPayload>(request, locals, kv, {
    auth: { mode: "steward" },
    parseBody: { fallback: {} },
    validate: validateListed,
    rateLimit: () => ({
      kv,
      keyPrefix: "rate:key-listed",
      limit: 10,
      windowMs: 60_000,
      message: "Too many changes. Try again soon.",
    }),
    audit: { kv, action: "building.key.listed", scope: "steward", logRejected: true },
  });
  if (!guarded.ok) {
    return guarded.response;
  }
  const payload = guarded.context.payload;
  if (!payload) {
    return jsonError("Building is required.", 400);
  }

  const registry = await loadKeyRegistry(kv, { fresh: true });
  const entry = registry.buildings[payload.building];
  if (!entry) {
    return jsonError("This building has no key issued here. Issue a key first.", 404);
  }
  registry.buildings[payload.building] = {
    hash: entry.hash,
    issuedAt: entry.issuedAt,
    ...(payload.listed ? {} : { listed: false as const }),
  };
  await saveKeyRegistry(kv, registry);
  await guarded.context.logAuditSuccess(await hashBuildingId(payload.building));

  return jsonResponse({ building: payload.building, listed: payload.listed });
};

/** Stewards remove a key issued here. The building goes back to its deploy-settings key, if any. */
export const DELETE: APIRoute = async ({ request, locals }) => {
  const kv = getSubmissionsKv(locals.env ?? {});
  if (!kv) {
    return jsonError("Ledger storage is not configured.", 500);
  }

  const guarded = await guardApiRequest<{ building?: unknown }, BuildingPayload>(request, locals, kv, {
    auth: { mode: "steward" },
    parseBody: { fallback: {} },
    validate: validateBuilding,
    rateLimit: () => ({
      kv,
      keyPrefix: "rate:key-remove",
      limit: 5,
      windowMs: 60_000,
      message: "Too many key changes. Try again soon.",
    }),
    audit: { kv, action: "building.key.remove", scope: "steward", logRejected: true },
  });
  if (!guarded.ok) {
    return guarded.response;
  }
  const building = guarded.context.payload?.building;
  if (!building) {
    return jsonError("Building is required.", 400);
  }

  const registry = await loadKeyRegistry(kv, { fresh: true });
  if (!registry.buildings[building]) {
    return jsonError("This building has no key issued here.", 404);
  }
  delete registry.buildings[building];
  await saveKeyRegistry(kv, registry);
  await guarded.context.logAuditSuccess(await hashBuildingId(building));

  return jsonResponse({ building, removed: true });
};
