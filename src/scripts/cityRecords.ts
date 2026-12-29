import { city } from "../cities";
import { formatAddress, parseAddress, type StreetAddress } from "../lib/cityRecords/address";
import { CityDataError, findBuilding, findStreet, readRecords, readStreets, type Building, type NearbyBuilding } from "../lib/cityRecords/lookup";
import { buildReport, type CityReport, type OpenGroup } from "../lib/cityRecords/report";
import { completes, suggestAddresses, type StreetRange } from "../lib/cityRecords/suggest";
import { formatTimelineDate } from "../lib/dateUtils";

/*
 * The City records page. The address stays after "#" in the page address. Browsers do not send that
 * part to a server, so a shared link works and this site still never gets the address.
 */

const data = city.openData;
const context = { data, fetch: (url: string, init?: RequestInit) => fetch(url, init) };

const page = document.querySelector<HTMLElement>("[data-city-records]");
const form = document.querySelector<HTMLFormElement>("[data-lookup-form]");
const input = document.querySelector<HTMLInputElement>("#city-records-address");
const suggestionList = document.querySelector<HTMLUListElement>("#city-records-suggestions");
const problem = document.querySelector<HTMLElement>("[data-lookup-problem]");
const status = document.querySelector<HTMLElement>("[data-lookup-status]");
const result = document.querySelector<HTMLElement>("[data-lookup-result]");

type Child = Node | string | null | false;

/** Builds an element. Text always goes in as text, never as HTML. */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; href?: string; type?: string; scope?: string; open?: boolean; local?: string } = {}, ...children: Child[]) => {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.type) node.setAttribute("type", props.type);
  if (props.scope) node.setAttribute("scope", props.scope);
  if (props.open) node.setAttribute("open", "");
  // A page on this site opens in the same tab. The address stays after "#", so it is not sent.
  if (props.local) node.setAttribute("href", props.local);
  if (props.href) {
    node.setAttribute("href", props.href);
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noreferrer");
  }
  node.append(...children.filter((child): child is Node | string => child !== null && child !== false));
  return node;
};

const button = (label: string, onClick: () => void, className = "button button-secondary button-compact") => {
  const node = el("button", { class: className, type: "button" }, label);
  node.addEventListener("click", onClick);
  return node;
};

const count = (value: number, one: string, many = `${one}s`) => `${value.toLocaleString("en-US")} ${value === 1 ? one : many}`;
const joinAnd = (values: string[]) =>
  values.length < 2 ? values.join("") : `${values.slice(0, -1).join(", ")}${values.length > 2 ? "," : ""} and ${values[values.length - 1]}`;

/** "1435, 1437 and 1441 W Albion Ave", and a second street after it. */
const listAddresses = (addresses: StreetAddress[]) => {
  const streets = new Map<string, number[]>();
  for (const address of addresses) {
    const street = formatAddress(address).replace(/^\d+ /, "");
    streets.set(street, [...(streets.get(street) ?? []), address.number]);
  }
  return joinAnd([...streets].map(([street, numbers]) => `${joinAnd([...new Set(numbers)].sort((a, b) => a - b).map(String))} ${street}`));
};

/* ---------- The parts of the page ---------- */

/** The answer to "is anything open?", before any list. */
const answer = (report: CityReport) => {
  const older = report.older.flatMap(({ items }) => items.flatMap(({ links }) => links)).length;
  const newer = report.open - older;
  const nothing = !report.latest && report.earlier.count === 0;
  const before = report.earlier.count > 0 && `The City also lists ${report.earlier.count} as open from before the present building.`;
  const words =
    report.open > 0
      ? [
          newer > 0
            ? `${newer === report.open ? (newer === 1 ? "It was" : "All were") : `${newer} ${newer === 1 ? "was" : "were"}`} cited since ${report.sinceYear}${newer === 1 ? "" : ", the newest"} on ${report.newestOpen}.`
            : `${report.open === 1 ? "It is" : "All are"} from before ${report.sinceYear}, so ${report.open === 1 ? "it" : "some"} may be out of date.`,
          newer > 0 && older > 0 && `The other ${older === 1 ? "one is" : `${older} are`} older.`,
          before,
          "The City can list a violation as open after the repair is done.",
        ]
      : nothing
        ? ["The City may have filed them under another address, or not inspected here."]
        : [report.latest && `The City last cited this building on ${report.latest.date}. Nothing from then is still listed as open.`, before];
  return el("div", { class: "city-records-answer" },
    report.open > 0
      ? el("p", { class: "city-records-verdict" }, el("strong", {}, report.open.toLocaleString("en-US")), ` open ${report.open === 1 ? "violation" : "violations"}`)
      : el("p", { class: "city-records-verdict" }, nothing ? "No violations on file" : "No open violations"),
    el("p", {}, words.filter(Boolean).join(" ")));
};

