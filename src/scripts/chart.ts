// Interactive career chart: range and candle buttons, zoom, drag to pan, and a crosshair that locks
// onto the nearest drawn candle. Drawing is src/lib/chart-view.ts, the same code the page was built with.
// Role selection is shared with terminal.ts through two document events, so neither script imports the other:
// "chart-pick" says the visitor picked a role on the chart, "role-selected" says a role is now selected.
import { buildTimeline, candles, periodLabel, type Candle, type Period } from '../lib/candles';
import { roles } from '../data/cv';
import { OPENS_WITH, candleAt, clampWindow, geometry, legend, nearest, plot, rangeWindow, type ChartType, type Geom, type RangeCode } from '../lib/chart-view';

const svg = document.querySelector<SVGSVGElement>('#chart');
const cw = document.querySelector<HTMLElement>('#chart-wrap');
const root = document.querySelector<HTMLElement>('.chart');
if (svg && cw && root) start(svg, cw, root);

function start(svg: SVGSVGElement, cw: HTMLElement, root: HTMLElement): void {
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const base = q<SVGGElement>('.base');
  const xhl = q<SVGGElement>('.xhl');
  const xh = q<SVGGElement>('.xh');
  const tl = buildTimeline(roles, new Date());
  const px = (v: number) => Math.round(v) + 0.5;

  const S = {
    p: OPENS_WITH.p as Period,
    type: OPENS_WITH.type as ChartType,
    range: OPENS_WITH.range as RangeCode | null,
    w0: 0,
    w1: 0,
    sel: roles[roles.length - 1].id,
    /** Month slot under the pointer, or null when no crosshair is wanted. */
    hx: null as number | null,
  };
  let data: Candle[] = candles(tl, S.p);
  let G: Geom = geometry(cw.clientWidth);
  let P = plot(tl, data, { ...S }, G);

  const setWindow = (w0: number, w1: number, keepRange = false) => {
    [S.w0, S.w1] = clampWindow(tl, S.p, w0, w1);
    if (!keepRange) S.range = null;
    render();
  };
  const setRange = (code: RangeCode) => {
    S.range = code;
    const [a, b] = rangeWindow(tl, code);
    setWindow(a, b, true);
  };
  /** Zooms about a time, or about the newest candle when the window already shows the end. */
  const zoomAt = (f: number, t?: number) => {
    const a = t ?? (S.w1 >= tl.end ? tl.end : (S.w0 + S.w1) / 2);
    setWindow(a - (a - S.w0) * f, a + (S.w1 - a) * f);
  };

  function render(): void {
    G = geometry(cw.clientWidth);
    svg.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
    svg.setAttribute('height', String(G.H));
    P = plot(tl, data, { p: S.p, type: S.type, w0: S.w0, w1: S.w1, sel: S.sel }, G);
    base.innerHTML = P.html;
    root.querySelectorAll<HTMLElement>('[data-range]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.range === S.range)));
    root.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.p) === S.p)));
    root.querySelectorAll<HTMLElement>('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === S.type)));
    drawCross();
  }

  const setLegend = (c: Candle | null) => {
    const l = legend(tl, data, S.p, c);
    q('.lg .l1').innerHTML = l.l1;
    q('.lg .l2').innerHTML = l.l2;
  };
  const showTicks = (hide: (e: SVGElement) => boolean) =>
    svg.querySelectorAll<SVGElement>('.tl, .yl').forEach((e) => e.setAttribute('visibility', hide(e) ? 'hidden' : 'visible'));

  function drawCross(): void {
    const c = S.hx == null ? null : nearest(data, S.p, P.X, S.hx, G.PR);
    if (!c) {
      xh.setAttribute('display', 'none');
      xhl.setAttribute('display', 'none');
      showTicks(() => false);
      setLegend(null);
      return;
    }
    const { PR, PB, PT, H, AX } = G;
    const x = P.X(c.t0 + S.p / 2);
    const cy = P.Y(c.c);
    xh.setAttribute('display', '');
    xhl.setAttribute('display', '');
    const set = (sel: string, attrs: Record<string, string | number>) => {
      const el = q(sel);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      return el;
    };
    set('.xv', { x1: px(x), x2: px(x), y1: PT, y2: PB + 22 });
    set('.xhz', { x1: 0, x2: PR, y1: px(cy), y2: px(cy) });
    const label = periodLabel(tl, c.t0, S.p);
    const w = label.length * 11 * 0.6 + 14;
    const lx = Math.min(Math.max(x, w / 2), PR - w / 2);
    set('.xtp', { x: lx - w / 2, y: H - 23, width: w });
    set('.xtt', { x: lx, y: H - 10 }).textContent = label;
    set('.xvp', { x: PR + 2, y: cy - 9, width: AX - 4 });
    set('.xvt', { x: PR + AX / 2, y: cy + 4 }).textContent = c.c.toFixed(2);
    set('.xd', { cx: x, cy, class: `xd ${S.type === 'line' ? 'l' : c.c >= c.o ? 'u' : 'd'}` });
    showTicks((e) =>
      e.classList.contains('tl')
        ? Number(e.dataset.a) < lx + w / 2 + 2 && lx - w / 2 - 2 < Number(e.dataset.b)
        : Math.abs(Number(e.dataset.y) - cy) < 16,
    );
    setLegend(c);
  }

  // Role selection
  function select(id: string, reveal: boolean): void {
    S.sel = id;
    const s = tl.spans.find((k) => k.role.id === id);
    if (s && reveal && (s.a < S.w0 || s.b + 1 > S.w1)) {
      const span = S.w1 - S.w0;
      const mid = (s.a + s.b + 1) / 2;
      setWindow(mid - span / 2, mid + span / 2, true);
    } else render();
  }
  document.addEventListener('role-selected', (e) => {
    const id = (e as CustomEvent<string>).detail;
    select(id, id !== S.sel);
  });

  // Pointer: a mouse hover moves the crosshair, a drag pans, two fingers pinch, and a still touch of
  // 350 ms starts moving the crosshair instead of panning.
  const pts = new Map<number, [number, number]>();
  interface Drag { x0: number; y0: number; w0: number; w1: number; moved: boolean; scrub: boolean; touch: boolean; target: Element }
  let drag: Drag | null = null;
  let pinch: { d: number; t: number; w0: number; w1: number } | null = null;
  let hold = 0;
  const loc = (e: { clientX: number }) => {
    const b = svg.getBoundingClientRect();
    return ((e.clientX - b.left) / b.width) * G.W;
  };
  const cross = (e: { clientX: number }) => {
    S.hx = P.T(Math.min(Math.max(loc(e), 0), G.PR));
    drawCross();
  };

  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      // The browser no longer tracks this pointer; the gesture simply does not start.
    }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    clearTimeout(hold);
    if (pts.size === 1) {
      const d: Drag = { x0: e.clientX, y0: e.clientY, w0: S.w0, w1: S.w1, moved: false, scrub: false, touch: e.pointerType !== 'mouse', target: e.target as Element };
      drag = d;
      if (d.touch)
        hold = window.setTimeout(() => {
          if (drag === d && !d.moved) {
            d.scrub = true;
            cross(e);
          }
        }, 350);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const bx = svg.getBoundingClientRect();
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, t: P.T(((((a[0] + b[0]) / 2) - bx.left) / bx.width) * G.W), w0: S.w0, w1: S.w1 };
      drag = null;
    }
  });

  svg.addEventListener('pointermove', (e) => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      const bx = svg.getBoundingClientRect();
      const mx = ((((a[0] + b[0]) / 2) - bx.left) / bx.width) * G.W;
      const span = ((pinch.w1 - pinch.w0) * pinch.d) / d;
      const w0 = pinch.t - (mx / G.PR) * span;
      setWindow(w0, w0 + span);
      return;
    }
    if (drag) {
      const dx = e.clientX - drag.x0;
      const dy = e.clientY - drag.y0;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        clearTimeout(hold);
        if (!drag.scrub) svg.classList.add('grab');
      }
      if (drag.scrub) {
        cross(e);
        return;
      }
      if (drag.moved) {
        const shift = (-dx / G.PR) * (drag.w1 - drag.w0) * (G.W / svg.getBoundingClientRect().width);
        setWindow(drag.w0 + shift, drag.w1 + shift);
        if (!drag.touch) cross(e);
        return;
      }
    }
    if (e.pointerType === 'mouse') cross(e);
  });

  function finish(e: PointerEvent, cancel: boolean): void {
    clearTimeout(hold);
    pts.delete(e.pointerId);
    svg.classList.remove('grab');
    if (pinch) {
      if (pts.size < 2) pinch = null;
      drag = null;
      return;
    }
    if (drag && !drag.moved && !cancel) {
      // A click or tap puts the crosshair there and selects the role under it.
      cross(e);
      // The pointer is captured, so the event's own target is the chart; the element pressed is the one to ask.
      const hit = drag.target.closest<SVGElement>('[data-role]');
      const c = S.hx == null ? null : candleAt(tl, data, S.p, S.hx).candle;
      const id = hit?.dataset.role ?? c?.span.role.id;
      if (id) pick(id);
    }
    drag = null;
  }
  svg.addEventListener('pointerup', (e) => finish(e, false));
  svg.addEventListener('pointercancel', (e) => finish(e, true));
  svg.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !drag) {
      S.hx = null;
      drawCross();
    }
  });
  const pick = (id: string) => {
    S.sel = id;
    render();
    document.dispatchEvent(new CustomEvent('chart-pick', { detail: id }));
  };
  // The role links are real links; the click never navigates, and the keyboard's Enter picks the role.
  svg.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<SVGElement>('a[data-role]');
    if (!a) return;
    e.preventDefault();
    if (e.detail === 0) pick(a.dataset.role!);
  });
  // A long touch on a link would open the browser's link menu instead of the crosshair.
  svg.addEventListener('contextmenu', (e) => e.preventDefault());
  // Once the hold has started the crosshair, a slide must not scroll the page.
  cw.addEventListener('touchmove', (e) => {
    if (drag?.scrub && e.cancelable) e.preventDefault();
  }, { passive: false });

  // Wheel: a plain scroll belongs to the page and shows a hint; Ctrl or Cmd + scroll zooms about the pointer;
  // a sideways scroll pans.
  let hintTimer = 0;
  svg.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      const shift = (e.deltaX / G.PR) * (S.w1 - S.w0);
      setWindow(S.w0 + shift, S.w1 + shift);
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoomAt(Math.exp(e.deltaY * (Math.abs(e.deltaY) < 40 ? 0.012 : 0.0016)), P.T(loc(e)));
      cross(e);
      return;
    }
    const hint = q('.zh');
    hint.classList.add('on');
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => hint.classList.remove('on'), 1400);
  }, { passive: false });

  cw.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === '+' || e.key === '=') zoomAt(1 / 1.4);
    else if (e.key === '-' || e.key === '_') zoomAt(1.4);
    else if (e.key === '0' || e.key === 'Home') setRange('ALL');
    else return;
    e.preventDefault();
  });

  root.querySelector('.tb')!.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.range) setRange(b.dataset.range as RangeCode);
    else if (b.dataset.p) {
      S.p = Number(b.dataset.p) as Period;
      data = candles(tl, S.p);
      setWindow(S.w0, S.w1, true);
    } else if (b.dataset.type) {
      S.type = b.dataset.type as ChartType;
      render();
    } else if (b.dataset.zoom === 'in') zoomAt(1 / 1.4);
    else if (b.dataset.zoom === 'out') zoomAt(1.4);
    else if (b.dataset.zoom === 'reset') setRange('ALL');
  });

  [S.w0, S.w1] = clampWindow(tl, S.p, ...rangeWindow(tl, OPENS_WITH.range));
  new ResizeObserver(render).observe(cw);
  render();
}
