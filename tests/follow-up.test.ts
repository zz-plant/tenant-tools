import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildFollowUpItems,
  buildMeetingReport,
  buildRecordLine,
  buildWardOfficeLetterUrl,
  countAsks,
  countedNotices,
  daysOpen,
  followUpActionHref,
  formatAskCount,
  nextNoticeStage,
  nextStepButtonLabel,
  nextStepForRecord,
  summarizeWins,
} from "../src/lib/followUp";
import type { RecordEvent } from "../src/lib/recordEvents";
import type { SubmissionRecord } from "../src/lib/submissions";
import { lintVerySimpleEnglish } from "../src/lib/copyLint";

const today = "2026-10-20";

const record = (overrides: Partial<SubmissionRecord>): SubmissionRecord => ({
  id: "r1",
  building: "2400 W Wabansia",
  issue: "leak",
  issueLabel: "Water leak / ceiling leak / water damage",
  stage: "A",
  language: "en",
  portfolio: "other",
  startDate: "2026-10-18",
  reportDate: "2026-10-18",
  reportCount: 1,
  simpleEnglish: true,
  zone: "",
  issueDetails: {},
  createdAt: "2026-10-18T00:00:00.000Z",
  status: "open",
  ...overrides,
});

const event = (id: string, type: RecordEvent["type"], date: string, ref?: string): RecordEvent => ({ id, type, date, ...(ref ? { ref } : {}) });

describe("buildFollowUpItems", () => {
  it("flags a reply that is overdue, and clears it when a reply is logged", () => {
    const records = [record({ id: "a" })];
    const due = new Map([["a", [event("1", "reply_due", "2026-10-19")]]]);
    const items = buildFollowUpItems(records, due, today);
    assert.deepEqual(items.map((item) => item.kind), ["reply_overdue"]);
    assert.equal(items[0].message, "A reply was due Oct 19, 2026, and none is logged yet.");

    const replied = new Map([["a", [event("1", "reply_due", "2026-10-19"), event("2", "management_replied", "2026-10-19")]]]);
    assert.deepEqual(buildFollowUpItems(records, replied, today), []);
  });

  it("counts only a reply after the earlier due date for a new reply date", () => {
    const records = [record({ id: "a", startDate: "2026-09-01", reportDate: "2026-09-01" })];
    const oldReplyOnly = new Map([
      [
        "a",
        [
          event("1", "reply_due", "2026-09-15"),
          event("2", "management_replied", "2026-09-10"),
          event("3", "reply_due", "2026-10-19"),
        ],
      ],
    ]);
    const replyItems = (events: Map<string, RecordEvent[]>) =>
      buildFollowUpItems(records, events, today)
        .filter((item) => item.kind === "reply_overdue")
        .map((item) => item.date);
    assert.deepEqual(replyItems(oldReplyOnly), ["2026-10-19"]);

    const newReply = new Map([
      ["a", [...(oldReplyOnly.get("a") ?? []), event("4", "management_replied", "2026-10-02")]],
    ]);
    assert.deepEqual(replyItems(newReply), []);
  });

  it("flags a missed promised repair date unless a fix is logged", () => {
    const records = [record({ id: "a" })];
    const promised = new Map([["a", [event("1", "repair_date_promised", "2026-10-19")]]]);
    assert.equal(buildFollowUpItems(records, promised, today)[0].kind, "promise_missed");
    const fixed = new Map([["a", [event("1", "repair_date_promised", "2026-10-19"), event("2", "repair_completed", "2026-10-20")]]]);
    assert.deepEqual(buildFollowUpItems(records, fixed, today), []);
  });

  it("notes when the RLTO repair period has passed", () => {
    const items = buildFollowUpItems([record({ id: "a", reportDate: "2026-10-01", startDate: "2026-10-19" })], new Map(), today);
    const passed = items.find((item) => item.kind === "rlto_period_passed");
    assert.ok(passed);
    assert.equal(passed.date, "2026-10-15");
  });

  it("says when an issue qualifies for a 311 inspection with no 311 request logged", () => {
    const old = record({ id: "a", startDate: "2026-10-10", reportDate: "2026-10-19" });
    assert.ok(buildFollowUpItems([old], new Map(), today).some((item) => item.kind === "qualifies_311"));
    const withTicket = record({ id: "a", startDate: "2026-10-10", reportDate: "2026-10-19", ticketNumber: "SR26-1" });
    assert.ok(!buildFollowUpItems([withTicket], new Map(), today).some((item) => item.kind === "qualifies_311"));
    const filed = new Map([["a", [event("1", "request_311_filed", "2026-10-15", "SR26-2")]]]);
    assert.ok(!buildFollowUpItems([old], filed, today).some((item) => item.kind === "qualifies_311"));
    const entry = record({ id: "b", issue: "no-timeline", startDate: "2026-10-01", reportDate: "2026-10-19" });
    assert.ok(!buildFollowUpItems([entry], new Map(), today).some((item) => item.kind === "qualifies_311"));
  });

  it("skips resolved and merged records and uses calm wording", () => {
    const records = [
      record({ id: "a", status: "resolved", startDate: "2026-09-01" }),
      record({ id: "b", mergedInto: "a", startDate: "2026-09-01" }),
    ];
    assert.deepEqual(buildFollowUpItems(records, new Map(), today), []);
    const items = buildFollowUpItems([record({ id: "c", startDate: "2026-09-01", reportDate: "2026-09-01" })], new Map(), today);
    for (const item of items) {
      assert.deepEqual(lintVerySimpleEnglish(item.message).warnings, [], item.message);
      assert.ok(!/escalat|force|punish/i.test(item.message));
    }
  });
});

