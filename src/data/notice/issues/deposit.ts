import type { IssueOption } from "../types";

/** The follow-up and final reminder open after the 45 days in RLTO 5-12-080(d). tests/personal-issues.test.ts compares them. */
export const depositIssue: IssueOption = {
  id: "deposit",
  label: "Security deposit not returned",
  shortLabel: "Deposit",
  fields: ["moveOutDate"],
  personal: {
    dateField: "moveOutDate",
    dateLabel: "Move-out date",
    emailSubject: "My security deposit",
    steps: [
      {
        label: "Ask for your deposit",
        unlockDay: 0,
        calendarLabel: "Ask for the security deposit",
        detail: "Send a short written request to the owner or manager. Keep a copy. Write down the date you sent it.",
      },
      {
        label: "Send a follow-up",
        unlockDay: 46,
        calendarLabel: "Send follow-up about the security deposit",
        detail: "If the deposit has not come after 45 days, send a follow-up. Include the date of your first message.",
      },
      {
        label: "Send a final reminder",
        unlockDay: 53,
        calendarLabel: "Send final reminder about the security deposit",
        detail:
          "If the deposit still has not come, send a final reminder. The next normal step after this is to ask a tenant group or legal aid.",
      },
    ],
    tips: [
      "Add your new mailing address to your email or letter, so the landlord knows where to send the deposit. You don't need to type it on this site.",
      "Keep your photos of the unit, and anything that shows the day you gave back the keys.",
    ],
  },
  notices: {
    A: {
      en: `I moved out of [ADDRESS] on [MOVE-OUT DATE].\nPlease return my security deposit and any interest required by local rules.\nIf you are keeping part of it, please send me the itemized list of charges and the receipts.\nPlease tell me the date you will send it.\n\n`,
      es: `Hola,\n\nMe mudé de [ADDRESS] el [MOVE-OUT DATE].\nPor favor devuelva mi depósito de seguridad y cualquier interés que exijan las reglas locales.\nSi va a quedarse con una parte, por favor envíeme la lista detallada de cargos y los recibos.\nPor favor dígame en qué fecha lo enviará.\n\nGracias,\n`,
      hi: `नमस्ते,\n\nमैंने [MOVE-OUT DATE] को [ADDRESS] खाली किया।\nकृपया मेरा सुरक्षा जमा और स्थानीय नियमों के अनुसार देय ब्याज वापस करें।\nयदि आप इसका कोई हिस्सा रख रहे हैं, तो कृपया शुल्कों की विस्तृत सूची और रसीदें भेजें।\nकृपया बताएं कि आप इसे किस तारीख को भेजेंगे।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nWyprowadziłem/am się z [ADDRESS] dnia [MOVE-OUT DATE].\nProszę o zwrot kaucji i odsetek wymaganych przez lokalne przepisy.\nJeśli zatrzymują Państwo jej część, proszę przesłać szczegółową listę potrąceń i rachunki.\nProszę podać datę wysłania.\n\nDziękuję,\n`,
    },
    B: {
      en: `I moved out of [ADDRESS] on [MOVE-OUT DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI have not received my security deposit.\nPlease return my security deposit and any interest required by local rules.\nPlease tell me the date you will send it.\n\n`,
      es: `Hola,\n\nMe mudé de [ADDRESS] el [MOVE-OUT DATE].\nLe escribí por primera vez sobre esto el [DATE OF FIRST MESSAGE].\nNo he recibido mi depósito de seguridad.\nPor favor devuelva mi depósito y cualquier interés que exijan las reglas locales.\nPor favor dígame en qué fecha lo enviará.\n\nGracias,\n`,
      hi: `नमस्ते,\n\nमैंने [MOVE-OUT DATE] को [ADDRESS] खाली किया।\nमैंने इस बारे में आपको पहली बार [DATE OF FIRST MESSAGE] को लिखा था।\nमुझे मेरा सुरक्षा जमा नहीं मिला है।\nकृपया मेरा सुरक्षा जमा और स्थानीय नियमों के अनुसार देय ब्याज वापस करें।\nकृपया बताएं कि आप इसे किस तारीख को भेजेंगे।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nWyprowadziłem/am się z [ADDRESS] dnia [MOVE-OUT DATE].\nPierwszy raz pisałem/am do Państwa w tej sprawie [DATE OF FIRST MESSAGE].\nNie otrzymałem/am kaucji.\nProszę o zwrot kaucji i odsetek wymaganych przez lokalne przepisy.\nProszę podać datę wysłania.\n\nDziękuję,\n`,
    },
    C: {
      en: `I moved out of [ADDRESS] on [MOVE-OUT DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI still have not received my security deposit.\nPlease tell me today the date you will send it.\nIf I do not get a date, the next normal step is to ask a tenant group or legal aid for help.\n\n`,
      es: `Hola,\n\nMe mudé de [ADDRESS] el [MOVE-OUT DATE].\nLe escribí por primera vez sobre esto el [DATE OF FIRST MESSAGE].\nTodavía no he recibido mi depósito de seguridad.\nPor favor dígame hoy en qué fecha lo enviará.\nSi no recibo una fecha, el siguiente paso habitual es pedir ayuda a un grupo de inquilinos o a asistencia legal.\n\nGracias,\n`,
      hi: `नमस्ते,\n\nमैंने [MOVE-OUT DATE] को [ADDRESS] खाली किया।\nमैंने इस बारे में आपको पहली बार [DATE OF FIRST MESSAGE] को लिखा था।\nमुझे अभी भी मेरा सुरक्षा जमा नहीं मिला है।\nकृपया आज बताएं कि आप इसे किस तारीख को भेजेंगे।\nयदि मुझे तारीख नहीं मिलती है, तो अगला सामान्य कदम किसी किरायेदार समूह या कानूनी सहायता से मदद लेना है।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nWyprowadziłem/am się z [ADDRESS] dnia [MOVE-OUT DATE].\nPierwszy raz pisałem/am do Państwa w tej sprawie [DATE OF FIRST MESSAGE].\nNadal nie otrzymałem/am kaucji.\nProszę podać dziś datę wysłania.\nJeśli nie otrzymam daty, następnym standardowym krokiem jest zwrócenie się o pomoc do organizacji lokatorskiej lub pomocy prawnej.\n\nDziękuję,\n`,
    },
  },
  simple: {
    A: `I moved out of [ADDRESS] on [MOVE-OUT DATE].\nPlease return my security deposit.\nIf you are keeping part of it, please send me a list of the charges.\nPlease tell me the date you will send it.\n\n`,
    B: `I moved out of [ADDRESS] on [MOVE-OUT DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI have not received my security deposit.\nPlease return my security deposit.\nPlease tell me the date you will send it.\n\n`,
    C: `I moved out of [ADDRESS] on [MOVE-OUT DATE].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI still have not received my security deposit.\nPlease tell me today when you will send it.\nIf there is no date, the next normal step is to ask a tenant group or legal aid.\n\n`,
  },
};
