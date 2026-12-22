/// <reference path="../.astro/types.d.ts" />

type KVNamespace = {
  get: <T = unknown>(key: string, options?: { type?: "json"; cacheTtl?: number }) => Promise<T | null>;
  put: (key: string, value: string, options?: { expirationTtl?: number; metadata?: unknown }) => Promise<void>;
  delete: (key: string) => Promise<void>;
  list: (options: { prefix: string; cursor?: string; limit?: number }) => Promise<{
    keys: Array<{ name: string; metadata?: unknown }>;
    list_complete: boolean;
    cursor?: string;
  }>;
};

/** Minimal R2 surface used for private evidence files. */
type R2ObjectBody = {
  body: ReadableStream;
  size: number;
  httpMetadata?: { contentType?: string };
  arrayBuffer: () => Promise<ArrayBuffer>;
};

type R2Bucket = {
  put: (
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ) => Promise<unknown>;
  get: (key: string) => Promise<R2ObjectBody | null>;
  delete: (key: string) => Promise<void>;
};

/** Cloudflare bindings and settings this app reads. */
type BuildingLedgerEnv = {
  /** Set by Cloudflare: the id of the running version. */
  CF_VERSION_METADATA?: { id: string };
  SUBMISSIONS_KV?: KVNamespace;
  BUILDING_ACCESS_KEY?: string;
  BUILDING_KEYS_JSON?: string;
  STEWARD_KEY?: string;
  /** Building ids for the building menu when no building has a key, separated by commas or new lines. The first is picked first. */
  DEFAULT_BUILDINGS?: string;
  EVIDENCE_BUCKET?: R2Bucket;
  EVIDENCE_SIGNING_KEY?: string;
  /** Sends the maintainer's upkeep email (src/lib/upkeep). Nothing is ever sent to residents. */
  ALERT_EMAIL?: { send: (message: { to: string; from: string; subject: string; text: string }) => Promise<unknown> };
  /** The maintainer's address and the sending address. Set in Cloudflare, never in the code. */
  ALERT_EMAIL_TO?: string;
  ALERT_EMAIL_FROM?: string;
};

interface ImportMetaEnv {
  /** The commit this build came from. Empty for a build outside Cloudflare. */
  readonly RELEASE_COMMIT?: string;
}

/** Only the middleware imports this. It copies the env onto `locals.env` for each request. */
declare module "cloudflare:workers" {
  export const env: BuildingLedgerEnv;
}

declare namespace App {
  interface Locals {
    /**
     * Set by middleware for each request: the Worker env, with steward-issued building keys applied
     * to BUILDING_KEYS_JSON. Pages and API routes read bindings from here, not from `cloudflare:workers`.
     */
    env?: BuildingLedgerEnv;
    /** Set by middleware: buildings a steward keeps out of the public building menu. */
    unlistedBuildings?: string[];
  }
}

declare module "*.json" {
  const value: unknown;
  export default value;
}
