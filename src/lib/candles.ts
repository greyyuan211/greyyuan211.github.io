// Candles for the career chart, built from the CV roles. The CV stores months, so a month is the
// finest candle; nothing finer would be a fact. Time is a month slot: slot 0 is the first role's first month.
import type { Role } from '../data/cv';

export type Period = 1 | 3 | 12;

export interface RoleSpan {
  role: Role;
  /** First and last month slot the role owns; in a month two roles share, the newer one owns it. */
  a: number;
  b: number;
  /** Months owned so far. */
  n: number;
}

export interface Timeline {
  spans: RoleSpan[];
  /** Who owns each month slot; null between roles. */
  owner: (RoleSpan | null)[];
  /** Month slot of the current month. */
  last: number;
  /** One past the last month, where the open end of the chart sits. */
  end: number;
  /** Calendar month index (year * 12 + month0) of slot 0. */
  base: number;
}

export interface Candle {
  /** Slots from t0 up to, not including, t1 belong to the candle. */
  t0: number;
  t1: number;
  o: number;
  h: number;
  l: number;
  c: number;
  span: RoleSpan;
  /** The month slots that have a candle inside this one. */
  months: number[];
  /** The levels crossed by a promotion inside this candle. */
  promo: [number, number] | null;
}

export const LEVEL_NAMES = ['', 'INTERN', 'ENG I', 'ENG II', 'SENIOR'] as const;

/** Each month spent at a level lifts the candle rule's trend by this much, up to TREND_CAP. */
const TREND_STEP = 0.04;
const TREND_CAP = 0.9;
/** The market rule moves a close by up to +/- WIGGLE / 2 and a wick by up to WICK. */
const WIGGLE = 0.1;
const WICK = 0.03;

const idx = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;

export function buildTimeline(roles: readonly Role[], today: Date): Timeline {
  const base = idx(roles[0].from);
  const last = today.getFullYear() * 12 + today.getMonth() - base;
  const spans: RoleSpan[] = roles.map((role) => ({ role, a: 0, b: 0, n: 0 }));
  const owner: (RoleSpan | null)[] = [];
  for (let i = 0; i <= last; i++) {
    let o: RoleSpan | null = null;
    for (const s of spans) if (i >= idx(s.role.from) - base && i <= (s.role.to ? idx(s.role.to) - base : last)) o = s;
    owner.push(o);
  }
  for (const s of spans) {
    s.a = owner.indexOf(s);
    s.b = owner.lastIndexOf(s);
    s.n = s.b - s.a + 1;
  }
  return { spans, owner, last, end: last + 1, base };
}

/** Calendar year and month (0 to 11) of a month slot. */
export function calendar(tl: Timeline, slot: number): { year: number; month: number } {
  const t = tl.base + slot;
  return { year: Math.floor(t / 12), month: t - Math.floor(t / 12) * 12 };
}

/** A fixed number in [0, 1) for a month and a stream, so the market rule draws the same chart in every build and browser. */
function unit(i: number, stream: number): number {
  let x = (Math.imul(i + 1, 374761393) ^ Math.imul(stream + 1, 668265263)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

interface Month {
  slot: number;
  o: number;
  h: number;
  l: number;
  c: number;
  span: RoleSpan;
  promo: [number, number] | null;
}

/**
 * One candle per month a role owns. The trend is the role's level plus TREND_STEP for each month
 * spent at that level, so a promotion always jumps up. The market rule adds a fixed wiggle to each
 * close and wicks beyond open and close, so some months are red. A month opens at the last close.
 */
export function monthlyCandles(tl: Timeline): Month[] {
  const out: Month[] = [];
  const spentAt: Record<number, number> = {};
  let prevClose: number | null = null;
  let prevLevel: number | null = null;
  tl.owner.forEach((span, i) => {
    if (!span) return;
    const level = span.role.level;
    spentAt[level] = (spentAt[level] ?? 0) + 1;
    const trend = level + Math.min(TREND_CAP, TREND_STEP * spentAt[level]);
    const o = prevClose ?? level;
    const c = Math.max(level + 0.01, trend + (unit(i, 1) - 0.5) * WIGGLE);
    const h = Math.max(o, c) + unit(i, 2) * WICK;
    const l = Math.min(o, c) - unit(i, 3) * WICK;
    out.push({ slot: i, o, h, l, c, span, promo: prevLevel != null && level !== prevLevel ? [prevLevel, level] : null });
    prevClose = c;
    prevLevel = level;
  });
  return out;
}

/** First slot of the 1M, 3M (calendar quarter) or 1Y (calendar year) period holding a slot. */
export function periodStart(tl: Timeline, slot: number, p: Period): number {
  if (p === 1) return slot;
  const { month } = calendar(tl, slot);
  return slot - (p === 3 ? month % 3 : month);
}

/** Candles of one size: the open of the first month, the close of the last, the high and low over the period. */
export function candles(tl: Timeline, p: Period): Candle[] {
  const groups: Candle[] = [];
  for (const m of monthlyCandles(tl)) {
    const t0 = periodStart(tl, m.slot, p);
    const g = groups[groups.length - 1];
    if (g && g.t0 === t0) {
      g.h = Math.max(g.h, m.h);
      g.l = Math.min(g.l, m.l);
      g.c = m.c;
      g.span = m.span;
      g.months.push(m.slot);
      g.promo = g.promo ?? m.promo;
    } else groups.push({ t0, t1: t0 + p, o: m.o, h: m.h, l: m.l, c: m.c, span: m.span, months: [m.slot], promo: m.promo });
  }
  return groups;
}

export function periodLabel(tl: Timeline, t0: number, p: Period): string {
  const { year, month } = calendar(tl, t0);
  if (p === 1) return `${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][month]} ${year}`;
  if (p === 3) return `Q${Math.floor(month / 3) + 1} ${year}`;
  return `${year}`;
}
