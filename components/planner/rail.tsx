"use client";

import { swatch } from "@/lib/planner/draw";
import { CATS, HOUSE_SETBACK, TYPES, balance, distances, fmt, fmtArea, type Layout, type PlotElement } from "@/lib/planner/model";
import { Svg } from "./bits";

export function Rail({ layout: L, selectedEl: e }: { layout: Layout; selectedEl: PlotElement | undefined }) {
  const { A, sums, bio, scale } = balance(L);
  return (
    <aside className="rail" aria-label="Bilans działki">
      <section className="card">
        <h3>Bilans działki</h3>
        <div className="muted">Udział powierzchni według przeznaczenia</div>
        <div className="big">
          {fmtArea(A)}
          <small>m²</small>
        </div>
        <div className="bar">
          {CATS.map((c) => (
            <i key={c.k} style={{ width: `${((sums[c.k] / scale) * 100).toFixed(2)}%`, background: c.color }} />
          ))}
        </div>
        <div className="brows">
          {CATS.map((c) => (
            <div className="brow" key={c.k}>
              <i style={{ background: c.color }} />
              {c.label}
              <span className="v">{fmtArea(sums[c.k])} m²</span>
              <span className="p">{fmt((sums[c.k] / A) * 100)}%</span>
            </div>
          ))}
        </div>
        <div className="bio">
          <span>Pow. biologicznie czynna</span>
          <b>{fmt(bio)}%</b>
        </div>
      </section>

      {e ? <Setbacks e={e} L={L} key={e.id} /> : <Tips />}
    </aside>
  );
}

function Setbacks({ e, L }: { e: PlotElement; L: Layout }) {
  const d = distances(e, L);
  const house = e.type === "dom";
  const warn = (v: number) => house && v < HOUSE_SETBACK;
  const close = house && Object.values(d).some((v) => v < HOUSE_SETBACK);
  return (
    <section className="card">
      <h3>{e.name || TYPES[e.type].label}</h3>
      <div className="muted">
        {e.name.trim().toLowerCase() === TYPES[e.type].label.toLowerCase() ? "" : `${TYPES[e.type].label} · `}
        {fmt(e.w)} × {fmt(e.h)} m · {fmtArea(e.w * e.h)} m²
      </div>
      <div className="setback" aria-label="Odległości od granic działki">
        <span className="d t" data-warn={warn(d.top)}>
          {fmt(d.top)} m
        </span>
        <span className="d l" data-warn={warn(d.left)}>
          {fmt(d.left)} m
        </span>
        <Svg className="box" markup={swatch(e.type, 76)} />
        <span className="d r" data-warn={warn(d.right)}>
          {fmt(d.right)} m
        </span>
        <span className="d b" data-warn={warn(d.bottom)}>
          {fmt(d.bottom)} m
        </span>
      </div>
      <div className="muted" style={{ textAlign: "center" }}>
        Odległości od granic działki
      </div>
      {close && (
        <p className="hint-warn">
          Budynek ścianą z oknami powinien stać co najmniej 4 m od granicy działki (3 m bez okien). To tylko podpowiedź,
          sprawdź miejscowy plan.
        </p>
      )}
    </section>
  );
}

function Tips() {
  return (
    <section className="card">
      <h3>Jak to działa</h3>
      <div className="muted">Przeciągnij element, aby go przesunąć. Kliknij, aby zmienić nazwę, typ lub wymiary.</div>
      <div className="keys">
        <kbd>← ↑ → ↓</kbd>
        <span>przesuń o 0,5 m (z Shift o 2,5 m)</span>
        <kbd>⌘ Z</kbd>
        <span>cofnij, z Shift ponów</span>
        <kbd>Delete</kbd>
        <span>usuń zaznaczony</span>
        <kbd>Esc</kbd>
        <span>odznacz</span>
      </div>
    </section>
  );
}
