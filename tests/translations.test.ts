import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createTranslator,
  fillVars,
  getCatalog,
  lookupTranslation,
  resolveNoticeTemplate,
  sourceHash,
  type Catalog,
} from "../src/lib/i18n/translate";
import { collectSourceStrings } from "../src/lib/i18n/sources";
import { checkCatalog, exportTranslationCsv, importTranslationCsv, parseCsv, placeholdersOf } from "../src/lib/i18n/workflow";
import {
  buildNoticeText,
  chooseNoticeTemplate,
  createInitialFormState,
  getLanguageOptions,
  getWithheldNoticeNote,
} from "../src/components/noticeBuilder/logic";
import { noticeBuilderStrings } from "../src/data/i18n/strings";
import { issueOptions } from "../src/data/noticeData";
import { depositIssue } from "../src/data/notice/issues/deposit";
import { heatIssue } from "../src/data/notice/issues/heat";
import { lockoutIssue } from "../src/data/notice/issues/lockout";
import { withNothingReviewed } from "./helpers/catalogs";

const onDate = "2026-10-07";
const sources = collectSourceStrings(onDate);
const catalog = (entries: Catalog["entries"]): Catalog => ({ lang: "es", entries });

/** Puts entries in a saved catalog for one test, then restores it. */
const withSavedEntries = (lang: string, entries: Catalog["entries"], run: () => void) => {
  const saved = getCatalog(lang);
  assert.ok(saved, lang);
  const before = { ...saved.entries };
  Object.assign(saved.entries, entries);
  try {
    run();
  } finally {
    saved.entries = before;
  }
};

describe("translation lookup", () => {
  it("shows reviewed text, hides drafts unless previewing, and hides stale text", () => {
    const english = "Print or save as PDF";
    const reviewed = catalog({ k: { text: "Imprimir", status: "reviewed", source_hash: sourceHash(english) } });
    const draft = catalog({ k: { text: "Imprimir", status: "draft", source_hash: sourceHash(english) } });
    const stale = catalog({ k: { text: "Imprimir", status: "reviewed", source_hash: sourceHash("Print") } });
    assert.equal(lookupTranslation(reviewed, "k", english)?.text, "Imprimir");
    assert.equal(lookupTranslation(draft, "k", english), null);
    assert.equal(lookupTranslation(draft, "k", english, { includeDrafts: true })?.text, "Imprimir");
    assert.equal(lookupTranslation(stale, "k", english), null);
  });

  it("fills variables after choosing the text", () => {
    assert.equal(fillVars("Date: {date}. {missing}", { date: "7 oct 2026" }), "Date: 7 oct 2026. {missing}");
  });

  it("never shows the Spanish drafts to residents", () => {
    withNothingReviewed(() => {
      const resident = createTranslator("es");
      assert.equal(resident.t("rights.title", "Chicago tenant rules: short guide"), "Chicago tenant rules: short guide");
      assert.equal(resident.stats().shown, 0);
      const reviewer = createTranslator("es", { preview: true });
      assert.equal(reviewer.t("rights.title", "Chicago tenant rules: short guide"), "Reglas para inquilinos de Chicago: guía corta");
      assert.equal(reviewer.stats().drafts, 1);
    });
  });
});

describe("saved catalogs", () => {
  it("match their English sources and placeholders", () => {
    for (const lang of ["es", "hi", "pl"]) {
      const saved = getCatalog(lang);
      assert.ok(saved, lang);
      assert.deepEqual(checkCatalog(saved, sources), [], lang);
    }
  });

  it("have Spanish text for every rules guide string", () => {
    const es = getCatalog("es");
    assert.ok(es);
    const guideKeys = sources
      .filter((source) => !source.key.startsWith("notice.") && !source.key.startsWith("builder."))
      .map((source) => source.key);
    assert.deepEqual(guideKeys.filter((key) => !es.entries[key]), []);
    assert.ok(Object.values(es.entries).every((entry) => entry.status === "draft" || entry.reviewed_on));
  });
});

