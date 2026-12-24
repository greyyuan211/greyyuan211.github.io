// Entrance motion (approved plan PEW-15). Chosen settings: plays once per visit; the pace is --m in motion.css.
const PLAYS: 'once' | 'every' = 'once';

const root = document.documentElement;

function countUp(box: HTMLElement): void {
  const real = box.querySelector('b');
  const target = real?.textContent?.trim() ?? '';
  const m = target.match(/^\d+(?:\.(\d+))?$/);
  if (!real || !m) return;
  const places = (m[1] ?? '').length;
  const end = Number(target);
  let copy = box.querySelector<HTMLElement>('.cu');
  if (!copy) {
    copy = document.createElement('b');
    copy.className = 'cu';
    copy.setAttribute('aria-hidden', 'true');
    real.after(copy);
  }
  const ms = 900 * (Number(getComputedStyle(root).getPropertyValue('--m')) || 1);
  const t0 = performance.now();
  box.classList.add('counting');
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / ms);
    copy!.textContent = (end * (1 - (1 - p) ** 3)).toFixed(places);
    if (p < 1) requestAnimationFrame(tick);
    else {
      box.classList.remove('counting');
      copy!.remove();
    }
  };
  requestAnimationFrame(tick);
}

// Without the .motion class (reduced motion) nothing is hidden, so nothing needs to play.
if (root.classList.contains('motion')) {
  const io = new IntersectionObserver(
    (entries) => {
      // Elements that arrive in the same batch are staggered in page order.
      let n = 0;
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target as HTMLElement;
        el.style.setProperty('--i', String(n++));
        el.classList.add('in');
        el.querySelectorAll<HTMLElement>('.g').forEach(countUp);
        if (PLAYS === 'once') io.unobserve(el);
      }
    },
    // The bottom tenth of the window does not count, so a part starts once it is clearly on screen.
    { rootMargin: '0px 0px -10% 0px' },
  );
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => io.observe(el));

  /** Jumping to a part with an F key plays that part's entrance again once it is in view. */
  const replay = (id: string): void => {
    document.getElementById(id)?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.classList.remove('in');
      io.unobserve(el);
      io.observe(el);
    });
  };
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('.keys a, .mnav a');
    if (a) replay(a.getAttribute('href')!.slice(1));
  });
  document.addEventListener('keydown', (e) => {
    const ids = [...document.querySelectorAll<HTMLAnchorElement>('.keys a')].map((a) => a.getAttribute('href')!.slice(1));
    const n = Number(e.key);
    if (e.altKey && n >= 1 && n <= ids.length) replay(ids[n - 1]);
  });
}

document.dispatchEvent(new Event('motion-ready'));
