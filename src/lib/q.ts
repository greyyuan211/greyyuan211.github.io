import { roles, projects, skills, education, site, type Role } from '../data/cv';
import { toYear } from './dates';

/** A run of output text; objects carry a style, a role link or a hyperlink. */
export type Seg = string | { t: string; cls?: 'hl' | 'ok' | 'rl' | 'dim'; role?: string; href?: string };
export interface Block {
  cls?: 'err' | 'dim';
  segs: Seg[];
}
export interface Result {
  blocks: Block[];
  clear?: boolean;
  theme?: 'day' | 'night';
}

/** How many kinds of question count toward the "explored" badge. */
export const EXPLORE_KINDS = 8;

export const SUGGESTIONS: { cmd: string; label: string }[] = [
  { cmd: 'whoami', label: 'whoami' },
  { cmd: 'select role, from, to from experience where company like "Citi*"', label: 'select … where company like "Citi*"' },
  { cmd: 'exec impact from experience where company like "Citismart*"', label: 'exec impact …' },
  { cmd: 'skills`ai', label: 'skills`ai' },
  { cmd: 'projects', label: 'projects' },
  { cmd: 'education', label: 'education' },
  { cmd: 'contact[]', label: 'contact[]' },
  { cmd: 'where did you study?', label: 'where did you study?' },
];

const pad = (s: string, n: number) => (s.length >= n ? s + ' ' : s + ' '.repeat(n - s.length));
const qdate = (s: string | null) => (s ? s.replace('-', '.') : 'now');
const err = (text: string): Block => ({ cls: 'err', segs: [text] });
const dim = (text: string): Block => ({ cls: 'dim', segs: [text] });
const plain = (...segs: Seg[]): Block => ({ segs });

const COLS: Record<string, (r: Role) => string> = {
  company: (r) => (r.company.length > 31 ? r.short : r.company),
  role: (r) => r.title,
  from: (r) => qdate(r.from),
  to: (r) => qdate(r.to),
  location: (r) => r.location,
  headline: (r) => `${r.headline.value} ${r.headline.label}`,
};

function table(cols: string[], rows: string[][], roleIds?: string[]): Block {
  const w = cols.map((c, j) => Math.max(c.length, ...rows.map((r) => r[j].length)) + 2);
  const segs: Seg[] = [cols.map((c, j) => pad(c, w[j])).join('') + '\n' + '-'.repeat(w.reduce((a, b) => a + b, 0)) + '\n'];
  rows.forEach((r, k) => {
    const line = r.map((v, j) => pad(v, w[j])).join('');
    segs.push(roleIds ? { t: line, cls: 'rl', role: roleIds[k] } : line, '\n');
  });
  return { segs };
}

function glob(value: string, pattern: string): boolean {
  const re = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
  return re.test(value);
}

type Filter = { ids: string[] } | { error: string };

function filterRoles(where: string | undefined, today: Date): Filter {
  let list = roles.slice();
  if (!where) return { ids: list.map((r) => r.id) };
  for (const cond of where.split(/,|\band\b/i)) {
    const c = cond.trim();
    let m: RegExpMatchArray | null;
    if ((m = c.match(/^(company|role|location)\s+like\s+"([^"]*)"$/i))) {
      const f = m[1].toLowerCase();
      const pattern = m[2];
      list = list.filter((r) => {
        const v = f === 'company' ? r.company : f === 'role' ? r.title : r.location;
        return glob(v, pattern) || (f === 'company' && glob(r.short, pattern));
      });
    } else if ((m = c.match(/^(from|year)\s*(>=|<=|>|<|=)\s*(\d{4})(?:\.(\d{2}))?(?:\.\d{2})?$/i))) {
      const year = Number(m[3]);
      const t = year + (m[4] ? (Number(m[4]) - 1) / 12 : 0);
      const op = m[2];
      list = list.filter((r) => {
        const v = toYear(r.from, today);
        if (op === '>') return v > t;
        if (op === '<') return v < t;
        if (op === '>=') return v >= t;
        if (op === '<=') return v <= t;
        return Math.floor(v) === year;
      });
    } else if ((m = c.match(/^level\s*(>|<|=)\s*(\d)$/i))) {
      const n = Number(m[2]);
      const op = m[1];
      list = list.filter((r) => (op === '>' ? r.level > n : op === '<' ? r.level < n : r.level === n));
    } else {
      return { error: `'where: try company like "Citi*" or from > 2023.01.01` };
    }
  }
  return { ids: list.map((r) => r.id) };
}