describe("notice templates (AGENTS.md §14)", () => {
  const now = new Date("2026-10-07T12:00:00");
  const base = { ...createInitialFormState(now), building: "2400 W Wabansia", firstMessageDate: "2026-10-01" };
  const allIssues = [...issueOptions, depositIssue, lockoutIssue];
  const english = heatIssue.notices.A.en;
  const reviewedHeat = { text: "Hola. Vivo en [ADDRESS]. Revisado.", status: "reviewed" as const, source_hash: sourceHash(english) };

  it("show the English notice instead of an unreviewed Spanish, Hindi, or Polish draft", () => {
    withNothingReviewed(() => {
      for (const language of ["es", "hi", "pl"]) {
        assert.ok(heatIssue.notices.A[language], `${language} draft is still in the issue file`);
        assert.equal(resolveNoticeTemplate("heat", "A", language, english), null);
        const state = { ...base, language, simpleEnglish: false };
        assert.equal(buildNoticeText(state, heatIssue, now), buildNoticeText({ ...state, language: "en" }, heatIssue, now));
        assert.deepEqual(chooseNoticeTemplate(state, heatIssue), { template: english, language: "en", simpleEnglish: false, withheld: true });
      }
    });
  });

  it("show a reviewed translation in its language while it matches the current English", () => {
    withNothingReviewed(() => {
      withSavedEntries("es", { "notice.heat.A": reviewedHeat }, () => {
        const state = { ...base, language: "es", simpleEnglish: true };
        assert.equal(buildNoticeText(state, heatIssue, now), "Hola. Vivo en 2400 W Wabansia. Revisado.");
        assert.equal(chooseNoticeTemplate(state, heatIssue).withheld, false);
        // Other stages and languages are still not reviewed.
        assert.equal(chooseNoticeTemplate({ ...state, stage: "B" }, heatIssue).withheld, true);
        assert.equal(chooseNoticeTemplate({ ...state, language: "pl" }, heatIssue).withheld, true);
      });
      withSavedEntries("es", { "notice.heat.A": { ...reviewedHeat, source_hash: sourceHash("Old English") } }, () => {
        assert.equal(chooseNoticeTemplate({ ...base, language: "es" }, heatIssue).withheld, true);
      });
      withSavedEntries("es", { "notice.heat.A": { ...reviewedHeat, status: "draft" } }, () => {
        assert.equal(chooseNoticeTemplate({ ...base, language: "es" }, heatIssue).withheld, true);
      });
    });
  });

  it("are offered as a language choice only for the notice that has a reviewed one", () => {
    withNothingReviewed(() => {
      for (const issue of allIssues) {
        assert.deepEqual(getLanguageOptions(base, issue), [], issue.id);
      }
      withSavedEntries("es", { "notice.heat.A": reviewedHeat }, () => {
        assert.deepEqual(getLanguageOptions(base, heatIssue).map(({ id }) => id), ["en", "es"]);
        assert.deepEqual(getLanguageOptions({ ...base, stage: "B" }, heatIssue), []);
        assert.deepEqual(getLanguageOptions(base, depositIssue), []);
      });
    });
    assert.deepEqual(getLanguageOptions(base, undefined), []);
  });

  it("never return draft text for any issue, stage, language, or style", () => {
    withNothingReviewed(() => {
      for (const issue of allIssues) {
        for (const stage of ["A", "B", "C"]) {
          for (const language of ["es", "hi", "pl"]) {
            for (const simpleEnglish of [true, false]) {
              const state = { ...base, stage, language, simpleEnglish };
              const label = `${issue.id} ${stage} ${language} simple=${simpleEnglish}`;
              assert.equal(resolveNoticeTemplate(issue.id, stage, language, issue.notices[stage]?.en), null, label);
              const choice = chooseNoticeTemplate(state, issue);
              assert.equal(choice.withheld, true, label);
              assert.equal(choice.template, simpleEnglish ? issue.simple[stage as "A"] : issue.notices[stage].en, label);
              assert.equal(buildNoticeText(state, issue, now), buildNoticeText({ ...state, language: "en" }, issue, now), label);
            }
          }
        }
      }
    });
  });

  it("explain in English until the note itself is reviewed", () => {
    withNothingReviewed(() => {
      const englishNote = noticeBuilderStrings["builder.notice_not_reviewed"];
      assert.deepEqual(getWithheldNoticeNote("es"), { text: englishNote, lang: "en" });
      const draftNote = { text: "Nota", status: "draft" as const, source_hash: sourceHash(englishNote) };
      withSavedEntries("es", { "builder.notice_not_reviewed": draftNote }, () => {
        assert.deepEqual(getWithheldNoticeNote("es"), { text: englishNote, lang: "en" });
      });
      withSavedEntries("es", { "builder.notice_not_reviewed": { ...draftNote, status: "reviewed" } }, () => {
        assert.deepEqual(getWithheldNoticeNote("es"), { text: "Nota", lang: "es" });
        assert.deepEqual(getWithheldNoticeNote("pl"), { text: englishNote, lang: "en" });
      });
    });
  });
});