const topicSection = (report: CityReport) =>
  report.topics.length > 0
    ? el("div", { class: "city-records-topics" },
        el("h3", {}, report.recent.length > 0 && report.older.length > 0 ? `What the ones since ${report.sinceYear} are about` : report.open === 1 ? "What it is about" : "What they are about"),
        el("ul", {}, ...report.topics.map(({ topic, count: size }) => el("li", {}, el("span", {}, topic), " ", el("strong", {}, String(size))))))
    : null;

const fact = (value: string, label: string) => el("li", {}, el("strong", {}, value), el("span", {}, label));

const otherFacts = (report: CityReport) =>
  el("ul", { class: "city-records-facts" },
    report.complaints
      ? fact(report.complaints.count.toLocaleString("en-US"), `building ${report.complaints.count === 1 ? "complaint" : "complaints"} to 311 since ${report.sinceYear}${report.complaints.latest ? `, the latest on ${report.complaints.latest}` : ""}`)
      : fact("?", "Building complaints to 311 didn't load. The City's site didn't answer. Try again in a minute."),
    ...(report.hearings && report.permits
      ? [
          fact(report.hearings.count.toLocaleString("en-US"), `${report.hearings.count === 1 ? "hearing" : "hearings"} on building violations${report.hearings.earlier > 0 ? ` (${report.hearings.earlier} from before the present building)` : ""}`),
          fact(report.permits.count.toLocaleString("en-US"), `building ${report.permits.count === 1 ? "permit" : "permits"}${report.permits.latest ? `, the latest on ${report.permits.latest}` : ""}`),
        ]
      : [fact("?", "Hearings and permits didn't load. The City's site didn't answer. Try again in a minute.")]));

/** A long list that opens with a tap. It opens by itself for printing (see `beforeprint` below). */
const fold = (summary: string, ...children: Child[]) =>
  el("details", { class: "helper-card city-records-fold" }, el("summary", {}, summary), el("div", { class: "helper-card-body" }, ...children));

/** Phones show each row as a block. The roles keep it a table for a screen reader. */
const asTable = (table: HTMLTableElement) => {
  table.setAttribute("role", "table");
  table.querySelectorAll("thead, tbody").forEach((part) => part.setAttribute("role", "rowgroup"));
  table.querySelectorAll("tr").forEach((row) => row.setAttribute("role", "row"));
  table.querySelectorAll("th").forEach((cell) => cell.setAttribute("role", "columnheader"));
  table.querySelectorAll("td").forEach((cell) => cell.setAttribute("role", "cell"));
  return table;
};

/** `short` runs the items together, so a long history stays readable. */
const openTable = (groups: OpenGroup[], severalAddresses: boolean, short = false) =>
  asTable(el("table", { class: `report-table city-records-table${short ? " city-records-short" : ""}` },
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Cited"), el("th", { scope: "col" }, "What the City cited"))),
    el("tbody", {}, ...groups.map((group) =>
      el("tr", {},
        el("td", {},
          el("strong", {}, group.date),
          el("span", { class: "city-records-sub" }, group.kinds.join(", ")),
          severalAddresses && el("span", { class: "city-records-sub" }, group.addresses.join(", "))),
        el("td", {},
          el("ul", {}, ...group.items.map((item) =>
            el("li", {}, item.words, item.links.length > 1 && ` (${item.links.length} records)`, " ",
              el("span", { class: "city-records-ids" }, ...item.links.flatMap((link, index) => [index > 0 && " ", el("a", { href: link.href }, link.id)])))))),
      ))),
  ));

