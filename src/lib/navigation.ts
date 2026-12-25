export const buildAccessQuery = () => "";

export const buildLinkSuffix = (query: string) => (query ? `?${query}` : "");

export const buildBuildingDashboardUrl = ({
  buildingId,
}: {
  buildingId: string;
  accessKey?: string | null;
  stewardKey?: string | null;
}) => {
  const query = buildAccessQuery();
  return `/buildings/${encodeURIComponent(buildingId)}${buildLinkSuffix(query)}`;
};

export const buildSubmissionDetailsUrl = ({
  submissionId,
}: {
  submissionId: string;
  accessKey?: string | null;
  stewardKey?: string | null;
}) => {
  const query = buildAccessQuery();
  return `/submissions/${encodeURIComponent(submissionId)}${buildLinkSuffix(query)}`;
};

export type GroupTool = {
  href: string;
  label: string;
  /** Label in the row of tool links near the top of the dashboard on phones. */
  short: string;
  note: string;
};

/** The building dashboard's Group tools. Canvass, notice contacts, and steward tools are for stewards only. */
export const buildGroupTools = (buildingId: string, isSteward: boolean): GroupTool[] => {
  const base = buildBuildingDashboardUrl({ buildingId });
  return [
    { href: `${base}/meeting`, label: "Meeting report", short: "Meeting report", note: "One page to print for your next tenant meeting." },
    { href: `${base}/letter`, label: "Joint letter", short: "Joint letter", note: "One repair letter from everyone, with the number of households that signed." },
    { href: `${base}/311`, label: "Group 311 day", short: "311 day", note: "Pick a day for everyone to call 311." },
    { href: `${base}/export`, label: "Printable summary", short: "Printable summary", note: "Every record, ready to print for an inspector or legal aid." },
    { href: "/rights", label: "Your rights", short: "Your rights", note: "A short printable guide to Chicago tenant rules." },
    ...(isSteward
      ? [
          { href: `${base}/canvass`, label: "Canvass tally", short: "Canvass", note: "Keep count while you knock on doors. Only the counts are saved." },
          { href: `${base}/contacts`, label: "Who to send notices to", short: "Who to send notices to", note: "Save the owner, the manager, and the address for notices." },
          { href: "/steward", label: "Steward tools", short: "Steward tools", note: "Manage building keys and exports, or wipe a building's data in an emergency." },
        ]
      : []),
  ];
};

export type SiteSection = {
  href: string;
  label: string;
  /** One line under the link on the not-found page. */
  note: string;
};

/** The public pages, in the order the header lists them. */
export const SITE_SECTIONS: SiteSection[] = [
  { href: "/", label: "Notice builder", note: "Write a repair notice to management." },
  { href: "/rights", label: "Your rights", note: "A short printable guide to Chicago tenant rules." },
  { href: "/city-records", label: "City records", note: "Look up violations and 311 complaints for any Chicago address." },
  { href: "/kit", label: "Start a group", note: "A flyer and checklist for your first meeting." },
];

/** The header link for the page at `pathname`, or undefined when the page is not one of them. */
export const currentSiteSection = (pathname: string): SiteSection | undefined => {
  const path = pathname.replace(/\/+$/, "") || "/";
  return SITE_SECTIONS.find((section) => section.href === path);
};