const HELP = `commands
  whoami                       who this is
  experience                   all roles (a table)
  select role, from, to from experience where company like "Citi*"
  select from experience where from > 2023.01.01
  exec impact from experience where company like "Citismart*"
  skills   skills\`ai   skills\`quant   skills\`cloud   skills\`lang
  projects   education   contact[]   count experience   play   clear
  theme\`day   theme\`night          switch the page's colours
plain questions work too, e.g. "where did you study?"`;

const byId = (id: string) => roles.find((r) => r.id === id)!;
const tickName = (s: string) => '`' + s.replace(/ /g, '_');

const PLAIN: [RegExp, string][] = [
  [/(school|study|studied|degree|universit|educat|gpa)/, 'education'],
  [/(where.*work|job|employ|experience|career|company)/, 'experience'],
  [/(skill|stack|tech|language|tool)/, 'skills'],
  [/(project|hackathon|side)/, 'projects'],
  [/(contact|email|hire|reach|linkedin)/, 'contact'],
  [/(who are you|about you|yourself|name)/, 'whoami'],
  [/(kdb|citismart|trading|now|current)/, 'select from experience where company like "Citismart*"'],
  [/(machine learning|\bml\b|\bai\b|llm|pytorch)/, 'skills`ai'],
  [/(game|play|fun)/, 'play'],
];

/** A read-only q session. Output is data, never HTML, so the page renders it safely. */
export class QSession {
  readonly explored = new Set<string>();

  constructor(private readonly today: Date = new Date()) {}

  get exploredCount(): number {
    return Math.min(this.explored.size, EXPLORE_KINDS);
  }

