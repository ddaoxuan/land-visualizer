// Data model for the plot planner: types, seed data, persistence, sharing and
// migration from the previous version of the app.

export type ElementType =
  | "dom" | "garaz" | "altana" | "szopa" | "wiata" | "szklarnia"
  | "taras" | "podjazd" | "sciezka" | "basen" | "plac"
  | "warzywnik" | "sad" | "drzewo" | "rabata" | "oczko" | "kompost"
  | "plot" | "szambo" | "studnia" | "pv" | "inne";

/**
 * Land-use category, used for the "Bilans działki" breakdown. "none" is left
 * out of the breakdown: fences, underground tanks and wells barely change how
 * the ground is used.
 */
export type Category = "zab" | "utw" | "upr" | "none";

/** Groups for the type picker. */
export type Group = "bud" | "naw" | "ziel" | "inst";
export const GROUPS: { k: Group; label: string }[] = [
  { k: "bud", label: "Budynki" },
  { k: "naw", label: "Nawierzchnie" },
  { k: "ziel", label: "Zieleń i woda" },
  { k: "inst", label: "Ogrodzenie i instalacje" },
];

export type PlotElement = {
  id: string;
  name: string;
  type: ElementType;
  /** Size in metres: w along the plot's width (x), h along its length (y). */
  w: number;
  h: number;
  /** Top-left corner, in metres from the plot's top-left corner. */
  x: number;
  y: number;
};

export type Layout = {
  id: string;
  name: string;
  /** Plot width and length in metres. */
  w: number;
  h: number;
  elements: PlotElement[];
};

export type Store = { layouts: Layout[]; currentId: string };

type TypeInfo = { label: string; short?: string; w: number; h: number; lift: number; cat: Category; group: Group; color: string };

export const TYPES: Record<ElementType, TypeInfo> = {
  dom: { label: "Dom", w: 12, h: 10, lift: 6, cat: "zab", group: "bud", color: "#c27a55" },
  garaz: { label: "Garaż", w: 6, h: 6, lift: 3, cat: "zab", group: "bud", color: "#9aa0a3" },
  altana: { label: "Altana", w: 4, h: 4, lift: 3, cat: "zab", group: "bud", color: "#b98c5d" },
  szopa: { label: "Szopa", w: 3, h: 2.5, lift: 2.5, cat: "zab", group: "bud", color: "#6f7a6c" },
  wiata: { label: "Wiata", w: 6, h: 5, lift: 2.5, cat: "zab", group: "bud", color: "#c9d3d6" },
  szklarnia: { label: "Szklarnia", w: 4, h: 6, lift: 3, cat: "zab", group: "bud", color: "#b9d6cd" },
  taras: { label: "Taras", w: 8, h: 4, lift: 0.8, cat: "utw", group: "naw", color: "#cba57c" },
  podjazd: { label: "Podjazd", w: 4, h: 10, lift: 0.1, cat: "utw", group: "naw", color: "#bdb7ab" },
  sciezka: { label: "Ścieżka", w: 1, h: 10, lift: 0.1, cat: "utw", group: "naw", color: "#d8d2c4" },
  basen: { label: "Basen", w: 8, h: 4, lift: 0.3, cat: "utw", group: "naw", color: "#6aaebf" },
  plac: { label: "Plac zabaw", w: 6, h: 5, lift: 0.4, cat: "utw", group: "naw", color: "#e6d3a0" },
  warzywnik: { label: "Warzywnik", w: 8, h: 6, lift: 1, cat: "upr", group: "ziel", color: "#6b4f3a" },
  sad: { label: "Sad", w: 14, h: 12, lift: 0.4, cat: "upr", group: "ziel", color: "#5f8a47" },
  drzewo: { label: "Drzewo", w: 5, h: 5, lift: 4, cat: "upr", group: "ziel", color: "#5a8445" },
  rabata: { label: "Rabata", w: 4, h: 1.5, lift: 0.4, cat: "upr", group: "ziel", color: "#c9849a" },
  oczko: { label: "Oczko wodne", w: 4, h: 3, lift: 0.05, cat: "upr", group: "ziel", color: "#5f9fb3" },
  kompost: { label: "Kompostownik", short: "Kompost", w: 1.5, h: 1.5, lift: 0.8, cat: "upr", group: "ziel", color: "#7d5c40" },
  plot: { label: "Płot", w: 20, h: 0.5, lift: 1.2, cat: "none", group: "inst", color: "#6d6052" },
  szambo: { label: "Szambo", w: 2.5, h: 2.5, lift: 0.1, cat: "none", group: "inst", color: "#a3a19a" },
  studnia: { label: "Studnia", w: 1.5, h: 1.5, lift: 0.6, cat: "none", group: "inst", color: "#8e877b" },
  pv: { label: "Panele PV", w: 6, h: 4, lift: 1.5, cat: "none", group: "inst", color: "#34466a" },
  inne: { label: "Inne", w: 4, h: 4, lift: 1.5, cat: "utw", group: "inst", color: "#b5ad9b" },
};
export const TYPE_ORDER = Object.keys(TYPES) as ElementType[];

