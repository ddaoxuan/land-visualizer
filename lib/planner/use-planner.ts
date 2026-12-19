"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadStore, readSharedFromUrl, saveStore, seed, type Layout, type Store } from "./model";

const HISTORY_LIMIT = 100;

type Step = { store: Store; label: string };
export type CommitOptions = { label?: string; coalesce?: string; history?: false };

/**
 * The planner's saved state with undo/redo. Starts from the seed so the server
 * render matches, then loads localStorage and any shared link on mount.
 */
export function usePlanner() {
  const [store, setStore] = useState<Store>(seed);
  const [ready, setReady] = useState(false);
  const [imported, setImported] = useState<Layout | null>(null);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const live = useRef<Store>(store);
  // Each step keeps the state on the other side of the action and what it was.
  const past = useRef<Step[]>([]);
  const future = useRef<Step[]>([]);
  const lastKey = useRef<{ key: string; at: number } | null>(null);

  const apply = useCallback((next: Store) => {
    live.current = next;
    setStore(next);
    setHistory({ canUndo: past.current.length > 0, canRedo: future.current.length > 0 });
  }, []);

  const boot = useRef<{ s: Store; shared: Layout | null } | null>(null);

  useEffect(() => {
    // Read storage and the URL once, even when StrictMode runs this effect twice.
    if (!boot.current) {
      let s = loadStore();
      let shared: Layout | null = null;
      try {
        shared = readSharedFromUrl(window.location.href);
      } catch {}
      if (shared) {
        s = { layouts: [...s.layouts, shared], currentId: shared.id };
        window.history.replaceState(null, "", window.location.pathname);
      }
      boot.current = { s, shared };
    }
    const { s, shared } = boot.current;
    // Loading saved state after the first render is intentional: the server
    // cannot see localStorage, so the first render uses the seed.
    apply(s);
    setImported(shared);
    setReady(true);
  }, [apply]);

  useEffect(() => {
    if (ready) saveStore(store);
  }, [store, ready]);

  /**
   * Applies a change as one undo step. Changes sharing a `coalesce` key within
   * 1.2 s (typing a name, stepping a size, nudging with arrows) become one step.
   * `history: false` applies without a step (switching layouts).
   */
  const commit = useCallback(
    (fn: (s: Store) => Store, opts: CommitOptions = {}) => {
      const prev = live.current;
      const next = fn(prev);
      if (next === prev) return;
      if (opts.history !== false) {
        const now = Date.now();
        const same = opts.coalesce && lastKey.current?.key === opts.coalesce && now - lastKey.current.at < 1200;
        if (!same) {
          past.current = [...past.current.slice(-HISTORY_LIMIT + 1), { store: prev, label: opts.label ?? "zmiana" }];
          future.current = [];
        }
        lastKey.current = opts.coalesce ? { key: opts.coalesce, at: now } : null;
      }
      apply(next);
    },
    [apply],
  );

  /** Undoes the last step; returns its label, or null when there is nothing to undo. */
  const undo = useCallback(() => {
    const step = past.current.at(-1);
    if (!step) return null;
    past.current = past.current.slice(0, -1);
    future.current = [{ store: live.current, label: step.label }, ...future.current];
    lastKey.current = null;
    apply(step.store);
    return step.label;
  }, [apply]);

  /** Redoes the last undone step; returns its label, or null. */
  const redo = useCallback(() => {
    const step = future.current[0];
    if (!step) return null;
    future.current = future.current.slice(1);
    past.current = [...past.current, { store: live.current, label: step.label }];
    lastKey.current = null;
    apply(step.store);
    return step.label;
  }, [apply]);

  // A share link pasted into an open tab only changes the hash.
  useEffect(() => {
    const onHash = () => {
      let shared: Layout | null = null;
      try {
        shared = readSharedFromUrl(window.location.href);
      } catch {}
      if (!shared) return;
      const layout = shared;
      window.history.replaceState(null, "", window.location.pathname);
      commit((s) => ({ layouts: [...s.layouts, layout], currentId: layout.id }), { label: "wczytanie układu z linku" });
      setImported(layout);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [commit]);

  const current = store.layouts.find((l) => l.id === store.currentId) ?? store.layouts[0];

  return { store, current, ready, imported, commit, undo, redo, ...history };
}

/** Replaces the current layout through `fn`. */
export const updateCurrent = (fn: (L: Layout) => Layout) => (s: Store): Store => ({
  ...s,
  layouts: s.layouts.map((l) => (l.id === s.currentId ? fn(l) : l)),
});

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
