import { city } from "../cities";
import { formatAddress, parseAddress, type StreetAddress } from "../lib/cityRecords/address";
import { CityDataError, findBuilding, findStreet, readRecords, type Building, type NearbyBuilding } from "../lib/cityRecords/lookup";
import { buildReport, type CityReport, type OpenGroup } from "../lib/cityRecords/report";
import { formatTimelineDate } from "../lib/dateUtils";

/*
 * The City records page. The address stays after "#" in the page address. Browsers do not send that
 * part to a server, so a shared link works and this site still never gets the address.
 */

const data = city.openData;
const context = { data, fetch: (url: string, init?: RequestInit) => fetch(url, init) };

const form = document.querySelector<HTMLFormElement>("[data-lookup-form]");
const input = document.querySelector<HTMLInputElement>("#city-records-address");
const status = document.querySelector<HTMLElement>("[data-lookup-status]");
const result = document.querySelector<HTMLElement>("[data-lookup-result]");

type Child = Node | string | null | false;

/** Builds an element. Text always goes in as text, never as HTML. */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; href?: string; type?: string; scope?: string; open?: boolean } = {}, ...children: Child[]) => {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.type) node.setAttribute("type", props.type);
  if (props.scope) node.setAttribute("scope", props.scope);
  if (props.open) node.setAttribute("open", "");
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

const card = (value: string, label: string) =>
  el("div", { class: "city-records-card" }, el("strong", {}, value), el("span", {}, label));

const glance = (report: CityReport) =>
  el("div", { class: "city-records-glance" },
    report.latest || report.earlier.count > 0
      ? card(report.open.toLocaleString("en-US"), `${report.open === 1 ? "violation" : "violations"} the City lists as open${report.earlier.count > 0 ? `, and ${report.earlier.count} more from before the present building` : ""}`)
      : card("None", "violations on file here, open or fixed"),
    report.latest &&
      card(report.latest.date, `latest inspection with violations: ${report.latest.cited} cited, ${report.latest.open} still listed as open`),
    report.complaints
      ? card(report.complaints.count.toLocaleString("en-US"), `311 building ${report.complaints.count === 1 ? "complaint" : "complaints"} since ${report.sinceYear}${report.complaints.latest ? `, the latest on ${report.complaints.latest}` : ""}`)
      : card("Not loaded", "311 building complaints. The City's site didn't answer. Try again in a minute."),
    report.hearings && report.permits
      ? card(report.hearings.count.toLocaleString("en-US"), `hearing ${report.hearings.count === 1 ? "case" : "cases"} on building violations${report.hearings.earlier > 0 ? ` (${report.hearings.earlier} from before the present building)` : ""}, and ${report.permits.count === 0 ? "no building permits" : count(report.permits.count, "building permit")} on file${report.permits.latest ? `, the latest on ${report.permits.latest}` : ""}`)
      : card("Not loaded", "hearings and permits. The City's site didn't answer. Try again in a minute."),
  );

/** `short` runs the items together, so a long history stays readable. */
const openTable = (groups: OpenGroup[], severalAddresses: boolean, short = false) =>
  el("table", { class: `report-table city-records-table${short ? " city-records-short" : ""}` },
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Cited"), el("th", { scope: "col" }, "What the City cited"))),
    el("tbody", {}, ...groups.map((group) =>
      el("tr", {},
        el("td", {},
          el("strong", {}, group.date),
          el("span", { class: "city-records-sub" }, group.kinds.join(", ")),
          severalAddresses && el("span", { class: "city-records-sub" }, group.addresses.join(", "))),
        el("td", {},
          el("ul", {}, ...group.items.map((item) =>
            el("li", {}, item.words, " ",
              el("span", { class: "city-records-ids" }, ...item.links.flatMap((link, index) => [index > 0 && " ", el("a", { href: link.href }, link.id)])))))),
      ))),
  );

