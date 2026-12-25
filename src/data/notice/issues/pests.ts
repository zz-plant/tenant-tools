import type { IssueOption } from "../types";

export const pestsIssue: IssueOption = {
  id: "pests",
  label: "Pests (roaches / rats / bedbugs)",
  shortLabel: "Pests",
  fields: ["pestType", "attachment"],
  canvass: true,
  notices: {
    A: {
      en: `I live at [ADDRESS].\nI saw [ROACHES/RATS/BEDBUGS] on [START DATE].\nThe problem is still happening.\nPlease schedule pest treatment and tell me the date and time.\nI can share photos if needed.\n\n`,
      es: `Vivo en [ADDRESS].\nVi [ROACHES/RATS/BEDBUGS] el [START DATE].\nEl problema continúa.\nPor favor, programe un tratamiento contra plagas y dígame la fecha y la hora.\nPuedo enviar fotos si es necesario.\n\n`,
      hi: `नमस्ते,\n\nमैं [ADDRESS] में रहता/रहती हूँ।\nमैंने [START DATE] को [ROACHES/RATS/BEDBUGS] देखा।\nसमस्या अभी भी हो रही है।\nकृपया कीट उपचार शेड्यूल करें और तारीख/समय बताएं।\nज़रूरत हो तो मैं फोटो साझा कर सकता/सकती हूँ।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nMieszkam pod adresem [ADDRESS].\nWidziałem/am [ROACHES/RATS/BEDBUGS] dnia [START DATE].\nProblem nadal występuje.\nProszę zaplanować zabieg i podać datę oraz godzinę.\nMogę udostępnić zdjęcia, jeśli potrzeba.\n\nDziękuję,\n`,
    },
    B: {
      en: `I first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThe pest problem is still not fixed.\nPlease tell me the date and time of the treatment.\n\n`,
      es: `Le escribí por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nEl problema de plagas todavía no está resuelto.\nPor favor, dígame la fecha y la hora del tratamiento.\n\n`,
      hi: `नमस्ते,\n\nमैंने [DATE OF FIRST MESSAGE] को कीटों के बारे में लिखा था।\nसमस्या अभी भी ठीक नहीं हुई है।\nकृपया उपचार की तारीख और समय बताएं।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nPisałem/am [DATE OF FIRST MESSAGE] w sprawie szkodników.\nProblem nadal nie jest rozwiązany.\nProszę podać datę i godzinę zabiegu.\n\nDziękuję,\n`,
    },
    C: {
      en: `The pest problem started on [START DATE].\nIt is still not fixed.\nPlease confirm the treatment date today.\nIf the treatment is not scheduled soon, I will contact the City (311).\n\n`,
      es: `El problema de plagas comenzó el [START DATE].\nTodavía no está resuelto.\nPor favor, confirme hoy la fecha del tratamiento.\nSi el tratamiento no se programa pronto, llamaré a la Ciudad (311).\n\n`,
      hi: `नमस्ते,\n\nकीटों की समस्या [START DATE] को शुरू हुई और अब भी ठीक नहीं हुई है।\nकृपया आज उपचार की तारीख की पुष्टि करें।\nयदि जल्द शेड्यूल नहीं हुआ, तो मैं City (311) से संपर्क करूंगा/करूंगी।\n\nधन्यवाद,\n`,
      pl: `Dzień dobry,\n\nProblem ze szkodnikami zaczął się [START DATE] i nadal nie jest rozwiązany.\nProszę dziś potwierdzić datę zabiegu.\nJeśli wkrótce nie zostanie zaplanowany, skontaktuję się z miastem (311).\n\nDziękuję,\n`,
    },
  },
  simple: {
    A: `I live at [ADDRESS].\nI saw pests on [START DATE].\nPlease schedule treatment and tell me the date.\n\n`,
    B: `I live at [ADDRESS].\nI saw pests on [START DATE].\nThe problem is still happening.\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease schedule treatment and tell me the date.\n\n`,
    C: `I live at [ADDRESS].\nI saw pests on [START DATE].\nThe problem is still happening.\nI first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease tell me the treatment date today.\nIf there is no treatment date, the next normal step is to call 311 for an inspection.\n\n`,
  },
};