describe("summarizeWins", () => {
  it("counts each fixed record once, by its latest win", () => {
    const records = [record({ id: "a" }), record({ id: "b" }), record({ id: "c" })];
    const events = new Map([
      ["a", [event("1", "repair_completed", "2026-09-01"), event("2", "fixed_after_letter", "2026-10-01")]],
      ["b", [event("3", "fixed_after_311", "2026-10-05")]],
      ["c", [event("4", "entry_offered", "2026-10-05")]],
    ]);
    assert.deepEqual(summarizeWins(records, events), { total: 2, afterLetter: 1, after311: 1 });
    assert.deepEqual(summarizeWins(records, events, "2026-10-02"), { total: 1, afterLetter: 0, after311: 1 });
  });
});

describe("buildMeetingReport", () => {
  it("collects overview, replies, deadlines, problems, and wins", () => {
    const records = [
      record({ id: "a", startDate: "2026-09-01", reportDate: "2026-09-02", reportCount: 5 }),
      record({ id: "b", issue: "heat", issueLabel: "Heat not working / not warm enough", startDate: "2026-10-15", reportDate: "2026-10-15" }),
      record({ id: "c", status: "resolved", startDate: "2026-08-01" }),
    ];
    const events = new Map([
      ["a", [event("1", "reply_due", "2026-10-25"), event("2", "portal_marked_complete", "2026-10-02", "WO-1")]],
      ["b", [event("3", "reply_due", "2026-10-18"), event("4", "management_replied", "2026-10-17")]],
      ["c", [event("5", "fixed_after_letter", "2026-10-10")]],
    ]);
    const report = buildMeetingReport({ building: "2400 W Wabansia", records, eventsByRecord: events, today });
    assert.equal(report.overview.open, "2");
    assert.equal(report.overview.winsLast90Days, 1);
    assert.deepEqual(report.replies, { requested: 2, received: 1, missing: 1 });
    assert.deepEqual(report.upcoming.map((entry) => entry.date), ["2026-10-25"]);
    assert.equal(report.topProblems[0].id, "a");
    assert.equal(report.topProblems[0].reports, "5");
    assert.equal(report.topProblems[0].lastFact, "Oct 25, 2026: Reply requested by");
    // Each open problem's saved notice counts as one ask. The resolved one is left out.
    assert.equal(report.topProblems[0].asks, 1);
    assert.equal(report.overview.asksOnOpen, 2);
    assert.equal(report.wins[0].label, "Fixed after the joint letter");
  });
});

describe("countAsks", () => {
  it("counts the saved notice and each follow-up, final reminder, and ask again", () => {
    const events = [
      event("1", "follow_up_sent", "2026-10-21"),
      event("2", "asked_again", "2026-10-25", "text message"),
      event("3", "final_notice_sent", "2026-10-27"),
      event("4", "management_replied", "2026-10-28"),
      event("5", "request_311_filed", "2026-10-29"),
    ];
    assert.deepEqual(countAsks(record({}), events), { count: 4, lastAskedOn: "2026-10-27" });
  });

  it("counts a record saved as a follow-up or final reminder as the notices before it", () => {
    assert.equal(countAsks(record({ stage: "A" }), []).count, 1);
    assert.equal(countAsks(record({ stage: "B" }), []).count, 2);
    assert.equal(countAsks(record({ stage: "C" }), []).count, 3);
    assert.deepEqual(countAsks(record({ reportDate: "2026-10-18" }), []), { count: 1, lastAskedOn: "2026-10-18" });
  });

  it("says the count in plain words", () => {
    assert.equal(formatAskCount(1), "Asked 1 time");
    assert.equal(formatAskCount(4), "Asked 4 times");
    assert.deepEqual(lintVerySimpleEnglish(formatAskCount(4)).warnings, []);
  });
});