const openSection = (report: CityReport) => {
  const several = new Set([...report.recent, ...report.older, ...report.earlier.groups].flatMap((group) => group.addresses)).size > 1;
  const size = (groups: OpenGroup[]) => groups.flatMap((group) => group.items.flatMap((item) => item.links)).length;
  return [
    el("h3", {}, `Open violations cited since ${report.sinceYear}`),
    report.recent.length > 0 ? openTable(report.recent, several) : el("p", {}, "None on file."),
    report.older.length > 0 && el("h3", {}, "Older violations still listed as open"),
    report.older.length > 0 && el("p", { class: "helper" }, `${count(size(report.older), "record")} from before ${report.sinceYear}. Some may be out of date.`),
    report.older.length > 0 && openTable(report.older, several, true),
    report.linked && report.earlier.count > 0 && el("h3", {}, "Open violations from before the present building"),
    report.linked && report.earlier.count > 0 && el("p", { class: "helper" },
      `The City gave the permit for the present building on ${report.linked.permitDate}. ${report.earlier.count === 1 ? "This record is older, so it is" : `These ${report.earlier.count} records are older, so they are`} about what stood here before. The City still lists ${report.earlier.count === 1 ? "it" : "them"} as open.`),
    report.linked && report.earlier.count > 0 && openTable(report.earlier.groups, several, true),
  ];
};

const timelineSection = (report: CityReport) => [
  el("h3", {}, `311 building complaints and inspections since ${report.sinceYear}`),
  !report.complaints && el("p", { class: "helper-warning" }, "The 311 complaints didn't load, so this list has inspections only."),
  report.timeline.length === 0
    ? report.complaints && el("p", {}, "None on file.")
    : el("table", { class: "report-table city-records-table" },
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Date"), el("th", { scope: "col" }, "What happened"))),
        el("tbody", {}, ...report.timeline.map((entry) =>
          el("tr", {},
            el("td", {}, el("strong", {}, entry.date)),
            el("td", {}, entry.what, " ", el("span", { class: "city-records-ids" }, el("a", { href: entry.link.href }, entry.link.id))))))),
];

const hearingSection = (report: CityReport) =>
  report.hearings && report.hearings.count > 0
    ? [
        el("h3", {}, "Hearings on building violations"),
        el("table", { class: "report-table city-records-table" },
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Hearing date"), el("th", { scope: "col" }, "Result"))),
          el("tbody", {}, ...report.hearings.entries.map((entry) =>
            el("tr", {},
              el("td", {}, el("strong", {}, entry.date)),
              el("td", {}, entry.result, entry.earlier && ". This was before the present building.", " ", el("span", { class: "city-records-ids" }, el("a", { href: entry.href }, entry.docket))))))),
      ]
    : [];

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
      "To check a record, open its number. We put the City's short violation names into plain words, and the record has the City's wording. We leave out inspectors' notes, because they can name an apartment, and the names of owners. ",
      "Source: ", el("a", { href: data.siteUrl }, data.siteLabel), ". This isn't an official City document."),
    report.cut && el("p", { class: "helper-warning" }, "This building has more records than this page can load, so some are missing."),
  );

const nearbyName = ({ addresses }: NearbyBuilding) =>
  addresses.length > 4 ? `${formatAddress(addresses[0])} and ${addresses.length - 1} more` : listAddresses(addresses);

/** Nearby addresses the resident can add. Only they know if one is their building. */
const nearbySection = (building: Building, report: CityReport, addAddress: (address: StreetAddress) => void) => {
  const nothingFiled = building.propertyGroups.length === 0;
  if (building.nearby.length === 0) {
    return nothingFiled && !building.nearbyChecked
      ? el("p", { class: "helper-warning no-print" }, "We couldn't check the addresses around this one. If your building is on a corner, look up its side-street address too.")
      : null;
  }
  const body = [
    el("p", {}, "The City often files a corner building under its side street. These addresses are a few steps away and have violations on file. Add one only if it's part of the same building."),
    el("div", { class: "city-records-choices" }, ...building.nearby.map((entry) =>
      button(`Add ${nearbyName(entry)} (${count(entry.records, "record")})`, () => addAddress(entry.addresses[0])))),
  ];
  return nothingFiled
    ? el("div", { class: "evidence-warning no-print" },
        el("p", { class: "evidence-warning-title" }, `No violations are filed under ${report.addresses[0]}. Is your building also one of these?`), ...body)
    : el("details", { class: "helper-card no-print" },
        el("summary", {}, "Is part of your building missing?"), el("div", { class: "helper-card-body" }, ...body));
};

