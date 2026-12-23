const $ = <T extends Element>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

const sections = ['experience', 'projects', 'skills', 'education', 'play'];
const roleIds = $$<HTMLElement>('.sel-role').map((el) => el.dataset.role!);
let selected = roleIds.length - 1;

/** Highlights one role everywhere: chart marker, selected panel and order-book row. */
function selectRole(target: number | string): void {
  const i = typeof target === 'string' ? roleIds.indexOf(target) : target;
  if (i < 0 || i >= roleIds.length) return;
  selected = i;
  const id = roleIds[i];
  $$<HTMLElement>('.sel-role').forEach((el) => (el.hidden = el.dataset.role !== id));
  $$<SVGElement>('#chart [data-role]').forEach((el) => el.classList.toggle('on', el.dataset.role === id));
  $$<HTMLElement>('.role').forEach((el) => el.classList.toggle('sel', el.dataset.role === id));
  const pos = $('#ticket-pos');
  if (pos) pos.textContent = `Selected · role ${i + 1} of ${roleIds.length}`;
}

$('#chart')?.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<SVGAElement>('[data-role]');
  if (a) {
    e.preventDefault();
    selectRole(a.dataset.role!);
  }
});
$('#prev')?.addEventListener('click', () => selectRole((selected + roleIds.length - 1) % roleIds.length));
$('#next')?.addEventListener('click', () => selectRole((selected + 1) % roleIds.length));
$$<HTMLElement>('.role h3').forEach((h) => {
  h.style.cursor = 'pointer';
  h.addEventListener('click', () => selectRole(h.closest<HTMLElement>('.role')!.dataset.role!));
});
// Ticker and q console links jump to the experience section with the role selected.
$('#tape')?.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-role]');
  if (a) selectRole(a.dataset.role!);
});

// Arrow keys step through roles only while focus is inside the chart or the selected panel.
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) {
    const n = Number(e.key);
    if (e.altKey && n >= 1 && n <= sections.length) {
      e.preventDefault();
      document.getElementById(sections[n - 1])?.scrollIntoView();
    }
    return;
  }
  const inScope = (document.activeElement as Element | null)?.closest('#chart-wrap, #ticket');
  if (!inScope) return;
  if (e.key === 'ArrowLeft') selectRole((selected + roleIds.length - 1) % roleIds.length);
  if (e.key === 'ArrowRight') selectRole((selected + 1) % roleIds.length);
});

// Section tabs follow the scroll position.
const tabs = $$<HTMLAnchorElement>('.keys a');
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((en) => {
      if (en.isIntersecting) tabs.forEach((t) => t.classList.toggle('on', t.dataset.sec === en.target.id));
    }),
  { rootMargin: '-45% 0px -50% 0px' },
);
sections.forEach((id) => {
  const el = document.getElementById(id);
  if (el) io.observe(el);
});

// Ticker pause control (WCAG 2.2.2): moving content must be stoppable.
const tape = $('.tape');
const pause = $<HTMLButtonElement>('#tape-pause');
pause?.addEventListener('click', () => {
  const paused = tape!.classList.toggle('paused');
  pause.setAttribute('aria-pressed', String(paused));
  pause.textContent = paused ? 'Play' : 'Pause';
});

// The q console code loads only when the Play section is near the viewport,
// or earlier if someone interacts with it first.
let consoleLoaded = false;
let runCommand: ((cmd: string) => void) | null = null;
// Commands entered before the console code arrives wait here, so no click or Enter is lost.
const pending: string[] = [];
async function loadConsole(): Promise<void> {
  if (consoleLoaded) return;
  consoleLoaded = true;
  const { startConsole } = await import('./console');
  runCommand = startConsole({ selectRole });
  pending.splice(0).forEach((cmd) => runCommand!(cmd));
}
function submit(cmd: string): void {
  if (runCommand) runCommand(cmd);
  else {
    pending.push(cmd);
    void loadConsole();
  }
}
$('#sugg')?.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button[data-cmd]');
  if (b) submit(b.dataset.cmd!);
});
$('#qform')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $<HTMLInputElement>('#qin')!;
  if (!runCommand && input.value.trim()) {
    submit(input.value);
    input.value = '';
  }
});
const play = document.getElementById('play');
if (play) {
  const watch = new IntersectionObserver(
    (entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        watch.disconnect();
        void loadConsole();
      }
    },
    { rootMargin: '400px 0px' },
  );
  watch.observe(play);
  play.addEventListener('focusin', () => void loadConsole(), { once: true });
  play.addEventListener('pointerdown', () => void loadConsole(), { once: true });
}

// On phones the chart scrolls sideways; start at the right edge so the current role is in view.
const chartWrap = $<HTMLElement>('#chart-wrap');
if (chartWrap) chartWrap.scrollLeft = chartWrap.scrollWidth;