const openSection = (report: CityReport) => {
  const several = new Set([...report.recent, ...report.older, ...report.earlier.groups].flatMap((group) => group.addresses)).size > 1;
  const size = (groups: OpenGroup[]) => groups.flatMap((group) => group.items.flatMap((item) => item.links)).length;
  return [
    report.recent.length > 0 && el("h3", {}, `Open violations since ${report.sinceYear}`),
    report.recent.length > 0 && openTable(report.recent, several),
    report.older.length > 0 && fold(`${count(size(report.older), "older open violation")}`,
      el("p", { class: "helper" }, `From before ${report.sinceYear}. Some may be out of date.`),
      openTable(report.older, several, true)),
    report.linked && report.earlier.count > 0 && fold(`${count(report.earlier.count, "open violation")} from before the present building`,
      el("p", { class: "helper" },
        `The City gave the permit for the present building on ${report.linked.permitDate}. ${report.earlier.count === 1 ? "This record is older, so it is" : `These ${report.earlier.count} records are older, so they are`} about what stood here before. The City still lists ${report.earlier.count === 1 ? "it" : "them"} as open.`),
      openTable(report.earlier.groups, several, true)),
  ];
};

const timelineSection = (report: CityReport) => {
  const missing = !report.complaints && el("p", { class: "helper-warning" }, "The 311 complaints didn't load, so this list has inspections only.");
  if (report.timeline.length === 0) {
    return [missing];
  }
  return [
    fold(`311 building complaints and inspections since ${report.sinceYear} (${report.timeline.length})`,
      missing,
      asTable(el("table", { class: "report-table city-records-table" },
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Date"), el("th", { scope: "col" }, "What happened"))),
        el("tbody", {}, ...report.timeline.map((entry) =>
          el("tr", {},
            el("td", {}, el("strong", {}, entry.date)),
            el("td", {}, entry.what, " ", el("span", { class: "city-records-ids" }, el("a", { href: entry.link.href }, entry.link.id))))))))),
  ];
};

const hearingSection = (report: CityReport) =>
  report.hearings && report.hearings.count > 0
    ? [
        fold(`Hearings on building violations (${report.hearings.count})`,
          asTable(el("table", { class: "report-table city-records-table" },
            el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Hearing date"), el("th", { scope: "col" }, "Result"))),
            el("tbody", {}, ...report.hearings.entries.map((entry) =>
              el("tr", {},
                el("td", {}, el("strong", {}, entry.date)),
                el("td", {}, entry.result, entry.earlier && ". This was before the present building.", " ", el("span", { class: "city-records-ids" }, el("a", { href: entry.href }, entry.docket))))))))),
      ]
    : [];

/** Record numbers are for checking a line against the City's site. They stay off the screen until asked for, and always print. */
const numbersButton = () => {
  const node = button("Show record numbers", () => {
    const shown = result?.toggleAttribute("data-show-ids") ?? false;
    node.textContent = shown ? "Hide record numbers" : "Show record numbers";
    node.setAttribute("aria-pressed", String(shown));
  });
  node.setAttribute("aria-pressed", "false");
  return el("p", { class: "no-print" }, node);
};

const limits = (report: CityReport, building: Building) =>
  el("section", { class: "city-records-limits" },
    el("h3", {}, "What these records can't show"),
    el("ul", {},
      el("li", {}, el("strong", {}, "Whether something was fixed. "), "“Open” and “closed” are the City's labels. An open violation may have been repaired since, and a closed 311 complaint doesn't prove a repair."),
      el("li", {}, el("strong", {}, "Every address. "),
        building.addresses.length > 1
          ? "The City can file one building under several addresses. If one is missing from the list at the top, its records are missing here too."
          : "The City can file one building under several addresses, often the side street of a corner building. This page covers only the address at the top."),
      el("li", {}, el("strong", {}, "Everything on file. "), "The City's tables leave out inspections that found nothing, 311 requests about heat, and court cases. Violations start in 2006."),
      el("li", {}, el("strong", {}, "Who complained. "), "The City doesn't publish that, or say which complaint led to which inspection."),
    ),
    el("p", { class: "helper" },
      "Each record has a number that opens it on the City's site. We put the City's short violation names into plain words, and the record has the City's wording. We leave out inspectors' notes, because they can name an apartment, and the names of owners. ",
      "Source: ", el("a", { href: data.siteUrl }, data.siteLabel), ". This isn't an official City document."),
    numbersButton(),
    report.cut && el("p", { class: "helper-warning" }, "This building has more records than this page can load, so some are missing."),
  );

