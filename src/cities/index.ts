import { chicago } from "./chicago";

export type { CityPack, Issue311Guidance } from "./types";

/* The city this deployment serves. A second city adds its own folder and is picked here. */
export const city = chicago;

export type Issue311GuidanceId = keyof typeof city.service311.guidance;

export const issue311Guidance = city.service311.guidance;

export const hasIssue311Guidance = (issueId: string): issueId is Issue311GuidanceId =>
  Object.prototype.hasOwnProperty.call(issue311Guidance, issueId);
