/** Camera + highlight cycle: Germany → China → Iran → Germany … */
export const GLOBE_PRESENCE_PHASES = ["germany", "china", "iran"] as const;
export type GlobePresencePhase = (typeof GLOBE_PRESENCE_PHASES)[number];

export function nextGlobePresencePhase(phase: GlobePresencePhase): GlobePresencePhase {
  const i = GLOBE_PRESENCE_PHASES.indexOf(phase);
  return GLOBE_PRESENCE_PHASES[(i + 1) % GLOBE_PRESENCE_PHASES.length];
}

export type CountryFeature = {
  type: string;
  properties: Record<string, unknown> & { ISO_A2?: string };
  geometry?: { type: string };
};
