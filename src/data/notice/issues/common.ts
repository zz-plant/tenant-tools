import type { IssueOption } from "../types";

export const commonIssue: IssueOption = {
  id: "common",
  label: "Elevator / common areas",
  shortLabel: "Elevator / common areas",
  fields: ["commonArea", "attachment"],
  rentCredit: true,
  canvass: true,
  notices: {
    A: {
      en: `I live at [ADDRESS].\nThere is a problem in a common area: [ELEVATOR / GARAGE DOOR / HALL LIGHTS / TRASH ROOM].\nIt started on [START DATE].\nPlease tell me the date and time of the repair.\n\n`,
      es: `Vivo en [ADDRESS].\nHay un problema en un área común: [ELEVATOR / GARAGE DOOR / HALL LIGHTS / TRASH ROOM].\nComenzó el [START DATE].\nPor favor, dígame la fecha y la hora de la reparación.\n\n`,
      hi: `नमस्ते,\n\nमैं [ADDRESS] में रहता/रहती हूँ।\n[ELEVATOR / GARAGE DOOR / HALL LIGHTS / TRASH ROOM] में समस्या है।\nयह [START DATE] को शुरू हुई।\nकृपया बताएं कि इसे कब ठीक किया जाएगा।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nMieszkam pod adresem [ADDRESS].\nJest problem z [ELEVATOR / GARAGE DOOR / HALL LIGHTS / TRASH ROOM].\nProblem zaczął się [START DATE].\nProszę powiedzieć, kiedy zostanie naprawione.\n\nDziękuję,\n`,
    },
    B: {
      en: `I first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThe problem in the common area is still not fixed.\nPlease tell me the repair date.\n\n`,
      es: `Le escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nEl problema en el área común todavía no está resuelto.\nPor favor, dígame la fecha de la reparación.\n\n`,
      hi: `नमस्ते,\n\nमैंने [DATE OF FIRST MESSAGE] को साझा क्षेत्र की समस्या के बारे में लिखा था।\nयह अभी भी ठीक नहीं है।\nकृपया मरम्मत की तारीख बताएं।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nPisałem/am do Państwa [DATE OF FIRST MESSAGE] w sprawie części wspólnych.\nNadal nie jest naprawione.\nProszę podać datę naprawy.\n\nDziękuję,\n`,
    },
    C: {
      en: `The problem in the common area started on [START DATE].\nIt is still not fixed.\nPlease confirm the repair date today.\nIf there is still no repair date, the next normal step is to contact 311.\n\n`,
      es: `El problema en el área común comenzó el [START DATE].\nTodavía no está resuelto.\nPor favor, confirme hoy la fecha de la reparación.\nSi todavía no hay una fecha de reparación, el siguiente paso habitual es comunicarse con el 311.\n\n`,
      hi: `नमस्ते,\n\nसाझा क्षेत्र की समस्या [START DATE] को शुरू हुई और अब भी ठीक नहीं है।\nकृपया आज मरम्मत की तारीख की पुष्टि करें।\nयदि जल्द समाधान नहीं हुआ, तो मैं City (311) को रिपोर्ट करूंगा/करूंगी।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nProblem w częściach wspólnych zaczął się [START DATE] i nadal nie jest naprawiony.\nProszę dziś potwierdzić datę naprawy.\nJeśli nie zostanie szybko rozwiązany, skontaktuję się z miastem (311).\n\nDziękuję,\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nThere is a problem in a common area.\nThis started on [START DATE].\nPlease tell me the repair date.\n\n`,
    B: `I live at [ADDRESS].\nThere is a problem in a common area.\nIt is still not fixed.\nThis started on [START DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease tell me the repair date.\n\n`,
    C: `I live at [ADDRESS].\nThere is a problem in a common area.\nIt is still not fixed.\nThis started on [START DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease tell me the repair date today.\nIf there is no repair date, the next normal step is to call 311 for an inspection.\n\n`,
  },
};