describe("translation spreadsheet", () => {
  it("parses quoted cells, new lines, and a byte order mark", () => {
    assert.deepEqual(parseCsv('﻿a,b\r\n"x, ""y""","line 1\nline 2"\r\n'), [
      ["a", "b"],
      ['x, "y"', "line 1\nline 2"],
    ]);
  });

  it("exports every source with existing notice translations as drafts", () => {
    const csv = exportTranslationCsv(sources, catalog({}));
    const rows = parseCsv(csv);
    assert.equal(rows.length, sources.length + 1);
    const notice = rows.find((row) => row[0] === "notice.heat.A");
    assert.ok(notice);
    assert.equal(notice[4], "draft");
    assert.ok(notice[3].startsWith("Vivo en [ADDRESS]."));
  });

  it("has a Spanish notice draft with the English placeholders for every problem in the menu", () => {
    for (const issue of issueOptions) {
      for (const [stage, texts] of Object.entries(issue.notices)) {
        const { en, es }: Record<string, string | undefined> = texts;
        assert.ok(es, `${issue.id} ${stage} has no Spanish draft`);
        assert.deepEqual(placeholdersOf(es), placeholdersOf(en ?? ""), `${issue.id} ${stage}`);
      }
    }
  });

  const row = (key: string, translation: string, status: string, english?: string) => {
    const source = sources.find((entry) => entry.key === key);
    return [key, "ctx", english ?? source?.english ?? "", translation, status, "", ""]
      .map((value) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value))
      .join(",");
  };
  const header = "key,context,english,translation,status,needs_update,note";

  it("imports reviewed lines with the review date", () => {
    const csv = [header, row("rights.print", "Imprimir o guardar como PDF", "reviewed")].join("\n");
    const result = importTranslationCsv(csv, sources, catalog({}), "2026-10-07");
    assert.ok(result.ok);
    assert.deepEqual(result.catalog.entries["rights.print"], {
      text: "Imprimir o guardar como PDF",
      status: "reviewed",
      source_hash: sourceHash("Print or save as PDF"),
      reviewed_on: "2026-10-07",
    });
  });

  it("rejects the whole file when any line is wrong", () => {
    const bad = [
      header,
      row("rights.print", "Imprimir", "reviewed"),
      row("no.such.key", "x", "draft", "x"),
      row("rights.date", "Fecha", "reviewed"),
      row("rights.back", "Volver", "approved"),
      row("rights.intro", "", "draft"),
      row("rights.title", "Llame al 773-555-0100", "draft"),
      row("rights.section.rlto", "Reglas", "draft", "Changed English"),
    ].join("\n");
    const result = importTranslationCsv(bad, sources, catalog({}), "2026-10-07");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.errors.length, 6);
      assert.ok(result.errors.some((error) => error.includes("unknown key")));
      assert.ok(result.errors.some((error) => error.includes("placeholders must match")));
      assert.ok(result.errors.some((error) => error.includes("phone")));
      assert.ok(result.errors.some((error) => error.includes("Do not edit the english column")));
    }
  });

  it("removes a translation when its status is cleared", () => {
    const existing = catalog({ "rights.print": { text: "Imprimir", status: "draft", source_hash: sourceHash("Print or save as PDF") } });
    const result = importTranslationCsv([header, row("rights.print", "", "")].join("\n"), sources, existing, "2026-10-07");
    assert.ok(result.ok && !result.catalog.entries["rights.print"] && result.counts.removed === 1);
  });

  it("finds placeholders of both kinds", () => {
    assert.deepEqual(placeholdersOf("Hi [ADDRESS], on {date} and [START DATE]."), ["[ADDRESS]", "[START DATE]", "{date}"]);
  });
});
