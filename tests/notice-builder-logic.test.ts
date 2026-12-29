import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allIssues, fieldDefinitions, issueFieldMap, issueOptions } from "../src/data/noticeData";
import {
  buildGuidanceScript,
  buildNextSteps,
  buildNoticeText,
  canAddApartment,
  chooseNoticeTemplate,
  collectIssueDetails,
  collectRuleCards,
  computeDaysOpen,
  createInitialFormState,
  findListedBuilding,
  formatApartment,
  getAvailableLanguages,
  getFirstUnanswered,
  getIssueGuidance,
  getNoticeQuestions,
  withLeaseQuote,
} from "../src/components/noticeBuilder/logic";
import { problemTileLabels } from "../src/components/noticeBuilder/constants";
import { lintVerySimpleEnglish } from "../src/lib/copyLint";
import { withNothingReviewed } from "./helpers/catalogs";

const now = new Date("2026-09-23T15:00:00");
const leak = issueOptions.find((option) => option.id === "leak");
const building = issueOptions.find((option) => option.id === "building");

describe("createInitialFormState", () => {
  it("fills today and start date", () => {
    const state = createInitialFormState(now);
    assert.equal(state.today, "2026-09-23");
    assert.equal(state.startDate, "2026-09-23");
    assert.equal(state.simpleEnglish, true);
  });
});

describe("buildNoticeText", () => {
  it("returns empty text without an issue", () => {
    assert.equal(buildNoticeText(createInitialFormState(now), undefined, now), "");
  });

  it("fills placeholders and keeps missing ones visible", () => {
    const state = { ...createInitialFormState(now), simpleEnglish: false, building: "2400 W Wabansia", startDate: "2026-09-01" };
    const text = buildNoticeText(state, building, now);
    assert.ok(text.includes("2400 W Wabansia"));
    assert.ok(text.includes("[ISSUE]"));
    assert.ok(!text.includes("[ADDRESS]"));
  });

  it("uses the very simple English template when selected", () => {
    const state = { ...createInitialFormState(now), building: "2400 W Wabansia", issueDescription: "door fobs not working" };
    assert.ok(building);
    assert.equal(buildNoticeText(state, building, now).includes("door fobs not working"), true);
    assert.ok(buildNoticeText(state, building, now).startsWith("We are residents"));
  });

  it("uses the very simple English follow-up and final reminder for stages B and C", () => {
    const heat = issueOptions.find((option) => option.id === "heat");
    assert.ok(heat);
    const base = {
      ...createInitialFormState(now),
      building: "2400 W Wabansia",
      startDate: "2026-09-01",
      firstMessageDate: "2026-09-10",
    };
    const first = buildNoticeText({ ...base, stage: "A" }, heat, now);
    const followUp = buildNoticeText({ ...base, stage: "B" }, heat, now);
    const finalReminder = buildNoticeText({ ...base, stage: "C" }, heat, now);

    assert.notEqual(followUp, first);
    assert.notEqual(finalReminder, followUp);
    assert.ok(followUp.includes("I first messaged you about this on Sep 10, 2026."));
    assert.ok(finalReminder.includes("I first messaged you about this on Sep 10, 2026."));
    assert.ok(finalReminder.includes("the next normal step is to call 311"));
    assert.ok(!first.includes("next normal step"));
  });

  it("gives every issue a simple follow-up with the first message date and a calm final reminder", () => {
    const state = { ...createInitialFormState(now), building: "2400 W Wabansia", firstMessageDate: "2026-09-10" };
    for (const issue of issueOptions) {
      const followUp = buildNoticeText({ ...state, stage: "B" }, issue, now);
      const finalReminder = buildNoticeText({ ...state, stage: "C" }, issue, now);
      assert.ok(followUp.includes("Sep 10, 2026"), `${issue.id} follow-up is missing the first message date`);
      assert.ok(finalReminder.includes("Sep 10, 2026"), `${issue.id} final reminder is missing the first message date`);
      assert.ok(finalReminder.includes("the next normal step is"), `${issue.id} final reminder is missing the next step`);
      assert.ok(!finalReminder.includes("[DATE OF FIRST MESSAGE]"), `${issue.id} left the placeholder`);
    }
  });

  it("uses the English notice, in the chosen English style, for Spanish and Polish until reviewed", () => {
    withNothingReviewed(() => {
      const heat = issueOptions.find((option) => option.id === "heat");
      for (const simpleEnglish of [true, false]) {
        const english = buildNoticeText({ ...createInitialFormState(now), building: "2400 W Wabansia", simpleEnglish }, heat, now);
        for (const language of ["es", "pl"]) {
          const state = { ...createInitialFormState(now), building: "2400 W Wabansia", language, simpleEnglish };
          assert.equal(buildNoticeText(state, heat, now), english, `${language} simple=${simpleEnglish}`);
        }
      }
    });
  });

  it("falls back to English when a language has no template", () => {
    const state = { ...createInitialFormState(now), simpleEnglish: false, language: "xx" };
    assert.ok(leak);
    assert.ok(buildNoticeText(state, leak, now).length > 0);
  });
});