const nearbyName = ({ addresses }: NearbyBuilding) =>
  addresses.length > 4 ? `${formatAddress(addresses[0])} and ${addresses.length - 1} more` : listAddresses(addresses);

/** Nearby addresses the resident can add. Only they know if one is their building. */
const nearbyChoices = (building: Building, addAddress: (address: StreetAddress) => void) => [
  el("p", {}, "The City often files a corner building under its side street. These addresses are a few steps away and have violations on file. Add one only if it's part of the same building."),
  el("div", { class: "city-records-choices" }, ...building.nearby.map((entry) =>
    button(`Add ${nearbyName(entry)} (${count(entry.records, "record")})`, () => addAddress(entry.addresses[0])))),
];

/** Asked at the top when nothing is filed here, because the records may be at the side-street address. */
const nearbyQuestion = (building: Building, report: CityReport, addAddress: (address: StreetAddress) => void) => {
  if (building.propertyGroups.length > 0) {
    return null;
  }
  if (building.nearby.length === 0) {
    return building.nearbyChecked
      ? null
      : el("p", { class: "helper-warning no-print" }, "We couldn't check the addresses around this one. If your building is on a corner, look up its side-street address too.");
  }
  return el("div", { class: "evidence-warning no-print" },
    el("p", { class: "evidence-warning-title" }, `No violations are filed under ${report.addresses[0]}. Is your building also one of these?`),
    ...nearbyChoices(building, addAddress));
};

/** The addresses in one line. Why they belong together, and what to do when one is missing, opens with a tap. */
const addressSection = (building: Building, report: CityReport, addAddress: (address: StreetAddress) => void) => {
  const all = building.addresses.map(({ address }) => address);
  const missing = building.propertyGroups.length > 0 && building.nearby.length > 0;
  const added = building.addresses.some(({ because }) => because === "added");
  const why = report.linked
    ? el("p", {}, `The City's data doesn't join all of these addresses, so we joined them. ${report.linked.why} `, el("a", { href: report.linked.permit.href }, `Permit ${report.linked.permit.id}`))
    : all.length > 1 && el("p", {}, added ? "Some were added by the person who made this page. The City's property records or building map join the rest." : "The City's property records or building map join these addresses.");
  return [
    all.length > 1 && el("p", { class: "city-records-covers" }, `Covers ${listAddresses(all)}.`),
    (why || missing) && el("details", { class: "helper-card city-records-why" },
      el("summary", {}, why ? (missing ? "Why these addresses? Is one missing?" : "Why these addresses?") : "Is part of your building missing?"),
      el("div", { class: "helper-card-body" }, why,
        missing && el("div", { class: "no-print" }, ...nearbyChoices(building, addAddress)))),
  ];
};

