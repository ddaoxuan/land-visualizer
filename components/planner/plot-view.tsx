"use client";

import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { drawElement, drawGround } from "@/lib/planner/draw";
import {
  HOUSE_SETBACK,
  TYPES,
  clamp,
  distances,
  fmt,
  snap,
  type Layout,
  type PlotElement,
} from "@/lib/planner/model";

const f = (v: number) => Math.round(v * 100) / 100;

type Drag = {
  id: string;
  mode: "move" | "resize";
  pointerId: number;
  sx: number;
  sy: number;
  x0: number;
  y0: number;
  w0: number;
  h0: number;
  moved: boolean;
};

/** Live geometry of the element being dragged, before it is committed. */
type Live = { id: string; x: number; y: number; w: number; h: number; mode: Drag["mode"] } | null;

function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [resizing, setResizing] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(([entry]) => {
      setResizing(true);
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
      clearTimeout(t);
      t = setTimeout(() => setResizing(false), 150);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, []);
  return [ref, { ...size, resizing }] as const;
}

export function PlotView({
  layout: L,
  selected,
  ready,
  phone,
  onSelect,
  onOpen,
  onCommit,
}: {
  layout: Layout;
  selected: string | null;
  ready: boolean;
  phone: boolean;
  onSelect: (id: string | null) => void;
  /** A tap or click on an element without dragging it. */
  onOpen: (id: string) => void;
  onCommit: (id: string, patch: Partial<PlotElement>) => void;
}) {
  const [boxRef, box] = useBoxSize<HTMLDivElement>();
  const drag = useRef<Drag | null>(null);
  const [live, setLive] = useState<Live>(null);

  // Wide screens get leader labels beside the plot, so leave room for them.
  const leaders = !phone && box.w >= 560;
  const padX = leaders ? 150 : phone ? 34 : 64;
  const padTop = phone ? 36 : 50;
  const padBot = phone ? 44 : 40;
  const s = Math.max(0.5, Math.min((box.w - padX * 2) / L.w, (box.h - padTop - padBot) / L.h));
  const W = L.w * s, H = L.h * s;
  const ox = (box.w - W) / 2, oy = padTop + (box.h - padTop - padBot - H) / 2;
  const sized = box.w > 0;

  const elements = useMemo(
    () => L.elements.map((e) => (live && live.id === e.id ? { ...e, x: live.x, y: live.y, w: live.w, h: live.h } : e)),
    [L.elements, live],
  );

  const ground = useMemo(() => (sized ? drawGround(L, s) + dimensionMarkup(L, s, phone) : ""), [L, s, phone, sized]);

  /* ---------- pointer handling ---------- */
  const start = (ev: ReactPointerEvent, e: PlotElement, mode: Drag["mode"]) => {
    if (ev.button > 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = { id: e.id, mode, pointerId: ev.pointerId, sx: ev.clientX, sy: ev.clientY, x0: e.x, y0: e.y, w0: e.w, h0: e.h, moved: false };
    onSelect(e.id);
  };
  const move = (ev: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || ev.pointerId !== d.pointerId) return;
    if (!d.moved && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 4) return;
    d.moved = true;
    const dx = (ev.clientX - d.sx) / s, dy = (ev.clientY - d.sy) / s;
    if (d.mode === "move") {
      setLive({
        id: d.id, mode: "move", w: d.w0, h: d.h0,
        x: clamp(snap(d.x0 + dx), 0, Math.max(0, L.w - d.w0)),
        y: clamp(snap(d.y0 + dy), 0, Math.max(0, L.h - d.h0)),
      });
    } else {
      setLive({
        id: d.id, mode: "resize", x: d.x0, y: d.y0,
        w: clamp(snap(d.w0 + dx), 0.5, L.w - d.x0),
        h: clamp(snap(d.h0 + dy), 0.5, L.h - d.y0),
      });
    }
  };
  const end = (ev: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || ev.pointerId !== d.pointerId) return;
    drag.current = null;
    if (d.moved && live && live.id === d.id) {
      onCommit(d.id, d.mode === "move" ? { x: live.x, y: live.y } : { w: live.w, h: live.h });
    } else if (!d.moved) {
      onOpen(d.id);
    }
    setLive(null);
  };
  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };

  const active = live ? elements.find((e) => e.id === live.id) : undefined;

  return (
    <>
      <div
        className={`plot-area${box.resizing ? " no-anim" : ""}${live ? " dragging-now" : ""}`}
        ref={boxRef}
        onPointerDownCapture={() => {
          // Leave any text field, so arrow keys and shortcuts act on the plot.
          const a = document.activeElement as HTMLElement | null;
          if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) a.blur();
        }}
        onPointerDown={(ev) => {
          if (!(ev.target as HTMLElement).closest(".el")) onSelect(null);
        }}
      >
        <svg className="compass" viewBox="0 0 44 58" aria-hidden="true">
          <text x="22" y="12" textAnchor="middle" fontSize="13" fontWeight="600" fill="currentColor" style={{ fontFamily: "var(--font-serif)" }}>
            N
          </text>
          <circle cx="22" cy="36" r="17" fill="none" stroke="currentColor" strokeOpacity=".3" />
          <path d="M22 20l6 16-6-3-6 3z" fill="currentColor" />
          <path d="M22 52l-6-16 6 3 6-3z" fill="currentColor" fillOpacity=".25" />
        </svg>
        {sized && (
          <div
            className="plot"
            style={{ width: W, height: H, transform: `translate(${f(ox)}px, ${f(oy)}px)` }}
            role="application"
            aria-label={`Plan działki ${fmt(L.w)} na ${fmt(L.h)} m`}
          >
            <svg className="ground" width={W} height={H} dangerouslySetInnerHTML={{ __html: ground }} />
            {ready && leaders && <Leaders elements={elements} s={s} W={W} H={H} selected={selected} />}
            {ready &&
              elements.map((e, i) => (
                <Element
                  key={e.id}
                  e={e}
                  s={s}
                  index={i}
                  selected={selected === e.id}
                  dragging={live?.id === e.id}
                  chip={!leaders}
                  onPointerDown={(ev) => start(ev, e, "move")}
                  onKnobDown={(ev) => start(ev, e, "resize")}
                  onKeySelect={() => onOpen(e.id)}
                  handlers={handlers}
                />
              ))}
            {active && live && <Guides e={active} L={L} s={s} mode={live.mode} />}
          </div>
        )}
        <div className="mscale">
          <ScaleBar s={s} phone />
        </div>
      </div>
      <footer className="sfoot">
        <div className="scalebar">
          <ScaleBar s={s} />
        </div>
        <span>Siatka co {s >= 7 ? "1 m" : "5 m"} · przyciąganie co 0,5 m</span>
      </footer>
    </>
  );
}