describe("nextNoticeStage", () => {
  const base = { stage: "A" as const, startDate: "2026-10-10", reportDate: "2026-10-10" };

  it("keeps the follow-up locked until day 3, then offers it", () => {
    assert.deepEqual(nextNoticeStage(base, [], "2026-10-11"), { stage: "A", unlockDate: "2026-10-13" });
    assert.deepEqual(nextNoticeStage(base, [], "2026-10-13"), { stage: "B" });
    // A final reminder comes only after a follow-up, even when the problem is old.
    assert.deepEqual(nextNoticeStage(base, [], "2026-11-30"), { stage: "B" });
  });

  it("offers the final reminder from day 6 after a follow-up", () => {
    const sent = [event("1", "follow_up_sent", "2026-10-13")];
    assert.deepEqual(nextNoticeStage(base, sent, "2026-10-14"), { stage: "B", unlockDate: "2026-10-16" });
    assert.deepEqual(nextNoticeStage(base, sent, "2026-10-16"), { stage: "C" });
    // A record saved as a follow-up on day 4 counts as that follow-up.
    assert.deepEqual(nextNoticeStage({ ...base, stage: "B", reportDate: "2026-10-14" }, [], "2026-10-20"), { stage: "C" });
  });

  it("waits 3 days after a follow-up before the final reminder", () => {
    const late = [event("1", "follow_up_sent", "2026-10-20")];
    assert.deepEqual(nextNoticeStage(base, late, "2026-10-20"), { stage: "B", unlockDate: "2026-10-23" });
    assert.deepEqual(nextNoticeStage(base, late, "2026-10-23"), { stage: "C" });
  });

  it("stays at the final reminder once one was sent on time", () => {
    const onTime = [event("1", "follow_up_sent", "2026-10-13"), event("2", "final_notice_sent", "2026-10-17")];
    assert.deepEqual(nextNoticeStage(base, onTime, "2026-10-20"), { stage: "C" });
    assert.deepEqual(nextNoticeStage({ ...base, stage: "C", reportDate: "2026-10-17" }, [], "2026-10-20"), { stage: "C" });
  });

  it("ignores notices dated before their step unlocked", () => {
    // A final reminder on day 1, with no follow-up, unlocks nothing.
    const earlyFinal = [event("1", "final_notice_sent", "2026-10-11")];
    assert.deepEqual(nextNoticeStage(base, earlyFinal, "2026-10-11"), { stage: "A", unlockDate: "2026-10-13" });
    assert.deepEqual(nextNoticeStage(base, earlyFinal, "2026-10-20"), { stage: "B" });
    // A follow-up on day 1 does not start the wait for the final reminder.
    const earlyFollowUp = [event("1", "follow_up_sent", "2026-10-11")];
    assert.deepEqual(nextNoticeStage(base, earlyFollowUp, "2026-10-14"), { stage: "B" });
    // A final reminder the day after a follow-up does not count.
    assert.deepEqual(
      countedNotices(base, [event("1", "follow_up_sent", "2026-10-16"), event("2", "final_notice_sent", "2026-10-17")]),
      { followUpDates: ["2026-10-16"], finalDate: undefined }
    );
    // A record saved as a final reminder on day 1 does not count either.
    assert.deepEqual(nextNoticeStage({ ...base, stage: "C" }, [], "2026-10-11"), { stage: "A", unlockDate: "2026-10-13" });
  });
});

describe("follow-up actions", () => {
  it("gives each follow-up item one tap to the right place", () => {
    const records = [record({ id: "a", startDate: "2026-09-01", reportDate: "2026-09-01" })];
    const events = new Map([["a", [event("1", "reply_due", "2026-10-01"), event("2", "repair_date_promised", "2026-10-05")]]]);
    const items = buildFollowUpItems(records, events, today);
    const byKind = Object.fromEntries(items.map((item) => [item.kind, item]));

    assert.deepEqual(byKind.reply_overdue.action, { kind: "fact", fact: "management_replied", label: "Log a reply" });
    assert.equal(followUpActionHref(byKind.reply_overdue), "/submissions/a?fact=management_replied#facts");
    assert.deepEqual(byKind.promise_missed.action, { kind: "fact", fact: "repair_completed", label: "Log the repair" });
    assert.deepEqual(byKind.qualifies_311.action, { kind: "fact", fact: "request_311_filed", label: "Add my 311 request number" });
    assert.equal(followUpActionHref(byKind.qualifies_311), "/submissions/a?fact=request_311_filed#facts");
    assert.deepEqual(byKind.rlto_period_passed.action, { kind: "notice", stage: "B", label: "Send a follow-up" });
    assert.equal(followUpActionHref(byKind.rlto_period_passed), "/?record=a#builder");
    items.forEach((item) => assert.ok(lintVerySimpleEnglish(item.action.label).ok, item.action.label));
  });
});