const showReport = (building: Building, report: CityReport, addAddress: (address: StreetAddress) => void) => {
  const heading = el("h2", {}, `City records for ${report.addresses[0]}`);
  heading.tabIndex = -1;
  result?.removeAttribute("data-show-ids");
  result?.replaceChildren(
    ...[
      heading,
      nearbyQuestion(building, report, addAddress),
      answer(report),
      topicSection(report),
      otherFacts(report),
      ...addressSection(building, report, addAddress),
      el("div", { class: "report-actions no-print" },
        el("a", { class: "button button-secondary button-compact", local: `/#${new URLSearchParams([["address", report.addresses[0]]])}` }, "Write a notice for this building"),
        button("Look up another address", askAgain),
        button("Print or save as PDF", () => window.print())),
      ...openSection(report),
      ...timelineSection(report),
      ...hearingSection(report),
      limits(report, building),
      el("p", { class: "helper no-print" }, "Before you share or print this page: it shows when people called 311. The City doesn't say who called, but in a small building someone may guess."),
      el("p", { class: "helper" }, `Looked up on ${formatTimelineDate(new Date().toISOString())}.`),
    ].filter((node): node is HTMLElement => node instanceof HTMLElement)
  );
  // The answer takes the place of the form, so it is at the top of a phone screen.
  page?.setAttribute("data-has-result", "");
  window.scrollTo(0, 0);
  // Moves a screen reader to the result, and closes the keyboard on a phone.
  heading.focus({ preventScroll: true });
};

/** Brings the form back with the last address selected, so typing replaces it. */
const askAgain = () => {
  turn += 1;
  page?.removeAttribute("data-has-result");
  result?.replaceChildren();
  say();
  window.scrollTo(0, 0);
  input?.focus({ preventScroll: true });
  input?.select();
};

// A closed list would be missing from the paper.
let openedForPrint: HTMLDetailsElement[] = [];
window.addEventListener("beforeprint", () => {
  openedForPrint = [...(result?.querySelectorAll<HTMLDetailsElement>("details:not([open])") ?? [])];
  openedForPrint.forEach((details) => (details.open = true));
});
window.addEventListener("afterprint", () => {
  openedForPrint.forEach((details) => (details.open = false));
  openedForPrint = [];
});

/* ---------- Looking up ---------- */

const say = (...children: Child[]) => status?.replaceChildren(...children.filter((child): child is Node | string => child !== null && child !== false));

/** A problem with what was typed shows next to the box, and the box is ready to fix it. */
const sayProblem = (message = "") => {
  if (problem) problem.textContent = message;
  if (message) {
    input?.setAttribute("aria-invalid", "true");
    input?.focus();
  } else {
    input?.removeAttribute("aria-invalid");
  }
};

const chooseStreet = (title: string, choices: StreetAddress[], pick: (address: StreetAddress) => void) =>
  say(el("p", {}, title), el("div", { class: "city-records-choices" }, ...choices.map((address) => button(formatAddress(address), () => pick(address)))));

let turn = 0;
/** Most lookups take one to three seconds. After this long the page says that the City's site is slow. */
const SLOW_MS = 6_000;

const lookUp = async (typed: string, added: string[]) => {
  const mine = ++turn;
  const current = () => mine === turn;
  result?.replaceChildren();
  page?.removeAttribute("data-has-result");
  closeSuggestions();
  sayProblem();
  say();
  const parsed = parseAddress(typed);
  if (!parsed.ok) {
    sayProblem(parsed.problem === "no-number" ? "Add the building number, like 1435 W Albion Ave." : "Add the street name, like 1435 W Albion Ave.");
    return;
  }
  say(el("p", { class: "city-records-wait" }, "Checking the City's records…"));
  const slow = setTimeout(() => {
    if (current()) say(el("p", { class: "city-records-wait" }, "Still checking. The City's site is slow right now."));
  }, SLOW_MS);
  try {
    const street = await findStreet(context, parsed.address);
    if (!current()) return;
    if (street.kind === "none") {
      if (street.similar.length > 0) {
        chooseStreet("We couldn't find that street. Did you mean one of these?", street.similar, (address) => start(formatAddress(address), added));
      } else {
        say();
        sayProblem(`We couldn't find that street in ${city.name}. Check the spelling.`);
      }
      return;
    }
    if (street.kind === "choose") {
      chooseStreet("Which one?", street.choices, (address) => start(formatAddress(address), added));
      return;
    }
    const seeds = [street.address];
    for (const extra of added) {
      const extraParsed = parseAddress(extra);
      const match = extraParsed.ok ? await findStreet(context, extraParsed.address) : null;
      if (match?.kind === "one") seeds.push(match.address);
    }
    const building = await findBuilding(context, seeds);
    const report = buildReport(building, await readRecords(context, building), data, new Date());
    if (!current()) return;
    say(el("p", { class: "visually-hidden" }, `Records for ${report.addresses[0]} are below.`));
    showReport(building, report, (address) => start(formatAddress(street.address), [...added, formatAddress(address)]));
  } catch (error) {
    if (!current()) return;
    say(
      el("p", { class: "helper-warning" }, error instanceof CityDataError ? "The City's site didn't answer, so we can't show anything for this address yet." : "Something went wrong on this page."),
      button("Try again", () => void lookUp(typed, added)),
    );
    if (!(error instanceof CityDataError)) console.error(error);
  } finally {
    clearTimeout(slow);
  }
};