const addressLine = (building: Building, report: CityReport) => {
  const all = building.addresses.map(({ address }) => address);
  if (report.linked) {
    return `Covers ${listAddresses(all)}. The City's data doesn't join all of these addresses, so we joined them. ${report.linked.why}`;
  }
  if (all.length === 1) {
    return "Records filed under this one address.";
  }
  const added = building.addresses.some(({ because }) => because === "added");
  return `Covers ${listAddresses(all)}. ${added ? "Some were added by the person who made this page. The City's property records or building map join the rest." : "The City's property records or building map join these addresses."}`;
};

const showReport = (building: Building, report: CityReport, addAddress: (address: StreetAddress) => void) => {
  const nothing = report.earlier.count + report.open + report.complied + report.noEntry === 0;
  const heading = el("h2", {}, `City records for ${report.addresses[0]}, ${city.name}`);
  heading.tabIndex = -1;
  result?.replaceChildren(
    ...[
      el("header", { class: "report-header" },
        heading,
        el("p", {}, addressLine(building, report),
          report.linked && " ", report.linked && el("a", { href: report.linked.permit.href }, `Permit ${report.linked.permit.id}`)),
        el("p", {}, `Looked up on ${formatTimelineDate(new Date().toISOString())}.`)),
      nearbySection(building, report, addAddress),
      nothing && el("p", { class: "city-records-print-only" }, "No violations are filed under this address. The City may have filed them under another one."),
      el("div", { class: "report-actions no-print" },
        button("Print or save as PDF", () => window.print(), "button")),
      el("p", { class: "helper no-print" }, "Before you share this page: it shows when people called 311. The City doesn't say who called, but in a small building someone may guess."),
      glance(report),
      ...(nothing ? [] : openSection(report)),
      ...timelineSection(report),
      ...hearingSection(report),
      limits(report, building),
    ].filter((node): node is HTMLElement => node instanceof HTMLElement)
  );
  // Moves a screen reader to the result, and closes the keyboard on a phone.
  heading.focus();
};

/* ---------- Looking up ---------- */

const say = (...children: Child[]) => status?.replaceChildren(...children.filter((child): child is Node | string => child !== null && child !== false));

const chooseStreet = (title: string, choices: StreetAddress[], pick: (address: StreetAddress) => void) =>
  say(el("p", {}, title), el("div", { class: "city-records-choices" }, ...choices.map((address) => button(formatAddress(address), () => pick(address)))));

let turn = 0;

const lookUp = async (typed: string, added: string[]) => {
  const mine = ++turn;
  const current = () => mine === turn;
  result?.replaceChildren();
  const parsed = parseAddress(typed);
  if (!parsed.ok) {
    say(el("p", { class: "helper-warning" }, parsed.problem === "no-number" ? "Start with the building number, like 1435 W Albion Ave." : "Add the street name after the number, like 1435 W Albion Ave."));
    return;
  }
  say(el("p", {}, "Looking in the City's records…"));
  try {
    const street = await findStreet(context, parsed.address);
    if (!current()) return;
    if (street.kind === "none") {
      if (street.similar.length > 0) {
        chooseStreet("We couldn't find that street. Did you mean one of these?", street.similar, (address) => start(formatAddress(address), added));
      } else {
        say(el("p", { class: "helper-warning" }, `We couldn't find that street in ${city.name}. Check the spelling and try again.`));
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

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (input?.value.trim()) start(input.value.trim());
});
window.addEventListener("hashchange", startFromLink);
startFromLink();