/* ---------- one element ---------- */

const Element = memo(function Element({
  e,
  s,
  index,
  selected,
  dragging,
  chip,
  onPointerDown,
  onKnobDown,
  onKeySelect,
  handlers,
}: {
  e: PlotElement;
  s: number;
  index: number;
  selected: boolean;
  dragging: boolean;
  chip: boolean;
  onPointerDown: (ev: ReactPointerEvent) => void;
  onKnobDown: (ev: ReactPointerEvent) => void;
  onKeySelect: () => void;
  handlers: Record<string, (ev: ReactPointerEvent) => void>;
}) {
  const W = e.w * s, H = e.h * s;
  const art = useMemo(() => drawElement(e.type, W, H, s, e.id), [e.type, W, H, s, e.id]);
  const off = clamp(TYPES[e.type].lift * s * 0.12, 1, 9);
  const big = W > 70 && H > 40;
  return (
    <div
      className="el"
      data-dragging={dragging}
      aria-pressed={selected}
      role="button"
      tabIndex={0}
      aria-label={`${e.name}, ${TYPES[e.type].label}, ${fmt(e.w)} na ${fmt(e.h)} m, położenie ${fmt(e.x)}, ${fmt(e.y)} m`}
      style={
        {
          width: W,
          height: H,
          transform: `translate3d(${f(e.x * s)}px, ${f(e.y * s)}px, 0)`,
          zIndex: 1 + index,
          "--sx": `${f(off * 0.6)}px`,
          "--sy": `${f(off)}px`,
          "--sb": `${f(Math.max(1, off * 0.5))}px`,
          "--delay": `${120 + index * 60}ms`,
        } as React.CSSProperties
      }
      onPointerDown={onPointerDown}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          onKeySelect();
        }
      }}
      {...handlers}
    >
      <div className="body" dangerouslySetInnerHTML={{ __html: art }} />
      <div className="ring" />
      {chip && !selected && (
        <div className="chip" style={big ? { bottom: "50%" } : undefined}>
          {e.name}
        </div>
      )}
      {/* Its pointer events bubble to the element's handlers. */}
      <div className="knob" aria-hidden="true" onPointerDown={onKnobDown} />
    </div>
  );
});

