import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAccessQuery,
  buildBuildingDashboardUrl,
  buildLinkSuffix,
  buildSubmissionDetailsUrl,
  currentSiteSection,
  SITE_SECTIONS,
} from "../src/lib/navigation";

describe("navigation helpers", () => {
  it("does not build query strings for access keys", () => {
    const query = buildAccessQuery();
    assert.equal(query, "");
    assert.equal(buildLinkSuffix(query), "");
  });

  it("builds dashboard URLs without propagated access keys", () => {
    assert.equal(
      buildBuildingDashboardUrl({
        buildingId: "2400 W Wabansia",
        accessKey: "resident-key",
        stewardKey: "steward-key",
      }),
      "/buildings/2400%20W%20Wabansia"
    );
  });

  it("builds submission URLs without propagated access keys", () => {
    assert.equal(
      buildSubmissionDetailsUrl({
        submissionId: "submission-123",
        accessKey: "resident-key",
        stewardKey: "steward-key",
      }),
      "/submissions/submission-123"
    );
  });
});

describe("currentSiteSection", () => {
  it("marks the public page the visitor is on, with or without a trailing slash", () => {
    assert.equal(currentSiteSection("/")?.href, "/");
    assert.equal(currentSiteSection("/rights")?.href, "/rights");
    assert.equal(currentSiteSection("/kit/")?.href, "/kit");
  });

  it("marks nothing on other pages", () => {
    assert.equal(currentSiteSection("/steward"), undefined);
    assert.equal(currentSiteSection("/no-such-page"), undefined);
    assert.equal(currentSiteSection("/buildings/2400%20W%20Wabansia"), undefined);
  });

  it("lists the notice builder, the rights guide, city records, and the group kit", () => {
    assert.deepEqual(
      SITE_SECTIONS.map((section) => section.href),
      ["/", "/rights", "/city-records", "/kit"]
    );
  });
});
