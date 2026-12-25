import type { IssueOption } from "../types";

/*
 * City work (an alley, street, or sidewalk project) blocks part of the building. The ward office
 * runs or tracks these projects, so it is the first place to ask for help, not a last step.
 * The notice asks management for a written answer, not a fixed credit: a rent credit is a legal
 * question for a tenant group or legal aid.
 */
export const cityWorkIssue: IssueOption = {
  id: "city-work",
  label: "City work blocks part of the building",
  shortLabel: "City work",
  fields: ["cannotUse", "attachment"],
  rentCredit: true,
  notices: {
    A: {
      en: `I live at [ADDRESS].\nCity work near the building started on [START DATE].\nBecause of this work, I cannot use [WHAT I CANNOT USE].\nPlease tell me in writing how I can use it during the work, or what credit will be given for the days I cannot use it.\n\n`,
      es: `Vivo en [ADDRESS].\nLas obras de la Ciudad cerca del edificio comenzaron el [START DATE].\nPor estas obras, no puedo usar lo siguiente: [WHAT I CANNOT USE].\nPor favor, dígame por escrito cómo puedo usarlo durante las obras, o qué crédito se dará por los días en que no puedo usarlo.\n\n`,
    },
    B: {
      en: `I first messaged you about this problem on [DATE OF FIRST MESSAGE].\nI still cannot use [WHAT I CANNOT USE] because of the City work.\nPlease answer my first message in writing.\n\n`,
      es: `Le escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nPor las obras de la Ciudad, todavía no puedo usar lo siguiente: [WHAT I CANNOT USE].\nPor favor, responda por escrito a mi primer mensaje.\n\n`,
    },
    C: {
      en: `City work near the building started on [START DATE].\nI first messaged you about this problem on [DATE OF FIRST MESSAGE].\nI still cannot use [WHAT I CANNOT USE].\nI have not received a written answer.\nPlease answer in writing.\nIf there is no answer, the next normal step is to ask the ward office for help.\n\n`,
      es: `Las obras de la Ciudad cerca del edificio comenzaron el [START DATE].\nLe escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nTodavía no puedo usar lo siguiente: [WHAT I CANNOT USE].\nNo he recibido una respuesta por escrito.\nPor favor, responda por escrito.\nSi no hay respuesta, el siguiente paso habitual es pedir ayuda a la oficina del distrito (ward).\n\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nCity work started on [START DATE].\nI cannot use [WHAT I CANNOT USE].\nPlease tell me in writing how I can use it.\nOr tell me what credit I will get.\n\n`,
    B: `I live at [ADDRESS].\nCity work started on [START DATE].\nI still cannot use [WHAT I CANNOT USE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease answer in writing.\n\n`,
    C: `I live at [ADDRESS].\nCity work started on [START DATE].\nI still cannot use [WHAT I CANNOT USE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI have no written answer.\nPlease answer in writing.\nIf there is no answer, the next normal step is to ask the ward office for help.\n\n`,
  },
};