/* ---------- leader labels beside the plot ---------- */

const LABEL_GAP = 40;

function Leaders({ elements, s, W, H, selected }: { elements: PlotElement[]; s: number; W: number; H: number; selected: string | null }) {
  const placed = useMemo(() => {
    const items = elements.map((e, i) => {
      const cy = (e.y + e.h / 2) * s;
      const left = e.x + e.w / 2 < W / s / 2;
      return { e, i, cy, left, ly: cy, ax: left ? e.x * s : (e.x + e.w) * s };
    });
    for (const side of [true, false]) {
      const col = items.filter((it) => it.left === side).sort((a, b) => a.cy - b.cy);
      // Push labels apart top-down, then pull back inside the plot bottom-up.
      col.forEach((it, k) => (it.ly = Math.max(it.cy, k ? col[k - 1].ly + LABEL_GAP : 12)));
      for (let k = col.length - 1; k >= 0; k--)
        col[k].ly = Math.min(col[k].ly, k === col.length - 1 ? H - 12 : col[k + 1].ly - LABEL_GAP);
    }
    return items;
  }, [elements, s, W, H]);

  const edge = 44, labelOff = 56;
  const d = placed
    .map(({ left, cy, ly, ax }) => {
      const bx = left ? 0 : W, kx = left ? -edge : W + edge;
      return `M${f(ax)},${f(cy)}H${f(bx)}L${f(kx)},${f(ly)}H${f(left ? -labelOff + 6 : W + labelOff - 6)}`;
    })
    .join("");
  return (
    <>
      <svg className="ground leader-lines" width={W} height={H} aria-hidden="true">
        <path d={d} fill="none" stroke="var(--color-ink-2)" strokeOpacity=".5" strokeWidth="1" />
        {placed.map(({ e, cy, ax }) => (
          <circle key={e.id} cx={ax} cy={cy} r="2.6" fill="#fcf9f1" stroke="var(--color-ink)" strokeWidth="1.2" />
        ))}
      </svg>
      {placed.map(({ e, i, left, ly }) => (
        <div
          key={e.id}
          className="leader"
          data-side={left ? "left" : "right"}
          data-sel={selected === e.id}
          style={
            {
              transform: left
                ? `translate(calc(-100% - ${labelOff}px), ${f(ly - 17)}px)`
                : `translate(${f(W + labelOff)}px, ${f(ly - 17)}px)`,
              "--delay": `${300 + i * 60}ms`,
            } as React.CSSProperties
          }
        >
          <div className="ln">{e.name}</div>
          <div className="ld">
            {fmt(e.w)} × {fmt(e.h)} m
          </div>
        </div>
      ))}
    </>
  );
}

/* ---------- live guides while dragging ---------- */

