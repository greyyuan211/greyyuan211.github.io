import { QSession, EXPLORE_KINDS, type Block, type Seg } from '../lib/q';

interface Hooks {
  selectRole: (id: string) => void;
}

function renderSeg(seg: Seg): Node {
  if (typeof seg === 'string') return document.createTextNode(seg);
  if (seg.href) {
    const a = document.createElement('a');
    a.className = 'rl';
    a.href = seg.href;
    a.textContent = seg.t;
    return a;
  }
  if (seg.role) {
    // A button, so keyboard users can open the role as well.
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rl';
    b.dataset.role = seg.role;
    b.textContent = seg.t;
    return b;
  }
  const s = document.createElement('span');
  if (seg.cls) s.className = seg.cls;
  s.textContent = seg.t;
  return s;
}

function renderBlock(block: Block): HTMLElement {
  const pre = document.createElement('pre');
  if (block.cls) pre.className = block.cls;
  block.segs.forEach((s) => pre.append(renderSeg(s)));
  return pre;
}

/** Wires up the console and returns a function that runs one command. */
export function startConsole({ selectRole }: Hooks): (cmd: string) => void {
  const out = document.getElementById('qout') as HTMLElement;
  const input = document.getElementById('qin') as HTMLInputElement;
  const form = document.getElementById('qform') as HTMLFormElement;
  const badge = document.getElementById('ex') as HTMLElement;
  const session = new QSession();
  const history: string[] = [];
  let hp = 0;

  function run(cmd: string): void {
    const res = session.evaluate(cmd);
    if (res.theme) document.querySelector<HTMLButtonElement>(`.mode button[data-mode="${res.theme}"]`)?.click();
    if (res.clear) {
      out.replaceChildren();
      return;
    }
    const echo = document.createElement('div');
    echo.className = 'e';
    const prompt = document.createElement('span');
    prompt.textContent = 'q)';
    echo.append(prompt, ' ' + cmd);
    out.append(echo, ...res.blocks.map(renderBlock));
    badge.textContent = `${session.exploredCount} / ${EXPLORE_KINDS}`;
    if (session.exploredCount === EXPLORE_KINDS && !out.dataset.done) {
      out.dataset.done = '1';
      out.append(renderBlock({ cls: 'dim', segs: ['/ explored every kind of question. Try contact[] to say hello.'] }));
    }
    out.scrollTop = out.scrollHeight;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value;
    if (!v.trim()) return;
    history.push(v);
    hp = history.length;
    input.value = '';
    run(v);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && hp > 0) {
      input.value = history[--hp];
      e.preventDefault();
    }
    if (e.key === 'ArrowDown') {
      hp = Math.min(history.length, hp + 1);
      input.value = history[hp] ?? '';
      e.preventDefault();
    }
  });
  out.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button[data-role]');
    if (!b) return;
    selectRole(b.dataset.role!);
    document.getElementById(`role-${b.dataset.role}`)?.scrollIntoView({ block: 'center' });
  });
  return run;
}
