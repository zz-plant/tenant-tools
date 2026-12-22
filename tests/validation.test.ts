import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateSubmissionInput } from "../src/lib/submissions";

const basePayload = {
  building: "2353 W Wabansia",
  issue: "heat",
  stage: "A",
  language: "en",
  portfolio: "main",
  startDate: "2024-01-01",
  reportDate: "2024-01-02",
  reportCount: 1,
  simpleEnglish: false,
  zone: "common_area",
  issueDetails: {},
};

describe("submission validation sensitive content checks", () => {
  it("accepts a basic valid payload", () => {
    const result = validateSubmissionInput(basePayload);
    assert.equal(result.ok, true);
  });

  it("rejects unit hints in the building field", () => {
    const result = validateSubmissionInput({ ...basePayload, building: "2353 W Wabansia Apt 2" });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("Building: Remove unit numbers."));
  });

  it("rejects unit hints in evidence notes", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      issueDetails: { attachment: "Photo from Apt 2B" },
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("Details: Remove unit numbers."));
  });

  it("rejects phone numbers in details", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      issueDetails: { location: "Call me at 312-555-1212" },
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("Details: Remove phone numbers."));
  });

  it("rejects email addresses in details", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      issueDetails: { location: "Email me at test@example.com" },
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("Details: Remove email addresses."));
  });

  it("rejects non-integer report counts", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      reportCount: 1.5,
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("Report count is invalid."));
  });

  it("allows numeric ticket numbers without phone separators", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      ticketNumber: "2024012345",
    });
    assert.equal(result.ok, true);
  });

  it("rejects impossible calendar dates for required fields", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      startDate: "2026-02-31",
      reportDate: "2026-13-01",
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("Start date is invalid."));
    assert.ok(result.errors.includes("Report date is invalid."));
  });

  it("returns soft warnings for names and accusation terms", () => {
    const result = validateSubmissionInput({
      ...basePayload,
      issueDetails: { location: "Mr Smith said this is illegal." },
    });
    assert.equal(result.ok, true);
    assert.ok(result.warnings.includes("Details: Do not include people's names."));
    assert.ok(result.warnings.includes("Details: Leave out words like “illegal” or “scam”. Write only what you saw and when."));
  });

});
