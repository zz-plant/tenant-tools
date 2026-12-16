import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  afterRequestEventTypes,
  formatRecordEventLabel,
  parseRecordEvent,
  recordEventDefinitions,
  recordEventTypes,
  sortRecordEvents,
  summarizeFollowUpFacts,
  takesDeliveryMethod,
  validateRecordEventInput,
  type RecordEvent,
} from "../src/lib/recordEvents";
import { getSubmissionTimelineEntries } from "../src/lib/submissionTimeline";
import { lintVerySimpleEnglish } from "../src/lib/copyLint";

const today = "2026-10-07";

describe("validateRecordEventInput", () => {
  it("accepts a known type with a past date", () => {
    const result = validateRecordEventInput({ type: "entry_offered", date: "2026-10-01" }, today);
    assert.deepEqual(result, { ok: true, data: { type: "entry_offered", date: "2026-10-01" } });
  });

  it("rejects unknown types and bad dates", () => {
    assert.equal(validateRecordEventInput({ type: "comment", date: "2026-10-01" }, today).ok, false);
    assert.equal(validateRecordEventInput({ type: "entry_offered", date: "10/01/2026" }, today).ok, false);
    assert.equal(validateRecordEventInput({ type: "entry_offered", date: "1999-12-31" }, today).ok, false);
    assert.equal(validateRecordEventInput(null, today).ok, false);
  });

  it("allows future dates only for deadlines and promised dates", () => {
    assert.equal(validateRecordEventInput({ type: "reply_due", date: "2026-10-21" }, today).ok, true);
    assert.equal(validateRecordEventInput({ type: "repair_date_promised", date: "2026-11-01" }, today).ok, true);
    assert.equal(validateRecordEventInput({ type: "management_replied", date: "2026-10-21" }, today).ok, false);
    // One day ahead is allowed for residents whose local date is ahead of the server.
    assert.equal(validateRecordEventInput({ type: "management_replied", date: "2026-10-08" }, today).ok, true);
    assert.equal(validateRecordEventInput({ type: "reply_due", date: "2028-01-01" }, today).ok, false);
  });

  it("keeps a short reference only for types that take one, and rejects phone numbers", () => {
    const portal = validateRecordEventInput({ type: "portal_marked_complete", date: "2026-10-01", ref: " WO-12345 " }, today);
    assert.deepEqual(portal, { ok: true, data: { type: "portal_marked_complete", date: "2026-10-01", ref: "WO-12345" } });

    const ignored = validateRecordEventInput({ type: "entry_offered", date: "2026-10-01", ref: "something" }, today);
    assert.deepEqual(ignored, { ok: true, data: { type: "entry_offered", date: "2026-10-01" } });

    const tenDigit = validateRecordEventInput({ type: "inspection_done", date: "2026-10-01", ref: "2610012345" }, today);
    assert.equal(tenDigit.ok, true);

    const phone = validateRecordEventInput({ type: "inspection_done", date: "2026-10-01", ref: "773-555-0100" }, today);
    assert.equal(phone.ok, false);

    const long = validateRecordEventInput({ type: "portal_marked_complete", date: "2026-10-01", ref: "x".repeat(80) }, today);
    assert.ok(long.ok && long.data.ref?.length === 40);
  });
});

