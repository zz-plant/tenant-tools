import type { IssueOption } from "../types";

export const buildingIssue: IssueOption = {
  id: "building",
  label: "Building-wide message",
  shortLabel: "Building-wide",
  fields: ["issueDescription", "attachment"],
  notices: {
    A: {
      en: `We are residents at [ADDRESS].\nMultiple residents report the same problem: [ISSUE].\nIt started around [START DATE].\nPlease send us the repair plan and the expected repair date.\n\nResidents of [ADDRESS]`,
      es: `Somos residentes de [ADDRESS].\nVarios residentes reportan el mismo problema: [ISSUE].\nComenzó alrededor del [START DATE].\nPor favor, envíenos el plan de reparación y la fecha prevista de la reparación.\n\nResidentes de [ADDRESS]`,
      hi: `नमस्ते,\n\nहम [ADDRESS] के निवासी हैं।\nकई निवासी एक ही समस्या की रिपोर्ट कर रहे हैं:\n[ISSUE].\n\nयह लगभग [START DATE] को शुरू हुआ।\nकृपया मरम्मत की योजना और अपेक्षित तारीख बताएं।\n\nधन्यवाद,\n[ADDRESS] के निवासी`,
      pl: `Dzień dobry,\n\nJesteśmy mieszkańcami [ADDRESS].\nWielu mieszkańców zgłasza ten sam problem:\n[ISSUE].\n\nProblem zaczął się około [START DATE].\nProszę podać plan naprawy i przewidywaną datę.\n\nDziękujemy,\nMieszkańcy [ADDRESS]`,
    },
    B: {
      en: `We first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThis is still not fixed: [ISSUE].\nPlease confirm the repair date today.\n\nResidents of [ADDRESS]`,
      es: `Le escribimos por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nEsto todavía no está resuelto: [ISSUE].\nPor favor, confirme hoy la fecha de la reparación.\n\nResidentes de [ADDRESS]`,
      hi: `नमस्ते,\n\nहमने [DATE OF FIRST MESSAGE] को [ISSUE] के बारे में लिखा था।\nयह अभी भी ठीक नहीं हुआ है।\nकृपया आज मरम्मत की तारीख की पुष्टि करें।\n\nधन्यवाद,\n[ADDRESS] के निवासी`,
      pl: `Dzień dobry,\n\nPisaliśmy [DATE OF FIRST MESSAGE] w sprawie [ISSUE].\nNadal nie jest naprawione.\nProsimy dziś potwierdzić datę naprawy.\n\nDziękujemy,\nMieszkańcy [ADDRESS]`,
    },
    C: {
      en: `We first messaged you about this problem on [DATE OF FIRST MESSAGE].\nThis is still not fixed: [ISSUE].\nIt started around [START DATE].\nMultiple residents still report this problem.\nPlease confirm the repair plan and repair date today.\nIf there is still no repair date, the next normal step is to contact 311.\n\nResidents of [ADDRESS]`,
      es: `Le escribimos por primera vez sobre este problema el [DATE OF FIRST MESSAGE].\nEsto todavía no está resuelto: [ISSUE].\nComenzó alrededor del [START DATE].\nVarios residentes todavía reportan este problema.\nPor favor, confirme hoy el plan y la fecha de la reparación.\nSi todavía no hay una fecha de reparación, el siguiente paso habitual es comunicarse con el 311.\n\nResidentes de [ADDRESS]`,
      hi: `नमस्ते,\n\nहमने [DATE OF FIRST MESSAGE] को [ISSUE] के बारे में लिखा था।\nयह समस्या लगभग [START DATE] को शुरू हुई और अब भी ठीक नहीं हुई है।\nकई निवासी अभी भी इस समस्या की रिपोर्ट कर रहे हैं।\nकृपया आज मरम्मत की योजना और मरम्मत की तारीख की पुष्टि करें।\nयदि अभी भी मरम्मत की तारीख नहीं मिलती है, तो अगला सामान्य कदम 311 से संपर्क करना है।\n\nधन्यवाद,\n[ADDRESS] के निवासी`,
      pl: `Dzień dobry,\n\nPisaliśmy [DATE OF FIRST MESSAGE] w sprawie [ISSUE].\nProblem zaczął się około [START DATE] i nadal nie jest naprawiony.\nWielu mieszkańców nadal zgłasza ten problem.\nProsimy dziś potwierdzić plan naprawy i datę naprawy.\nJeśli nadal nie będzie daty naprawy, następnym standardowym krokiem jest kontakt z miastem (311).\n\nDziękujemy,\nMieszkańcy [ADDRESS]`,
    },
  },
  simple: {
    A: `We are residents at [ADDRESS].\nThis is a problem for the whole building: [ISSUE].\nPlease send us the repair plan and date.\n\nResidents of [ADDRESS]`,
    B: `We are residents at [ADDRESS].\nThis is a problem for the whole building: [ISSUE].\nIt is still not fixed.\nThis started on [START DATE].\nWe first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease send us the repair plan and date.\n\nResidents of [ADDRESS]`,
    C: `We are residents at [ADDRESS].\nThis is a problem for the whole building: [ISSUE].\nIt is still not fixed.\nThis started on [START DATE].\nWe first messaged you about this on [DATE OF FIRST MESSAGE].\nPlease send us the repair plan and date today.\nIf there is no repair date, the next normal step is to call 311 for an inspection.\n\nResidents of [ADDRESS]`,
  },
};