function Guides({ e, L, s, mode }: { e: PlotElement; L: Layout; s: number; mode: "move" | "resize" }) {
  const x = e.x * s, y = e.y * s, w = e.w * s, h = e.h * s, W = L.w * s, H = L.h * s;
  const dist = distances(e, L);
  const house = e.type === "dom";
  const pill = (cx: number, cy: number, v: number) => {
    const t = `${fmt(v)} m`;
    const warn = house && v < HOUSE_SETBACK;
    const tw = t.length * 7 + 14;
    return (
      <g transform={`translate(${f(cx)},${f(cy)})`}>
        <rect x={-tw / 2} y={-10} width={tw} height={20} rx={10} fill={warn ? "#f6dccd" : "#fcf9f1"} />
        <text textAnchor="middle" dy="4" fontSize="11.5" fontWeight="700" fill={warn ? "#93431f" : "#21392c"} style={{ fontFamily: "var(--font-sans)" }}>
          {t}
        </text>
      </g>
    );
  };
  const line = (d: string, v: number) => (
    <path d={d} stroke={house && v < HOUSE_SETBACK ? "#f6dccd" : "#fcf9f1"} strokeWidth="1.5" strokeDasharray="4 4" />
  );
  const cx = x + w / 2, cy = y + h / 2;
  return (
    <>
      <svg className="overlay" width={W} height={H} aria-hidden="true">
        {mode === "move" && (
          <>
            {dist.left > 0 && line(`M0,${f(cy)}H${f(x)}`, dist.left)}
            {dist.right > 0 && line(`M${f(x + w)},${f(cy)}H${f(W)}`, dist.right)}
            {dist.top > 0 && line(`M${f(cx)},0V${f(y)}`, dist.top)}
            {dist.bottom > 0 && line(`M${f(cx)},${f(y + h)}V${f(H)}`, dist.bottom)}
            {dist.left > 0 && pill(x / 2, cy, dist.left)}
            {dist.right > 0 && pill((x + w + W) / 2, cy, dist.right)}
            {dist.top > 0 && pill(cx, y / 2, dist.top)}
            {dist.bottom > 0 && pill(cx, (y + h + H) / 2, dist.bottom)}
          </>
        )}
      </svg>
      <div className="readout" style={{ left: f(cx), top: f(y) }}>
        {mode === "move" ? (
          <>
            x <span>{fmt(e.x)}</span> · y <span>{fmt(e.y)}</span> m
          </>
        ) : (
          <>
            <span>{fmt(e.w)}</span> × <span>{fmt(e.h)}</span> m
          </>
        )}
      </div>
    </>
  );
}

/* ---------- dimension lines and scale bar ---------- */

function dimensionMarkup(L: Layout, s: number, phone: boolean) {
  const W = L.w * s, H = L.h * s;
  const ink = "#2b4536", off = phone ? 16 : 24, t = 5;
  const tickEvery = L.w > 80 || L.h > 80 ? 20 : 10;
  let d = `M0,${-off}H${f(W)}M0,${-off - t}v${t * 2}M${f(W)},${-off - t}v${t * 2}M${-off},0V${f(H)}M${-off - t},0h${t * 2}M${-off - t},${f(H)}h${t * 2}`;
  for (let x = tickEvery; x < L.w; x += tickEvery) d += `M${f(x * s)},${-off - 2.5}v5`;
  for (let y = tickEvery; y < L.h; y += tickEvery) d += `M${-off - 2.5},${f(y * s)}h5`;
  d += `M0,-4V${-off - t - 2}M${f(W)},-4V${-off - t - 2}M-4,0H${-off - t - 2}M-4,${f(H)}H${-off - t - 2}`;
  let g = `<path d="${d}" stroke="${ink}" stroke-width="1" stroke-opacity=".7" fill="none"/>`;
  const lbl = (x: number, y: number, text: string, rot: boolean) =>
    `<g transform="translate(${f(x)},${f(y)})${rot ? " rotate(-90)" : ""}"><rect x="-27" y="-11" width="54" height="22" rx="11" fill="#e4e9db"/><text text-anchor="middle" dy="4.5" font-size="13" font-weight="700" fill="${ink}" style="font-family:var(--font-sans)">${text}</text></g>`;
  g += lbl(W / 2, -off, `${fmt(L.w)} m`, false) + lbl(-off, H / 2, `${fmt(L.h)} m`, true);
  return g;
}

function ScaleBar({ s, phone = false }: { s: number; phone?: boolean }) {
  const len = [1, 2, 5, 10, 20, 50, 100].find((l) => l * s >= (phone ? 60 : 110)) || 100;
  const px = len * s, seg = px / 4;
  return (
    <svg width={f(px + 24)} height="24" style={{ overflow: "visible" }} aria-label={`Podziałka ${len} m`}>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={f(i * seg)} y="0" width={f(seg)} height="6" fill={i % 2 ? "#f5f1e6" : "#21392c"} />
      ))}
      <rect width={f(px)} height="6" fill="none" stroke="#21392c" strokeWidth="1" />
      {[
        [0, "0", "middle"],
        [px / 2, fmt(len / 2), "middle"],
        [px, `${fmt(len)} m`, "middle"],
      ].map(([x, t, a]) => (
        <text key={String(t)} x={f(Number(x))} y="20" textAnchor={a as "middle"} fontSize="11" fontWeight="700" fill="#21392c" style={{ fontFamily: "var(--font-sans)" }}>
          {t}
        </text>
      ))}
    </svg>
  );
}