describe("computeDaysOpen and buildNextSteps", () => {
  it("never returns negative days open", () => {
    assert.equal(computeDaysOpen("2026-09-01", "2026-09-23", now), 22);
    assert.equal(computeDaysOpen("2026-09-30", "2026-09-23", now), 0);
    assert.equal(computeDaysOpen("", "2026-09-23", now), 0);
  });

  it("unlocks steps by days open, one at a time in the UI", () => {
    const early = buildNextSteps({ startDate: "2026-09-22", today: "2026-09-23", building: "", now });
    assert.deepEqual(early.map((step) => step.unlocked), [true, false, false]);
    assert.equal(early[1].remaining, 2);

    const later = buildNextSteps({ startDate: "2026-09-01", today: "2026-09-23", building: "B", issueLabel: "Heat", now });
    assert.deepEqual(later.map((step) => step.unlocked), [true, true, true]);
    assert.ok(later[0].calendarLink.startsWith("https://calendar.google.com/"));
  });

  it("opens each step on the right local day, not the day before", () => {
    const steps = buildNextSteps({ startDate: "2026-10-21", today: "2026-10-21", building: "", now });
    assert.deepEqual(steps.map((step) => step.reminderDate), ["2026-10-21", "2026-10-24", "2026-10-27"]);
    assert.ok(steps[1].calendarLink.includes("dates=20261024/20261024"));
  });

  it("has no calendar link without a start date", () => {
    const steps = buildNextSteps({ startDate: "", today: "2026-09-23", building: "", now });
    assert.ok(steps.every((step) => step.calendarLink === ""));
    assert.equal(steps[0].reminderDate, "");
  });
});

describe("collectIssueDetails", () => {
  it("keeps only filled fields for the issue, in order", () => {
    const state = { ...createInitialFormState(now), location: " kitchen ceiling ", attachment: "", temp: "60" };
    assert.deepEqual(collectIssueDetails(state, ["location", "attachment"]), [
      { key: "location", label: "Location (for leaks)", value: "kitchen ceiling" },
    ]);
  });

  it("saves the temperature time only for a heat problem with a temperature", () => {
    const state = createInitialFormState(now);
    assert.ok(state.time);
    for (const [issueId, fields] of Object.entries(issueFieldMap)) {
      assert.deepEqual(collectIssueDetails(state, fields), [], issueId);
    }
    assert.deepEqual(
      collectIssueDetails({ ...state, temp: "60" }, issueFieldMap.heat).map((detail) => detail.key),
      ["temp", "time"]
    );
  });

  it("leaves out details typed for another problem", () => {
    const filled = { ...createInitialFormState(now) } as Record<string, unknown>;
    Object.keys(fieldDefinitions).forEach((key) => {
      filled[key] = "x";
    });
    for (const [issueId, fields] of Object.entries(issueFieldMap)) {
      const keys = collectIssueDetails(filled as ReturnType<typeof createInitialFormState>, fields).map((detail) => detail.key);
      assert.deepEqual(keys, [...fields], issueId);
    }
  });

  it("lists on the save step exactly what is saved", () => {
    const builder = readFileSync(join(import.meta.dirname, "../src/components/NoticeBuilder.tsx"), "utf8");
    assert.ok(builder.includes("const detailSummaryItems = collectIssueDetails(formState, issueFields);"));
  });
});

