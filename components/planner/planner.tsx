"use client";

import { useCallback, useEffect, useState } from "react";
import { SHARED_DEFS } from "@/lib/planner/draw";
import {
  TYPES,
  clamp,
  clampElement,
  fmt,
  fmtArea,
  pluralElements,
  shareUrl,
  uid,
  snap,
  type Layout,
  type PlotElement,
  type Store,
} from "@/lib/planner/model";
import { updateCurrent, useMediaQuery, usePlanner, type CommitOptions } from "@/lib/planner/use-planner";
import { BrandMark, IconPlus, IconRedo, IconShare, IconUndo, Toast, type ToastMsg } from "./bits";
import { PlotView } from "./plot-view";
import { Rail } from "./rail";
import { SidePanel, type Draft, type Tab, type View } from "./side-panel";
import { PRESETS, presetLayout } from "@/lib/planner/presets";

export function Planner() {
  const { store, current: L, ready, imported, commit, undo, redo, canUndo, canRedo } = usePlanner();
  const phone = useMediaQuery("(max-width: 760px)");
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<View>("main");
  const [tab, setTab] = useState<Tab>("elements");
  const [collapsed, setCollapsed] = useState(false);
  const [draft, setDraft] = useState<Draft>({ type: "dom", name: "Dom", w: 12, h: 10 });
  const [toast, setToast] = useState<ToastMsg | null>(null);

  const say = useCallback((text: string, action?: string, onAction?: () => void) => {
    setToast({ id: Date.now(), text, action, onAction });
  }, []);
  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    // Announces a layout that arrived through a shared link, once it is loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (imported) say("Wczytano udostępniony układ");
  }, [imported, say]);

  useEffect(() => {
    document.title = `${L.name} · Wizualizator działki`;
  }, [L.name]);

  const selectedEl = L.elements.find((e) => e.id === sel);
  // Keep the editor in step with undo, redo and deletions.
  const editing = view === "edit" && !selectedEl ? "main" : view;

  /* ---------- element changes ---------- */
  const patchEl = useCallback(
    (id: string, patch: Partial<PlotElement>, opts: CommitOptions = {}) => {
      const name = L.elements.find((e) => e.id === id)?.name ?? "";
      const label = opts.label ?? `${describePatch(patch)} „${name}”`;
      commit(
        updateCurrent((l) => ({ ...l, elements: l.elements.map((e) => (e.id === id ? clampElement({ ...e, ...patch }, l) : e)) })),
        { ...opts, label },
      );
    },
    [commit, L.elements],
  );

  const doUndo = useCallback(() => {
    const label = undo();
    say(label ? `Cofnięto: ${label}` : "Nie ma nic do cofnięcia");
  }, [undo, say]);
  const doRedo = useCallback(() => {
    const label = redo();
    say(label ? `Ponowiono: ${label}` : "Nie ma nic do ponowienia");
  }, [redo, say]);

  const deleteEl = useCallback(
    (id: string) => {
      const e = L.elements.find((x) => x.id === id);
      if (!e) return;
      commit(updateCurrent((l) => ({ ...l, elements: l.elements.filter((x) => x.id !== id) })), { label: `usunięcie „${e.name}”` });
      setSel(null);
      setView("main");
      say(`Usunięto „${e.name}”`, "Cofnij", () => {
        doUndo();
        setSel(id);
      });
    },
    [L.elements, commit, say, doUndo],
  );

  const duplicateEl = () => {
    if (!selectedEl) return;
    const c = clampElement({ ...selectedEl, id: "e-" + uid(), name: `${selectedEl.name} (kopia)`, x: selectedEl.x + 1, y: selectedEl.y + 1 }, L);
    commit(updateCurrent((l) => ({ ...l, elements: [...l.elements, c] })), { label: `kopia „${selectedEl.name}”` });
    setSel(c.id);
    say("Utworzono kopię");
  };

  const addEl = () => {
    const base = clampElement({ id: "e-" + uid(), name: draft.name.trim() || TYPES[draft.type].label, type: draft.type, w: draft.w, h: draft.h, x: 0, y: 0 }, L);
    const e = clampElement({ ...base, x: snap((L.w - base.w) / 2), y: snap((L.h - base.h) / 2) }, L);
    commit(updateCurrent((l) => ({ ...l, elements: [...l.elements, e] })), { label: `dodanie „${e.name}”` });
    setSel(e.id);
    setView("edit");
    say(`Dodano „${e.name}”`);
  };

  /* ---------- layouts ---------- */
  const suggestName = () => {
    const letters = "ABCDEFGHIJKLMNOPRSTUWZ";
    const used = store.layouts.map((l) => l.name.match(/^Wariant ([A-Z])$/)?.[1]).filter(Boolean) as string[];
    const from = used.length ? Math.max(...used.map((c) => letters.indexOf(c))) + 1 : 0;
    for (const c of letters.slice(from)) if (!store.layouts.some((l) => l.name === `Wariant ${c}`)) return `Wariant ${c}`;
    return "Nowy układ";
  };

  const switchLayout = (id: string) => {
    if (id === store.currentId) return;
    // Switching is not an undo step; undoing a change returns to its layout.
    commit((s) => ({ ...s, currentId: id }), { history: false });
    setSel(null);
    setView("main");
  };

  const saveAs = (name: string) => {
    const copy: Layout = { ...structuredClone(L), id: "l-" + uid(), name: name || suggestName() };
    commit((s) => ({ layouts: [...s.layouts, copy], currentId: copy.id }), { label: `zapisanie układu „${copy.name}”` });
    say(`Zapisano „${copy.name}”`);
  };

  const loadPreset = (key: string) => {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    // Keep names unique, so a preset loaded twice can be told apart.
    let name = p.name;
    for (let i = 2; store.layouts.some((l) => l.name === name); i++) name = `${p.name} ${i}`;
    const layout = presetLayout(p, name);
    commit((s) => ({ layouts: [...s.layouts, layout], currentId: layout.id }), { label: `wczytanie projektu „${name}”` });
    setSel(null);
    setView("main");
    // On the phone, fold the sheet away so the new plan is in full view.
    if (phone) setCollapsed(true);
    say(`Wczytano projekt „${name}”`, "Cofnij", doUndo);
  };

  const deleteLayout = () => {
    const name = L.name;
    commit((s: Store) => {
      const i = s.layouts.findIndex((l) => l.id === s.currentId);
      const rest = s.layouts.filter((l) => l.id !== s.currentId);
      const layouts = rest.length ? rest : [{ id: "l-" + uid(), name: "Nowy układ", w: 30, h: 40, elements: [] }];
      return { layouts, currentId: layouts[Math.max(0, i - 1)].id };
    }, { label: `usunięcie układu „${name}”` });
    setSel(null);
    setView("main");
    say(`Usunięto układ „${name}”`, "Cofnij", doUndo);
  };

  const share = async () => {
    const url = shareUrl(L, `${window.location.origin}${window.location.pathname}`);
    try {
      await navigator.clipboard.writeText(url);
      say("Skopiowano link do układu");
    } catch {
      say("Nie udało się skopiować", "Pokaż link", () => window.prompt("Link do układu:", url));
    }
  };

  const plotSize = (dim: "w" | "h", v: number) =>
    commit(
      updateCurrent((l) => {
        const next = { ...l, [dim]: v };
        return { ...next, elements: l.elements.map((e) => clampElement(e, next)) };
      }),
      { coalesce: `plot:${dim}`, label: dim === "w" ? "zmiana szerokości działki" : "zmiana długości działki" },
    );

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA";
      const mod = ev.metaKey || ev.ctrlKey;
      const z = ev.code === "KeyZ" || ev.key.toLowerCase() === "z";
      // ⌘Z / Ctrl+Z, ⇧⌘Z / Ctrl+Shift+Z and Ctrl+Y always go through the
      // app's history, also from a text field: its typing is a step there too.
      if (mod && (z || (ev.ctrlKey && (ev.code === "KeyY" || ev.key.toLowerCase() === "y")))) {
        ev.preventDefault();
        if (typing) t.blur();
        if (ev.shiftKey || !z) doRedo();
        else doUndo();
        return;
      }
      if (typing) {
        if (ev.key === "Escape") t.blur();
        return;
      }
      if (ev.key === "Escape") {
        setSel(null);
        setView("main");
        return;
      }
      if (!selectedEl) return;
      const st = ev.shiftKey ? 2.5 : 0.5;
      const mv = ({ ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] } as Record<string, number[]>)[ev.key];
      if (mv) {
        ev.preventDefault();
        patchEl(
          selectedEl.id,
          { x: clamp(selectedEl.x + mv[0], 0, L.w - selectedEl.w), y: clamp(selectedEl.y + mv[1], 0, L.h - selectedEl.h) },
          { coalesce: `nudge:${selectedEl.id}` },
        );
      } else if (ev.key === "Delete" || ev.key === "Backspace") {
        ev.preventDefault();
        deleteEl(selectedEl.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedEl, L.w, L.h, patchEl, deleteEl, doUndo, doRedo]);

  const idx = store.layouts.findIndex((l) => l.id === L.id);
  const n = L.elements.length;

  return (
    <div className="app">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs dangerouslySetInnerHTML={{ __html: SHARED_DEFS }} />
      </svg>

      <SidePanel
        store={store}
        layout={L}
        selectedEl={selectedEl}
        view={editing}
        tab={tab}
        collapsed={phone && collapsed}
        draft={draft}
        onView={(v) => {
          if (v === "add") setSel(null);
          if (v !== "main") setCollapsed(false);
          setView(v);
        }}
        onTab={setTab}
        onCollapsed={setCollapsed}
        onSelect={(id) => {
          setSel(id);
          setView("edit");
        }}
        onSwitchLayout={switchLayout}
        onSaveAs={saveAs}
        suggestName={suggestName}
        onDeleteLayout={deleteLayout}
        onShare={share}
        onPlotSize={plotSize}
        onUpdateEl={(patch, coalesce) => selectedEl && patchEl(selectedEl.id, patch, { coalesce })}
        onRotateEl={() => {
          if (!selectedEl) return;
          const { x, y, w, h } = selectedEl;
          patchEl(selectedEl.id, { w: h, h: w, x: snap(x + w / 2 - h / 2), y: snap(y + h / 2 - w / 2) }, { label: `obrót „${selectedEl.name}”` });
        }}
        onDeleteEl={() => selectedEl && deleteEl(selectedEl.id)}
        onDuplicateEl={duplicateEl}
        onDraft={setDraft}
        onAdd={addEl}
        onLoadPreset={loadPreset}
      />

      <main className="stage">
        <header className="shead">
          <div className="shead-main">
            <span className="phone-only">
              <BrandMark size={32} tile />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="eyebrow">
                Układ {idx + 1} z {store.layouts.length}
              </div>
              <input
                className="title-input"
                aria-label="Nazwa układu"
                spellCheck={false}
                value={L.name}
                onChange={(ev) => commit(updateCurrent((l) => ({ ...l, name: ev.target.value })), { coalesce: "title", label: "zmiana nazwy układu" })}
                onBlur={(ev) => !ev.target.value.trim() && commit(updateCurrent((l) => ({ ...l, name: "Bez nazwy" })), { label: "zmiana nazwy układu" })}
                onKeyDown={(ev) => ev.key === "Enter" && ev.currentTarget.blur()}
              />
              <div className="subline">
                Działka{" "}
                <b>
                  {fmt(L.w)} × {fmt(L.h)} m
                </b>{" "}
                · {fmtArea(L.w * L.h)} m² · {n} {pluralElements(n)}
              </div>
            </div>
          </div>
          <div className="shead-actions">
            <div className="history desk-only">
              <button type="button" className="icon-btn" aria-label="Cofnij" title="Cofnij (⌘Z)" disabled={!canUndo} onClick={doUndo}>
                <IconUndo />
              </button>
              <button type="button" className="icon-btn" aria-label="Ponów" title="Ponów (⇧⌘Z)" disabled={!canRedo} onClick={doRedo}>
                <IconRedo />
              </button>
            </div>
            <button type="button" className="btn btn-line desk-only" aria-label="Dodaj element" title="Dodaj element" onClick={() => setView("add")}>
              <IconPlus />
              <span>Dodaj element</span>
            </button>
            <button type="button" className="btn btn-ink" aria-label="Udostępnij" title="Udostępnij" onClick={share}>
              <IconShare />
              <span>Udostępnij</span>
            </button>
          </div>
        </header>
        <PlotView
          layout={L}
          selected={sel}
          ready={ready}
          phone={phone}
          onSelect={setSel}
          onOpen={(id) => {
            setSel(id);
            setView("edit");
            setCollapsed(false);
          }}
          onCommit={(id, patch) => patchEl(id, patch)}
        />
      </main>

      <Rail layout={L} selectedEl={selectedEl} />
      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}

/** Names a change for the undo history and its messages. */
function describePatch(p: Partial<PlotElement>) {
  if (p.type) return "zmiana typu";
  if (p.name !== undefined) return "zmiana nazwy";
  if (p.w !== undefined || p.h !== undefined) return "zmiana wymiarów";
  if (p.x !== undefined || p.y !== undefined) return "przesunięcie";
  return "zmiana";
}
