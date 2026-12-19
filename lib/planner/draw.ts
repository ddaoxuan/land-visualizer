// Plan drawings for each element type, as SVG markup in pixel space.
// Inputs are numbers only (sizes and scale), never user text, so the markup is
// safe to inject.
import { TYPES, type ElementType, type Layout } from "./model";

const f = (v: number) => Math.round(v * 100) / 100;

/** Seeded pseudo-random numbers, so each element keeps the same texture. */
function rng(str: string) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000;
}

const R = (x: number, y: number, w: number, h: number, a = "") =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" ${a}/>`;
const C = (x: number, y: number, r: number, a = "") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0.5, r))}" ${a}/>`;

/** Draws a shape whose long side runs horizontally; rotates it for portrait elements. */
function rot(W: number, H: number, fn: (L: number, S: number) => string) {
  if (W >= H) return fn(W, H);
  return `<g transform="translate(${f(W)},0) rotate(90)">${fn(H, W)}</g>`;
}

/** Gradients and patterns the drawings refer to; rendered once per page. */
export const SHARED_DEFS = `
<radialGradient id="lv-tree" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#a6c47c"/><stop offset=".55" stop-color="#6a9150"/><stop offset="1" stop-color="#46703a"/></radialGradient>
<linearGradient id="lv-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f8f5"/><stop offset=".5" stop-color="#d4e7e0"/><stop offset="1" stop-color="#b9d5cd"/></linearGradient>
<linearGradient id="lv-water" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5d6df"/><stop offset="1" stop-color="#5a9fb4"/></linearGradient>
<filter id="lv-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".6" dy="1" stdDeviation=".5" flood-color="#182c18" flood-opacity=".32"/></filter>
<pattern id="lv-gravel" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#d2cbbb"/><circle cx="2" cy="2" r="1.1" fill="#b2aa98"/><circle cx="6.5" cy="4" r=".9" fill="#bdb5a2"/><circle cx="3.5" cy="7" r="1" fill="#a8a08d"/><circle cx="8" cy="8" r=".6" fill="#e6e0d2"/></pattern>`;