  evaluate(raw: string): Result {
    const c = raw.trim();
    const l = c.toLowerCase();
    let m: RegExpMatchArray | null;
    if (!c) return { blocks: [] };
    if (/^(help|\\h|\?)$/.test(l)) return { blocks: [plain(HELP)] };
    if (/^(clear|\\c|cls)$/.test(l)) return { blocks: [], clear: true };
    if (/^whoami/.test(l)) {
      this.explored.add('whoami');
      const now = roles.find((r) => r.to === null)!;
      return {
        blocks: [
          plain(
            { t: site.name, cls: 'hl' },
            `\n${now.title}, ${now.company}\nkdb+ trading infrastructure · machine learning · GPU computing\n${education.school} Computer Engineering 2022 · ${site.location}`,
          ),
        ],
      };
    }
    if ((m = l.match(/^count\s+(experience|projects|skills)/))) {
      this.explored.add('count');
      const n = m[1] === 'experience' ? roles.length : m[1] === 'projects' ? projects.length : skills.reduce((a, s) => a + s.items.length, 0);
      return { blocks: [plain(String(n))] };
    }
    const c2 = /^(experience|jobs|work)\s*$/.test(l) ? 'select from experience' : c;
    if ((m = c2.match(/^select\s*(.*?)\s*from\s+(\w+)(?:\s+where\s+(.+))?$/i))) {
      const tbl = m[2].toLowerCase();
      if (tbl === 'projects') return this.evaluate('projects');
      if (tbl !== 'experience') return { blocks: [err(`'${tbl}`), dim('tables: experience, projects')] };
      const cols = m[1].trim() ? m[1].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) : ['company', 'role', 'from', 'to'];
      const bad = cols.find((x) => !COLS[x]);
      if (bad) return { blocks: [err(`'${bad}`), dim('columns: company, role, from, to, location, headline')] };
      const f = filterRoles(m[3], this.today);
      if ('error' in f) return { blocks: [err(f.error)] };
      this.explored.add(m[3] ? 'where' : 'select');
      if (!f.ids.length) return { blocks: [dim('0 rows')] };
      const ord = f.ids.slice().reverse();
      return { blocks: [table(cols, ord.map((id) => cols.map((x) => COLS[x](byId(id)))), ord), dim('click a row to open it in the chart')] };
    }
    if ((m = c.match(/^exec\s+(\w+)\s+from\s+experience(?:\s+where\s+(.+))?$/i))) {
      const f = filterRoles(m[2], this.today);
      if ('error' in f) return { blocks: [err(f.error)] };
      const field = m[1].toLowerCase();
      this.explored.add('exec');
      if (field === 'impact') {
        const segs: Seg[] = [];
        f.ids.slice().reverse().forEach((id, k) => {
          const r = byId(id);
          if (k) segs.push('\n');
          segs.push({ t: r.short, cls: 'rl', role: id }, '  ');
          r.kpis.forEach((kp, j) => segs.push(j ? ' ' : '', { t: `"${kp.value} ${kp.label}"`, cls: 'hl' }));
        });
        return { blocks: [plain(...segs)] };
      }
      if (COLS[field]) return { blocks: [plain(f.ids.map((id) => tickName(COLS[field](byId(id)))).join(''))] };
      return { blocks: [err(`'${field}`)] };
    }
    if ((m = l.match(/^skills\s*(?:`(\w+))?$/))) {
      this.explored.add('skills');
      if (m[1]) {
        const key = m[1];
        const s = skills.find((x) => x.key === key || x.code.toLowerCase().replace('/', '') === key);
        if (!s) return { blocks: [err(`'${key}`), dim('keys: `lang `ai `cloud `quant `backend')] };
        const segs: Seg[] = [s.items.map(tickName).join('')];
        if (s.key === 'ai') segs.push('\n', { t: '+ found: Linwei built a text-to-q code generator at Citi; this console is a small nod to it.', cls: 'ok' });
        return { blocks: [plain(...segs)] };
      }
      return { blocks: [plain(skills.map((s) => pad(s.key, 9) + '| ' + s.items.map(tickName).join('')).join('\n'))] };
    }
    if (/^projects?\s*$/.test(l)) {
      this.explored.add('projects');
      return { blocks: [table(['name', 'date', 'stack'], projects.map((p) => [p.name, p.date, p.stack.join(', ')]))] };
    }
    if (/^education\s*$/.test(l)) {
      this.explored.add('education');
      return {
        blocks: [
          plain(
            `${education.school} · BEng Computer Engineering · ${qdate(education.from)} - ${qdate(education.to)}\nCGPA `,
            { t: education.gpa.value, cls: 'hl' },
            ' / 4.0 · TA for Introduction to Software Engineering (120+ students)',
          ),
        ],
      };
    }
    if (/^contact(\[\])?\s*$/.test(l)) {
      this.explored.add('contact');
      return {
        blocks: [
          plain(
            'email     ',
            { t: site.email, cls: 'rl', href: `mailto:${site.email}` },
            '\nlinkedin  ',
            { t: site.linkedinHandle, cls: 'rl', href: site.linkedin },
            '\ngithub    ',
            { t: site.githubHandle, cls: 'rl', href: site.github },
          ),
        ],
      };
    }
    if ((m = l.match(/^(?:theme\s*`|\\theme\s+)(day|night)\s*$/))) {
      const mode = m[1] as 'day' | 'night';
      return { blocks: [plain({ t: `theme set to \`${mode}`, cls: 'ok' })], theme: mode };
    }
    if (/^(play|career ?run|\\play|game)\s*$/.test(l)) {
      return { blocks: [plain('Career run is a short walk through all six roles: ', { t: 'open Career run', cls: 'rl', href: '/career-run/' })] };
    }
    for (const [re, q] of PLAIN) {
      if (re.test(l)) {
        const inner = this.evaluate(q);
        return { ...inner, blocks: [dim(`/ translated to: ${q}`), ...inner.blocks] };
      }
    }
    return { blocks: [err(`'${c.split(/\s+/)[0]}`), dim('type help for commands')] };
  }
}
