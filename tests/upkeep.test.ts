import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { visitPage, type Fetcher } from "../src/lib/upkeep/checkPage";
import { checkMainIsLive, MAIN_FEED_URL, newestChange } from "../src/lib/upkeep/mainBranch";
import { changedLines, pageLines } from "../src/lib/upkeep/pageText";
import { listWatchedPages, type WatchedPage } from "../src/lib/upkeep/pages";
import type { PageState } from "../src/lib/upkeep/pageState";
import { pagesDue, runUpkeep, UPKEEP_KV_KEY, type UpkeepState } from "../src/lib/upkeep/run";

const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2027-01-04T15:23:00Z");

const rulePage: WatchedPage = { url: "https://www.chicago.gov/rule.html", title: "Heat rule", watchText: true };
const link: WatchedPage = { url: "https://help.example/intake", title: "Legal help", watchText: false };

const filler = "Landlords and tenants can read the full text of this rule on the City website at any time. ".repeat(5);
const html = (rule: string, extra = "") =>
  `<html><head><title>x</title></head><body><nav>Menu ${extra}</nav><main><h1>Heat</h1><p>${rule}</p><p>${filler}</p><script>var t="${extra}"</script></main></body></html>`;

type Reply = { status?: number; body?: string; url?: string; type?: string; headers?: Record<string, string> } | Error;

/** A small web, a KV, and an inbox. `day` moves time on by one day and runs the upkeep. */
const setup = (pages: WatchedPage[], options: { email?: boolean; liveCommit?: string } = {}) => {
  const web = new Map<string, Reply>();
  const store = new Map<string, string>();
  const inbox: Array<{ to: string; from: string; subject: string; text: string }> = [];
  const visits: string[] = [];
  const logs: string[] = [];
  let now = START - DAY;
  let mailWorks = true;
  const fetcher: Fetcher = async (url) => {
    if (url !== MAIN_FEED_URL) {
      visits.push(url);
    }
    const reply = web.get(url) ?? { status: 404 };
    if (reply instanceof Error) {
      throw reply;
    }
    const response = new Response(reply.body ?? "ok", {
      status: reply.status ?? 200,
      headers: { "content-type": reply.type ?? "text/html; charset=utf-8", ...reply.headers },
    });
    Object.defineProperty(response, "url", { value: reply.url ?? url });
    return response;
  };
  const env = {
    SUBMISSIONS_KV: {
      get: async (key: string) => (store.has(key) ? JSON.parse(store.get(key) ?? "") : null),
      put: async (key: string, value: string) => void store.set(key, value),
    } as unknown as KVNamespace,
    ...(options.email === false ? {} : { ALERT_EMAIL_TO: "me@example.org", ALERT_EMAIL_FROM: "check@example.org" }),
    ALERT_EMAIL: {
      send: async (message: { to: string; from: string; subject: string; text: string }) => {
        if (!mailWorks) {
          throw Object.assign(new Error("no me@example.org"), { code: "E_SENDER_DOMAIN_NOT_AVAILABLE" });
        }
        inbox.push(message);
      },
    },
  };
  return {
    web,
    store,
    inbox,
    visits,
    logs,
    setMail: (works: boolean) => (mailWorks = works),
    state: () => JSON.parse(store.get(UPKEEP_KV_KEY) ?? "{}") as UpkeepState,
    /** Runs `count` days and returns the emails sent, without the first "it is on" email. */
    days: async (count: number) => {
      const from = inbox.length;
      for (let index = 0; index < count; index += 1) {
        now += DAY;
        await runUpkeep(env, { liveCommit: options.liveCommit ?? "", now, fetcher, pages, log: (line) => logs.push(line) });
      }
      return inbox.slice(from).filter((mail) => !mail.subject.includes("check is on"));
    },
  };
};

