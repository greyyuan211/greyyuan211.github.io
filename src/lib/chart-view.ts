// Draws the career chart as SVG text. The page renders it once at build time so it works without
// JavaScript, and the browser script calls the same functions again on zoom, pan and resize.
// Every colour is a class here and a theme variable in global.css.
import { LEVEL_NAMES, calendar, periodLabel, periodStart, type Candle, type Period, type RoleSpan, type Timeline } from './candles';

export type ChartType = 'candles' | 'line';
export type RangeCode = '6M' | '1Y' | '3Y' | 'ALL';

/** The view the chart opens with, chosen on the approved plan. */
export const OPENS_WITH: { range: RangeCode; p: Period; type: ChartType } = { range: 'ALL', p: 1, type: 'candles' };

export interface View {
  p: Period;
  type: ChartType;
  /** Visible window in month slots. */
  w0: number;
  w1: number;
  /** Selected role id. */
  sel: string;
}

export interface Geom {
  W: number;
  H: number;
  /** Width of the level scale on the right. */
  AX: number;
  /** Plot width. */
  PR: number;
  PT: number;
  /** Bottom of the plot; the role strip and time axis sit below it. */
  PB: number;
  phone: boolean;
}

export interface Plot {
  html: string;
  X: (t: number) => number;
  T: (x: number) => number;
  Y: (v: number) => number;
}

export function geometry(width: number): Geom {
  const W = Math.max(280, Math.round(width));
  const phone = W < 520;
  const H = phone ? 270 : 300;
  const AX = phone ? 50 : 60;
  return { W, H, AX, PR: W - AX, PT: 4, PB: H - 72, phone };
}

export function rangeWindow(tl: Timeline, code: RangeCode): [number, number] {
  if (code === 'ALL') return [-1, tl.end + 2];
  const n = { '6M': 6, '1Y': 12, '3Y': 36 }[code];
  return [tl.end - n, tl.end + Math.max(0.6, n * 0.04)];
}

/** Keeps a window between 3 candles and the whole career, and no further than a tenth past either end. */
export function clampWindow(tl: Timeline, p: Period, w0: number, w1: number): [number, number] {
  let span = w1 - w0;
  const minSpan = Math.max(4, 3 * p);
  const maxSpan = tl.end + 6;
  if (span < minSpan) {
    w0 = (w0 + w1) / 2 - minSpan / 2;
    span = minSpan;
  }
  if (span > maxSpan) {
    w0 = (w0 + w1) / 2 - maxSpan / 2;
    span = maxSpan;
  }
  const lo = -1 - span * 0.1;
  const hi = tl.end + 2 + span * 0.1;
  if (w0 < lo) w0 = lo;
  if (w0 + span > hi) w0 = hi - span;
  return [w0, w0 + span];
}

const tw = (s: string, px: number) => s.length * px * 0.6;
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Half a pixel puts a one-pixel line on a pixel row instead of blurring it over two.
const px = (v: number) => Math.round(v) + 0.5;
const f2 = (v: number) => v.toFixed(2);
const centre = (c: Candle) => (c.t0 + c.t1) / 2;

// The accessible name starts with the visible text, as WCAG 2.5.3 asks.
const bandLabel = (r: RoleSpan['role']) => `${r.short}, ${r.company}, ${r.title}`;
const markLabel = (r: RoleSpan['role']) => `${r.mark}, ${r.company}, ${r.title}`;