const start = (typed: string, added: string[] = []) => {
  if (input) input.value = typed;
  const params = new URLSearchParams([["address", typed], ...added.map((address) => ["also", address])]);
  // replaceState leaves one entry in the history, so Quick exit leaves none of the lookups behind.
  history.replaceState(null, "", `#${params}`);
  void lookUp(typed, added);
};

const startFromLink = () => {
  const params = new URLSearchParams(location.hash.slice(1));
  const typed = params.get("address")?.slice(0, 80);
  if (typed) {
    if (input) input.value = typed;
    void lookUp(typed, params.getAll("also").slice(0, 5));
  }
};

/* ---------- Suggestions while typing ---------- */

let streets: StreetRange[] = [];
let streetsAsked = false;
let suggestions: StreetAddress[] = [];
let active = -1;

/** Reads the street list once, when the resident goes to the box. Without it the form still works. */
const loadStreets = async () => {
  if (streetsAsked) return;
  streetsAsked = true;
  try {
    streets = await readStreets(context);
    if (document.activeElement === input) suggest();
  } catch {
    streetsAsked = false;
  }
};

const closeSuggestions = () => {
  suggestions = [];
  active = -1;
  suggestionList?.replaceChildren();
  suggestionList?.toggleAttribute("hidden", true);
  input?.setAttribute("aria-expanded", "false");
  input?.removeAttribute("aria-activedescendant");
};

const pick = (address: StreetAddress) => start(formatAddress(address));

const suggest = () => {
  closeSuggestions();
  if (!input || !suggestionList) return;
  suggestions = suggestAddresses(input.value, streets, data.streetAliases);
  if (suggestions.length === 0) return;
  suggestionList.replaceChildren(...suggestions.map((address, index) => {
    const option = el("li", {}, formatAddress(address));
    option.id = `city-records-suggestion-${index}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    // The box keeps focus on a press, so the list is still there when the tap ends.
    option.addEventListener("pointerdown", (event) => event.preventDefault());
    option.addEventListener("click", () => pick(address));
    return option;
  }));
  suggestionList.toggleAttribute("hidden", false);
  input.setAttribute("aria-expanded", "true");
};

const moveTo = (index: number) => {
  active = (index + suggestions.length) % suggestions.length;
  [...(suggestionList?.children ?? [])].forEach((option, at) => option.setAttribute("aria-selected", String(at === active)));
  input?.setAttribute("aria-activedescendant", `city-records-suggestion-${active}`);
};

input?.addEventListener("focus", () => void loadStreets());
input?.addEventListener("input", () => {
  sayProblem();
  void loadStreets();
  suggest();
});
input?.addEventListener("blur", () => closeSuggestions());
input?.addEventListener("keydown", (event) => {
  if (suggestions.length === 0) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    moveTo(event.key === "ArrowDown" ? active + 1 : active === -1 ? -1 : active - 1);
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeSuggestions();
  }
});

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const typed = input?.value.trim() ?? "";
  if (!typed) {
    sayProblem("Type the building's address, like 1435 W Albion Ave.");
    return;
  }
  // "1435 alb" is enough when only one street fits it.
  const matches = suggestAddresses(typed, streets, data.streetAliases);
  const chosen = suggestions[active] ?? (matches.length === 1 && completes(typed, matches[0]) ? matches[0] : undefined);
  if (chosen) pick(chosen);
  else start(typed);
});
window.addEventListener("hashchange", startFromLink);
startFromLink();