export const CATS: { k: Category | "traw"; label: string; color: string }[] = [
  { k: "zab", label: "Zabudowa", color: "#c27a55" },
  { k: "utw", label: "Utwardzenia", color: "#cbb48f" },
  { k: "upr", label: "Zieleń i woda", color: "#5a8445" },
  { k: "traw", label: "Trawnik", color: "#a7bc8e" },
];

export const uid = () => Math.random().toString(36).slice(2, 9);
export const snap = (v: number) => Math.round(v * 2) / 2;
export const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
export const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pl-PL");
export const fmtArea = (v: number) => Math.round(v).toLocaleString("pl-PL");
export const parseNum = (s: string) => parseFloat(String(s).replace(",", ".").replace(/[^\d.-]/g, ""));

/** Keeps an element a valid size and inside its plot. */
export function clampElement(e: PlotElement, L: { w: number; h: number }): PlotElement {
  const w = clamp(snap(e.w) || 0.5, 0.5, L.w);
  const h = clamp(snap(e.h) || 0.5, 0.5, L.h);
  return { ...e, w, h, x: clamp(e.x, 0, Math.max(0, L.w - w)), y: clamp(e.y, 0, Math.max(0, L.h - h)) };
}

export function seed(): Store {
  const a: PlotElement[] = [
    { id: "e-dom", name: "Dom", type: "dom", w: 12, h: 10, x: 14, y: 8 },
    { id: "e-taras", name: "Taras", type: "taras", w: 12, h: 4, x: 14, y: 18 },
    { id: "e-warz", name: "Warzywnik", type: "warzywnik", w: 10, h: 8, x: 3, y: 30 },
    { id: "e-sad", name: "Sad", type: "sad", w: 14, h: 12, x: 20, y: 40 },
    { id: "e-szkl", name: "Szklarnia", type: "szklarnia", w: 4, h: 6, x: 4, y: 44 },
    { id: "e-garaz", name: "Garaż", type: "garaz", w: 6, h: 6, x: 28, y: 8 },
    { id: "e-podjazd", name: "Podjazd", type: "podjazd", w: 4, h: 8, x: 29, y: 0 },
    { id: "e-oczko", name: "Oczko wodne", type: "oczko", w: 5, h: 3.5, x: 3, y: 13 },
  ];
  const pos: Record<string, [number, number]> = {
    "e-dom": [4, 5], "e-taras": [4, 15], "e-warz": [26, 22], "e-sad": [23, 42], "e-szkl": [31, 31],
    "e-garaz": [17, 8], "e-podjazd": [18, 0], "e-oczko": [6, 30],
  };
  const b = a.map((e) => ({ ...e, x: pos[e.id][0], y: pos[e.id][1] }));
  return {
    layouts: [
      { id: "l-1", name: "Dom z ogrodem", w: 40, h: 60, elements: a },
      { id: "l-2", name: "Wariant B", w: 40, h: 60, elements: b },
    ],
    currentId: "l-1",
  };
}

const KEY = "wizualizator-dzialki:v2";
const LEGACY_KEY = "landVisualizerState";

function isStore(s: unknown): s is Store {
  return !!s && typeof s === "object" && Array.isArray((s as Store).layouts) && (s as Store).layouts.length > 0;
}

export function loadStore(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (isStore(s)) {
      if (!s.layouts.some((l) => l.id === s.currentId)) s.currentId = s.layouts[0].id;
      return s;
    }
  } catch {}
  // First visit after the redesign: carry over layouts saved by the previous version.
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
    const migrated = legacy ? fromLegacyState(legacy) : [];
    if (migrated.length) return { layouts: migrated, currentId: migrated[0].id };
  } catch {}
  return seed();
}