export function plot(tl: Timeline, data: Candle[], v: View, g: Geom): Plot {
  const { H, AX, PR, PT, PB } = g;
  const span = v.w1 - v.w0;
  const X = (t: number) => ((t - v.w0) / span) * PR;
  const T = (x: number) => v.w0 + (x / PR) * span;
  const vis = data.filter((c) => c.t1 > v.w0 && c.t0 < v.w1);
  const scope = vis.length ? vis : data;
  let lo = Math.min(...scope.map((c) => c.l));
  let hi = Math.max(...scope.map((c) => c.h));
  if (hi - lo < 0.3) {
    const m = (hi + lo) / 2;
    lo = m - 0.15;
    hi = m + 0.15;
  }
  const pad = hi - lo;
  lo -= pad * 0.06;
  hi += pad * 0.04;
  const yTop = PT + 40;
  const yBot = PB - 8;
  const Y = (val: number) => yBot - ((val - lo) / (hi - lo)) * (yBot - yTop);
  let o = `<defs><clipPath id="chart-clip"><rect x="0" y="0" width="${PR}" height="${H}"/></clipPath></defs>`;

  // Level scale on the right: names at whole levels, two-decimal values between.
  const step = [0.05, 0.1, 0.25, 0.5, 1].find((s) => ((yBot - yTop) / (hi - lo)) * s >= 30) ?? 1;
  const lastC = data[data.length - 1];
  const ly = Y(lastC.c);
  const showLast = ly > yTop - 30 && ly < yBot + 6;
  for (let val = Math.ceil(lo / step - 1e-9) * step; val <= hi + 1e-9; val += step) {
    const y = Y(val);
    if (y < PT + 6) continue;
    const whole = Math.abs(val - Math.round(val)) < 1e-6 && val >= 1 && val <= 4;
    o += `<line class="gl${whole ? '' : ' f'}" x1="0" x2="${PR}" y1="${px(y)}" y2="${px(y)}"/>`;
    if (!(showLast && Math.abs(y - ly) < 16)) o += `<text class="ax yl" data-y="${y.toFixed(1)}" x="${PR + 8}" y="${y + 4}">${whole ? LEVEL_NAMES[Math.round(val)] : f2(val)}</text>`;
  }

  // Time grid: years when zoomed out, quarters or months when zoomed in.
  const ppm = PR / span;
  const every = ppm * 12 < 44 ? 24 : ppm < 9 ? 12 : ppm < 26 ? 3 : 1;
  const labels: [number, string, boolean, number][] = [];
  for (let i = Math.floor(v.w0) - 1; i <= Math.ceil(v.w1) + 1; i++) {
    const { year, month } = calendar(tl, i);
    const k = year * 12 + month;
    if (every >= 12 ? month !== 0 || (every === 24 && year % 2) : k % every !== 0) continue;
    const x = X(i);
    if (x < 0 || x > PR || i > tl.last) continue;
    labels.push([x, month === 0 ? `${year}` : periodLabel(tl, i, 1).slice(0, 3), month === 0, year]);
    o += `<line class="gv" x1="${px(x)}" x2="${px(x)}" y1="${PT}" y2="${PB}"/>`;
  }

  o += '<g clip-path="url(#chart-clip)">';
  const sel = tl.spans.find((s) => s.role.id === v.sel);
  if (sel) o += `<rect class="selbg" x="${X(sel.a)}" y="${PT}" width="${X(sel.b + 1) - X(sel.a)}" height="${PB - PT}"/>`;
  const bw = Math.max(1, Math.min(ppm * v.p * 0.72, 28));
  if (v.type === 'candles') {
    for (const c of vis) {
      const x = X(centre(c));
      const cls = c.c >= c.o ? 'cu' : 'cd';
      const top = Y(Math.max(c.o, c.c));
      const bottom = Y(Math.min(c.o, c.c));
      o += `<line class="${cls} wk" x1="${px(x)}" x2="${px(x)}" y1="${Y(c.h)}" y2="${Y(c.l)}"/>`;
      const bx = bw >= 3 ? Math.round(x - bw / 2) : x - bw / 2;
      o += `<rect class="${cls}" stroke-width="0" x="${bx}" y="${Math.round(top)}" width="${bw >= 3 ? Math.round(bw) : bw}" height="${Math.max(1, Math.round(bottom - top))}"/>`;
    }
  } else {
    // A line is one run per stretch of consecutive candles; months between roles get a dashed link.
    const runs: [number, number][][] = [];
    const gaps: [number, number][][] = [];
    let run: [number, number][] = [];
    let prev: Candle | null = null;
    for (const c of data) {
      const pt: [number, number] = [X(centre(c)), Y(c.c)];
      if (prev && c.t0 !== prev.t1) {
        runs.push(run);
        gaps.push([run[run.length - 1], pt]);
        run = [];
      }
      run.push(pt);
      prev = c;
    }
    runs.push(run);
    for (const r of runs) {
      const d = r.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      o += `<path class="ar" d="${d} L${r[r.length - 1][0].toFixed(1)} ${yBot + 8} L${r[0][0].toFixed(1)} ${yBot + 8} Z"/><path class="ln" d="${d}"/>`;
    }
    for (const [a, b] of gaps) o += `<path class="ln gap" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>`;
  }
  o += '</g>';

  if (showLast) {
    o += `<line class="lp" x1="0" x2="${PR}" y1="${px(ly)}" y2="${px(ly)}"/>`;
    o += `<rect class="lpp" x="${PR + 2}" y="${ly - 9}" width="${AX - 4}" height="18" rx="3"/><text class="lpt" x="${PR + AX / 2}" y="${ly + 4}" text-anchor="middle">${f2(lastC.c)}</text>`;
  }

  // Achievement markers sit just above their role's candle. A label that would cover a candle,
  // another label or another marker stays hidden until its role is selected.
  const boxes: number[][] = [];
  const ink: number[][] = [];
  if (v.type === 'candles') {
    for (const c of vis) {
      const x = X(centre(c));
      ink.push([x - bw / 2 - 1, x + bw / 2 + 1, Y(c.h) - 1, Y(c.l) + 1]);
    }
  } else {
    let pp: [number, number] | null = null;
    for (const c of data) {
      const pt: [number, number] = [X(centre(c)), Y(c.c)];
      if (pp) ink.push([Math.min(pp[0], pt[0]), Math.max(pp[0], pt[0]), Math.min(pp[1], pt[1]) - 2, Math.max(pp[1], pt[1]) + 2]);
      pp = pt;
    }
  }
  const overlaps = (q: number[], b: number[]) => q[0] < b[1] && b[0] < q[1] && q[2] < b[3] && b[2] < q[3];
  const hits = (b: number[]) => boxes.some((q) => overlaps(q, b)) || ink.some((q) => overlaps(q, b));
  const order = [...tl.spans].sort((a, b) => (a.role.id === v.sel ? -1 : b.role.id === v.sel ? 1 : b.a - a.a));
  const spots = new Map<RoleSpan, [number, number]>();
  for (const s of tl.spans) {
    const t = (s.a + s.b + 1) / 2;
    const c = data.find((k) => t >= k.t0 && t < k.t1) ?? data.find((k) => k.span === s);
    if (!c) continue;
    const x = X(t);
    if (x < 4 || x > PR - 4) continue;
    spots.set(s, [x, Math.max(PT + 30, Y(c.h) - 12)]);
  }
  const nearDot = (s: RoleSpan, b: number[]) => [...spots].some(([s2, [x2, y2]]) => s2 !== s && overlaps([x2 - 7, x2 + 7, y2 - 22, y2 + 7], b));
  let marks = '';
  for (const s of order) {
    const spot = spots.get(s);
    if (!spot) continue;
    const [x, y] = spot;
    const on = s.role.id === v.sel;
    const w = tw(s.role.mark, on ? 12.5 : 11.5);
    const lx = Math.min(Math.max(x, w / 2 + 2), PR - w / 2 - 2);
    const box = [lx - w / 2 - 3, lx + w / 2 + 3, y - 29, y - 13];
    let showLabel = false;
    if (box[2] >= PT && !hits(box) && !nearDot(s, box)) showLabel = true;
    if (showLabel || on) {
      showLabel = true;
      boxes.push(box);
    }
    marks =
      `<a class="mk${on ? ' on' : ''}" href="#role-${s.role.id}" data-role="${s.role.id}" aria-label="${esc(markLabel(s.role))}"><circle class="ring" cx="${x}" cy="${y}" r="13"/><circle class="dot focus-ring" cx="${x}" cy="${y}" r="${on ? 6 : 4.5}"/>${showLabel ? `<text class="lab" x="${lx}" y="${y - 16}" text-anchor="middle">${esc(s.role.mark)}</text>` : ''}</a>` +
      marks;
  }
  o += marks;

  // Role strip, like the session row under a price chart.
  const named: number[][] = [];
  const fits = new Map<RoleSpan, boolean>();
  // The selected role names itself first, so a neighbour whose name would touch it stays unnamed.
  for (const s of [...tl.spans].sort((a, b) => (a.role.id === v.sel ? -1 : b.role.id === v.sel ? 1 : 0))) {
    const a = Math.max(0, X(s.a));
    const b = Math.min(PR, X(s.b + 1));
    const w = tw(s.role.short, 11.5);
    const cx = Math.min(Math.max((a + b) / 2, w / 2 + 2), PR - w / 2 - 2);
    const box = [cx - w / 2 - 6, cx + w / 2 + 6];
    const fit = s.role.id === v.sel || (b - a >= w * 0.6 && !named.some((n) => n[0] < box[1] && box[0] < n[1]));
    if (fit) named.push(box);
    fits.set(s, fit);
  }
  // The selected strip is drawn last so its outline sits on top.
  for (const s of [...tl.spans].sort((a, b) => (a.role.id === v.sel ? 1 : b.role.id === v.sel ? -1 : 0))) {
    const a = Math.max(0, X(s.a));
    const b = Math.min(PR, X(s.b + 1));
    if (b <= 0 || a >= PR) continue;
    const on = s.role.id === v.sel;
    const w = tw(s.role.short, 11.5);
    const cx = Math.min(Math.max((a + b) / 2, w / 2 + 2), PR - w / 2 - 2);
    o += `<a class="band${on ? ' on' : ''}" href="#role-${s.role.id}" data-role="${s.role.id}" aria-label="${esc(bandLabel(s.role))}"><rect class="focus-ring" x="${a}" y="${PB + 10}" width="${Math.max(b - a, 3)}" height="11" rx="2"/>${fits.get(s) ? `<text x="${cx}" y="${PB + 38}" text-anchor="middle">${esc(s.role.short)}</text>` : ''}</a>`;
  }

  // Time labels last: years first, then months where they do not touch. With no year boundary on
  // screen, the first month that fits carries its year.
  const placed: number[][] = [];
  const put = (x: number, s: string) => {
    const w = tw(s, 11);
    const a = x - w / 2 - 4;
    const b = x + w / 2 + 4;
    if (a < 0 || b > PR || placed.some((q) => q[0] < b && a < q[1])) return false;
    placed.push([a, b]);
    o += `<text class="ax tl" data-a="${a.toFixed(1)}" data-b="${b.toFixed(1)}" x="${x}" y="${H - 9}" text-anchor="middle">${s}</text>`;
    return true;
  };
  let years = 0;
  for (const [x, s, isYear] of labels) if (isYear && put(x, s)) years++;
  if (!years) for (const [x, s, isYear, y] of labels) if (!isYear && put(x, `${s} ${y}`)) break;
  for (const [x, s, isYear] of labels) if (!isYear) put(x, s);
  return { html: o, X, T, Y };
}

