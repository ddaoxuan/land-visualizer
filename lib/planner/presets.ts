// Ready-made example plans, so a first visit can see what a finished plan
// looks like. Loading one adds a copy as a new layout; nothing is overwritten.
// The street is at the top of each plot (y = 0).
import { clampElement, uid, type ElementType, type Layout } from "./model";

type Row = [name: string, type: ElementType, w: number, h: number, x: number, y: number];

export type Preset = {
  key: string;
  name: string;
  blurb: string;
  w: number;
  h: number;
  rows: Row[];
};

export const PRESETS: Preset[] = [
  {
    key: "rodzinny",
    name: "Ogród rodzinny",
    blurb: "Dom z tarasem, basen i plac zabaw dla dzieci.",
    w: 30,
    h: 45,
    rows: [
      ["Dom", "dom", 11, 10, 4, 8],
      ["Taras", "taras", 11, 4, 4, 18],
      ["Garaż", "garaz", 6, 6, 20, 8],
      ["Podjazd", "podjazd", 4, 8, 21, 0],
      ["Dojście", "sciezka", 1.5, 8, 8, 0],
      ["Basen", "basen", 8, 4, 6, 25],
      ["Plac zabaw", "plac", 6, 5, 20, 26],
      ["Klon", "drzewo", 5, 5, 22, 36],
      ["Brzoza", "drzewo", 4, 4, 2, 38],
      ["Rabata", "rabata", 10, 1.5, 8, 41.5],
      ["Szopa na narzędzia", "szopa", 3, 2.5, 26, 41.5],
    ],
  },
  {
    key: "miasto",
    name: "Mała działka w mieście",
    blurb: "Kompaktowy dom, wiata na auto i ogródek za domem.",
    w: 16,
    h: 36,
    rows: [
      ["Dom", "dom", 8, 11, 4, 7],
      ["Taras", "taras", 8, 3.5, 4, 18],
      ["Wiata na auto", "wiata", 5.5, 6, 0.5, 0.5],
      ["Dojście", "sciezka", 1.2, 7, 8.5, 0],
      ["Grządki", "warzywnik", 5, 3, 4, 30],
      ["Wiśnia", "drzewo", 4, 4, 10, 29],
      ["Rabata", "rabata", 1.5, 12, 0.5, 20],
      ["Szopa", "szopa", 2.5, 2, 13, 23],
      ["Kompostownik", "kompost", 1.5, 1.5, 14, 34],
      ["Płot", "plot", 16, 0.5, 0, 35.5],
    ],
  },
  {
    key: "dzialkowy",
    name: "Ogródek działkowy",
    blurb: "Altana z tarasem, warzywnik, szklarnia i oczko wodne.",
    w: 20,
    h: 25,
    rows: [
      ["Altana", "altana", 6, 5, 2, 2],
      ["Taras", "taras", 6, 3, 2, 7],
      ["Alejka", "sciezka", 1, 25, 9.5, 0],
      ["Warzywnik", "warzywnik", 8, 6, 11.5, 2],
      ["Zioła", "warzywnik", 8, 4, 11.5, 9],
      ["Szklarnia", "szklarnia", 4, 6, 11.5, 15.5],
      ["Oczko wodne", "oczko", 4, 3, 3, 12.5],
      ["Rabata", "rabata", 7, 1.5, 1.5, 17.5],
      ["Jabłoń", "drzewo", 4, 4, 5, 20.5],
      ["Grusza", "drzewo", 4, 4, 15.5, 20.5],
      ["Szopa", "szopa", 2.5, 2, 17, 15.5],
      ["Kompostownik", "kompost", 1.5, 1.5, 1, 22.5],
    ],
  },
  {
    key: "siedlisko",
    name: "Siedlisko na wsi",
    blurb: "Duża działka: sad, warzywnik, własna studnia i panele.",
    w: 50,
    h: 80,
    rows: [
      ["Dom", "dom", 14, 11, 12, 10],
      ["Taras", "taras", 14, 4, 12, 21],
      ["Garaż", "garaz", 7, 6, 4, 20],
      ["Podjazd", "podjazd", 4, 20, 6, 0],
      ["Wiata na drewno", "wiata", 5, 3, 30, 12],
      ["Panele PV", "pv", 10, 6, 36, 4],
      ["Warzywnik", "warzywnik", 14, 8, 30, 28],
      ["Szklarnia", "szklarnia", 4, 8, 30, 38],
      ["Sad", "sad", 22, 18, 4, 50],
      ["Oczko wodne", "oczko", 8, 5, 34, 52],
      ["Altana", "altana", 4, 4, 30, 62],
      ["Rabata", "rabata", 12, 1.5, 13, 27],
      ["Lipa", "drzewo", 6, 6, 38, 66],
      ["Orzech", "drzewo", 5, 5, 10, 72],
      ["Kompostownik", "kompost", 2, 2, 44, 40],
      ["Studnia", "studnia", 1.5, 1.5, 46, 30],
      ["Szambo", "szambo", 2.5, 2.5, 1.5, 2],
      ["Płot", "plot", 6, 0.5, 0, 0],
      ["Płot", "plot", 39.5, 0.5, 10.5, 0],
    ],
  },
];

/** A preset as a layout with fresh ids, ready to add to the store. */
export function presetLayout(p: Preset, name = p.name): Layout {
  const L = { w: p.w, h: p.h };
  return {
    id: "l-" + uid(),
    name,
    ...L,
    elements: p.rows.map(([n, type, w, h, x, y]) => clampElement({ id: "e-" + uid(), name: n, type, w, h, x, y }, L)),
  };
}