export function drawElement(type: ElementType, W: number, H: number, s: number, seedKey = ""): string {
  let o = "";
  switch (type) {
    case "dom": {
      const P = (pts: number[][], c: string) => `<polygon points="${pts.map((p) => p.map(f).join(",")).join(" ")}" fill="${c}"/>`;
      if (W >= H) {
        const k = H / 2;
        o += P([[0, 0], [W, 0], [W - k, k], [k, k]], "#d69a78") + P([[0, 0], [k, k], [0, H]], "#c78462");
        o += P([[0, H], [k, k], [W - k, k], [W, H]], "#a9634a") + P([[W, 0], [W, H], [W - k, k]], "#b87054");
        o += `<path d="M0,0L${f(k)},${f(k)}M0,${f(H)}L${f(k)},${f(k)}M${f(W)},0L${f(W - k)},${f(k)}M${f(W)},${f(H)}L${f(W - k)},${f(k)}" stroke="rgba(255,238,222,.38)" stroke-width="1"/>`;
        o += `<path d="M${f(k)},${f(k)}H${f(W - k)}" stroke="#7d4330" stroke-width="2" stroke-linecap="round"/>`;
      } else {
        const k = W / 2;
        o += P([[0, 0], [W, 0], [k, k]], "#d69a78") + P([[0, 0], [k, k], [k, H - k], [0, H]], "#c78462");
        o += P([[0, H], [k, H - k], [W, H]], "#a9634a") + P([[W, 0], [W, H], [k, H - k], [k, k]], "#b87054");
        o += `<path d="M0,0L${f(k)},${f(k)}M${f(W)},0L${f(k)},${f(k)}M0,${f(H)}L${f(k)},${f(H - k)}M${f(W)},${f(H)}L${f(k)},${f(H - k)}" stroke="rgba(255,238,222,.38)" stroke-width="1"/>`;
        o += `<path d="M${f(k)},${f(k)}V${f(H - k)}" stroke="#7d4330" stroke-width="2" stroke-linecap="round"/>`;
      }
      const step = Math.max(4, 0.5 * s);
      let t = "";
      for (let y = step; y < H; y += step) t += `M0,${f(y)}H${f(W)}`;
      o += `<path d="${t}" stroke="rgba(90,35,15,.08)" stroke-width="1"/>`;
      const cs = Math.max(4, 0.9 * s);
      o += R(W * 0.66, H * 0.2, cs, cs, 'fill="#6f645d" stroke="#4f4641" stroke-width="1" rx="1"');
      o += R(0, 0, W, H, 'fill="none" stroke="rgba(85,35,15,.5)" stroke-width="1"');
      break;
    }
    case "taras":
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S, 'fill="#d1ae86"');
        const p = Math.max(3.5, 0.45 * s);
        let i = 0;
        for (let y = 0; y < S; y += p, i++) if (i % 2) g += R(0, y, L, Math.min(p, S - y), 'fill="#c6a178"');
        let joints = "";
        const rnd = rng(seedKey + "t");
        i = 0;
        for (let y = 0; y < S; y += p, i++) joints += `M${f((rnd() * 0.6 + 0.2) * L)},${f(y)}v${f(Math.min(p, S - y))}`;
        for (let y = p; y < S; y += p) joints += `M0,${f(y)}H${f(L)}`;
        g += `<path d="${joints}" stroke="#a5835c" stroke-width=".8" opacity=".6"/>`;
        return g + R(0, 0, L, S, 'fill="none" stroke="#927050" stroke-width="1.2"');
      });
      break;
    case "warzywnik":
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S, 'fill="#e0d5bb" rx="2"');
        const bw = Math.max(5, 1.2 * s), gap = Math.max(3, 0.55 * s), mg = Math.max(2, 0.45 * s);
        const n = Math.max(1, Math.floor((S - 2 * mg + gap) / (bw + gap)));
        let y0 = (S - (n * bw + (n - 1) * gap)) / 2;
        const sw = Math.max(1.2, 0.12 * s);
        for (let i = 0; i < n; i++, y0 += bw + gap) {
          g += R(mg, y0, L - 2 * mg, bw, `fill="#654a36" stroke="#9c7a5a" stroke-width="${f(sw)}" rx="1.5"`);
          const rows = bw > 14 ? [0.3, 0.7] : [0.5], pitch = Math.max(4, 0.7 * s), r = Math.max(1.3, 0.24 * s);
          rows.forEach((rf, ri) => {
            for (let x = mg + pitch * (ri ? 0.9 : 0.5); x < L - mg - r; x += pitch)
              g += C(x, y0 + bw * rf, r, `fill="${(i + ri) % 2 ? "#86ac5c" : "#a0c174"}"`);
          });
        }
        return g + R(0, 0, L, S, 'fill="none" stroke="#ab9171" stroke-width="1" rx="2"');
      });
      break;
    case "sad": {
      o += R(0, 0, W, H, 'fill="#8fa874" rx="2"');
      o += R(0, 0, W, H, 'fill="none" stroke="rgba(55,80,40,.4)" stroke-width="1" stroke-dasharray="3 3" rx="2"');
      const sp = 4.5 * s, cols = Math.max(1, Math.round(W / sp)), rows = Math.max(1, Math.round(H / sp));
      const cw = W / cols, ch = H / rows, rc = Math.min(cw, ch) * 0.43;
      const rnd = rng(seedKey + "sad");
      let sh = "", tr = "";
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const cx = cw * (c + 0.5) + (rnd() - 0.5) * cw * 0.08, cy = ch * (r + 0.5) + (rnd() - 0.5) * ch * 0.08;
          const rr = rc * (0.88 + rnd() * 0.16);
          sh += C(cx + rr * 0.3, cy + rr * 0.38, rr, 'fill="rgba(35,55,28,.32)"');
          tr += C(cx, cy, rr, 'fill="url(#lv-tree)"');
          tr += C(cx - rr * 0.28, cy - rr * 0.3, rr * 0.38, 'fill="rgba(255,255,225,.14)"');
          for (let k = 0; k < 3; k++) {
            const a = rnd() * 6.28, d = rr * (0.3 + rnd() * 0.45);
            tr += C(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.max(1, rr * 0.08), 'fill="#c9604a"');
          }
        }
      o += sh + tr;
      break;
    }
    case "szklarnia":
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S, 'fill="url(#lv-glass)"');
        const rnd = rng(seedKey + "g");
        for (let x = Math.max(3, 0.5 * s); x < L - 2; x += Math.max(4, 0.7 * s)) {
          g += C(x, S * 0.27 + (rnd() - 0.5) * 2, Math.max(1.5, 0.3 * s), 'fill="#749c58" opacity=".42"');
          g += C(x + 1, S * 0.73 + (rnd() - 0.5) * 2, Math.max(1.5, 0.3 * s), 'fill="#749c58" opacity=".42"');
        }
        let panes = "";
        const pp = Math.max(6, s);
        for (let x = pp; x < L - 1; x += pp) panes += `M${f(x)},0V${f(S)}`;
        g += `<path d="${panes}" stroke="rgba(255,255,255,.85)" stroke-width="1"/>`;
        g += `<path d="M0,${f(S / 2)}H${f(L)}" stroke="#fff" stroke-width="2"/>`;
        g += `<polygon points="${f(L * 0.1)},0 ${f(L * 0.32)},0 ${f(L * 0.18)},${f(S)} 0,${f(S)} 0,${f(S * 0.6)}" fill="#fff" opacity=".2"/>`;
        return g + R(0, 0, L, S, `fill="none" stroke="#f6fbf9" stroke-width="${f(Math.max(1.5, 0.12 * s))}"`);
      });
      break;
    case "basen":
      o += rot(W, H, (L, S) => {
        const c = Math.max(3, 0.45 * s);
        let g = R(0, 0, L, S, 'fill="#ece5d5" stroke="#cdc2aa" stroke-width="1" rx="2"');
        g += R(c, c, L - 2 * c, S - 2 * c, 'fill="url(#lv-water)" rx="1.5"');
        let rp = "";
        for (let i = 1; i <= 3; i++) {
          const y = c + ((S - 2 * c) * i) / 4, a = Math.max(1, 0.12 * s);
          rp += `M${f(c + 4)},${f(y)}q${f(L * 0.08)},${f(-a)} ${f(L * 0.16)},0t${f(L * 0.16)},0t${f(L * 0.16)},0`;
        }
        g += `<path d="${rp}" stroke="#fff" stroke-opacity=".45" stroke-width="1" fill="none"/>`;
        return g;
      });
      break;
    case "garaz":
      // Gable roof in slate grey, ridge along the long side.
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S / 2, 'fill="#adb3b5"') + R(0, S / 2, L, S / 2, 'fill="#8f9598"');
        let seams = "";
        for (let x = Math.max(4, 0.6 * s); x < L - 1; x += Math.max(4, 0.6 * s)) seams += `M${f(x)},0V${f(S)}`;
        g += `<path d="${seams}" stroke="rgba(40,45,48,.12)" stroke-width="1"/>`;
        g += `<path d="M0,${f(S / 2)}H${f(L)}" stroke="#646b6e" stroke-width="2" stroke-linecap="round"/>`;
        return g + R(0, 0, L, S, 'fill="none" stroke="#5f6669" stroke-width="1"');
      });
      break;
    case "altana": {
      // Pyramid roof in timber, four faces meeting at a finial.
      const cx = W / 2, cy = H / 2;
      const P = (pts: number[][], c: string) => `<polygon points="${pts.map((p) => p.map(f).join(",")).join(" ")}" fill="${c}"/>`;
      o += P([[0, 0], [W, 0], [cx, cy]], "#cfa678") + P([[W, 0], [W, H], [cx, cy]], "#b48a5e");
      o += P([[0, H], [W, H], [cx, cy]], "#a17650") + P([[0, 0], [0, H], [cx, cy]], "#c09469");
      o += `<path d="M0,0L${f(W)},${f(H)}M${f(W)},0L0,${f(H)}" stroke="rgba(80,50,25,.35)" stroke-width="1"/>`;
      o += C(cx, cy, Math.max(1.5, 0.18 * s), 'fill="#6e4e33"');
      o += R(0, 0, W, H, 'fill="none" stroke="#7d5a3a" stroke-width="1"');
      break;
    }
    case "szopa":
      // Mono-pitch roof covered with roofing felt.
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S, 'fill="#6f7a6c"');
        let strips = "";
        for (let y = Math.max(3, 0.45 * s); y < S - 1; y += Math.max(3, 0.45 * s)) strips += `M0,${f(y)}H${f(L)}`;
        g += `<path d="${strips}" stroke="rgba(255,255,255,.12)" stroke-width="1"/>`;
        g += R(0, S - Math.max(2, 0.18 * s), L, Math.max(2, 0.18 * s), 'fill="#525c50"');
        return g + R(0, 0, L, S, 'fill="none" stroke="#454e43" stroke-width="1"');
      });
      break;
    case "wiata": {
      // A light roof on posts: translucent sheet, posts showing through.
      const post = Math.max(3, 0.25 * s);
      const xs = [0, W - post], ys = [0, H - post];
      if (W > 8 * s) xs.push(W / 2 - post / 2);
      if (H > 8 * s) ys.push(H / 2 - post / 2);
      xs.forEach((x) => ys.forEach((y) => (o += R(x, y, post, post, 'fill="#5d6468"'))));
      o += R(0, 0, W, H, 'fill="rgba(226,234,237,.62)"');
      o += rot(W, H, (L, S) => {
        let c = "";
        for (let x = Math.max(3, 0.35 * s); x < L - 1; x += Math.max(3, 0.35 * s)) c += `M${f(x)},0V${f(S)}`;
        return `<path d="${c}" stroke="rgba(120,140,148,.35)" stroke-width="1"/>`;
      });
      o += R(0, 0, W, H, 'fill="none" stroke="#7f8f96" stroke-width="1.2"');
      break;
    }
    case "podjazd":
      // Concrete pavers in a running bond.
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S, 'fill="#c2bcb0"');
        const ph = Math.max(3, 0.2 * s), pw = ph * 2;
        let joints = "";
        for (let y = 0, i = 0; y < S; y += ph, i++) {
          joints += `M0,${f(y)}H${f(L)}`;
          for (let x = i % 2 ? pw / 2 : 0; x < L; x += pw) joints += `M${f(x)},${f(y)}v${f(Math.min(ph, S - y))}`;
        }
        g += `<path d="${joints}" stroke="#a8a294" stroke-width=".7"/>`;
        return g + R(0, 0, L, S, 'fill="none" stroke="#9a9486" stroke-width="1.2"');
      });
      break;
    case "sciezka":
      // Stepping slabs set in gravel.
      o += rot(W, H, (L, S) => {
        let g = R(0, 0, L, S, 'fill="url(#lv-gravel)" rx="1.5"');
        const slab = Math.min(S * 0.8, 0.8 * s), step = slab + Math.max(2, 0.25 * s);
        const n = Math.max(1, Math.floor((L + step - slab) / step));
        let x = (L - (n * step - (step - slab))) / 2;
        for (let i = 0; i < n; i++, x += step) g += R(x, (S - slab) / 2, slab, slab, 'fill="#e2dccf" stroke="#b5ad9c" stroke-width=".8" rx="1.5"');
        return g;
      });
      break;
    case "plac": {
      // Sand, a sandpit in one corner and a swing frame.
      o += R(0, 0, W, H, 'fill="#ead9a8" rx="2"');
      const rnd = rng(seedKey + "p");
      for (let i = 0; i < (W * H) / 60; i++) o += C(rnd() * W, rnd() * H, 0.7, 'fill="#d3bf86"');
      const bw = Math.min(W, H) * 0.42, bd = Math.max(2, 0.15 * s);
      o += R(W * 0.08, H * 0.12, bw, bw, `fill="#f3e6bf" stroke="#a8804f" stroke-width="${f(bd)}" rx="1"`);
      const y = H * 0.72, x0 = W * 0.42, x1 = W * 0.92;
      o += `<path d="M${f(x0)},${f(y)}H${f(x1)}" stroke="#7b5a3c" stroke-width="${f(Math.max(2, 0.18 * s))}" stroke-linecap="round"/>`;
      [x0, x1].forEach((x) => (o += C(x, y, Math.max(1.8, 0.16 * s), 'fill="#5e4430"')));
      [0.36, 0.64].forEach((t) => (o += R(x0 + (x1 - x0) * t - 0.25 * s, y + Math.max(3, 0.35 * s), 0.5 * s, Math.max(2, 0.25 * s), 'fill="#d0603f" rx="1"')));
      o += R(0, 0, W, H, 'fill="none" stroke="#c4ad74" stroke-width="1" rx="2"');
      break;
    }
    case "drzewo": {
      const cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.47;
      o += C(cx + r * 0.25, cy + r * 0.32, r, 'fill="rgba(35,55,28,.3)"');
      o += C(cx, cy, r, 'fill="url(#lv-tree)"');
      const rnd = rng(seedKey + "d");
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.28 + rnd(), d = r * 0.55;
        o += C(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.32, 'fill="rgba(255,255,225,.07)"');
      }
      o += C(cx - r * 0.3, cy - r * 0.32, r * 0.36, 'fill="rgba(255,255,225,.14)"');
      o += C(cx, cy, Math.max(1, r * 0.06), 'fill="rgba(60,40,25,.5)"');
      break;
    }
    case "rabata": {
      // A soil bed with flowers in a few colours.
      o += R(0, 0, W, H, 'fill="#7a5a43" rx="3"');
      const rnd = rng(seedKey + "r");
      const cols = ["#e9a0b5", "#f2d06b", "#b79ad8", "#fff4e0", "#e07a6a"];
      const pitch = Math.max(4, 0.45 * s);
      for (let y = pitch / 2; y < H; y += pitch)
        for (let x = pitch / 2; x < W; x += pitch) {
          const jx = x + (rnd() - 0.5) * pitch * 0.5, jy = y + (rnd() - 0.5) * pitch * 0.5;
          o += C(jx, jy, pitch * 0.42, 'fill="#6f9a4f"');
          o += C(jx, jy, pitch * 0.2, `fill="${cols[Math.floor(rnd() * cols.length)]}"`);
        }
      o += R(0, 0, W, H, 'fill="none" stroke="#5c4330" stroke-width="1" rx="3"');
      break;
    }
    case "oczko": {
      // An irregular pond with stones along the edge and a lily pad.
      const rnd = rng(seedKey + "o");
      const cx = W / 2, cy = H / 2, n = 9;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2, k = 0.82 + rnd() * 0.16;
        return [cx + Math.cos(a) * (W / 2) * k, cy + Math.sin(a) * (H / 2) * k];
      });
      let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
      }
      o += `<path d="${d}Z" fill="#b9b2a2"/>`;
      o += `<path d="${d}Z" fill="url(#lv-water)" transform="translate(${f(cx)},${f(cy)}) scale(.86) translate(${f(-cx)},${f(-cy)})"/>`;
      pts.forEach((p, i) => i % 2 || (o += C(p[0], p[1], Math.max(1.5, 0.22 * s), 'fill="#a59d8c" stroke="#8a8272" stroke-width=".6"')));
      const lr = Math.max(2.5, 0.35 * s);
      o += `<path d="M${f(cx + W * 0.12)},${f(cy - H * 0.08)}m${f(lr)},0a${f(lr)},${f(lr)} 0 1 1 ${f(-lr * 0.3)},${f(-lr * 0.95)}l${f(-lr * 0.7)},${f(lr * 0.95)}z" fill="#7fae5e"/>`;
      break;
    }
    case "kompost": {
      // A slatted timber box with soil inside.
      o += R(0, 0, W, H, 'fill="#9b744e" rx="1"');
      const b = Math.max(2, 0.15 * s);
      o += R(b, b, W - 2 * b, H - 2 * b, 'fill="#4b3a2c"');
      const rnd = rng(seedKey + "k");
      for (let i = 0; i < (W * H) / 30; i++) o += C(b + rnd() * (W - 2 * b), b + rnd() * (H - 2 * b), 0.8, `fill="${rnd() > 0.5 ? "#6d8a45" : "#6a523d"}"`);
      o += R(0, 0, W, H, 'fill="none" stroke="#6f5235" stroke-width="1" rx="1"');
      break;
    }
    case "plot":
      // Posts with a rail between them; the rest of the strip stays clear.
      o += rot(W, H, (L, S) => {
        const post = Math.max(3, Math.min(S, 0.18 * s)), gap = 2.5 * s;
        let g = `<path d="M0,${f(S / 2)}H${f(L)}" stroke="#7a6a58" stroke-width="${f(Math.max(1.5, 0.08 * s))}"/>`;
        const n = Math.max(1, Math.round(L / gap));
        for (let i = 0; i <= n; i++) {
          const x = Math.min(L - post, Math.max(0, (L * i) / n - post / 2));
          g += R(x, S / 2 - post / 2, post, post, 'fill="#5f5245" rx=".6"');
        }
        return g;
      });
      break;
    case "szambo": {
      // Underground tank (dashed) with a manhole lid.
      o += R(0, 0, W, H, 'fill="rgba(150,148,140,.22)" stroke="#7d7b74" stroke-width="1" stroke-dasharray="3 3" rx="2"');
      const r = Math.min(W, H) * 0.24;
      o += C(W / 2, H / 2, r, 'fill="#8f8d87" stroke="#6c6a65" stroke-width="1.2"');
      o += C(W / 2, H / 2, r * 0.62, 'fill="none" stroke="#a9a7a0" stroke-width="1"');
      break;
    }
    case "studnia": {
      // A stone ring around dark water.
      const r = Math.min(W, H) / 2;
      o += C(W / 2, H / 2, r, 'fill="#b7b0a3" stroke="#8e877b" stroke-width="1"');
      o += C(W / 2, H / 2, r * 0.62, 'fill="#3f6f84"');
      o += C(W / 2 - r * 0.2, H / 2 - r * 0.2, r * 0.18, 'fill="rgba(255,255,255,.25)"');
      let ring = "";
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ring += `M${f(W / 2 + Math.cos(a) * r * 0.64)},${f(H / 2 + Math.sin(a) * r * 0.64)}L${f(W / 2 + Math.cos(a) * r)},${f(H / 2 + Math.sin(a) * r)}`;
      }
      o += `<path d="${ring}" stroke="#958e81" stroke-width="1"/>`;
      break;
    }
    case "pv":
      // Rows of ground-mounted solar panels.
      o += rot(W, H, (L, S) => {
        const depth = Math.max(5, 1.7 * s), gap = Math.max(3, 0.9 * s);
        const n = Math.max(1, Math.floor((S + gap) / (depth + gap)));
        let y = (S - (n * depth + (n - 1) * gap)) / 2, g = "";
        for (let i = 0; i < n; i++, y += depth + gap) {
          g += R(0, y, L, depth, 'fill="#2f3f5c" stroke="#9aa6b8" stroke-width=".8"');
          let grid = `M0,${f(y + depth / 2)}H${f(L)}`;
          for (let x = Math.max(4, 1 * s); x < L - 1; x += Math.max(4, 1 * s)) grid += `M${f(x)},${f(y)}v${f(depth)}`;
          g += `<path d="${grid}" stroke="rgba(200,215,235,.35)" stroke-width=".7"/>`;
          g += `<polygon points="${f(L * 0.15)},${f(y)} ${f(L * 0.3)},${f(y)} ${f(L * 0.22)},${f(y + depth)} ${f(L * 0.07)},${f(y + depth)}" fill="#fff" opacity=".08"/>`;
        }
        return g;
      });
      break;
    default:
      o += R(0, 0, W, H, 'fill="url(#lv-gravel)" rx="2"');
      o += R(0, 0, W, H, 'fill="none" stroke="#999180" stroke-width="1.2" rx="2"');
  }
  return `<svg width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}" aria-hidden="true">${o}</svg>`;
}

