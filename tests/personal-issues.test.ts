import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildNextSteps,
  buildNoticeText,
  createInitialFormState,
  getCaseStartDate,
  getNoticeBlanks,
  getNoticeQuestions,
} from "../src/components/noticeBuilder/logic";
import { factualTagOptions } from "../src/components/noticeBuilder/constants";
import { allIssues, issueOptions } from "../src/data/noticeData";
import { getDepositDeadlines, getProvisionInEffect, lockoutHelp, rltoProvisionPack } from "../src/data/rules";
import { helpResourceGroups } from "../src/data/helpResources";
import { getSubmissionTimelineEntries } from "../src/lib/submissionTimeline";
import { placeholdersOf } from "../src/lib/i18n/workflow";
import { canvassIssueIds } from "../src/lib/canvass";
import { POST as createSubmission } from "../src/pages/api/submissions/index";

const now = new Date("2026-12-24T12:00:00");
const find = (id: string) => {
  const issue = allIssues.find((option) => option.id === id);
  assert.ok(issue, id);
  return issue;
};
const lockout = find("lockout");
const deposit = find("deposit");
const base = createInitialFormState(now, "2400 W Wabansia");

describe("problems of one household", () => {
  it("are in the problem menu, and are only a lockout and a deposit", () => {
    assert.deepEqual(allIssues.filter((issue) => issue.personal).map((issue) => issue.id), ["lockout", "deposit"]);
    assert.ok(issueOptions.every((issue) => !("personal" in issue)));
    assert.ok(!canvassIssueIds.some((id) => (id as string) === "lockout" || (id as string) === "deposit"));
  });

  it("cannot be saved to a building's record", async () => {
    const saved: string[] = [];
    const kv = {
      get: async () => null,
      put: async (key: string) => void saved.push(key),
      list: async () => ({ keys: [], list_complete: true }),
    };
    for (const issue of ["lockout", "deposit"]) {
      const response = await createSubmission({
        request: new Request("http://localhost/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-building-key": "test-key" },
          body: JSON.stringify({ building: "2400 W Wabansia", issue, stage: "A", language: "en", startDate: "2026-12-24", reportDate: "2026-12-24" }),
        }),
        locals: { env: { SUBMISSIONS_KV: kv, BUILDING_KEYS_JSON: JSON.stringify({ "2400 W Wabansia": "test-key" }) } },
      } as never);
      assert.equal(response.status, 400, issue);
    }
    assert.ok(!saved.some((key) => key.startsWith("submission")), saved.join());
  });

  it("count from the date it happened or the move-out date, not from today's date in the form", () => {
    assert.equal(base.startDate, "2026-12-24");
    assert.equal(getCaseStartDate({ ...base, eventDate: "2026-12-20" }, lockout), "2026-12-20");
    assert.equal(getCaseStartDate({ ...base, moveOutDate: "2026-11-01" }, deposit), "2026-11-01");
    assert.equal(getCaseStartDate(base, deposit), "");
    assert.equal(getCaseStartDate(base, find("heat")), "2026-12-24");
    const entries = getSubmissionTimelineEntries({ startDate: "2026-11-01", startLabel: "Move-out date", reportDate: "2026-12-24", stage: "A", issue: "deposit" });
    assert.deepEqual(entries.map((entry) => entry.label), ["Move-out date", "Notice sent"]);
  });

  it("keep the drafts for reviewers in step with the English", () => {
    for (const issue of [lockout, deposit]) {
      for (const stage of ["A", "B", "C"]) {
        const { en, ...drafts } = issue.notices[stage];
        for (const [language, text] of Object.entries(drafts)) {
          assert.deepEqual(placeholdersOf(text), placeholdersOf(en), `${issue.id} ${stage} ${language}`);
        }
      }
    }
  });
});

describe("lockout", () => {
  it("asks what happened and when, and reads as sentences", () => {
    assert.deepEqual(getNoticeQuestions(base, lockout, now).map(({ field }) => field), ["eventDate", "lockoutAction"]);
    const state = { ...base, eventDate: "2026-12-24", lockoutAction: "the locks were changed, the heat was shut off" };
    assert.deepEqual(getNoticeBlanks(state, lockout, now), []);
    assert.equal(
      buildNoticeText(state, lockout, now),
      [
        "I live at 2400 W Wabansia.",
        "This happened on Dec 24, 2026: the locks were changed, the heat was shut off.",
        "Landlords in Chicago may not lock out tenants or shut off utilities to make them leave.",
        "Please make sure I can get into my home today.",
        "Please make sure the heat, water, gas, and electricity work today.",
        "Please confirm in writing that you will not lock me out or shut off utilities.",
        "",
        "",
      ].join("\n")
    );
    assert.ok(buildNoticeText({ ...state, eventDate: "", eventDateUnknown: true }, lockout, now).includes("\nThis happened: the locks were changed"));
  });

  it("has quick answers for a lockout, a shutoff, and a threat", () => {
    const tags = factualTagOptions.lockoutAction ?? [];
    assert.ok(tags.includes("the locks were changed"));
    assert.ok(tags.includes("the heat was shut off"));
    assert.ok(tags.includes("I was told the locks will be changed"));
  });

  it("opens the follow-up the next day, not after three days", () => {
    const steps = buildNextSteps({ startDate: "2026-12-23", today: "2026-12-24", building: "2400 W Wabansia", steps: lockout.personal?.steps, now });
    assert.deepEqual(steps.map((step) => step.unlocked), [true, true, true, false]);
    assert.equal(steps[0].label, "Get help first");
  });

  it("lists 911, 311, and tenant groups, with a source for the advice", () => {
    assert.deepEqual(lockoutHelp.calls.map((call) => call.phone), ["911", "311"]);
    const hotline = helpResourceGroups.flatMap((group) => group.items).find((item) => item.name.startsWith("Metropolitan Tenants"));
    assert.equal(lockoutHelp.groups[0].phone, hotline?.phone);
    assert.ok(lockoutHelp.sources.length > 0);
    assert.match(lockoutHelp.last_reviewed, /^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("security deposit", () => {
  it("counts 30 and 45 days from the move-out date", () => {
    assert.deepEqual(getDepositDeadlines("2026-11-30"), { itemizedListBy: "2026-12-30", returnBy: "2027-01-14" });
    assert.equal(getDepositDeadlines(""), null);
    // The numbers match the rule text on screen.
    const rule = getProvisionInEffect("deposit_return", "2026-12-24");
    assert.ok(rule?.summary.includes("45 days"));
    assert.ok(rule?.details.some((detail) => detail.includes("30 days")));
  });

  it("opens the follow-up after the 45 days", () => {
    const provision = rltoProvisionPack.provisions.find((entry) => entry.id === "deposit_return");
    provision?.versions.forEach((version) => {
      assert.equal(deposit.personal?.steps[1].unlockDay, (version.move_out_deadlines?.return_days ?? 0) + 1, version.status);
    });
    const steps = buildNextSteps({ startDate: "2026-11-09", today: "2026-12-24", building: "", steps: deposit.personal?.steps, now });
    assert.deepEqual(steps.map((step) => step.unlocked), [true, false, false]);
    assert.equal(steps[1].reminderDate, "2026-12-25");
  });

  it("asks for the deposit without saying it is late in the first notice", () => {
    const text = buildNoticeText({ ...base, moveOutDate: "2026-12-20" }, deposit, now);
    assert.ok(text.startsWith("I moved out of 2400 W Wabansia on Dec 20, 2026.\nPlease return my security deposit.\n"));
    assert.ok(!/not received/.test(text));
  });
});
