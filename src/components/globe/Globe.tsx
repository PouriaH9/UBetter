"use client";

import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import ThreeGlobe from "three-globe";

import type { CountryFeature } from "./globe-types";
import { CHINA_CENTROID, GERMANY_CENTROID, IRAN_CENTROID } from "./constants";

type HighlightedLand = "ir" | "cn" | "de";

/** Official flag palettes (same hexes as locale switcher). */
const IR_GREEN = "#239F40";
const IR_WHITE = "#FFFFFF";
const IR_RED = "#DA0000";
const DE_BLACK = "#000000";
const DE_RED = "#DD0000";
const DE_GOLD = "#FFCE00";
const CN_RED = "#DE2910";
const CN_YELLOW = "#FFDE00";

const IR_SIDE = "rgba(80,16,12,0.78)";
const IR_STROKE = "#f4fff8";
const DE_SIDE = "rgba(28,12,8,0.86)";
const DE_STROKE = "#FFCE00";
const CN_SIDE = "rgba(120,28,14,0.74)";
const CN_STROKE = "#FFDE00";
const TRANSPARENT = "rgba(0,0,0,0)";
/** World outlines — bright enough for subtle bloom on edges only. */
const WORLD_STROKE = "rgba(158,255,92,0.78)";

/** Animated dash strand width (FatLine linewidth, ~px). */
const CONNECTOR_LINE_PX = 1.95;

/** Soft underlay: match dash rhythm (avoid one solid dark band under dotted line). Thin stroke + low alpha. */
const CONNECTOR_SHADOW_STROKE_PX = 2.08;

/** Fraction of globe radius — tuck shadow spline slightly under foreground dashes */
const CONNECTOR_SHADOW_ALT_OFFSET = -0.006;

type ConnectorPathDatum = {
  points: PathLLA[];
  color: string;
  stroke: number;
  dashLength: number;
  dashGap: number;
  dashAnimateTime: number;
  dashInitialGap: number;
};

function offsetPathAltitude(points: PathLLA[], delta: number): PathLLA[] {
  return points.map(([lat, lng, alt]): PathLLA => [lat, lng, alt + delta]);
}

/** Samples along each presence arc — dense enough that the path reads as one smooth curve */
const PATH_SMOOTH_SEGMENTS = 72;

/** `three-globe` path points: `[lat, lng, alt]` (altitudes = fraction of globe radius, see lib). */
type PathLLA = readonly [lat: number, lng: number, alt: number];

type LatLng = { readonly lat: number; readonly lng: number };

/** Same convention as `GlobeScene` / `three-globe` polar placement */
function latLngToUnitDir(lat: number, lng: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(90 - lng);
  const sinPhi = Math.sin(phi);
  return new THREE.Vector3(
    sinPhi * Math.cos(theta),
    Math.cos(phi),
    sinPhi * Math.sin(theta),
  ).normalize();
}

function unitDirToLatLng(dir: THREE.Vector3): { lat: number; lng: number } {
  const v = dir.clone().normalize();
  const phiRad = Math.atan2(Math.hypot(v.x, v.z), v.y);
  const thetaRad = Math.atan2(v.z, v.x);
  return {
    lat: THREE.MathUtils.radToDeg(Math.PI / 2 - phiRad),
    lng: THREE.MathUtils.radToDeg(Math.PI / 2 - thetaRad),
  };
}