describe("upkeep: which pages", () => {
  it("covers every help link and rule source once", () => {
    const pages = listWatchedPages();
    const urls = pages.map((page) => page.url);
    assert.equal(new Set(urls).size, urls.length);
    for (const file of ["heat", "rlto_provisions", "rlto_summary", "security_deposit_interest_rates", "help_resources"]) {
      const text = readFileSync(`src/data/rules/chicago/${file}.json`, "utf8");
      for (const [url] of text.matchAll(/https:\/\/[^"]+/g)) {
        assert.ok(urls.includes(url), url);
      }
    }
    // Text is compared on official pages only, never on news pages.
    assert.ok(pages.some((page) => page.watchText));
    pages.filter((page) => /wbez|blockclub|chicagorealtor/.test(page.url)).forEach((page) => assert.equal(page.watchText, false));
    pages.forEach((page) => assert.ok(!page.watchText || /chicago\.gov|amlegal|ilga\.gov|cookcountysheriffil|usgovcloudapi/.test(page.url)));
  });

  it("visits every page once a week, a few a day", async () => {
    const pages = listWatchedPages();
    const site = setup(pages);
    pages.forEach((page) => site.web.set(page.url, { body: html("68 degrees") }));
    for (let day = 0; day < 7; day += 1) {
      const before = site.visits.length;
      await site.days(1);
      assert.ok(site.visits.length - before <= 8);
    }
    assert.equal(new Set(site.visits).size, pages.length);
    assert.equal(site.visits.length, pages.length);
    await site.days(7);
    assert.equal(site.visits.length, pages.length * 2);
  });

  it("puts pages to confirm first", () => {
    const waiting: PageState = { visited: "2027-01-03", pending: { key: "broken", tries: 1 } };
    assert.deepEqual(pagesDue([rulePage, link], { [link.url]: waiting, [rulePage.url]: { visited: "2027-01-03" } }, START), [link]);
  });
});

describe("upkeep: email only when something breaks or changes", () => {
  it("sends one email when it starts, then nothing while all is well", async () => {
    const site = setup([rulePage, link]);
    site.web.set(rulePage.url, { body: html("68 degrees") });
    site.web.set(link.url, {});
    assert.deepEqual(await site.days(30), []);
    assert.equal(site.inbox.length, 1);
    assert.equal(site.inbox[0].to, "me@example.org");
  });

  it("reports a broken link once, on the second day it fails", async () => {
    const site = setup([link]);
    site.web.set(link.url, {});
    await site.days(7);
    site.web.set(link.url, { status: 404 });
    assert.deepEqual(await site.days(1), []);
    const [mail, ...rest] = await site.days(1);
    assert.equal(rest.length, 0);
    assert.match(mail.subject, /1 thing to check/);
    assert.match(mail.text, /Legal help[\s\S]*broken[\s\S]*help\.example\/intake/);
    assert.deepEqual(await site.days(21), []);
    // It works again, then breaks again: that is news.
    site.web.set(link.url, {});
    assert.deepEqual(await site.days(7), []);
    site.web.set(link.url, new Error("DNS"));
    assert.equal((await site.days(8)).length, 1);
  });

  it("says nothing about a link that fails for one day", async () => {
    const site = setup([link]);
    site.web.set(link.url, { status: 502 });
    await site.days(1);
    site.web.set(link.url, {});
    assert.deepEqual(await site.days(10), []);
  });

  it("reports a link that now opens the home page, or another address", async () => {
    const site = setup([link, rulePage]);
    site.web.set(link.url, { url: "https://help.example/" });
    site.web.set(rulePage.url, { body: html("68 degrees") });
    const mails = await site.days(2);
    assert.match(mails[0].text, /home page/);
    site.web.set(rulePage.url, { body: html("68 degrees"), url: "https://www.chicago.gov/new.html?visit=1" });
    assert.match((await site.days(8)).map((mail) => mail.text).join(), /different address[\s\S]*chicago\.gov\/new\.html\n/);
    assert.deepEqual(await site.days(14), []);
  });

  it("reports changed rule text with the lines that changed", async () => {
    const site = setup([rulePage]);
    site.web.set(rulePage.url, { body: html("The minimum is 68 degrees.") });
    await site.days(7);
    site.web.set(rulePage.url, { body: html("The minimum is 70 degrees.") });
    const mails = await site.days(8);
    assert.equal(mails.length, 1);
    assert.match(mails[0].text, /Before: The minimum is 68 degrees\.[\s\S]*Now: The minimum is 70 degrees\./);
    assert.deepEqual(await site.days(14), []);
  });

  it("ignores menus and scripts that change", async () => {
    const site = setup([rulePage]);
    site.web.set(rulePage.url, { body: html("68 degrees", "a") });
    await site.days(7);
    site.web.set(rulePage.url, { body: html("68 degrees", "b") });
    assert.deepEqual(await site.days(14), []);
  });

  it("notices a replaced PDF", async () => {
    const site = setup([rulePage]);
    site.web.set(rulePage.url, { body: "%PDF one", type: "application/pdf" });
    await site.days(7);
    site.web.set(rulePage.url, { body: "%PDF two", type: "application/pdf" });
    assert.match((await site.days(8))[0].text, /new file/);
  });

  it("says once when a page cannot be compared or opened", async () => {
    const shell = setup([rulePage]);
    shell.web.set(rulePage.url, { body: "<body><div id=app>Loading</div></body>" });
    assert.match((await shell.days(1))[0].text, /cannot be spotted/);
    assert.deepEqual(await shell.days(21), []);

    const refused = setup([rulePage]);
    refused.web.set(rulePage.url, { status: 403 });
    assert.deepEqual(await refused.days(14), []);
    const mails = await refused.days(28);
    assert.equal(mails.length, 1);
    assert.match(mails[0].text, /refused the check/);
    assert.doesNotMatch(mails[0].text, /broken/);
  });

  it("stops comparing a page that is different on every visit, and says so once", async () => {
    const site = setup([rulePage]);
    const mails = [];
    for (let day = 0; day < 30; day += 1) {
      site.web.set(rulePage.url, { body: html(`Visit ${day}`) });
      mails.push(...(await site.days(1)));
    }
    assert.equal(mails.length, 1);
    assert.match(mails[0].text, /different on every visit/);
  });
});

describe("upkeep: email that cannot be sent", () => {
  it("keeps findings until an email is accepted, and logs no address", async () => {
    const site = setup([link]);
    site.setMail(false);
    site.web.set(link.url, { status: 404 });
    assert.deepEqual(await site.days(5), []);
    assert.equal(site.state().outbox.length, 1);
    assert.ok(site.logs.some((line) => line.includes("E_SENDER_DOMAIN_NOT_AVAILABLE")));
    assert.ok(site.logs.every((line) => !line.includes("@")));
    site.setMail(true);
    assert.equal((await site.days(1)).length, 1);
    assert.equal(site.state().outbox.length, 0);
  });

  it("checks but sends nothing when the addresses are not set", async () => {
    const site = setup([link], { email: false });
    site.web.set(link.url, { status: 404 });
    await site.days(3);
    assert.equal(site.inbox.length, 0);
    assert.equal(site.state().outbox.length, 1);
  });
});

describe("upkeep: is the newest change live", () => {
  const live = "a".repeat(40);
  const newer = "b".repeat(40);
  const feed = (commit: string, updated: string) =>
    `<feed><updated>2020-01-01T00:00:00Z</updated><entry><id>tag:github.com,2008:Grit::Commit/${commit}</id><title>\n  fix: heat page (#210)\n</title><updated>${updated}</updated></entry><entry><id>tag:github.com,2008:Grit::Commit/${live}</id></entry></feed>`;

  it("reads GitHub's feed", () => {
    assert.deepEqual(newestChange(feed(newer, "2027-01-03T10:00:00Z")), {
      commit: newer,
      title: "fix: heat page (#210)",
      at: Date.parse("2027-01-03T10:00:00Z"),
    });
    assert.equal(newestChange("<html>rate limited</html>"), null);
  });

  it("emails once about a change that did not go live", async () => {
    const site = setup([], { liveCommit: live });
    site.web.set(MAIN_FEED_URL, { body: feed(newer, "2027-01-03T10:00:00Z") });
    const mails = await site.days(5);
    assert.equal(mails.length, 1);
    assert.match(mails[0].text, new RegExp(`not live: fix: heat page[\\s\\S]*commit/${newer}`));
  });

  it("stays quiet when main is live, is minutes old, or cannot be read", async () => {
    const options = { fetcher: (body: string, status = 200) => async () => new Response(body, { status }) };
    const cases: Array<[string, Fetcher]> = [
      [live, options.fetcher(feed(live, "2027-01-03T10:00:00Z"))],
      [live, options.fetcher(feed(newer, new Date(START - 60_000).toISOString()))],
      [live, options.fetcher("", 429)],
      [live, async () => Promise.reject(new Error("offline"))],
      ["", options.fetcher(feed(newer, "2027-01-03T10:00:00Z"))],
    ];
    for (const [commit, fetcher] of cases) {
      assert.equal((await checkMainIsLive(commit, undefined, fetcher, START)).finding, undefined);
    }
  });
});

describe("upkeep: limits it keeps", () => {
  it("touches one KV key only, with no resident data", async () => {
    const site = setup([rulePage]);
    site.web.set(rulePage.url, { body: html("68 degrees") });
    await site.days(8);
    assert.deepEqual([...site.store.keys()], [UPKEEP_KV_KEY]);
    const source = ["run", "checkPage", "email", "mainBranch", "pageState", "pageText", "pages"]
      .map((name) => readFileSync(`src/lib/upkeep/${name}.ts`, "utf8"))
      .join("\n");
    assert.doesNotMatch(source, /submission:|bidx:|BUILDING_KEYS|STEWARD|EVIDENCE|storage\//);
  });

  it("keeps email addresses out of the code and settings file", () => {
    const config = readFileSync("wrangler.jsonc", "utf8");
    assert.doesNotMatch(config, /[\w.]+@[\w-]+\.\w+|destination_address/);
    const parsed = JSON.parse(config.replace(/^\s*\/\/.*$/gm, "")) as { triggers: { crons: string[] }; main: string };
    assert.equal(parsed.triggers.crons.length, 1);
    assert.equal(parsed.main, "./src/worker.ts");
  });

  it("reads page text and compares lines", () => {
    assert.deepEqual(pageLines("<body><header>x</header><p>A &amp; B&nbsp;c</p><ul><li>One</li><li>Two</li></ul><!-- z --></body>"), ["A & B c", "One", "Two"]);
    assert.deepEqual(changedLines(["a", "b"], ["a", "c"]), { added: ["c"], removed: ["b"] });
  });

  it("does not download pages it only checks as links", async () => {
    const visit = await visitPage(link, async (url) => {
      const response = new Response(new ReadableStream({ pull: () => assert.fail("read the body") }, { highWaterMark: 0 }));
      Object.defineProperty(response, "url", { value: url });
      return response;
    });
    assert.equal(visit.kind, "ok");
  });
});
