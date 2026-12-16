import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolvePageAccess } from "../src/lib/access/page";
import { RESIDENT_KEY_COOKIE, STEWARD_KEY_COOKIE } from "../src/lib/api/requestGuard";

const env = {
  BUILDING_KEYS_JSON: JSON.stringify({ "100 N Main St": "main-key", "200 S Oak Ave": "oak-key" }),
  STEWARD_KEY: "steward-key",
};

const cookies = (values: Record<string, string>) => ({
  get: (name: string) => (name in values ? { value: values[name] } : undefined),
});

describe("resolvePageAccess", () => {
  it("opens a building page only with that building's key", () => {
    const own = resolvePageAccess({ access: "building", buildingId: "100 N Main St", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "main-key" }) });
    const other = resolvePageAccess({ access: "building", buildingId: "200 S Oak Ave", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "main-key" }) });
    assert.deepEqual(own, { hasAccess: true, hasAccessAttempt: true, isSteward: false });
    assert.deepEqual(other, { hasAccess: false, hasAccessAttempt: true, isSteward: false });
  });

  it("stays locked with no building", () => {
    const result = resolvePageAccess({ access: "building", buildingId: "", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "main-key" }) });
    assert.equal(result.hasAccess, false);
  });

  it("counts a blank key as no attempt", () => {
    const result = resolvePageAccess({ access: "building", buildingId: "100 N Main St", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "  " }) });
    assert.deepEqual(result, { hasAccess: false, hasAccessAttempt: false, isSteward: false });
  });

  it("opens a resident page with any building key", () => {
    const result = resolvePageAccess({ access: "resident", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "oak-key" }) });
    assert.equal(result.hasAccess, true);
  });

  it("opens a steward page only with the steward key", () => {
    const resident = resolvePageAccess({ access: "steward", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "main-key" }) });
    const wrong = resolvePageAccess({ access: "steward", env, cookies: cookies({ [STEWARD_KEY_COOKIE]: "nope" }) });
    const steward = resolvePageAccess({ access: "steward", env, cookies: cookies({ [STEWARD_KEY_COOKIE]: "steward-key" }) });
    assert.deepEqual(resident, { hasAccess: false, hasAccessAttempt: false, isSteward: false });
    assert.deepEqual(wrong, { hasAccess: false, hasAccessAttempt: true, isSteward: false });
    assert.deepEqual(steward, { hasAccess: true, hasAccessAttempt: true, isSteward: true });
  });

  it("does not let the steward key open a building page by itself", () => {
    const result = resolvePageAccess({ access: "building", buildingId: "100 N Main St", env, cookies: cookies({ [STEWARD_KEY_COOKIE]: "steward-key" }) });
    assert.deepEqual(result, { hasAccess: false, hasAccessAttempt: false, isSteward: true });
  });

  it("reads keys from the address only when a URL is given, and prefers the cookie", () => {
    const url = new URL("https://example.test/buildings/x?key=main-key&stewardKey=steward-key");
    const withoutUrl = resolvePageAccess({ access: "building", buildingId: "100 N Main St", env, cookies: cookies({}) });
    const withUrl = resolvePageAccess({ access: "building", buildingId: "100 N Main St", env, cookies: cookies({}), url });
    const cookieFirst = resolvePageAccess({ access: "building", buildingId: "100 N Main St", env, cookies: cookies({ [RESIDENT_KEY_COOKIE]: "oak-key" }), url });
    assert.equal(withoutUrl.hasAccess, false);
    assert.deepEqual(withUrl, { hasAccess: true, hasAccessAttempt: true, isSteward: true });
    assert.equal(cookieFirst.hasAccess, false);
  });
});
