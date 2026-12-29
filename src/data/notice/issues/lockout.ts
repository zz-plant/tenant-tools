import type { IssueOption } from "../types";

/** Help to get before writing anything is in `rules/chicago/lockout_help.json`. The builder shows it first. */
export const lockoutIssue: IssueOption = {
  id: "lockout",
  label: "Locked out, or landlord shut off utilities",
  shortLabel: "Lockout",
  fields: ["lockoutAction", "eventDate", "attachment"],
  personal: {
    dateField: "eventDate",
    dateLabel: "Date it happened",
    emailSubject: "Access to my home and utilities",
    steps: [
      {
        label: "Get help first",
        unlockDay: 0,
        calendarLabel: "Get help with a lockout",
        detail: "Call 911 or 311, and a tenant hotline. The phone numbers are above the notice.",
      },
      {
        label: "Send the first notice",
        unlockDay: 0,
        calendarLabel: "Send first notice",
        detail: "Send a short written notice. Keep a copy. Write down the date and time you sent it.",
      },
      {
        label: "Send a follow-up",
        unlockDay: 1,
        calendarLabel: "Send follow-up notice",
        detail: "If you still cannot get in, or a utility is still off, call for help again and send a follow-up.",
      },
      {
        label: "Send a final reminder",
        unlockDay: 2,
        calendarLabel: "Send final reminder",
        detail: "If nothing has changed, send a final reminder. The next normal step after this is free legal help.",
      },
    ],
  },
  notices: {
    A: {
      en: `I live at [ADDRESS].\nThis happened on [DATE]: [WHAT HAPPENED].\nA landlord in Chicago may not lock out a tenant or shut off utilities to make the tenant leave (Municipal Code 5-12-160).\nPlease make sure today that I can get into my home and that the heat, water, gas, and electricity work.\nPlease confirm in writing that you will not lock me out or shut off utilities.\n\n`,
      es: `Hola,\n\nVivo en [ADDRESS].\nEsto ocurrió el [DATE]: [WHAT HAPPENED].\nEn Chicago, un propietario no puede impedir la entrada a un inquilino ni cortar los servicios para que se vaya (Código Municipal 5-12-160).\nPor favor asegúrese hoy de que yo pueda entrar a mi hogar y de que haya calefacción, agua, gas y electricidad.\nPor favor confirme por escrito que no me impedirá la entrada ni cortará los servicios.\n\nGracias,\n`,
      hi: `नमस्ते,\n\nमैं [ADDRESS] में रहता/रहती हूँ।\n[DATE] को यह हुआ: [WHAT HAPPENED]।\nChicago में मकान मालिक किरायेदार को घर से निकालने के लिए ताला बदलकर बाहर नहीं कर सकता और न ही यूटिलिटी बंद कर सकता है (Municipal Code 5-12-160)।\nकृपया आज ही सुनिश्चित करें कि मैं अपने घर में जा सकूँ और हीटिंग, पानी, गैस और बिजली चालू हों।\nकृपया लिखित में पुष्टि करें कि आप मुझे बाहर नहीं करेंगे या यूटिलिटी बंद नहीं करेंगे।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nMieszkam pod adresem [ADDRESS].\nDnia [DATE] stało się to: [WHAT HAPPENED].\nW Chicago właściciel nie może zablokować lokatorowi wejścia do mieszkania ani odciąć mediów, aby zmusić go do wyprowadzki (Kodeks miejski 5-12-160).\nProszę dopilnować dziś, abym mógł/mogła wejść do domu i aby działały ogrzewanie, woda, gaz i prąd.\nProszę pisemnie potwierdzić, że nie zablokują mi Państwo wejścia ani nie odetną mediów.\n\nDziękuję,\n`,
    },
    B: {
      en: `I live at [ADDRESS].\nThis happened on [DATE]: [WHAT HAPPENED].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI do not have your written answer.\nPlease make sure today that I can get into my home and that the heat, water, gas, and electricity work.\nPlease confirm in writing today that you will not lock me out or shut off utilities.\n\n`,
      es: `Hola,\n\nVivo en [ADDRESS].\nEsto ocurrió el [DATE]: [WHAT HAPPENED].\nLe escribí por primera vez sobre esto el [DATE OF FIRST MESSAGE].\nNo tengo su respuesta por escrito.\nPor favor asegúrese hoy de que yo pueda entrar a mi hogar y de que haya calefacción, agua, gas y electricidad.\nPor favor confirme hoy por escrito que no me impedirá la entrada ni cortará los servicios.\n\nGracias,\n`,
      hi: `नमस्ते,\n\nमैं [ADDRESS] में रहता/रहती हूँ।\n[DATE] को यह हुआ: [WHAT HAPPENED]।\nमैंने इस बारे में आपको पहली बार [DATE OF FIRST MESSAGE] को लिखा था।\nमुझे आपका लिखित उत्तर नहीं मिला है।\nकृपया आज ही सुनिश्चित करें कि मैं अपने घर में जा सकूँ और हीटिंग, पानी, गैस और बिजली चालू हों।\nकृपया आज लिखित में पुष्टि करें कि आप मुझे बाहर नहीं करेंगे या यूटिलिटी बंद नहीं करेंगे।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nMieszkam pod adresem [ADDRESS].\nDnia [DATE] stało się to: [WHAT HAPPENED].\nPierwszy raz pisałem/am do Państwa w tej sprawie [DATE OF FIRST MESSAGE].\nNie mam pisemnej odpowiedzi.\nProszę dopilnować dziś, abym mógł/mogła wejść do domu i aby działały ogrzewanie, woda, gaz i prąd.\nProszę dziś pisemnie potwierdzić, że nie zablokują mi Państwo wejścia ani nie odetną mediów.\n\nDziękuję,\n`,
    },
    C: {
      en: `I live at [ADDRESS].\nThis happened on [DATE]: [WHAT HAPPENED].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI still do not have your written answer.\nPlease make sure today that I can get into my home and that the heat, water, gas, and electricity work.\nPlease confirm in writing today that you will not lock me out or shut off utilities.\nIf I do not hear from you today, the next normal step is to ask a tenant group or legal aid for help.\n\n`,
      es: `Hola,\n\nVivo en [ADDRESS].\nEsto ocurrió el [DATE]: [WHAT HAPPENED].\nLe escribí por primera vez sobre esto el [DATE OF FIRST MESSAGE].\nTodavía no tengo su respuesta por escrito.\nPor favor asegúrese hoy de que yo pueda entrar a mi hogar y de que haya calefacción, agua, gas y electricidad.\nPor favor confirme hoy por escrito que no me impedirá la entrada ni cortará los servicios.\nSi no recibo su respuesta hoy, el siguiente paso habitual es pedir ayuda a un grupo de inquilinos o a asistencia legal.\n\nGracias,\n`,
      hi: `नमस्ते,\n\nमैं [ADDRESS] में रहता/रहती हूँ।\n[DATE] को यह हुआ: [WHAT HAPPENED]।\nमैंने इस बारे में आपको पहली बार [DATE OF FIRST MESSAGE] को लिखा था।\nमुझे अभी भी आपका लिखित उत्तर नहीं मिला है।\nकृपया आज ही सुनिश्चित करें कि मैं अपने घर में जा सकूँ और हीटिंग, पानी, गैस और बिजली चालू हों।\nकृपया आज लिखित में पुष्टि करें कि आप मुझे बाहर नहीं करेंगे या यूटिलिटी बंद नहीं करेंगे।\nयदि आज आपका उत्तर नहीं मिलता है, तो अगला सामान्य कदम किसी किरायेदार समूह या कानूनी सहायता से मदद लेना है।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nMieszkam pod adresem [ADDRESS].\nDnia [DATE] stało się to: [WHAT HAPPENED].\nPierwszy raz pisałem/am do Państwa w tej sprawie [DATE OF FIRST MESSAGE].\nNadal nie mam pisemnej odpowiedzi.\nProszę dopilnować dziś, abym mógł/mogła wejść do domu i aby działały ogrzewanie, woda, gaz i prąd.\nProszę dziś pisemnie potwierdzić, że nie zablokują mi Państwo wejścia ani nie odetną mediów.\nJeśli nie otrzymam dziś odpowiedzi, następnym standardowym krokiem jest zwrócenie się o pomoc do organizacji lokatorskiej lub pomocy prawnej.\n\nDziękuję,\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nThis happened on [DATE]: [WHAT HAPPENED].\nLandlords in Chicago may not lock out tenants or shut off utilities to make them leave.\nPlease make sure I can get into my home today.\nPlease make sure the heat, water, gas, and electricity work today.\nPlease confirm in writing that you will not lock me out or shut off utilities.\n\n`,
    B: `I live at [ADDRESS].\nThis happened on [DATE]: [WHAT HAPPENED].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI do not have your written answer.\nPlease make sure I can get into my home today.\nPlease make sure the heat, water, gas, and electricity work today.\nPlease confirm in writing that you will not lock me out or shut off utilities.\n\n`,
    C: `I live at [ADDRESS].\nThis happened on [DATE]: [WHAT HAPPENED].\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nI still do not have your written answer.\nPlease make sure I can get into my home today.\nPlease make sure the heat, water, gas, and electricity work today.\nPlease confirm in writing today that you will not lock me out or shut off utilities.\nIf there is no answer today, the next normal step is to ask a tenant group or legal aid.\n\n`,
  },
};
