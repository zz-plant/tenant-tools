import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DRILL_LINE, pageChecks, release, type ReleaseDeps } from "../scripts/release";
import { withSecurityHeaders } from "../src/lib/securityHeaders";

const goodHtml = (version: string) =>
  `<!doctype html><html><head><link rel="stylesheet" href="/_astro/${version}.css"></head>` +
  `<body><main><h1>Page</h1><astro-island component-url="/_astro/${version}.js"></astro-island></main></body></html>`;

type Answer = { status: number; body?: string; type?: string };

/** A site and a wrangler that knows which version is live. `broken` changes what a version answers. */
const setup = (options: {
  broken?: Record<string, Record<string, Answer | Error>>;
  deploy?: (state: { live: string }) => number;
  rollback?: (state: { live: string }, to: string) => number;
  status?: () => { code: number; stdout: string } | undefined;
  drill?: boolean;
}) => {
  const state = { live: "old" };
  const calls: string[] = [];
  const lines: string[] = [];
  const deps: ReleaseDeps = {
    siteUrl: "https://site.example",
    drill: options.drill,
    sleep: async () => {},
    log: (line) => lines.push(line),
    wrangler: (args) => {
      if (args[0] === "deployments") {
        return (
          options.status?.() ?? {
            code: 0,
            stdout: `a notice line\n${JSON.stringify({ versions: [{ version_id: state.live, percentage: 100 }] })}`,
          }
        );
      }
      calls.push(args.slice(0, 2).join(" "));
      if (args[0] === "deploy") {
        if (options.deploy) {
          return { code: options.deploy(state), stdout: "" };
        }
        state.live = "new";
        return { code: 0, stdout: "" };
      }
      if (options.rollback) {
        return { code: options.rollback(state, args[1]), stdout: "" };
      }
      state.live = args[1];
      return { code: 0, stdout: "" };
    },
    fetch: async (url) => {
      const { pathname } = new URL(url);
      const answer = options.broken?.[state.live]?.[pathname];
      if (answer instanceof Error) {
        throw answer;
      }
      const type = answer?.type ?? (pathname === "/robots.txt" ? "text/plain" : "text/html; charset=utf-8");
      const body = answer?.body ?? (pathname === "/robots.txt" ? "Sitemap: x" : goodHtml(state.live));
      return new Response(body, { status: answer?.status ?? 200, headers: { "content-type": type, "x-release": state.live } });
    },
  };
  return { state, calls, lines, run: () => release(deps) };
};

describe("release check", () => {
  it("keeps a release whose pages work", async () => {
    const site = setup({});
    assert.equal(await site.run(), 0);
    assert.deepEqual(site.calls, ["deploy"]);
    assert.equal(site.state.live, "new");
  });

  for (const [name, answer, path] of [
    ["a page answers 500", { status: 500 }, "/rights"],
    ["a page is an error page with status 200", { status: 200, body: "<html><h1>Error</h1></html>" }, "/"],
    ["the notice builder is missing from the home page", { status: 200, body: "<main><h1>x</h1></main></html>" }, "/"],
    ["a stylesheet is missing", { status: 404 }, "/_astro/new.css"],
    ["a script is missing", { status: 404 }, "/_astro/new.js"],
    ["a locked building page redirects somewhere", { status: 302 }, "/buildings/release-check"],
    ["the site does not answer", new Error("connection refused"), "/kit"],
  ] as Array<[string, Answer | Error, string]>) {
    it(`puts the last version back when ${name}`, async () => {
      const site = setup({ broken: { new: { [path]: answer } } });
      assert.equal(await site.run(), 1);
      assert.deepEqual(site.calls, ["deploy", "rollback old"]);
      assert.equal(site.state.live, "old");
      assert.match(site.lines.at(-1) ?? "", /old is live again and its pages work/);
    });
  }

  it("ignores one slow or failed answer", async () => {
    const site = setup({ broken: { new: {} } });
    let failures = 0;
    const run = release({
      siteUrl: "https://site.example",
      sleep: async () => {},
      log: () => {},
      wrangler: (args) => {
        if (args[0] === "deployments") {
          return { code: 0, stdout: JSON.stringify({ versions: [{ version_id: site.state.live, percentage: 100 }] }) };
        }
        assert.equal(args[0], "deploy");
        site.state.live = "new";
        return { code: 0, stdout: "" };
      },
      fetch: async (url) => {
        const { pathname } = new URL(url);
        if (site.state.live === "new" && pathname === "/rights" && failures++ < 2) {
          return new Response("", { status: 503 });
        }
        return new Response(pathname === "/robots.txt" ? "Sitemap: x" : goodHtml("v"), {
          headers: { "content-type": pathname === "/robots.txt" ? "text/plain" : "text/html", "x-release": site.state.live },
        });
      },
    });
    assert.equal(await run, 0);
    assert.equal(failures, 2 + 1);
  });

  it("does not restore over a page that was already failing", async () => {
    // For example a release that fixes the site, or a page this machine is not allowed to open.
    const down = { status: 500 };
    const site = setup({ broken: { old: { "/kit": down }, new: { "/kit": down } } });
    assert.equal(await site.run(), 0);
    assert.deepEqual(site.calls, ["deploy"]);
  });

  it("says so when no page could be checked, and leaves the release live", async () => {
    const blocked = Object.fromEntries(pageChecks.map(({ path }) => [path, { status: 403 }]));
    const site = setup({ broken: { old: blocked, new: blocked } });
    assert.equal(await site.run(), 1);
    assert.deepEqual(site.calls, ["deploy"]);
    assert.match(site.lines.at(-1) ?? "", /no page could be checked/);
  });

  it("deploys nothing when it cannot read the live version", async () => {
    const site = setup({ status: () => ({ code: 1, stdout: "" }) });
    assert.equal(await site.run(), 1);
    assert.deepEqual(site.calls, []);
  });

  it("restores nothing when the deploy itself fails", async () => {
    const site = setup({ deploy: () => 1 });
    assert.equal(await site.run(), 1);
    assert.deepEqual(site.calls, ["deploy"]);
    assert.match(site.lines.at(-1) ?? "", /last version is still live/);
  });

  it("still checks the pages when wrangler fails after the new version went live", async () => {
    const site = setup({
      broken: { new: { "/": { status: 500 } } },
      deploy: (state) => {
        state.live = "new";
        return 1;
      },
    });
    assert.equal(await site.run(), 1);
    assert.deepEqual(site.calls, ["deploy", "rollback old"]);
  });

  it("says plainly when the restore fails", async () => {
    const site = setup({ broken: { new: { "/": { status: 500 } } }, rollback: () => 1 });
    assert.equal(await site.run(), 1);
    assert.match(site.lines.at(-1) ?? "", /still broken/);
  });

  it("puts a good release back for a drill", async () => {
    const site = setup({ drill: true });
    assert.equal(await site.run(), 1);
    assert.equal(site.state.live, "old");
    assert.ok(DRILL_LINE.test("docs: x\n\nrelease-drill: yes\n"));
    assert.ok(!DRILL_LINE.test("docs: explain the release-drill: yes line"));
  });
});

describe("release header", () => {
  it("names the running version on pages, and the setting exists", () => {
    assert.equal(withSecurityHeaders(new Response("ok"), { "X-Release": "v1" }).headers.get("x-release"), "v1");
    const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "")) as {
      version_metadata?: { binding: string };
    };
    assert.equal(config.version_metadata?.binding, "CF_VERSION_METADATA");
    assert.ok(readFileSync("src/middleware.ts", "utf8").includes("CF_VERSION_METADATA"));
  });
});