describe("nextStepForRecord", () => {
  it("shows when the follow-up unlocks while it is still locked", () => {
    const step = nextStepForRecord(record({}), [], today, []);
    assert.equal(step.state, "locked");
    assert.equal(step.label, "Follow-up from Oct 21, 2026");
    assert.equal(step.href, "/submissions/r1");
  });

  it("opens the follow-up notice once it unlocks", () => {
    const step = nextStepForRecord(record({ startDate: "2026-10-14", reportDate: "2026-10-14" }), [], today, []);
    assert.deepEqual(step, { label: "Send a follow-up", href: "/?record=r1#builder", state: "ready", opens: "notice" });
  });

  it("puts a needs-follow-up item first", () => {
    const records = [record({ issue: "other", startDate: "2026-10-01", reportDate: "2026-10-01" })];
    const events = new Map([["r1", [event("1", "reply_due", "2026-10-19")]]]);
    const items = buildFollowUpItems(records, events, today);
    const step = nextStepForRecord(records[0], events.get("r1") ?? [], today, items);
    assert.equal(step.label, "Log a reply");
    assert.equal(step.state, "ready");
    assert.equal(step.note, "A reply was due Oct 19, 2026, and none is logged yet.");
  });

  it("is not ready after the final reminder was sent", () => {
    const sent = [event("1", "follow_up_sent", "2026-10-05"), event("2", "final_notice_sent", "2026-10-09")];
    const step = nextStepForRecord(record({ issue: "other", startDate: "2026-10-01", reportDate: "2026-10-01" }), sent, today, []);
    assert.deepEqual(step, { label: "Final reminder sent", href: "/submissions/r1", state: "done", opens: "record" });
  });
});

describe("daysOpen", () => {
  it("counts whole days and never goes below zero", () => {
    assert.equal(daysOpen("2026-10-11", today), 9);
    assert.equal(daysOpen("2026-10-25", today), 0);
    assert.equal(daysOpen("", today), 0);
  });
});

describe("buildRecordLine", () => {
  const states = (stops: ReturnType<typeof buildRecordLine>) => stops.map((stop) => `${stop.id}:${stop.state}`);

  it("locks the follow-up until day 3", () => {
    const stops = buildRecordLine(record({}), [], today);
    assert.deepEqual(states(stops), ["start:done", "notice:done", "follow-up:locked", "final:later", "311:later", "fixed:later"]);
    assert.equal(stops[2].date, "2026-10-21");
  });

  it("opens the final reminder and 311 together for an old heat problem", () => {
    const heat = record({ issue: "heat", startDate: "2026-10-11", reportDate: "2026-10-11" });
    const stops = buildRecordLine(heat, [event("1", "follow_up_sent", "2026-10-14")], today);
    assert.deepEqual(states(stops), ["start:done", "notice:done", "follow-up:done", "final:open", "311:open", "fixed:later"]);
  });

  it("ends at fixed when a repair is logged", () => {
    const stops = buildRecordLine(record({}), [event("1", "repair_completed", "2026-10-19")], today);
    assert.equal(stops.at(-1)?.state, "done");
    assert.equal(stops[2].state, "later");
  });
});