function slerpUnitDir(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 {
  const av = a.clone().normalize();
  const bv = b.clone().normalize();
  const omega = av.angleTo(bv);
  if (omega < 1e-5) return av.clone();
  const inv = 1 / Math.sin(omega);
  return new THREE.Vector3()
    .addScaledVector(av, Math.sin((1 - t) * omega) * inv)
    .addScaledVector(bv, Math.sin(t * omega) * inv)
    .normalize();
}

function smoothArcPathPoints(
  from: LatLng,
  to: LatLng,
  lngShift: number,
  endAlt: number,
  midAlt: number,
): PathLLA[] {
  const start = latLngToUnitDir(from.lat, from.lng + lngShift);
  const end = latLngToUnitDir(to.lat, to.lng + lngShift);
  const n = PATH_SMOOTH_SEGMENTS;
  const out: PathLLA[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const env = Math.sin(Math.PI * t) ** 2;
    const base = slerpUnitDir(start, end, t);
    const { lat, lng } = unitDirToLatLng(base);
    const alt = endAlt + (midAlt - endAlt) * env;
    out.push([lat, lng, alt]);
  }
  return out;
}

function clonePath(points: readonly PathLLA[]): PathLLA[] {
  return points.map((p) => [p[0], p[1], p[2]] as PathLLA);
}

function dashedConnectorPair(spline: PathLLA[]): ConnectorPathDatum[] {
  /** Larger value = slower marquee along the path (ms loop hint for `three-globe`). */
  const dashTravelMs = 16500;
  /** Dash / gap as fractions of path length (`three-globe`); larger gap ⇒ more air between dots. */
  const dashPiece = 0.024;
  const dashHole = 0.062;

  return [
    {
      points: offsetPathAltitude(spline, CONNECTOR_SHADOW_ALT_OFFSET),
      color: "rgba(0,0,0,0.17)",
      stroke: CONNECTOR_SHADOW_STROKE_PX,
      dashLength: dashPiece,
      dashGap: dashHole,
      dashAnimateTime: dashTravelMs,
      dashInitialGap: dashPiece * 0.08,
    },
    {
      points: clonePath(spline),
      color: "#f2f4f7",
      stroke: CONNECTOR_LINE_PX,
      dashLength: dashPiece,
      dashGap: dashHole,
      dashAnimateTime: dashTravelMs,
      dashInitialGap: 0,
    },
  ];
}

/** Dashed ribbons: Germany → China and China → Iran. */
function presenceConnectionPathData(): ConnectorPathDatum[] {
  const endAlt = 0.096;
  const midAlt = 0.139;
  const legs: [LatLng, LatLng][] = [
    [GERMANY_CENTROID, CHINA_CENTROID],
    [CHINA_CENTROID, IRAN_CENTROID],
  ];

  return legs.flatMap(([from, to]) =>
    dashedConnectorPair(smoothArcPathPoints(from, to, 0, endAlt, midAlt)),
  );
}

function iso(d: CountryFeature): string | undefined {
  const v = d.properties?.ISO_A2;
  return typeof v === "string" && v !== "-99" && v.length === 2 ? v : undefined;
}

function highlightedLand(code: string | undefined): HighlightedLand | null {
  if (code === "IR") return "ir";
  if (code === "CN") return "cn";
  if (code === "DE") return "de";
  return null;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  nearest = false,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.generateMipmaps = !nearest;
  tex.needsUpdate = true;
  return tex;
}

function stripeFlagTexture(bands: readonly string[]): THREE.CanvasTexture {
  return makeCanvasTexture(
    8,
    bands.length * 8,
    (ctx, w, h) => {
      const bandH = h / bands.length;
      bands.forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, i * bandH, w, bandH + 0.5);
      });
    },
    true,
  );
}

/** Compact 5-star cluster, nudged from the canton toward China's geographic center. */
const CN_STAR_SCALE = 0.42;
/** 0 = official canton, 1 = texture center */
const CN_STAR_CENTER_MIX = 0.46;
/** Extra canvas +y (south on the globe) as a fraction of texture height. */
const CN_STAR_DOWN = 0.08;

type ChinaStar = { u: number; v: number; ru: number; rv: number; rot: number };

function chinaStarLayout(): ChinaStar[] {
  const W = 30;
  const H = 20;
  const cantonX = 5;
  const cantonY = 5;
  const lx = cantonX + (W * 0.5 - cantonX) * CN_STAR_CENTER_MIX;
  const ly = cantonY + (H * 0.5 - cantonY) * CN_STAR_CENTER_MIX + H * CN_STAR_DOWN;
  const s = CN_STAR_SCALE;
  const toUv = (x: number, y: number) => ({ u: x / W, v: 1 - y / H });
  const large = toUv(lx, ly);
  const stars: ChinaStar[] = [
    { u: large.u, v: large.v, ru: (3 * s) / W, rv: (3 * s) / H, rot: 0 },
  ];
  const small: [number, number][] = [
    [10, 2],
    [12, 4],
    [12, 7],
    [10, 9],
  ];
  for (const [sxu, syu] of small) {
    const sx = lx + (sxu - cantonX) * s;
    const sy = ly + (syu - cantonY) * s;
    const uv = toUv(sx, sy);
    const ru = s / W;
    const rv = s / H;
    const pdx = (large.u - uv.u) / ru;
    const pdy = (large.v - uv.v) / rv;
    stars.push({ u: uv.u, v: uv.v, ru, rv, rot: Math.atan2(pdx, pdy) });
  }
  return stars;
}

function linearColor(hex: string): THREE.Color {
  return new THREE.Color(hex).convertSRGBToLinear();
}

const CHINA_FLAG_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const CHINA_FLAG_FRAG = /* glsl */ `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif

uniform vec3 uRed;
uniform vec3 uYellow;
uniform float uOpacity;
uniform vec2 uCenters[5];
uniform float uRadiusU[5];
uniform float uRadiusV[5];
uniform float uRot[5];
varying vec2 vUv;

float sdStar5(in vec2 p, in float r, in float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-0.809016994375, -0.587785252292);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

float starField(vec2 uv) {
  float m = 0.0;
  for (int i = 0; i < 5; i++) {
    vec2 p = vec2((uv.x - uCenters[i].x) / uRadiusU[i], (uv.y - uCenters[i].y) / uRadiusV[i]);
    float c = cos(uRot[i]);
    float s = sin(uRot[i]);
    vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    float d = sdStar5(q, 1.0, 0.382);
    float aa = max(fwidth(d) * 0.55, 1e-4);
    m = max(m, 1.0 - smoothstep(-aa, aa, d));
  }
  return clamp(m, 0.0, 1.0);
}

void main() {
  vec3 col = mix(uRed, uYellow, starField(vUv));
  gl_FragColor = vec4(col, uOpacity);
}
`;