/** A small square swatch of a type's drawing, for lists and pickers. */
const SWATCH_METRES: Partial<Record<ElementType, number>> = {
  sad: 4, dom: 3.2, garaz: 3, altana: 2.5, drzewo: 2, studnia: 1.2, kompost: 1.2, szambo: 2, plot: 5, sciezka: 3, rabata: 2.4,
};

export function swatch(type: ElementType, px = 40) {
  return drawElement(type, px, px, px / (SWATCH_METRES[type] ?? 4.2), "sw" + type);
}

/** The lawn: mown stripes, a metre grid and a clipped hedge along the boundary. */
export function drawGround(L: Layout, s: number): string {
  const W = L.w * s, H = L.h * s;
  let g = `<rect width="${f(W)}" height="${f(H)}" fill="#a3b889"/>`;
  for (let y = 0, i = 0; y < L.h; y += 3, i++)
    if (i % 2) g += `<rect y="${f(y * s)}" width="${f(W)}" height="${f(Math.min(3, L.h - y) * s)}" fill="#b2c59a" opacity=".45"/>`;
  const minor = s >= 7 ? 1 : 5, major = s >= 7 ? 5 : 10;
  let mi = "", ma = "";
  for (let x = minor; x < L.w; x += minor) {
    if (x % major) mi += `M${f(x * s)},0V${f(H)}`;
    else ma += `M${f(x * s)},0V${f(H)}`;
  }
  for (let y = minor; y < L.h; y += minor) {
    if (y % major) mi += `M0,${f(y * s)}H${f(W)}`;
    else ma += `M0,${f(y * s)}H${f(W)}`;
  }
  g += `<path d="${mi}" stroke="#fff" stroke-opacity=".07" stroke-width="1"/><path d="${ma}" stroke="#fff" stroke-opacity=".2" stroke-width="1"/>`;
  const hw = Math.min(Math.max(0.6 * s, 4), 8);
  g += `<rect x="${f(hw / 2)}" y="${f(hw / 2)}" width="${f(W - hw)}" height="${f(H - hw)}" fill="none" stroke="#5d7d4c" stroke-width="${f(hw)}" rx="2"/>`;
  g += `<rect x="${f(hw / 2)}" y="${f(hw / 2)}" width="${f(W - hw)}" height="${f(H - hw)}" fill="none" stroke="#739461" stroke-width="${f(hw * 0.7)}" stroke-linecap="round" stroke-dasharray="0 ${f(hw * 0.95)}"/>`;
  return g;
}