describe("record event helpers", () => {
  it("reads stored facts defensively", () => {
    assert.deepEqual(parseRecordEvent("abc", { type: "entry_offered", date: "2026-10-01" }), {
      id: "abc",
      type: "entry_offered",
      date: "2026-10-01",
    });
    assert.equal(parseRecordEvent("abc", { type: "nope", date: "2026-10-01" }), null);
    assert.equal(parseRecordEvent("abc", { type: "entry_offered", date: "bad" }), null);
    assert.equal(parseRecordEvent("abc", "text"), null);
  });

  it("formats labels with the reference number", () => {
    assert.equal(
      formatRecordEventLabel({ type: "portal_marked_complete", ref: "12345" }),
      "Portal request marked complete, but not fixed (work order 12345)"
    );
    assert.equal(formatRecordEventLabel({ type: "entry_offered" }), "Resident offered entry for repair or treatment");
  });

  it("records how a notice was sent or came, and rejects email addresses there", () => {
    assert.equal(formatRecordEventLabel({ type: "follow_up_sent", ref: "certified mail" }), "Follow-up notice sent (by certified mail)");
    assert.equal(
      formatRecordEventLabel({ type: "entry_notice_received", ref: "note on the door" }),
      "Notice of entry from management received (by note on the door)"
    );
    assert.deepEqual(validateRecordEventInput({ type: "management_notice", date: "2026-10-01", ref: " email " }, today), {
      ok: true,
      data: { type: "management_notice", date: "2026-10-01", ref: "email" },
    });
    assert.equal(validateRecordEventInput({ type: "final_notice_sent", date: "2026-10-01", ref: "a@b.com" }, today).ok, false);
    assert.deepEqual(
      recordEventTypes.filter(takesDeliveryMethod),
      ["follow_up_sent", "final_notice_sent", "asked_again", "management_notice", "entry_notice_received"]
    );
  });

  it("uses literal, calm labels", () => {
    for (const type of recordEventTypes) {
      const { label, dateLabel, refLabel } = recordEventDefinitions[type];
      for (const text of [label, dateLabel, refLabel ?? ""]) {
        assert.deepEqual(lintVerySimpleEnglish(text).warnings, [], text);
        assert.ok(!/retaliat|illegal|fraud/i.test(text), `${type} label accuses: ${text}`);
      }
    }
  });

  it("groups changes after a request separately", () => {
    assert.deepEqual(afterRequestEventTypes, [
      "rent_increase_notice",
      "nonrenewal_notice",
      "service_reduced",
      "fee_charged",
      "eviction_notice",
    ]);
  });

  it("summarizes follow-up facts without changes after a request", () => {
    const events: RecordEvent[] = [
      { id: "1", type: "portal_marked_complete", date: "2026-09-10" },
      { id: "2", type: "portal_marked_complete", date: "2026-09-20" },
      { id: "3", type: "entry_offered", date: "2026-09-12" },
      { id: "4", type: "rent_increase_notice", date: "2026-10-01" },
    ];
    assert.equal(summarizeFollowUpFacts(events), "Marked complete, not fixed: 2; Entry offered: 1");
    assert.equal(summarizeFollowUpFacts([]), "");
    assert.equal(
      summarizeFollowUpFacts([
        { id: "5", type: "meeting_held", date: "2026-12-08" },
        { id: "6", type: "credit_given", date: "2026-12-10" },
        { id: "7", type: "fee_charged", date: "2026-12-05" },
      ]),
      "Meetings with management: 1; Credits or refunds: 1"
    );
  });

  it("sorts by date", () => {
    const sorted = sortRecordEvents([
      { id: "b", type: "entry_offered", date: "2026-10-02" },
      { id: "a", type: "entry_offered", date: "2026-10-01" },
    ]);
    assert.deepEqual(sorted.map((event) => event.id), ["a", "b"]);
  });
});

describe("timeline with dated facts", () => {
  it("adds each fact as a dated entry", () => {
    const entries = getSubmissionTimelineEntries({
      stage: "A",
      issue: "leak",
      startDate: "2026-09-28",
      reportDate: "2026-10-01",
      events: [
        { id: "1", type: "reply_due", date: "2026-10-10" },
        { id: "2", type: "portal_marked_complete", date: "2026-10-05", ref: "WO-9" },
      ],
    });
    assert.deepEqual(
      entries.map((entry) => `${entry.date} ${entry.label}`),
      [
        "2026-09-28 Issue started",
        "2026-10-01 Notice sent",
        "2026-10-05 Portal request marked complete, but not fixed (work order WO-9)",
        "2026-10-10 Reply requested by",
        "2026-10-15 14 days after first written notice (RLTO 5-12-110)",
      ]
    );
  });
});