function chinaFlagCapMaterial(): THREE.ShaderMaterial {
  const stars = chinaStarLayout();
  return new THREE.ShaderMaterial({
    uniforms: {
      uRed: { value: linearColor(CN_RED) },
      uYellow: { value: linearColor(CN_YELLOW) },
      uOpacity: { value: 0.92 },
      uCenters: { value: stars.map((st) => new THREE.Vector2(st.u, st.v)) },
      uRadiusU: { value: stars.map((st) => st.ru) },
      uRadiusV: { value: stars.map((st) => st.rv) },
      uRot: { value: stars.map((st) => st.rot) },
    },
    vertexShader: CHINA_FLAG_VERT,
    fragmentShader: CHINA_FLAG_FRAG,
    side: THREE.DoubleSide,
    depthWrite: true,
    transparent: true,
    toneMapped: false,
  });
}

function flagCapMaterial(map: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map,
    side: THREE.DoubleSide,
    depthWrite: true,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
}

type LandLook = {
  cap: THREE.Material;
  side: string;
  stroke: string;
};

function buildLandLooks(): Record<HighlightedLand, LandLook> {
  return {
    ir: {
      cap: flagCapMaterial(stripeFlagTexture([IR_GREEN, IR_WHITE, IR_RED])),
      side: IR_SIDE,
      stroke: IR_STROKE,
    },
    de: {
      cap: flagCapMaterial(stripeFlagTexture([DE_BLACK, DE_RED, DE_GOLD])),
      side: DE_SIDE,
      stroke: DE_STROKE,
    },
    cn: {
      cap: chinaFlagCapMaterial(),
      side: CN_SIDE,
      stroke: CN_STROKE,
    },
  };
}

type GlobeMeshProps = {
  polygons: CountryFeature[];
};

/**
 * ThreeGlobe: DE/CN/IR polygons with flag fills — dashed DE→CN and CN→IR connectors.
 */
export function Globe({ polygons }: GlobeMeshProps) {
  const globe = useMemo(
    () =>
      new ThreeGlobe({ waitForGlobeReady: false, animateIn: false }).showGlobe(true).showAtmosphere(false),
    [],
  );

  const landLooks = useMemo(() => buildLandLooks(), []);

  useLayoutEffect(() => {
    const matte = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#050507"),
      roughness: 0.96,
      metalness: 0.06,
      emissive: new THREE.Color("#020206"),
      emissiveIntensity: 0.52,
      envMapIntensity: 0,
    });

    globe
      .globeMaterial(matte)
      .globeCurvatureResolution(5)
      .polygonsData(polygons as object[])
      .polygonGeoJsonGeometry("geometry")
      .polygonAltitude((d) => (highlightedLand(iso(d as CountryFeature)) ? 0.016 : 0.004))
      .polygonCapCurvatureResolution((d) => {
        const h = highlightedLand(iso(d as CountryFeature));
        if (h === "cn") return 7;
        if (h) return 4;
        return 3;
      })
      .polygonCapColor((d) => {
        const h = highlightedLand(iso(d as CountryFeature));
        if (h === "ir") return IR_GREEN;
        if (h === "cn") return CN_RED;
        if (h === "de") return DE_RED;
        return TRANSPARENT;
      })
      .polygonCapMaterial((d) => {
        const h = highlightedLand(iso(d as CountryFeature));
        return h ? landLooks[h].cap : (undefined as unknown as THREE.Material);
      })
      .polygonSideColor((d) => {
        const h = highlightedLand(iso(d as CountryFeature));
        return h ? landLooks[h].side : TRANSPARENT;
      })
      .polygonStrokeColor((d) => {
        const h = highlightedLand(iso(d as CountryFeature));
        return h ? landLooks[h].stroke : WORLD_STROKE;
      })
      .polygonsTransitionDuration(0)
      .arcsData([])
      .pathsData(presenceConnectionPathData())
      .pathPoints("points")
      .pathPointLat((p: PathLLA) => p[0])
      .pathPointLng((p: PathLLA) => p[1])
      .pathPointAlt((p: PathLLA) => p[2])
      .pathColor("color")
      .pathStroke("stroke")
      .pathDashLength((d: object) => (d as ConnectorPathDatum).dashLength)
      .pathDashGap((d: object) => (d as ConnectorPathDatum).dashGap)
      .pathDashInitialGap((d: object) => (d as ConnectorPathDatum).dashInitialGap)
      .pathDashAnimateTime((d: object) => (d as ConnectorPathDatum).dashAnimateTime)
      .pathResolution(0.35)
      .pathTransitionDuration(0);
  }, [globe, polygons, landLooks]);

  return <primitive object={globe} dispose={null} />;
}