describe("guidance and sources", () => {
  it("fills the 311 script", () => {
    const guidance = getIssueGuidance("leak");
    assert.ok(guidance);
    const state = { ...createInitialFormState(now), location: "hallway ceiling", startDate: "2026-09-01" };
    assert.ok(buildGuidanceScript(guidance.script, state).includes("hallway ceiling"));
    assert.equal(getIssueGuidance("building"), null);
  });

  it("lists each source once per rule card", () => {
    for (const card of collectRuleCards("heat", "2026-10-07")) {
      const urls = card.sources.map((source) => source.url);
      assert.equal(new Set(urls).size, urls.length, card.title);
    }
  });

  it("returns rule cards for the issue on the builder date", () => {
    const cards = collectRuleCards("lockout", "2026-10-07");
    assert.ok(cards.some((card) => card.title === "Lockouts are not allowed"));
    assert.ok(cards.some((card) => card.title === "Eviction enforcement"));
    assert.equal(cards.at(-1)?.title, "RLTO summary (Chicago)");
  });
});

describe("one page for a notice", () => {
  const state = createInitialFormState(now, "2400 W Wabansia");
  const issue = (id: string) => allIssues.find((option) => option.id === id);

  it("has a short name for every problem", () => {
    for (const { id } of allIssues) {
      assert.ok(problemTileLabels[id], id);
      assert.ok((problemTileLabels[id] ?? "").length <= 34, id);
    }
  });

  it("points to the first question with no answer", () => {
    const questions = getNoticeQuestions(state, issue("leak"), now);
    assert.equal(getFirstUnanswered(state, questions)?.field, "location");
    assert.equal(getFirstUnanswered({ ...state, location: "kitchen ceiling" }, questions), undefined);
    const followUp = { ...state, stage: "B" };
    assert.equal(getFirstUnanswered({ ...followUp, firstMessageDateUnknown: true }, getNoticeQuestions(followUp, issue("heat"), now)), undefined);
  });

  it("offers a language only when the notice has a reviewed translation", () => {
    for (const option of allIssues) {
      for (const language of getAvailableLanguages(state, option)) {
        assert.equal(chooseNoticeTemplate({ ...state, language }, option).withheld, false, `${option.id} ${language}`);
      }
    }
  });

  it("finds the menu building for an address from the City records page", () => {
    const buildings = [{ id: "2400 W Wabansia" }, { id: "2353 W Wabansia" }];
    assert.equal(findListedBuilding("2400 W Wabansia Ave", buildings), "2400 W Wabansia");
    assert.equal(findListedBuilding("2400 E Wabansia Ave", buildings), undefined);
    assert.equal(findListedBuilding("1435 W Albion Ave", buildings), undefined);
    assert.equal(findListedBuilding("the green house", buildings), undefined);
  });
});

