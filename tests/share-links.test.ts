import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildBuildingShareText,
  buildRecordShareText,
  buildWhatsAppShareUrl,
  cleanShareLink,
  meTooShareLine,
  withLink,
} from "../src/lib/shareLinks";
import { lintVerySimpleEnglish } from "../src/lib/copyLint";

describe("cleanShareLink", () => {
  it("keeps only the origin and path", () => {
    assert.equal(
      cleanShareLink("https://tenants.kanav.net", "/submissions/abc123"),
      "https://tenants.kanav.net/submissions/abc123"
    );
  });

  it("drops a key, other query values, and the hash", () => {
    assert.equal(
      cleanShareLink("https://tenants.kanav.net/", "/submissions/abc123?key=secret&utm_source=x#share-checklist"),
      "https://tenants.kanav.net/submissions/abc123"
    );
  });

  it("ignores a path on the origin", () => {
    assert.equal(
      cleanShareLink("https://tenants.kanav.net/buildings/x?key=secret", "/buildings/2400%20W%20Wabansia"),
      "https://tenants.kanav.net/buildings/2400%20W%20Wabansia"
    );
  });
});

describe("meTooShareLine", () => {
  it("leaves out counts under 3", () => {
    assert.equal(meTooShareLine(0), null);
    assert.equal(meTooShareLine(1), null);
    assert.equal(meTooShareLine(2), null);
    assert.equal(meTooShareLine(Number.NaN), null);
  });

  it("shows counts of 3 or more", () => {
    assert.equal(meTooShareLine(3), "3 neighbors tapped “Me too”.");
    assert.equal(meTooShareLine(12.7), "12 neighbors tapped “Me too”.");
  });
});

describe("buildRecordShareText", () => {
  it("names the problem, the start date, and the count", () => {
    const text = buildRecordShareText({ issueLabel: "No heat", startDateLabel: "Dec 1, 2026", reportCount: 7 });
    assert.match(text, /^Building problem: No heat\./);
    assert.match(text, /Started: Dec 1, 2026\./);
    assert.match(text, /7 neighbors tapped/);
    assert.match(text, /No names are saved\./);
  });

  it("has no count line when the count is small", () => {
    for (const reportCount of [0, 1, 2]) {
      const text = buildRecordShareText({ issueLabel: "No heat", startDateLabel: "Dec 5, 2026", reportCount });
      assert.doesNotMatch(text, /neighbors tapped/);
      assert.doesNotMatch(text, new RegExp(`\\b${reportCount}\\b`));
    }
  });

  it("passes the plain-English check", () => {
    const text = buildRecordShareText({ issueLabel: "Water leak", startDateLabel: "Nov 20, 2026", reportCount: 4 });
    assert.equal(lintVerySimpleEnglish(text).ok, true);
  });
});

describe("buildBuildingShareText", () => {
  it("gives the number of open problems", () => {
    assert.match(buildBuildingShareText({ openCount: 5 }), /5 open problems/);
    assert.match(buildBuildingShareText({ openCount: 1 }), /1 open problem in our building/);
  });

  it("has a plain line when nothing is open", () => {
    const text = buildBuildingShareText({ openCount: 0 });
    assert.doesNotMatch(text, /\b0\b/);
    assert.equal(lintVerySimpleEnglish(text).ok, true);
  });
});

describe("buildWhatsAppShareUrl", () => {
  it("opens WhatsApp with the message and link filled in", () => {
    const message = withLink("Building problem: No heat.", "https://tenants.kanav.net/submissions/abc123");
    const url = new URL(buildWhatsAppShareUrl(message));
    assert.equal(url.origin, "https://wa.me");
    assert.equal(url.pathname, "/");
    assert.deepEqual([...url.searchParams.keys()], ["text"]);
    assert.equal(url.searchParams.get("text"), message);
  });

  it("never carries a key from the page address", () => {
    const link = cleanShareLink("https://tenants.kanav.net", "/submissions/abc123?key=secret");
    const url = buildWhatsAppShareUrl(withLink("Building problem: No heat.", link));
    assert.doesNotMatch(url, /secret/);
    assert.doesNotMatch(url, /key%3D/);
  });
});
