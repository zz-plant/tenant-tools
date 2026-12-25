import type { IssueOption } from "../types";

/*
 * A building door, fob, or lock does not work, or management is changing them. This is not a
 * lockout by the landlord (that is the lockout notice). The ask that matters most: keep every
 * working key or fob on until each resident has a new one that works.
 */
export const accessIssue: IssueOption = {
  id: "access",
  label: "Doors, fobs, or locks not working",
  shortLabel: "Doors / fobs",
  fields: ["accessItem", "attachment"],
  notices: {
    A: {
      en: `I live at [ADDRESS].\nSince [START DATE], this does not work: [DOOR / FOB / LOCK].\nPlease tell me in writing when it will be fixed, and how residents can get in until then.\nPlease do not turn off any working key or fob until each resident has a new one that works.\n\n`,
      es: `Vivo en [ADDRESS].\nDesde el [START DATE], esto no funciona: [DOOR / FOB / LOCK].\nPor favor, dígame por escrito cuándo se va a reparar y cómo pueden entrar los residentes mientras tanto.\nPor favor, no desactive ninguna llave ni llavero electrónico que funcione hasta que cada residente tenga uno nuevo que funcione.\n\n`,
    },
    B: {
      en: `I first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThis still does not work: [DOOR / FOB / LOCK].\nPlease give the repair date and a way to get in until then.\n\n`,
      es: `Le escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nEsto todavía no funciona: [DOOR / FOB / LOCK].\nPor favor, indique la fecha de la reparación y una manera de entrar mientras tanto.\n\n`,
    },
    C: {
      en: `The problem started on [START DATE].\nI first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThis still does not work: [DOOR / FOB / LOCK].\nPlease give the repair date today.\nIf there is no repair date, the next normal step is to call 311.\n\n`,
      es: `El problema comenzó el [START DATE].\nLe escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nEsto todavía no funciona: [DOOR / FOB / LOCK].\nPor favor, indique hoy la fecha de la reparación.\nSi no hay una fecha de reparación, el siguiente paso habitual es llamar al 311.\n\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nThis does not work: [DOOR / FOB / LOCK].\nThis started on [START DATE].\nPlease tell me in writing when it will be fixed.\nPlease tell me how to get in until then.\nPlease keep old keys and fobs working until new ones work.\n\n`,
    B: `I live at [ADDRESS].\nThis still does not work: [DOOR / FOB / LOCK].\nThis started on [START DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease give the repair date.\n\n`,
    C: `I live at [ADDRESS].\nThis still does not work: [DOOR / FOB / LOCK].\nThis started on [START DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease give the repair date today.\nIf there is no repair date, the next normal step is to call 311.\n\n`,
  },
};
