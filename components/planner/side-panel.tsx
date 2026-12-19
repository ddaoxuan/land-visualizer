"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { preview, swatch, thumbnail } from "@/lib/planner/draw";
import { PRESETS, presetLayout } from "@/lib/planner/presets";
import {
  CATS,
  GROUPS,
  TYPES,
  TYPE_ORDER,
  balance,
  fmt,
  fmtArea,
  type ElementType,
  type Layout,
  type PlotElement,
  type Store,
} from "@/lib/planner/model";
import { BrandMark, IconBack, IconCopy, IconLink, IconPlus, IconPresets, IconRotate, IconTrash, Stepper, Svg } from "./bits";

export type View = "main" | "edit" | "add" | "presets";
export type Tab = "elements" | "plot" | "layouts";
export type Draft = { type: ElementType; name: string; w: number; h: number };

export function SidePanel(props: {
  store: Store;
  layout: Layout;
  selectedEl: PlotElement | undefined;
  view: View;
  tab: Tab;
  collapsed: boolean;
  draft: Draft;
  onView: (v: View) => void;
  onTab: (t: Tab) => void;
  onCollapsed: (c: boolean) => void;
  onSelect: (id: string) => void;
  onSwitchLayout: (id: string) => void;
  onSaveAs: (name: string) => void;
  suggestName: () => string;
  onDeleteLayout: () => void;
  onShare: () => void;
  onPlotSize: (dim: "w" | "h", v: number) => void;
  onUpdateEl: (patch: Partial<PlotElement>, coalesce?: string) => void;
  onDeleteEl: () => void;
  onDuplicateEl: () => void;
  onRotateEl: () => void;
  onDraft: (d: Draft) => void;
  onAdd: () => void;
  onLoadPreset: (key: string) => void;
}) {
  const { store, layout: L, selectedEl: e, view, tab, collapsed, draft } = props;
  const [saving, setSaving] = useState<string | null>(null);
  const swipe = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  // Bring the open layout's card into view, e.g. after loading a preset.
  useEffect(() => {
    strip.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [store.currentId]);
  const bal = balance(L);
  // Drawn once: the presets never change.
  const previews = useMemo(() => PRESETS.map((p) => preview(presetLayout(p), 132, 112)), []);
  const bar = CATS.map((c) => (
    <i key={c.k} style={{ width: `${((bal.sums[c.k] / bal.scale) * 100).toFixed(2)}%`, background: c.color }} />
  ));

  const typeTiles = (current: ElementType, pick: (t: ElementType) => void) => (
    <div className="type-groups">
      {GROUPS.map((g) => (
        <div key={g.k} role="group" aria-label={g.label}>
          <div className="type-group">{g.label}</div>
          <div className="types">
            {TYPE_ORDER.filter((t) => TYPES[t].group === g.k).map((t) => (
              <button type="button" key={t} className="tile" aria-pressed={t === current} onClick={() => pick(t)}>
                <Svg className="sw" markup={swatch(t, 34)} />
                {TYPES[t].short ?? TYPES[t].label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <aside
      className="panel"
      data-tab={tab}
      data-collapsed={collapsed}
      aria-label="Panel sterowania"
    >
      <div
        className="handle"
        role="button"
        tabIndex={0}
        aria-label={collapsed ? "Rozwiń panel" : "Zwiń panel"}
        onClick={() => props.onCollapsed(!collapsed)}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            props.onCollapsed(!collapsed);
          }
        }}
        onPointerDown={(ev) => (swipe.current = ev.clientY)}
        onPointerUp={(ev) => {
          if (swipe.current == null) return;
          const dy = ev.clientY - swipe.current;
          swipe.current = null;
          if (Math.abs(dy) > 24) {
            ev.preventDefault();
            props.onCollapsed(dy > 0);
          }
        }}
      />
      <div className="brand">
        <BrandMark size={36} />
        <div>
          <div className="brand-name">Wizualizator działki</div>
          <div className="brand-sub">Planer ogrodu w skali</div>
        </div>
      </div>
      <nav className="tabs" role="tablist" aria-label="Sekcje">
        {(
          [
            ["elements", "Elementy"],
            ["plot", "Działka"],
            ["layouts", "Układy"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            className="tab"
            aria-selected={tab === k && view === "main"}
            onClick={() => {
              props.onTab(k);
              props.onView("main");
              props.onCollapsed(false);
            }}
          >
            {label}
          </button>
        ))}
        <button type="button" className="tab add" onClick={() => props.onView("add")}>
          <IconPlus size={16} />
          Dodaj
        </button>
      </nav>

      <div className="views">
        {/* ---------- overview ---------- */}
        <section className="view view-main" data-on={view === "main"} data-side="left" aria-label="Plan" inert={view !== "main"}>
          <div className="sec sec-layouts">
            <div className="sec-head">
              <span className="eyebrow">
                Układy<b>{store.layouts.length}</b>
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => props.onView("presets")}>
                <IconPresets />
                Gotowe projekty
              </button>
            </div>
            <div className="strip" ref={strip}>
              {store.layouts.map((l) => (
                <button key={l.id} type="button" className="lcard" aria-pressed={l.id === store.currentId} onClick={() => props.onSwitchLayout(l.id)}>
                  <Svg className="thumb" markup={thumbnail(l)} />
                  <div className="lname">{l.name}</div>
                  <div className="lmeta">
                    {fmt(l.w)} × {fmt(l.h)} m · {l.elements.length} el.
                  </div>
                </button>
              ))}
              <button type="button" className="lcard new" onClick={() => setSaving(props.suggestName())}>
                <span className="plus">
                  <IconPlus size={16} />
                </span>
                Zapisz jako
                <br />
                nowy układ
              </button>
            </div>
            {saving !== null && (
              <form
                className="save-row"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  props.onSaveAs(saving.trim());
                  setSaving(null);
                }}
              >
                <input
                  className="txt"
                  autoFocus
                  value={saving}
                  aria-label="Nazwa nowego układu"
                  onFocus={(ev) => ev.target.select()}
                  onChange={(ev) => setSaving(ev.target.value)}
                  onKeyDown={(ev) => ev.key === "Escape" && setSaving(null)}
                />
                <button className="btn btn-accent" type="submit">
                  Zapisz
                </button>
              </form>
            )}
            <div className="lactions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={props.onShare}>
                <IconLink />
                Kopiuj link
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={props.onDeleteLayout}>
                <IconTrash />
                Usuń układ
              </button>
            </div>
          </div>

          <div className="sec sec-plot">
            <div className="sec-head">
              <span className="eyebrow">Działka</span>
              <span className="eyebrow" style={{ letterSpacing: ".04em", textTransform: "none", fontWeight: 600 }}>
                {fmtArea(L.w * L.h)} m²
              </span>
            </div>
            <div className="grid2">
              <label className="field">
                <span>Szerokość</span>
                <Stepper label="Szerokość działki" value={L.w} step={1} min={5} max={400} onChange={(v) => props.onPlotSize("w", v)} />
              </label>
              <label className="field">
                <span>Długość</span>
                <Stepper label="Długość działki" value={L.h} step={1} min={5} max={400} onChange={(v) => props.onPlotSize("h", v)} />
              </label>
            </div>
            <div className="mini-bal">
              <div className="bar">{bar}</div>
              <div className="note">
                <span>Pow. biologicznie czynna</span>
                <b>{fmt(bal.bio)}%</b>
              </div>
            </div>
          </div>

          <div className="sec sec-elements">
            <div className="sec-head">
              <span className="eyebrow">
                Elementy<b>{L.elements.length}</b>
              </span>
              <button type="button" className="btn btn-accent btn-sm" onClick={() => props.onView("add")}>
                <IconPlus />
                Dodaj
              </button>
            </div>
            {L.elements.length === 0 ? (
              <p className="empty">
                Na działce nic jeszcze nie ma.
                <br />
                Dodaj pierwszy element: dom, taras albo warzywnik.
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => props.onView("presets")}>
                  <IconPresets />
                  Albo zacznij od gotowego projektu
                </button>
              </p>
            ) : (
              <ul className="list">
                {L.elements.map((el, i) => (
                  <li key={el.id}>
                    <button
                      type="button"
                      className="row"
                      aria-pressed={e?.id === el.id}
                      style={{ animationDelay: `${i * 30}ms` }}
                      onClick={() => props.onSelect(el.id)}
                    >
                      <Svg className="sw" markup={swatch(el.type)} />
                      <span style={{ minWidth: 0 }}>
                        <div className="rn">{el.name}</div>
                        <div className="rm">
                          {el.name.trim().toLowerCase() === TYPES[el.type].label.toLowerCase() ? "" : `${TYPES[el.type].label} · `}
                          {fmt(el.w)} × {fmt(el.h)} m
                        </div>
                      </span>
                      <span className="rarea">{fmtArea(el.w * el.h)} m²</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* ---------- edit the selected element ---------- */}
        <section className="view view-edit" data-on={view === "edit" && !!e} data-side="right" aria-label="Edycja elementu" inert={view !== "edit" || !e}>
          {e && (
            <>
              <div className="vhead">
                <button type="button" className="icon-btn" aria-label="Wróć" onClick={() => props.onView("main")}>
                  <IconBack />
                </button>
                <div className="vtitle">{e.name || "Element"}</div>
              </div>
              <div className="form">
                <label className="field">
                  <span>Nazwa</span>
                  <input
                    className="txt"
                    autoComplete="off"
                    value={e.name}
                    onChange={(ev) => props.onUpdateEl({ name: ev.target.value }, `name:${e.id}`)}
                  />
                </label>
                <div className="grp">
                  <span className="eyebrow">Typ</span>
                  {typeTiles(e.type, (t) =>
                    props.onUpdateEl({ type: t, ...(e.name === TYPES[e.type].label ? { name: TYPES[t].label } : {}) }),
                  )}
                </div>
                <div className="grp">
                  <span className="eyebrow">Wymiary</span>
                  <div className="grid2">
                    <label className="field">
                      <span>Szerokość</span>
                      <Stepper label="Szerokość" value={e.w} max={L.w} onChange={(v) => props.onUpdateEl({ w: v, x: Math.min(e.x, L.w - v) }, `w:${e.id}`)} />
                    </label>
                    <label className="field">
                      <span>Długość</span>
                      <Stepper label="Długość" value={e.h} max={L.h} onChange={(v) => props.onUpdateEl({ h: v, y: Math.min(e.y, L.h - v) }, `h:${e.id}`)} />
                    </label>
                  </div>
                </div>
                <div className="grp">
                  <span className="eyebrow">Położenie od lewego górnego rogu</span>
                  <div className="grid2">
                    <label className="field">
                      <span>Od lewej</span>
                      <Stepper label="Odległość od lewej granicy" value={e.x} min={0} max={L.w - e.w} onChange={(v) => props.onUpdateEl({ x: v }, `x:${e.id}`)} />
                    </label>
                    <label className="field">
                      <span>Od góry</span>
                      <Stepper label="Odległość od górnej granicy" value={e.y} min={0} max={L.h - e.h} onChange={(v) => props.onUpdateEl({ y: v }, `y:${e.id}`)} />
                    </label>
                  </div>
                </div>
                <div className="grid3">
                  <button type="button" className="btn btn-ghost" onClick={props.onRotateEl}>
                    <IconRotate />
                    Obróć
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={props.onDuplicateEl}>
                    <IconCopy />
                    Duplikuj
                  </button>
                  <button type="button" className="btn btn-danger" onClick={props.onDeleteEl}>
                    <IconTrash />
                    Usuń
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* ---------- ready-made example plans ---------- */}
        <section className="view view-presets" data-on={view === "presets"} data-side="right" aria-label="Gotowe projekty" inert={view !== "presets"}>
          <div className="vhead">
            <button type="button" className="icon-btn" aria-label="Wróć" onClick={() => props.onView("main")}>
              <IconBack />
            </button>
            <div className="vtitle">Gotowe projekty</div>
          </div>
          <p className="presets-intro">Zobacz, jak może wyglądać gotowy plan. Projekt otworzy się jako nowy układ, który możesz dowolnie zmieniać. Twoje układy zostaną bez zmian.</p>
          <ul className="presets">
            {PRESETS.map((p, i) => (
              <li key={p.key}>
                <button type="button" className="preset" onClick={() => props.onLoadPreset(p.key)}>
                  <Svg className="pview" markup={previews[i]} />
                  <span className="pname">{p.name}</span>
                  <span className="pmeta">
                    {fmt(p.w)} × {fmt(p.h)} m · {fmtArea(p.w * p.h)} m²
                  </span>
                  <span className="pblurb">{p.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- add an element ---------- */}
        <section className="view view-add" data-on={view === "add"} data-side="right" aria-label="Nowy element" inert={view !== "add"}>
          <div className="vhead">
            <button type="button" className="icon-btn" aria-label="Wróć" onClick={() => props.onView("main")}>
              <IconBack />
            </button>
            <div className="vtitle">Nowy element</div>
          </div>
          <form
            className="form"
            onSubmit={(ev) => {
              ev.preventDefault();
              props.onAdd();
            }}
          >
            <div className="grp">
              <span className="eyebrow">Wybierz typ</span>
              {typeTiles(draft.type, (t) => {
                const preset = !draft.name || TYPE_ORDER.some((k) => TYPES[k].label === draft.name);
                props.onDraft({ type: t, w: TYPES[t].w, h: TYPES[t].h, name: preset ? TYPES[t].label : draft.name });
              })}
            </div>
            <label className="field">
              <span>Nazwa</span>
              <input className="txt" autoComplete="off" value={draft.name} onChange={(ev) => props.onDraft({ ...draft, name: ev.target.value })} />
            </label>
            <div className="grid2">
              <label className="field">
                <span>Szerokość</span>
                <Stepper label="Szerokość nowego elementu" value={draft.w} max={L.w} onChange={(v) => props.onDraft({ ...draft, w: v })} />
              </label>
              <label className="field">
                <span>Długość</span>
                <Stepper label="Długość nowego elementu" value={draft.h} max={L.h} onChange={(v) => props.onDraft({ ...draft, h: v })} />
              </label>
            </div>
            <button type="submit" className="btn btn-accent btn-block">
              <IconPlus />
              Dodaj na działkę
            </button>
          </form>
        </section>
      </div>
    </aside>
  );
}
