// Intents (approved plan PEW-3 and build brief): every CV bullet is on the page, every fact the game shows
// exists as plain text linking to its role, no phone number or third-party requests, the console and the
// game load only when reached, and text meets WCAG AA contrast. These read the built site: run `npm run build` first.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { roles, projects, education, site } from '../src/data/cv';
import { stages } from '../src/lib/stages';

const dist = (p: string) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
const html = dist('index.html');
const run = dist('career-run/index.html');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (h: string) => h.replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const pageText = plain(html);

describe('CV content on the page', () => {
  // Bullet counts typed from the master CV (Linwei_CV_v2), newest role first.
  it('keeps every CV bullet of every role', () => {
    expect(roles.slice().reverse().map((r) => r.full.length)).toEqual([5, 5, 5, 4, 4, 3]);
    for (const r of roles) for (const b of r.full) expect(html).toContain(esc(b).replace(/'/g, '&#39;'));
  });

  it('lists the three CV projects and the education bullet in full', () => {
    expect(projects.map((p) => p.full.length)).toEqual([3, 3, 2]);
    for (const b of [...projects.flatMap((p) => p.full), ...education.full]) expect(pageText).toContain(plain(b));
  });

  it('orders roles newest first and leads each with its headline number', () => {
    const order = [...html.matchAll(/<article class="role[^"]*" id="role-(\w+)"/g)].map((m) => m[1]);
    expect(order).toEqual(['cs', 'eq', 'cb', 'prefab', 'nrc', 'ics']);
    const lead = html.match(/id="role-cs"[\s\S]*?<div class="big"><b>([^<]+)<\/b>/);
    expect(lead?.[1]).toBe('30B');
  });
});

describe('Career run mirrors the page', () => {
  it('has every fact it shows as plain text on the main page and links to its role', () => {
    expect(stages).toHaveLength(7);
    for (const s of stages) {
      const id = s.href.replace('/#', '');
      expect(html).toContain(`id="${id}"`);
      expect(run).toContain(`href="${s.href}"`);
      expect(pageText).toContain(plain(esc(s.big[0])));
      s.pts.slice(0, 1).forEach((p) => expect(pageText).toContain(plain(esc(p))));
    }
  });
});

describe('privacy and weight', () => {
  const urls = [...(html + run).matchAll(/(?:href|src|action)="(https?:\/\/[^"]+)"/g)].map((m) => new URL(m[1]).hostname);
  it('makes no third-party requests beyond outbound profile links', () => {
    const allowed = new Set(['greyyuan211.github.io', 'www.linkedin.com', 'github.com']);
    expect(urls.filter((u) => !allowed.has(u))).toEqual([]);
    expect(html + run).not.toMatch(/<(script|link)[^>]+(googletagmanager|google-analytics|fonts\.googleapis)/);
  });

  it('never publishes a phone number', () => {
    for (const p of [html, run, dist('resume/index.html')]) expect(plain(p)).not.toMatch(/\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}/);
    expect(JSON.stringify(site)).not.toMatch(/\d{3}[-. ]\d{3}[-. ]\d{4}/);
  });

  it('loads the q console only when the Play section is reached', () => {
    const assets = readdirSync(new URL('../dist/_astro/', import.meta.url));
    const consoleChunk = assets.find((f) => /^console\..*\.js$/.test(f));
    expect(consoleChunk).toBeTruthy();
    expect(html).not.toContain(consoleChunk!);
    const entry = assets.find((f) => /^index\.astro_astro_type_script.*\.js$/.test(f))!;
    expect(readFileSync(new URL(`../dist/_astro/${entry}`, import.meta.url), 'utf8')).toContain(consoleChunk!);
  });

  it('keeps the game code off the main page', () => {
    expect(html).not.toMatch(/career-run\.astro_astro_type_script/);
    expect(run).toMatch(/career-run\.astro_astro_type_script/);
  });
});

describe('accessibility basics', () => {
  it('has skip links, a language and landmarks on both pages', () => {
    for (const p of [html, run]) {
      expect(p).toContain('<html lang="en">');
      expect(p).toMatch(/class="skip" href="#?\/?[^"]*"/);
      expect(p).toContain('<main');
    }
  });

  it('ships a résumé PDF', () => {
    expect(existsSync(new URL(`../dist/${site.resumePdf}`, import.meta.url))).toBe(true);
  });
});

describe('contrast (WCAG AA 4.5:1)', () => {
  // Intent (approved plan PEW-11): both the night and the day token sets keep text above AA on every surface.
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  const block = (sel: string) => css.slice(css.indexOf(sel + ' {'), css.indexOf('}', css.indexOf(sel + ' {')));
  const sets = { night: block(':root'), day: block(":root[data-theme='day']") };
  const token = (set: string, n: string) => set.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))![1];
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  type Rgba = { r: number; g: number; b: number; a: number };
  const rawToken = (set: string, n: string) => set.match(new RegExp(`--${n}:\\s*([^;]+);`))![1].trim();
  const parseColor = (set: string, value: string): Rgba => {
    const v = value.trim();
    if (v === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const varRef = v.match(/^var\(--([\w-]+)\)$/);
    if (varRef) return parseColor(set, rawToken(set, varRef[1]));
    const hex = v.match(/^#([0-9a-f]{6})$/i);
    if (hex) return { r: parseInt(hex[1].slice(0, 2), 16), g: parseInt(hex[1].slice(2, 4), 16), b: parseInt(hex[1].slice(4, 6), 16), a: 1 };
    const rgba = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
    if (rgba) return { r: +rgba[1], g: +rgba[2], b: +rgba[3], a: rgba[4] === undefined ? 1 : +rgba[4] };
    const mix = v.match(/^color-mix\(\s*in srgb,\s*(.+?)\s+([\d.]+)%,\s*(.+?)\s*\)$/i);
    if (mix) {
      const p = +mix[2] / 100;
      const c1 = parseColor(set, mix[1]);
      const c2 = parseColor(set, mix[3]);
      const a = c1.a * p + c2.a * (1 - p);
      if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
      return {
        r: (c1.r * c1.a * p + c2.r * c2.a * (1 - p)) / a,
        g: (c1.g * c1.a * p + c2.g * c2.a * (1 - p)) / a,
        b: (c1.b * c1.a * p + c2.b * c2.a * (1 - p)) / a,
        a,
      };
    }
    throw new Error(`Unsupported colour expression: ${value}`);
  };
  const over = (fg: Rgba, bg: Rgba): Rgba => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const lumRgb = ({ r, g, b }: Rgba) => {
    const c = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratioRgb = (a: Rgba, b: Rgba) => {
    const [hi, lo] = [lumRgb(a), lumRgb(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const borderColorFor = (selector: string, prop: 'border-top' | 'border-bottom') => {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    let found: string | undefined;
    for (const m of stripped.matchAll(/([^{}@]+)\{([^{}]+)\}/g)) {
      const sels = m[1].split(',').map((s) => s.trim().replace(/\s+/g, ' '));
      if (!sels.includes(selector)) continue;
      for (const decl of m[2].split(';')) {
        const [k, ...rest] = decl.split(':');
        if (!rest.length) continue;
        const key = k.trim();
        const val = rest.join(':').trim();
        if (key === 'border-color' || key === `${prop}-color`) found = val;
        else if (key === prop) found = val.replace(/^\S+\s+\S+\s+/, '').trim();
      }
    }
    return found;
  };
  describe.each(Object.keys(sets) as (keyof typeof sets)[])('%s theme', (name) => {
    it.each(['fg', 'fg-2', 'fg-3', 'cyan', 'amber', 'up', 'down'])('text colour %s on every panel colour', (fg) => {
      for (const bg of ['bg', 'bg-2', 'panel', 'panel-2']) expect(ratio(token(sets[name], fg), token(sets[name], bg))).toBeGreaterThanOrEqual(4.5);
    });
    it('keeps the label on a filled accent readable', () => {
      expect(ratio(token(sets[name], 'on-accent'), token(sets[name], 'cyan'))).toBeGreaterThanOrEqual(4.5);
    });
    it('keeps highlight dividers visible on the selected order-book role', () => {
      const panel = parseColor(sets[name], 'var(--panel)');
      const selectedBg = over(parseColor(sets[name], 'var(--cyan-dim)'), panel);
      for (const [sel, prop] of [
        ['.rows', 'border-top'],
        ['.row', 'border-bottom'],
      ] as const) {
        const baseExpr = borderColorFor(sel, prop)!;
        const selExpr = borderColorFor(`.role.sel ${sel}`, prop) ?? baseExpr;
        expect(ratioRgb(over(parseColor(sets[name], baseExpr), panel), panel)).toBeGreaterThanOrEqual(1.2);
        expect(ratioRgb(over(parseColor(sets[name], selExpr), selectedBg), selectedBg)).toBeGreaterThanOrEqual(1.2);
      }
    });
  });
});

describe('theme switch', () => {
  // Intent (approved plan PEW-11): a labelled two-key switch, and a head script that sets the theme before first paint.
  it('offers Day theme and Night theme keys in a Colour theme group, with pressed state', () => {
    expect(html).toMatch(/role="group" aria-label="Colour theme"/);
    expect(html).toMatch(/data-mode="day" aria-pressed="false" aria-label="Day theme"/);
    expect(html).toMatch(/data-mode="night" aria-pressed="true" aria-label="Night theme"/);
  });
  it('sets data-theme in the head before any stylesheet-dependent content', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain("localStorage.getItem('theme')");
    expect(head).toContain('prefers-color-scheme: light');
  });
});

describe('career chart', () => {
  // Intents (approved plan PEW-13): the role links and accessible names stay, the opening view is the one
  // chosen on the plan (ALL, 1M candles), and every chart colour is a theme variable so PEW-11's day theme restyles it.
  const chart = html.match(/<svg id="chart"[\s\S]*?<\/svg>/)![0];
  const hex = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/;

  it('keeps one marker link and one role-strip link per role, named from the visible text', () => {
    for (const cls of ['mk', 'band']) {
      const links = [...chart.matchAll(new RegExp(`<a class="${cls}[^"]*" href="#role-(\\w+)" data-role="\\w+" aria-label="([^"]+)"`, 'g'))];
      expect(links.map((m) => m[1]).sort()).toEqual(['cb', 'cs', 'eq', 'ics', 'nrc', 'prefab']);
    }
    const marks = [...chart.matchAll(/<a class="mk[^"]*" href="#role-\w+" data-role="\w+" aria-label="([^"]+)"/g)].map((m) => m[1]);
    for (const r of roles) expect(marks).toContain(esc(`${r.mark}, ${r.company}, ${r.title}`));
  });

  it('opens on candles, the whole career and 1M candles, with the toolbar buttons the plan lists', () => {
    expect(chart).toContain('class="cu wk"');
    expect(html).toMatch(/data-range="ALL" aria-pressed="true"/);
    expect(html).toMatch(/data-p="1" aria-pressed="true"/);
    expect(html).toMatch(/data-type="candles" aria-pressed="true"/);
    for (const code of ['6M', '1Y', '3Y']) expect(html).toContain(`data-range="${code}"`);
    expect(html).toContain('data-type="line"');
  });

  it('uses no hex or rgb colour in the drawing or its styles', () => {
    expect(chart.replace(/href="[^"]*"/g, '')).not.toMatch(hex);
    const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
    const rules = css.slice(css.indexOf('/* Career chart'), css.indexOf('.ticket .co {'));
    expect(rules.length).toBeGreaterThan(1000);
    expect(rules).not.toMatch(hex);
  });
});

describe('section order and entrance motion', () => {
  // Intents (approved plan PEW-15): the F-key bar reads F1 EXPERIENCE, F2 PLAY, F3 SKILLS, F4 EDUCATION, F5 PROJECTS,
  // the ids stay, and motion is opt-in: hidden start states need .motion, and reduced motion turns every animation off.
  const css = readFileSync(new URL('../src/styles/motion.css', import.meta.url), 'utf8');

  it('reads the F-key bar in the chosen order', () => {
    const bar = html.match(/<nav class="keys"[\s\S]*?<\/nav>/)![0];
    const keys = [...bar.matchAll(/<a href="#(\w+)"[^>]*><b>(F\d)<\/b>([A-Z]+)<\/a>/g)].map((m) => `${m[2]} ${m[3]}:${m[1]}`);
    expect(keys).toEqual(['F1 EXPERIENCE:experience', 'F2 PLAY:play', 'F3 SKILLS:skills', 'F4 EDUCATION:education', 'F5 PROJECTS:projects']);
    const order = [...html.matchAll(/<section id="(\w+)" class="sec"/g)].map((m) => m[1]);
    expect(order).toEqual(['experience', 'play', 'skills', 'education', 'projects', 'contact']);
  });

  it('adds the motion class in the head only when motion is allowed, and drops it if the script never reports', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain('prefers-reduced-motion: no-preference');
    expect(head).toContain("classList.add('motion')");
    expect(head).toContain('3000');
  });

  it('hides content only under .motion and turns all animation off for reduced motion and print', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.trim());
    const hiding = rules.filter((r) => /(^|\n|\s)opacity:\s*0/.test(r) && !/@keyframes|^from|^0%/.test(r) && /\{/.test(r));
    for (const r of hiding) expect(r.split('{')[0]).toMatch(/^\.motion |^@media/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\), print \{[\s\S]*animation: none !important/);
  });

  it('colours the motion only with theme variables', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
});
