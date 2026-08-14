"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { GEOJSON_URL } from "@/components/globe/constants";
import {
  nextGlobePresencePhase,
  type CountryFeature,
  type GlobePresencePhase,
} from "@/components/globe/globe-types";

/** Section top at or below this (px from viewport top) = pin sticky globe. */
export const GLOBE_JOURNEY_ENTER_OFFSET_PX = 100;

/** Section top above this (px) while scrolling up = unpin / fade globe out (keep close to enter for a short exit). */
export const GLOBE_JOURNEY_EXIT_OFFSET_PX = 175;

/** Below scroll-stack sheets (20+) so content stays above the pinned globe. */
export const GLOBE_PINNED_Z_INDEX = 15;

type HomeGlobeJourneyValue = {
  isPinned: boolean;
  pin: () => void;
  unpin: () => void;
  showGlobeBackdrop: boolean;
  polygons: CountryFeature[] | null;
  presencePhase: GlobePresencePhase;
};

const HomeGlobeJourneyContext = createContext<HomeGlobeJourneyValue | null>(null);

function normalizeFeatures(raw: CountryFeature[]): CountryFeature[] {
  return raw.filter((f) => {
    const iso = f.properties?.ISO_A2;
    return typeof iso === "string" && iso.length === 2 && iso !== "AQ" && iso !== "-99";
  });
}

export function HomeGlobeJourneyProvider({ children }: { children: ReactNode }) {
  const [isPinned, setIsPinned] = useState(false);
  const [polygons, setPolygons] = useState<CountryFeature[] | null>(null);
  const [presencePhase, setPresencePhase] = useState<GlobePresencePhase>("germany");

  const pin = useCallback(() => setIsPinned(true), []);
  const unpin = useCallback(() => setIsPinned(false), []);
  const showGlobeBackdrop = isPinned;

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intervalMs = reduce ? 14000 : 7000;
    const id = window.setInterval(() => {
      setPresencePhase((p) => nextGlobePresencePhase(p));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(GEOJSON_URL);
        if (!res.ok) throw new Error(String(res.status));
        const gj = await res.json();
        const list = gj?.features as CountryFeature[] | undefined;
        if (alive && Array.isArray(list)) setPolygons(normalizeFeatures(list));
      } catch {
        /* graceful empty */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<HomeGlobeJourneyValue>(
    () => ({
      isPinned,
      pin,
      unpin,
      showGlobeBackdrop,
      polygons,
      presencePhase,
    }),
    [isPinned, pin, unpin, showGlobeBackdrop, polygons, presencePhase],
  );

  return (
    <HomeGlobeJourneyContext.Provider value={value}>{children}</HomeGlobeJourneyContext.Provider>
  );
}

export function useHomeGlobeJourneyOptional() {
  return useContext(HomeGlobeJourneyContext);
}