describe("lease quote", () => {
  const base = { leaseSection: "Section 7", leaseQuote: '  "Landlord shall deliver possession   of the Premises."  ', leaseChecked: true };

  it("adds the section and the exact words before the end of the notice", () => {
    const text = withLeaseQuote("I live at 1 Main St.\nPlease reply.\n\n", base);
    assert.equal(text, 'I live at 1 Main St.\nPlease reply.\nMy lease, section 7, says: "Landlord shall deliver possession of the Premises."\n\n');
  });

  it("leaves the notice alone until both parts are filled and checked", () => {
    assert.equal(withLeaseQuote("A\n\n", { ...base, leaseChecked: false }), "A\n\n");
    assert.equal(withLeaseQuote("A\n\n", { ...base, leaseSection: " " }), "A\n\n");
    assert.equal(withLeaseQuote("A\n\n", { ...base, leaseQuote: "" }), "A\n\n");
  });

  it("is plain enough for Very simple English", () => {
    const line = withLeaseQuote("", { ...base, leaseQuote: "Rent is due on the first day of the month." }).trim();
    assert.deepEqual(lintVerySimpleEnglish(line).warnings, []);
  });
});

describe("apartment", () => {
  const issue = (id: string) => allIssues.find((option) => option.id === id);
  const state = { ...createInitialFormState(now), building: "2400 W Wabansia" };

  it("reads the ways people write an apartment", () => {
    for (const typed of ["3b", " 3B ", "#3b", "Apt 3B", "apt. #3b", "apartment 3b"]) {
      assert.equal(formatApartment(typed), "Apt 3B", typed);
    }
    assert.equal(formatApartment("g"), "Apt G");
    assert.equal(formatApartment("3 rear"), "Apt 3 rear");
    assert.equal(formatApartment("2nd floor"), "2nd floor");
    assert.equal(formatApartment("garden unit"), "garden unit");
    assert.equal(formatApartment("Unit 3"), "Unit 3");
    for (const empty of ["", "  ", "#", "apt", "[]"]) {
      assert.equal(formatApartment(empty), "", empty);
    }
    assert.equal(formatApartment("[DATE]").includes("["), false);
  });

  it("puts it after the address, and changes nothing when the box is empty", () => {
    assert.ok(buildNoticeText(state, issue("heat"), now, "3b").startsWith("I live at 2400 W Wabansia, Apt 3B.\nThe heat is not working."));
    assert.match(
      buildNoticeText({ ...state, moveOutDate: "2026-12-01" }, issue("deposit"), now, "3B"),
      /^I moved out of 2400 W Wabansia, Apt 3B on Dec 1, 2026\./
    );
    for (const option of allIssues) {
      for (const simpleEnglish of [true, false]) {
        for (const stage of ["A", "B", "C"]) {
          const notice = { ...state, simpleEnglish, stage };
          const without = buildNoticeText(notice, option, now);
          assert.equal(buildNoticeText(notice, option, now, " "), without);
          const text = buildNoticeText(notice, option, now, "3B");
          const label = `${option.id} ${stage} simple=${simpleEnglish}`;
          if (option.id === "building") {
            assert.equal(text, without, label);
          } else {
            // The resident sees it in every other notice. It is there once, and the rest is the same.
            assert.equal(text.split("2400 W Wabansia, Apt 3B").length, 2, label);
            const rest = text.replace(", Apt 3B", "");
            assert.ok(rest === without || rest === `I live at 2400 W Wabansia.\n${without}`, label);
          }
        }
      }
    }
  });

  it("isn't asked for when the address already has one, or for a whole-building message", () => {
    assert.equal(canAddApartment(state, issue("heat")), true);
    assert.equal(canAddApartment(state, issue("building")), false);
    assert.equal(canAddApartment(state, undefined), false);
    const typed = { ...state, building: "1435 W Albion Ave Apt 3" };
    assert.equal(canAddApartment(typed, issue("heat")), false);
    assert.ok(buildNoticeText(typed, issue("heat"), now, "4").startsWith("I live at 1435 W Albion Ave Apt 3.\n"));
  });

  it("is not in the form state, which records, summaries, and reminders are made from", () => {
    assert.deepEqual(Object.keys(createInitialFormState(now)).filter((key) => /apart|unit|door/i.test(key)), []);
  });
});