export function saveStore(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

/* ---------- the previous app's state (localStorage and ?state= links) ---------- */

type LegacyElement = { id?: number | string; name?: string; width: number; height: number; x: number; y: number };
type LegacyLayout = { id?: string; name?: string; landWidth: number; landHeight: number; elements: LegacyElement[] };
type LegacyState = LegacyLayout & { savedLayouts?: LegacyLayout[]; currentLayoutId?: string | null };

/** The old app had no element types, so guess one from the name. */
export function guessType(name: string): ElementType {
  const n = name.toLowerCase();
  const rules: [RegExp, ElementType][] = [
    [/garaż|garaz/, "garaz"],
    [/altan|pergol/, "altana"],
    [/szop|komórk|komork|narzędz|narzedz|gospodarcz/, "szopa"],
    [/wiat|carport/, "wiata"],
    [/szklarn|tunel/, "szklarnia"],
    [/dom|budyn/, "dom"],
    [/podjazd|parking|kostk/, "podjazd"],
    [/ścież|sciez|chodnik|alejk/, "sciezka"],
    [/taras|patio/, "taras"],
    [/basen/, "basen"],
    [/plac zabaw|piaskown|huśtaw|hustaw/, "plac"],
    [/oczko|staw/, "oczko"],
    [/warzyw|grząd|grzad|zioł|ziol/, "warzywnik"],
    [/sad|owoc/, "sad"],
    [/drzew/, "drzewo"],
    [/rabat|kwiat/, "rabata"],
    [/kompost/, "kompost"],
    [/płot|plot|ogrodzen/, "plot"],
    [/szamb|oczyszczal/, "szambo"],
    [/studni/, "studnia"],
    [/fotowolt|panel|\bpv\b/, "pv"],
  ];
  return rules.find(([re]) => re.test(n))?.[1] ?? "inne";
}

function fromLegacyLayout(l: LegacyLayout, name: string): Layout {
  const L = { w: Number(l.landWidth) || 40, h: Number(l.landHeight) || 60 };
  return {
    id: "l-" + uid(),
    name,
    ...L,
    elements: (l.elements || []).map((e) =>
      clampElement(
        {
          id: "e-" + uid(),
          name: String(e.name || "Element"),
          type: guessType(String(e.name || "")),
          w: Number(e.width) || 1,
          h: Number(e.height) || 1,
          x: Number(e.x) || 0,
          y: Number(e.y) || 0,
        },
        L,
      ),
    ),
  };
}

export function fromLegacyState(s: LegacyState): Layout[] {
  const saved = (s.savedLayouts || []).map((l) => fromLegacyLayout(l, l.name || "Układ"));
  if (saved.length) return saved;
  return s.elements?.length ? [fromLegacyLayout(s, "Mój układ")] : [];
}

/* ---------- share links ---------- */

type Shared = { n: string; w: number; h: number; e: [string, ElementType, number, number, number, number][] };

const b64urlEncode = (str: string) => {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const b64urlDecode = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function shareUrl(L: Layout, base: string) {
  const data: Shared = { n: L.name, w: L.w, h: L.h, e: L.elements.map((e) => [e.name, e.type, e.w, e.h, e.x, e.y]) };
  return `${base}#plan=${b64urlEncode(JSON.stringify(data))}`;
}

/**
 * Reads a shared layout from the current URL: the new `#plan=` links, or the
 * previous app's `?state=` links so old shared links keep working.
 */
export function readSharedFromUrl(href: string): Layout | null {
  const url = new URL(href);
  const m = url.hash.match(/plan=([\w-]+)/);
  if (m) {
    const d = JSON.parse(b64urlDecode(m[1])) as Shared;
    const L = { w: Number(d.w) || 40, h: Number(d.h) || 60 };
    return {
      id: "l-" + uid(),
      name: `${d.n || "Układ"} (link)`,
      ...L,
      elements: (d.e || []).map((a) =>
        clampElement(
          {
            id: "e-" + uid(),
            name: String(a[0]),
            type: a[1] in TYPES ? a[1] : "inne",
            w: Number(a[2]),
            h: Number(a[3]),
            x: Number(a[4]),
            y: Number(a[5]),
          },
          L,
        ),
      ),
    };
  }
  const legacy = url.searchParams.get("state");
  if (legacy) {
    let raw = legacy;
    try {
      raw = decodeURIComponent(legacy);
    } catch {}
    const s = JSON.parse(raw) as LegacyState;
    const current = s.savedLayouts?.find((l) => l.id === s.currentLayoutId);
    return fromLegacyLayout(current ?? s, current?.name ? `${current.name} (link)` : "Udostępniony układ");
  }
  return null;
}

/* ---------- derived numbers ---------- */

export function balance(L: Layout) {
  const A = L.w * L.h;
  const sums: Record<Category | "traw", number> = { zab: 0, utw: 0, upr: 0, none: 0, traw: 0 };
  L.elements.forEach((e) => (sums[TYPES[e.type].cat] += e.w * e.h));
  sums.none = 0;
  const used = sums.zab + sums.utw + sums.upr;
  sums.traw = Math.max(0, A - used);
  // Biologically active area: everything that is not built on or paved.
  const bio = Math.max(0, ((A - sums.zab - sums.utw) / A) * 100);
  return { A, sums, bio, scale: Math.max(A, used) };
}

/** Distances from an element to each plot boundary, in metres. */
export function distances(e: Pick<PlotElement, "x" | "y" | "w" | "h">, L: { w: number; h: number }) {
  return { top: e.y, left: e.x, right: L.w - e.x - e.w, bottom: L.h - e.y - e.h };
}

/**
 * Polish building rules (WT 2002, §12) ask for 4 m between a building wall
 * with windows and the plot boundary (3 m without windows). The planner flags
 * houses closer than 4 m, as a hint only.
 */
export const HOUSE_SETBACK = 4;

export function pluralElements(n: number) {
  if (n === 1) return "element";
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 10 || t >= 20) ? "elementy" : "elementów";
}
