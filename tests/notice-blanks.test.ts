import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildGuidanceScript,
  buildNoticeText,
  createInitialFormState,
  getNoticeBlanks,
  getNoticeQuestions,
  type FormState,
} from "../src/components/noticeBuilder/logic";
import { allIssues, issue311Guidance } from "../src/data/noticeData";

const now = new Date("2026-12-23T12:00:00");
const placeholder = /\[[A-Z][A-Z /-]*\]/;
const answers: Record<string, string> = {
  startDate: "2026-12-01",
  firstMessageDate: "2026-12-05",
  eventDate: "2026-12-03",
  moveOutDate: "2026-11-30",
  eventDates: "December 3 and December 10",
};

/** Every problem, stage, language, and reading level a notice can be made in. */
const cases = allIssues.flatMap((issue) =>
  ["A", "B", "C"].flatMap((stage) =>
    ["en", "es", "hi", "pl"].flatMap((language) =>
      [true, false].flatMap((simpleEnglish) =>
        [true, false].map((autoDates) => {
          const state: FormState = {
            ...createInitialFormState(now, "2400 W Wabansia"),
            ...(autoDates ? {} : { startDate: "", today: "", time: "" }),
            stage,
            language,
            simpleEnglish,
            autoDates,
          };
          return { name: `${issue.id} ${stage} ${language} simple=${simpleEnglish} autoDates=${autoDates}`, issue, state };
        })
      )
    )
  )
);

const answer = (state: FormState, issue: (typeof allIssues)[number], skipDates: boolean): FormState => ({
  ...state,
  ...Object.fromEntries(
    getNoticeQuestions(state, issue, now).map(({ field, unknownField }) =>
      skipDates && unknownField ? [unknownField, true] : [field, answers[field] ?? "the front door"]
    )
  ),
});

describe("blanks in notices", () => {
  it("marks a notice as unfinished whenever its text still has a placeholder", () => {
    for (const { name, issue, state } of cases) {
      const hasPlaceholder = placeholder.test(buildNoticeText(state, issue, now));
      assert.equal(getNoticeBlanks(state, issue, now).length > 0, hasPlaceholder, name);
    }
  });

  it("leaves no placeholder once the questions are answered", () => {
    for (const { name, issue, state } of cases) {
      const done = answer(state, issue, false);
      assert.deepEqual(getNoticeBlanks(done, issue, now), [], name);
      assert.doesNotMatch(buildNoticeText(done, issue, now), placeholder, name);
    }
  });

  it("can be finished without an exact date, in full sentences", () => {
    for (const { name, issue, state } of cases) {
      const text = buildNoticeText(answer(state, issue, true), issue, now);
      assert.doesNotMatch(text, placeholder, name);
      assert.doesNotMatch(text, / (on|at|since)\s*[.,\n]/, name);
      assert.doesNotMatch(text, /first messaged you about [a-z ]+\./, name);
    }
  });

  it("does not count spaces as an answer", () => {
    const leak = allIssues.find((issue) => issue.id === "leak");
    const state = { ...createInitialFormState(now, "2400 W Wabansia"), location: "  " };
    assert.deepEqual(getNoticeBlanks(state, leak, now), ["LOCATION"]);
  });

  it("asks for the entry date first, and keeps the 48-hour sentence the same without it", () => {
    const entry = allIssues.find((issue) => issue.id === "entry");
    const state = createInitialFormState(now, "2400 W Wabansia");
    assert.deepEqual(getNoticeQuestions(state, entry, now).map((item) => item.field), ["eventDate"]);
    assert.deepEqual(getNoticeBlanks(state, entry, now), ["DATE"]);
    const end = "Please give 48 hours’ notice before each entry.\n\n";
    assert.equal(
      buildNoticeText({ ...state, eventDate: "2026-12-03" }, entry, now),
      `I live at 2400 W Wabansia.\nSomeone entered without notice on Dec 3, 2026.\n${end}`
    );
    assert.equal(
      buildNoticeText({ ...state, eventDateUnknown: true }, entry, now),
      `I live at 2400 W Wabansia.\nSomeone entered without notice.\n${end}`
    );
  });

  it("leaves unknown facts out of the 311 script", () => {
    const empty = { ...createInitialFormState(now), startDate: "" };
    for (const { script } of Object.values(issue311Guidance)) {
      assert.doesNotMatch(buildGuidanceScript(script, empty), placeholder);
      assert.doesNotMatch(buildGuidanceScript(script, empty), / (on|at|since)\s*[.,]/);
    }
  });
});
