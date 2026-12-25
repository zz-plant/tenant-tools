import type { IssueOption } from "../types";

/** Building work (cleaning, repairs, contractors) damaged something the resident owns. Facts and dates only. */
export const damageIssue: IssueOption = {
  id: "damage",
  label: "Damage from building work",
  shortLabel: "Damage",
  fields: ["damagedItem", "attachment"],
  notices: {
    A: {
      en: `I live at [ADDRESS].\nOn [START DATE], building work caused damage.\nWhat was damaged: [WHAT WAS DAMAGED].\nPhotos: [PHOTO/VIDEO].\nPlease tell me in writing how this will be fixed or paid for.\n\n`,
      es: `Vivo en [ADDRESS].\nEl [START DATE], unas obras en el edificio causaron daños.\nLo que se dañó: [WHAT WAS DAMAGED].\nFotos: [PHOTO/VIDEO].\nPor favor, dígame por escrito cómo se van a reparar o pagar estos daños.\n\n`,
    },
    B: {
      en: `I first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThe damage from building work on [START DATE] is not fixed or paid for.\nWhat was damaged: [WHAT WAS DAMAGED].\nPlease answer my first message in writing.\n\n`,
      es: `Le escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nLos daños por las obras en el edificio del [START DATE] no se han reparado ni pagado.\nLo que se dañó: [WHAT WAS DAMAGED].\nPor favor, responda por escrito a mi primer mensaje.\n\n`,
    },
    C: {
      en: `Building work on [START DATE] caused damage.\nI first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThe damage is still not fixed or paid for.\nI have not received a written answer.\nPlease answer in writing.\nIf there is no answer, the next normal step is to ask a tenant group or legal aid for advice.\n\n`,
      es: `Unas obras en el edificio causaron daños el [START DATE].\nLe escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nLos daños todavía no se han reparado ni pagado.\nNo he recibido una respuesta por escrito.\nPor favor, responda por escrito.\nSi no hay respuesta, el siguiente paso habitual es pedir consejo a un grupo de inquilinos o a un servicio de asistencia legal.\n\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nBuilding work on [START DATE] caused damage.\nWhat was damaged: [WHAT WAS DAMAGED].\nPlease tell me in writing how it will be fixed or paid for.\n\n`,
    B: `I live at [ADDRESS].\nThe damage from [START DATE] is not fixed.\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease answer in writing.\n\n`,
    C: `I live at [ADDRESS].\nThe damage from [START DATE] is not fixed.\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI have no written answer.\nPlease answer in writing.\nIf there is no answer, the next normal step is to ask a tenant group or legal aid for advice.\n\n`,
  },
};
