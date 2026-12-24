const root = document.documentElement;
const buttons = [...document.querySelectorAll<HTMLButtonElement>('.mode button')];
const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

type Mode = 'day' | 'night';
const SWEEP_MS = 560;

function show(mode: string): void {
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
}

/** Sets, saves and shows a theme. `from` is the switch the sweep opens from; reduced motion or no support cuts. */
export function setTheme(mode: Mode, from?: HTMLElement): void {
  if (root.dataset.theme === mode) return;
  const apply = () => {
    root.dataset.theme = mode;
    show(mode);
  };
  try {
    localStorage.setItem('theme', mode);
  } catch {
    // Private mode: the choice lasts for this visit only.
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) return apply();
  const r = from?.getBoundingClientRect();
  // A hidden key (the narrowest bar shows only one) has no box; sweep from the top right instead.
  const placed = r && r.width > 0;
  const x = placed ? r.left + r.width / 2 : innerWidth;
  const y = placed ? r.top + r.height / 2 : 0;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(apply);
  void vt.ready.then(() =>
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: SWEEP_MS, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
    ),
  );
}

buttons.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.mode as Mode, b)));
show(root.dataset.theme ?? 'night');
