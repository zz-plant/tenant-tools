import { RESIDENT_KEY_COOKIE, STEWARD_KEY_COOKIE } from "../api/requestGuard";
import { isAccessKeyValid, isBuildingAccessValid, isResidentKeyRecognized, type AccessEnv } from "./index";

/**
 * Who may open a key-protected page.
 * - "building": a resident key that opens this building.
 * - "resident": a resident key that opens any building (the record page, where the record names the building).
 * - "steward": the steward key.
 */
export type PageAccess = "building" | "resident" | "steward";

type CookieReader = { get: (name: string) => { value?: string } | undefined };

export type PageAccessInput = {
  access: PageAccess;
  env: AccessEnv & { STEWARD_KEY?: string };
  cookies: CookieReader;
  /** Needed for "building". */
  buildingId?: string;
  /** Also read `?key=` and `?stewardKey=` when no cookie is set. */
  url?: URL;
};

export type PageAccessResult = {
  /** The page may show its content. */
  hasAccess: boolean;
  /** A key was sent, so a locked page says the key does not match. */
  hasAccessAttempt: boolean;
  /** The steward key on this device is valid. */
  isSteward: boolean;
};

const readKey = (cookies: CookieReader, cookieName: string, url: URL | undefined, queryName: string) =>
  cookies.get(cookieName)?.value ?? url?.searchParams.get(queryName) ?? null;

const isTried = (key: string | null) => Boolean(key && key.trim());

/** The one check every key-protected page uses. It calls the same access functions as the API guard. */
export const resolvePageAccess = ({ access, env, cookies, buildingId = "", url }: PageAccessInput): PageAccessResult => {
  const stewardKey = readKey(cookies, STEWARD_KEY_COOKIE, url, "stewardKey");
  const isSteward = isAccessKeyValid(stewardKey, env.STEWARD_KEY);

  if (access === "steward") {
    return { hasAccess: isSteward, hasAccessAttempt: isTried(stewardKey), isSteward };
  }

  const residentKey = readKey(cookies, RESIDENT_KEY_COOKIE, url, "key");
  const hasAccess =
    access === "building"
      ? Boolean(buildingId) && isBuildingAccessValid(buildingId, residentKey, env)
      : isResidentKeyRecognized(residentKey, env);
  return { hasAccess, hasAccessAttempt: isTried(residentKey), isSteward };
};
