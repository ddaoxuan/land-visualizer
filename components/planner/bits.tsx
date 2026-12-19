"use client";

import { useEffect, useState, type ReactNode } from "react";
import { clamp, fmt, parseNum, snap } from "@/lib/planner/model";

/* ---------- icons ---------- */

const icon = (d: ReactNode, w = 2) =>
  function Icon({ size = 17 }: { size?: number }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {d}
      </svg>
    );
  };

export const IconPlus = icon(<path d="M12 5v14M5 12h14" />, 2.4);
export const IconMinus = icon(<path d="M5 12h14" />, 2.4);
export const IconBack = icon(<path d="M15 18l-6-6 6-6" />, 2.2);
export const IconLink = icon(
  <>
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
  </>,
);
export const IconShare = icon(
  <>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
  </>,
);
export const IconTrash = icon(<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />);
export const IconCopy = icon(
  <>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
  </>,
);
export const IconUndo = icon(<path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />);
export const IconRedo = icon(<path d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />);
export const IconRotate = icon(<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />);
export const IconCheck = icon(<path d="M5 12l5 5L20 7" />, 3);
export const IconPresets = icon(
  <>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
    <path d="M3.5 10h17M10 10v10.5" />
  </>,
);

/**
 * The particle mark shared with daoxuan.dev and places-visited: the plot as a
 * 7x7 dot matrix with a 2x2 house in the accent colour.
 */
export function BrandMark({ size = 34, tile = false }: { size?: number; tile?: boolean }) {
  const dots: ReactNode[] = [];
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 7; i++) {
      const cx = 13.35 + i * 6.2167, cy = 13.35 + j * 6.2167;
      const house = (i === 3 || i === 4) && (j === 2 || j === 3);
      const edge = i === 0 || j === 0 || i === 6 || j === 6;
      dots.push(
        <circle
          key={`${i}-${j}`}
          cx={cx}
          cy={cy}
          r={house ? 2.92 : edge ? 2.36 : 1.05}
          fill={house ? "var(--color-accent)" : "var(--color-cream)"}
          fillOpacity={house || edge ? 1 : 0.32}
        />,
      );
    }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: "none" }}>
      {tile && <rect width="64" height="64" rx="14" fill="var(--color-pine)" />}
      {dots}
    </svg>
  );
}

/* ---------- number stepper ---------- */

export function Stepper({
  value,
  onChange,
  label,
  step = 0.5,
  min = 0.5,
  max = 999,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  step?: number;
  min?: number;
  max?: number;
}) {
  const [text, setText] = useState(fmt(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    // Show outside changes (dragging, undo) unless the user is typing.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!editing) setText(fmt(value));
  }, [value, editing]);
  const apply = (v: number) => {
    if (!Number.isFinite(v)) return setText(fmt(value));
    const next = clamp(snap(v), min, max);
    onChange(next);
    setText(fmt(next));
  };
  return (
    <div className="stepper">
      <button type="button" aria-label={`${label}: mniej`} onClick={() => apply(value - step)}>
        <IconMinus size={16} />
      </button>
      <input
        inputMode="decimal"
        aria-label={label}
        value={text}
        onFocus={() => setEditing(true)}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          setEditing(false);
          apply(parseNum(text));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            apply(value + (e.key === "ArrowUp" ? step : -step));
          }
        }}
      />
      <span className="unit">m</span>
      <button type="button" aria-label={`${label}: więcej`} onClick={() => apply(value + step)}>
        <IconPlus size={16} />
      </button>
    </div>
  );
}

/* ---------- toast ---------- */

export type ToastMsg = { id: number; text: string; action?: string; onAction?: () => void };

export function Toast({ toast, onClose }: { toast: ToastMsg | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, toast.action ? 5200 : 2400);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  return (
    <div role="status" aria-live="polite" style={{ position: "fixed", width: 0, height: 0 }}>
      {toast && (
        <div className="toast" key={toast.id}>
          <span className="ok">
            <IconCheck size={14} />
          </span>
          <span className="msg">{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                onClose();
                toast.onAction?.();
              }}
            >
              {toast.action}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Renders trusted SVG markup from lib/planner/draw (numbers only, no user text). */
export function Svg({ markup, className }: { markup: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: markup }} />;
}