/** The candle whose centre is nearest a time, among those on screen; the crosshair never rests anywhere else. */
export function nearest(data: Candle[], p: Period, X: (t: number) => number, t: number, PR: number): Candle | null {
  let best: Candle | null = null;
  let bestD = Infinity;
  for (const k of data) {
    const kx = X(k.t0 + p / 2);
    if (kx < 0 || kx > PR) continue;
    const d = Math.abs(kx - X(t));
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
}

/** The candle that holds a time, if the period has one. */
export function candleAt(tl: Timeline, data: Candle[], p: Period, t: number): { t0: number; candle: Candle | null } {
  const t0 = periodStart(tl, Math.floor(t), p);
  return { t0, candle: data.find((k) => k.t0 === t0) ?? null };
}

/** Legend lines for the candle under the crosshair, or the latest candle when there is none. */
export function legend(tl: Timeline, data: Candle[], p: Period, candle: Candle | null): { l1: string; l2: string } {
  const c = candle ?? data[data.length - 1];
  const name = periodLabel(tl, c.t0, p);
  const size = { 1: '1M', 3: '3M', 12: '1Y' }[p];
  const change = c.c - c.o;
  const cls = change >= 0 ? 'u' : 'd';
  const sign = change >= 0 ? '+' : '−';
  const l1 = `<span class="lt">${name}</span><span>${size}</span><span class="ohlc">O <i class="${cls}">${f2(c.o)}</i> H <i class="${cls}">${f2(c.h)}</i> L <i class="${cls}">${f2(c.l)}</i> C <i class="${cls}">${f2(c.c)}</i></span><span class="${cls}">${sign}${f2(Math.abs(change))} (${sign}${Math.abs((change / c.o) * 100).toFixed(1)}%)</span>`;
  let l2: string;
  if (p === 1) {
    const s = c.span;
    l2 = `<b>${esc(s.role.short)}</b><span class="ttl"> · ${esc(s.role.title)}</span> · ${LEVEL_NAMES[s.role.level]} · month ${c.months[0] - s.a + 1} of ${s.n}${s.role.to ? '' : ' so far'}`;
  } else {
    const counts = new Map<RoleSpan, number>();
    for (const i of c.months) counts.set(tl.owner[i]!, (counts.get(tl.owner[i]!) ?? 0) + 1);
    l2 = [...counts].map(([s, n]) => `<b>${esc(s.role.short)}</b> ${n} mo`).join(' · ');
    const between = Math.min(c.t0 + p, tl.end) - Math.max(c.t0, 0) - c.months.length;
    if (between > 0) l2 += ` · ${between} mo between roles`;
  }
  if (c.promo) l2 += ` · <span class="ev">▲ ${LEVEL_NAMES[c.promo[0]]} → ${LEVEL_NAMES[c.promo[1]]}</span>`;
  return { l1, l2 };
}