describe("ward office step", () => {
  // Started Sep 20; follow-up Sep 24; final reminder Sep 28; 311 asked Oct 1. Today is Oct 20.
  const base = record({ id: "w", issue: "heat", startDate: "2026-09-20", reportDate: "2026-09-20" });
  const sent = [event("1", "follow_up_sent", "2026-09-24"), event("2", "final_notice_sent", "2026-09-28")];
  const asked = event("3", "request_311_filed", "2026-10-01", "SR26-001");
  const wardItems = (events: RecordEvent[], day = today, rec = base) =>
    buildFollowUpItems([rec], new Map([["w", events]]), day).filter((item) => item.kind === "ward_office");

  it("suggests the ward office two weeks after 311, once the final reminder went out", () => {
    const [item] = wardItems([...sent, asked]);
    assert.ok(item);
    assert.equal(item.message, "A 311 request was made on Oct 1, 2026, and no repair is logged yet. You can ask the ward office for a meeting.");
    assert.equal(followUpActionHref(item), "/buildings/2400%20W%20Wabansia/letter?kind=alderperson");
    assert.deepEqual(lintVerySimpleEnglish(item.message).warnings, []);
  });

  it("waits until 14 days after the latest 311 date", () => {
    assert.equal(wardItems([...sent, asked], "2026-10-14").length, 0);
    assert.equal(wardItems([...sent, asked], "2026-10-15").length, 1);
    assert.equal(wardItems([...sent, asked, event("4", "inspection_done", "2026-10-10")]).length, 0);
  });

  it("needs both the final reminder and a 311 request", () => {
    assert.equal(wardItems([asked]).length, 0);
    assert.equal(wardItems(sent).length, 0);
  });

  it("stops once a repair is logged", () => {
    assert.equal(wardItems([...sent, asked, event("5", "repair_completed", "2026-10-18")]).length, 0);
  });

  it("is the record's next step, with a button that names the action", () => {
    const events = [...sent, asked];
    const items = buildFollowUpItems([base], new Map([["w", events]]), today).filter((item) => item.kind === "ward_office");
    const step = nextStepForRecord(base, events, today, items);
    assert.equal(step.label, "Ask the ward office for a meeting");
    assert.equal(step.opens, "letter");
    assert.equal(nextStepButtonLabel(step), "Ask the ward office for a meeting");
    assert.equal(step.href, buildWardOfficeLetterUrl("2400 W Wabansia"));
  });
});

describe("after the final reminder", () => {
  it("does not offer the final reminder again for a passed RLTO date", () => {
    const heat = record({ id: "f", issue: "heat", startDate: "2026-09-20", reportDate: "2026-09-20" });
    const events = [event("1", "follow_up_sent", "2026-09-24"), event("2", "final_notice_sent", "2026-09-28")];
    const items = buildFollowUpItems([heat], new Map([["f", events]]), today);
    assert.ok(!items.some((item) => item.kind === "rlto_period_passed"));
    assert.ok(!items.some((item) => item.action.label === "Send the final reminder"));
  });
});

describe("city work", () => {
  const city = record({ id: "c", issue: "city-work", issueLabel: "City work blocks part of the building", startDate: "2026-09-28", reportDate: "2026-09-28" });

  it("asks the ward office first, from the start", () => {
    const items = buildFollowUpItems([city], new Map([["c", []]]), today);
    const ward = items.find((item) => item.kind === "ward_office");
    assert.ok(ward);
    assert.equal(ward.action.label, "Ask the ward office for help");
    assert.equal(followUpActionHref(ward), "/buildings/2400%20W%20Wabansia/letter?kind=alderperson");
    assert.deepEqual(lintVerySimpleEnglish(ward.message).warnings, []);
  });

  it("stops asking once the ward office was asked, and draws the ward as a stop", () => {
    const events = [event("1", "ward_office_asked", "2026-09-29")];
    const items = buildFollowUpItems([city], new Map([["c", events]]), today);
    assert.ok(!items.some((item) => item.kind === "ward_office"));
    const stops = buildRecordLine(city, events, today);
    assert.deepEqual(stops.map((stop) => stop.id), ["start", "notice", "follow-up", "final", "ward", "fixed"]);
    assert.equal(stops[4].state, "done");
  });

  it("does not suggest the ward office again after 311 when it was already asked", () => {
    const heat = record({ id: "w", issue: "heat", startDate: "2026-09-20", reportDate: "2026-09-20" });
    const events = [
      event("1", "follow_up_sent", "2026-09-24"),
      event("2", "final_notice_sent", "2026-09-28"),
      event("3", "request_311_filed", "2026-10-01"),
      event("4", "ward_office_asked", "2026-10-02"),
    ];
    const items = buildFollowUpItems([heat], new Map([["w", events]]), today);
    assert.ok(!items.some((item) => item.kind === "ward_office"));
  });
});

describe("next step buttons", () => {
  it("say Open for a notice, because the tap opens the builder and sends nothing", () => {
    const step = (label: string) => ({ label, href: "/?record=r1#builder", state: "ready" as const, opens: "notice" as const });
    assert.equal(nextStepButtonLabel(step("Send a follow-up")), "Open the follow-up");
    assert.equal(nextStepButtonLabel(step("Send the final reminder")), "Open the final reminder");
    assert.equal(nextStepButtonLabel(step("Send the notice again")), "Open the notice");
  });
});
