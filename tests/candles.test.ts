// Intents (approved plan PEW-13, candle rule "market" chosen by the captain): a promotion jumps the chart up a level,
// months between roles have no candle, a 3M candle spans its calendar quarter, and the crosshair locks onto a drawn candle
// and never rests between candles or past the last one.
import { describe, expect, it } from 'vitest';
import { roles } from '../src/data/cv';
import { buildTimeline, candles, monthlyCandles } from '../src/lib/candles';
import { geometry, nearest } from '../src/lib/chart-view';

// The CV's months are fixed; the current month is fixed too so the last role's months are.
const tl = buildTimeline(roles, new Date('2026-12-23T12:00:00'));
const months = monthlyCandles(tl);
const at = (slot: number) => months.find((m) => m.slot === slot)!;
// Slot 0 is May 2021. Typed from the CV: Eng II starts Jul 2024 = slot 38; Citi Commercial runs Mar 2023 to Jun 2024 (slot 37).
const JUL_2024 = 38;

describe('monthly candles', () => {
  it('jumps up a level in the month of each promotion, opening at the month before', () => {
    const jul = at(JUL_2024);
    expect(jul.promo).toEqual([2, 3]);
    expect(jul.o).toBe(at(JUL_2024 - 1).c);
    expect(jul.o).toBeLessThan(3);
    expect(jul.c).toBeGreaterThan(3);
    expect(months.filter((m) => m.promo).map((m) => m.promo)).toEqual([[1, 2], [2, 3], [3, 4]]);
  });

  it('draws no candle for months between roles', () => {
    // Aug 2021 is slot 3 and the NRC internship starts May 2022 (slot 12); it ends Aug 2022 (15) and PreFab starts Dec 2022 (19).
    const drawn = new Set(months.map((m) => m.slot));
    for (const slot of [4, 5, 6, 7, 8, 9, 10, 11, 16, 17, 18]) expect(drawn.has(slot)).toBe(false);
    for (const slot of [3, 12, 15, 19]) expect(drawn.has(slot)).toBe(true);
  });

  it('wiggles inside each role, red months included, without ever dropping below the role level', () => {
    expect(months.some((m) => m.c < m.o)).toBe(true);
    for (const m of months) {
      expect(m.c).toBeGreaterThanOrEqual(m.span.role.level + 0.01);
      expect(m.h).toBeGreaterThanOrEqual(Math.max(m.o, m.c));
      expect(m.l).toBeLessThanOrEqual(Math.min(m.o, m.c));
      expect(m.h - Math.max(m.o, m.c)).toBeLessThanOrEqual(0.03);
    }
  });

  it('is the same on every build', () => {
    expect(monthlyCandles(buildTimeline(roles, new Date('2026-12-23T12:00:00')))).toEqual(months);
  });
});

describe('3M and 1Y candles', () => {
  it('opens the Q3 2024 candle in July and closes it in September', () => {
    const q3 = candles(tl, 3).find((c) => c.t0 === JUL_2024)!;
    expect(q3.t1).toBe(JUL_2024 + 3);
    expect(q3.months).toEqual([38, 39, 40]);
    expect(q3.o).toBe(at(38).o);
    expect(q3.c).toBe(at(40).c);
    expect(q3.h).toBe(Math.max(at(38).h, at(39).h, at(40).h));
    expect(q3.l).toBe(Math.min(at(38).l, at(39).l, at(40).l));
    expect(q3.promo).toEqual([2, 3]);
  });

  it('holds only the months May to August in the 2021 yearly candle', () => {
    const y2021 = candles(tl, 12)[0];
    expect(y2021.months).toEqual([0, 1, 2, 3]);
    expect(y2021.t0).toBe(-4);
  });
});

describe('crosshair', () => {
  const g = geometry(720);
  const [w0, w1] = [-1, tl.end + 2];
  const X = (t: number) => ((t - w0) / (w1 - w0)) * g.PR;

  for (const p of [1, 3, 12] as const) {
    it(`locks onto the closest drawn ${p}M candle wherever the pointer is, gaps and the end included`, () => {
      const data = candles(tl, p);
      for (let t = w0 - 1; t <= w1 + 1; t += 0.25) {
        const c = nearest(data, p, X, t, g.PR)!;
        expect(data).toContain(c);
        const d = Math.abs(X(c.t0 + p / 2) - X(t));
        for (const other of data) {
          const x = X(other.t0 + p / 2);
          if (x >= 0 && x <= g.PR) expect(Math.abs(x - X(t))).toBeGreaterThanOrEqual(d - 1e-9);
        }
      }
      expect(nearest(data, p, X, tl.end + 1.5, g.PR)).toBe(data[data.length - 1]);
    });
  }
});
