import type { IssueOption } from "../types";

/** A paid parking space or garage the resident cannot use. The notice asks; it never deducts. */
export const parkingIssue: IssueOption = {
  id: "parking",
  label: "Paid parking I cannot use",
  shortLabel: "Parking",
  fields: ["reason", "attachment"],
  rentCredit: true,
  notices: {
    A: {
      en: `I live at [ADDRESS].\nI pay for a parking space in the building.\nSince [START DATE], I cannot use it.\nReason: [REASON].\nPlease tell me in writing when I can use it again, or what credit will be given for the days I cannot use it.\n\n`,
      es: `Vivo en [ADDRESS].\nPago por un espacio de estacionamiento en el edificio.\nDesde el [START DATE], no puedo usarlo.\nMotivo: [REASON].\nPor favor, dígame por escrito cuándo podré usarlo otra vez, o qué crédito se dará por los días en que no puedo usarlo.\n\n`,
    },
    B: {
      en: `I first messaged you about this problem on [DATE OF FIRST MESSAGE].\nI still cannot use my parking space.\nReason: [REASON].\nPlease answer my first message in writing.\n\n`,
      es: `Le escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nTodavía no puedo usar mi espacio de estacionamiento.\nMotivo: [REASON].\nPor favor, responda por escrito a mi primer mensaje.\n\n`,
    },
    C: {
      en: `I have not been able to use my parking space since [START DATE].\nI first messaged you about this problem on [DATE OF FIRST MESSAGE].\nI have not received a written answer.\nPlease answer in writing.\nIf there is no answer, the next normal step is to ask a tenant group or legal aid for advice.\n\n`,
      es: `No he podido usar mi espacio de estacionamiento desde el [START DATE].\nLe escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nNo he recibido una respuesta por escrito.\nPor favor, responda por escrito.\nSi no hay respuesta, el siguiente paso habitual es pedir consejo a un grupo de inquilinos o a un servicio de asistencia legal.\n\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nI pay for parking here.\nSince [START DATE], I cannot use it.\nReason: [REASON].\nPlease tell me in writing when I can use it.\nOr tell me what credit I will get.\n\n`,
    B: `I live at [ADDRESS].\nI still cannot use my parking.\nThis started on [START DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease answer in writing.\n\n`,
    C: `I live at [ADDRESS].\nI still cannot use my parking.\nThis started on [START DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI have no written answer.\nPlease answer in writing.\nIf there is no answer, the next normal step is to ask a tenant group or legal aid for advice.\n\n`,
  },
};