/** A tiny map of a layout, for the layout cards. */
export function thumbnail(L: Layout, maxW = 86, maxH = 64) {
  const s = Math.min(maxW / L.w, maxH / L.h), W = L.w * s, H = L.h * s;
  let g = `<rect width="${f(W)}" height="${f(H)}" fill="#a3b889" rx="1.5"/>`;
  L.elements.forEach((e) => {
    g += `<rect x="${f(e.x * s)}" y="${f(e.y * s)}" width="${f(e.w * s)}" height="${f(e.h * s)}" fill="${TYPES[e.type].color}" rx=".6"/>`;
  });
  return `<svg width="${f(W)}" height="${f(H)}" aria-hidden="true">${g}</svg>`;
}

/** A drawn picture of a whole layout: lawn and every element, for the preset cards. */
export function preview(L: Layout, maxW: number, maxH: number) {
  const s = Math.min(maxW / L.w, maxH / L.h), W = L.w * s, H = L.h * s;
  let g = drawGround(L, s);
  // Low things first, so buildings and trees sit on top of paths and fences.
  [...L.elements]
    .sort((a, b) => TYPES[a.type].lift - TYPES[b.type].lift)
    .forEach((e) => {
      const art = drawElement(e.type, e.w * s, e.h * s, s, e.name + e.x + e.y).replace("<svg ", `<svg x="${f(e.x * s)}" y="${f(e.y * s)}" overflow="visible" `);
      g += `<g filter="url(#lv-shadow)">${art}</g>`;
    });
  return `<svg width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}" aria-hidden="true">${g}</svg>`;
}
