import { stages as stageData, type Stage } from '../lib/stages';
import { site } from '../data/cv';

interface World extends Stage {
  w: number;
  x: number;
  cx: number;
  seen: boolean;
}
interface Coin {
  x: number;
  hi: boolean;
  label: string;
  got: boolean;
}

const BW: Record<string, number> = { campus: 300, lab: 200, gpu: 230, fab: 240, office: 230, trading: 240, tower: 200 };
const HEIGHT: Record<string, number> = { campus: 250, lab: 250, gpu: 250, fab: 250, office: 250, trading: 300, tower: 470 };
const SPACING = 820;
const FIRST = 520;
const SHORT: Record<string, string> = { 'Spring Boot': 'Spring', Kubernetes: 'K8s', 'Vertex AI': 'Vertex', LangChain: 'LangChn', Kubeflow: 'Kubeflw', BigQuery: 'BigQry' };

const STAGES: World[] = stageData.map((s, i) => ({ ...s, w: BW[s.kind], cx: FIRST + i * SPACING, x: FIRST + i * SPACING - BW[s.kind] / 2, seen: false }));
const WORLD = FIRST + (STAGES.length - 1) * SPACING + 700;

const coins: Coin[] = [];
STAGES.forEach((s, i) => {
  const start = s.cx - 380;
  s.tags.forEach((t, k) => coins.push({ x: (i ? start : s.cx - 330) + k * 70, hi: k % 2 === 1, label: SHORT[t] ?? t, got: false }));
});

const $ = (id: string) => document.getElementById(id)!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const cv = $('c') as HTMLCanvasElement;
const ctx = cv.getContext('2d')!;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 0;
let H = 0;
function resize(): void {
  const d = window.devicePixelRatio || 1;
  W = innerWidth;
  H = innerHeight;
  cv.width = W * d;
  cv.height = H * d;
  cv.style.width = `${W}px`;
  cv.style.height = `${H}px`;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', resize);
resize();
const G = () => H - 132;

const P = { x: 90, y: 0, vy: 0, ground: true, face: 1, walk: 0 };
const startAt = STAGES.findIndex((st) => st.id === location.hash.slice(1));
if (startAt >= 0) P.x = STAGES[startAt].cx - 30;
const keys = { left: false, right: false };
let cam = 0;
let active = -1;
let started = false;
let modalOpen = false;
let ended = false;

// Seeded skyline so every visit looks the same.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sky1: number[][] = [];
const sky2: number[][] = [];
for (let x = -200; x < WORLD + 2000; x += 90 + rnd() * 120) sky1.push([x, 50 + rnd() * 110, 34 + rnd() * 46]);
for (let x = -200; x < WORLD + 2000; x += 110 + rnd() * 140) sky2.push([x, 60 + rnd() * 120, 40 + rnd() * 60]);

function rect(x: number, y: number, w: number, h: number, c: string): void {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function windows(x: number, y: number, cols: number, rows: number, w: number, h: number, gx: number, gy: number, c: string, skip?: boolean): void {
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    if (skip && (r * 7 + k * 3) % 5 === 0) continue;
    rect(x + k * (w + gx), y + r * (h + gy), w, h, c);
  }
}
function roundRect(x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBuilding(s: World, x: number): void {
  const g = G();
  const w = s.w;
  ctx.save();
  if (s.kind === 'campus') {
    const h = 230;
    rect(x, g - h, w, h, '#4A4560');
    rect(x - 10, g - h - 14, w + 20, 16, '#5A5474');
    ctx.fillStyle = '#5A5474';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 60, g - h - 14);
    ctx.lineTo(x + w / 2, g - h - 60);
    ctx.lineTo(x + w / 2 + 60, g - h - 14);
    ctx.fill();
    for (let k = 0; k < 6; k++) rect(x + 18 + k * 46, g - h + 40, 12, h - 40, '#57516F');
    ctx.fillStyle = '#1C1F3A';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 26, g);
    ctx.lineTo(x + w / 2 - 26, g - 50);
    ctx.arc(x + w / 2, g - 50, 26, Math.PI, 0);
    ctx.lineTo(x + w / 2 + 26, g);
    ctx.fill();
  } else if (s.kind === 'lab') {
    const h = 170;
    rect(x, g - h, w, h, '#2E3A5E');
    rect(x, g - h - 10, w, 12, '#3B4878');
    ctx.strokeStyle = '#6EE7D2';
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 20, g - h + 40);
    ctx.lineTo(x + 80, g - h + 40);
    ctx.lineTo(x + 80, g - h + 80);
    ctx.lineTo(x + 150, g - h + 80);
    ctx.moveTo(x + 120, g - h + 30);
    ctx.lineTo(x + 120, g - h + 80);
    ctx.stroke();
    ctx.globalAlpha = 1;
    [[x + 20, g - h + 40], [x + 150, g - h + 80], [x + 120, g - h + 30]].forEach((p) => {
      ctx.fillStyle = '#6EE7D2';
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4, 0, 7);
      ctx.fill();
    });
    windows(x + 20, g - h + 100, 4, 1, 26, 18, 18, 0, '#9FD3FF55');
    rect(x + w / 2 - 22, g - 56, 44, 56, '#1C1F3A');
  } else if (s.kind === 'gpu') {
    const h = 200;
    rect(x, g - h, w, h, '#283456');
    rect(x, g - h - 10, w, 12, '#35426C');
    for (let r = 0; r < 3; r++) {
      rect(x + 22, g - h + 26 + r * 40, w - 44, 28, '#141B35');
      for (let k = 0; k < 10; k++) rect(x + 32 + k * 17, g - h + 37 + r * 40, 8, 6, (k + r) % 3 ? '#4ADE80' : '#1F7A45');
    }
    rect(x + w / 2 - 24, g - 58, 48, 58, '#1C1F3A');
  } else if (s.kind === 'fab') {
    const h = 160;
    rect(x, g - h, w, h, '#2B2F52');
    rect(x + w - 50, g - h - 70, 26, 70, '#34395F');
    ctx.fillStyle = '#34395F';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x + k * 60, g - h);
      ctx.lineTo(x + k * 60 + 30, g - h - 30);
      ctx.lineTo(x + k * 60 + 60, g - h);
      ctx.fill();
    }
    rect(x + 30, g - h + 40, 70, 70, '#141B35');
    rect(x + 45, g - h + 55, 40, 40, '#6EE7D2');
    rect(x + 52, g - h + 62, 26, 26, '#141B35');
    for (let k = 0; k < 4; k++) {
      rect(x + 49 + k * 9, g - h + 46, 4, 9, '#6EE7D2');
      rect(x + 49 + k * 9, g - h + 95, 4, 9, '#6EE7D2');
    }
    windows(x + 130, g - h + 40, 2, 2, 30, 20, 16, 16, '#FFD27ACC');
    rect(x + 130, g - 54, 44, 54, '#1C1F3A');
  } else if (s.kind === 'office') {
    const h = 250;
    rect(x, g - h, w, h, '#30365E');
    rect(x, g - h - 12, w, 14, '#3C4372');
    windows(x + 18, g - h + 24, 4, 5, 34, 22, 16, 16, '#9FD3FF88', true);
    ctx.strokeStyle = '#FFC861';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + w - 36, g - h - 38, 16, 0, 7);
    ctx.moveTo(x + w - 52, g - h - 38);
    ctx.lineTo(x + w - 20, g - h - 38);
    ctx.ellipse(x + w - 36, g - h - 38, 7, 16, 0, 0, 7);
    ctx.stroke();
    rect(x + w / 2 - 26, g - 64, 52, 64, '#1C1F3A');
  } else if (s.kind === 'trading') {
    const h = 300;
    rect(x, g - h, w, h, '#283058');
    rect(x, g - h - 12, w, 14, '#353D6E');
    rect(x + 18, g - h + 26, w - 36, 64, '#10183A');
    ctx.strokeStyle = '#6EE7D2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const t = performance.now() / 600;
    for (let k = 0; k <= 12; k++) {
      const px = x + 26 + k * ((w - 52) / 12);
      const py = g - h + 74 - k * 3 - Math.sin(k * 1.3 + (reduce ? 0 : t)) * 8;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    rect(x + 18, g - h + 102, (w - 44) / 2, 44, '#10183A');
    rect(x + 26 + (w - 44) / 2, g - h + 102, (w - 44) / 2, 44, '#10183A');
    rect(x + 28, g - h + 114, 50, 5, '#FFC861');
    rect(x + 28, g - h + 126, 70, 5, '#FFC861');
    rect(x + 36 + (w - 44) / 2, g - h + 114, 60, 5, '#FFC861');
    windows(x + 18, g - h + 168, 4, 2, 36, 22, 16, 16, '#9FD3FF77', true);
    rect(x + w / 2 - 26, g - 62, 52, 62, '#1C1F3A');
  } else if (s.kind === 'tower') {
    const h = 470;
    const gr = ctx.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, '#2D4D7A');
    gr.addColorStop(1, '#1E3558');
    ctx.fillStyle = gr;
    ctx.fillRect(x, g - h, w, h);
    ctx.fillStyle = '#3A6496';
    ctx.beginPath();
    ctx.moveTo(x, g - h);
    ctx.lineTo(x + w / 2, g - h - 50);
    ctx.lineTo(x + w, g - h);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127,180,232,.35)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(x + (k * w) / 6, g - h + 8);
      ctx.lineTo(x + (k * w) / 6, g);
      ctx.stroke();
    }
    for (let r = 0; r < 14; r++) for (let k = 0; k < 6; k++) if ((r * 5 + k * 3) % 4 === 0) rect(x + 6 + (k * w) / 6, g - h + 40 + r * 28, w / 6 - 12, 12, '#FFE3A3E6');
    rect(x + w / 2 - 26, g - 70, 52, 70, '#14203A');
  }
  ctx.restore();
}

function drawSign(s: World, i: number, sx: number): void {
  const g = G();
  const px = sx + s.w + 40;
  const on = i === active;
  rect(px - 2, g - 46, 4, 46, on ? '#FFC861' : '#C9CCE8');
  ctx.font = '600 13px Outfit, sans-serif';
  const tw = ctx.measureText(s.year).width + 22;
  ctx.fillStyle = on ? '#FFC861' : '#C9CCE8';
  roundRect(px - tw / 2, g - 70, tw, 26, 6);
  ctx.fill();
  ctx.fillStyle = on ? '#3A2A00' : '#1E2240';
  ctx.fillText(s.year, px - tw / 2 + 11, g - 52);
  ctx.font = '600 12px Outfit, sans-serif';
  const nw = ctx.measureText(s.name).width + 20;
  ctx.fillStyle = 'rgba(16,20,38,.75)';
  roundRect(sx + s.w / 2 - nw / 2, g + 8, nw, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(s.name, sx + s.w / 2 - nw / 2 + 10, g + 23);
}

function drawPlayer(sx: number, sy: number): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 5, 0, 0, 7);
  ctx.fill();
  const sw = P.ground ? Math.sin(P.walk) * 6 : 4;
  ctx.translate(0, -76);
  ctx.scale(P.face, 1);
  rect(-10 + sw * 0.3, 56, 8, 18 - Math.max(0, sw) * 0.3, '#2B2F52');
  rect(2 - sw * 0.3, 56, 8, 18 - Math.max(0, -sw) * 0.3, '#2B2F52');
  ctx.fillStyle = '#6EE7D2';
  roundRect(-12, 28, 24, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#3A6496';
  roundRect(-19, 31, 9, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#F2D0B0';
  ctx.beginPath();
  ctx.arc(0, 16, 13, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#2A2238';
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-10, 0, 2, 2);
  ctx.quadraticCurveTo(14, 3, 13, 16);
  ctx.quadraticCurveTo(8, 8, -4, 10);
  ctx.fill();
  ctx.strokeStyle = '#2A2238';
  ctx.lineWidth = 1.5;
  roundRect(-1, 13, 7, 5, 2);
  ctx.stroke();
  roundRect(7, 13, 6, 5, 2);
  ctx.stroke();
  ctx.restore();
}

function draw(): void {
  const g = G();
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1B2347');
  sky.addColorStop(0.55, '#5B4A7A');
  sky.addColorStop(0.86, '#E9967A');
  sky.addColorStop(1, '#F6C48E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,217,160,.5)';
  ctx.beginPath();
  ctx.arc(W * 0.78, g - 90, 70, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(46,42,84,.38)';
  for (const b of sky2) {
    const x = b[0] - cam * 0.15;
    if (x > -100 && x < W + 100) ctx.fillRect(x, g - b[1] - 60, b[2], b[1] + 60);
  }
  ctx.fillStyle = 'rgba(62,56,100,.55)';
  for (const b of sky1) {
    const x = b[0] - cam * 0.35;
    if (x > -100 && x < W + 100) ctx.fillRect(x, g - b[1], b[2], b[1]);
  }
  STAGES.forEach((s) => {
    const sx = s.x - cam;
    if (sx > -400 && sx < W + 400) drawBuilding(s, sx);
  });
  rect(0, g, W, H - g, '#1E2240');
  rect(0, g - 4, W, 8, '#3A3F6B');
  rect(0, g + 36, W, 3, '#2A2F55');
  STAGES.forEach((s, i) => {
    const sx = s.x - cam;
    if (sx > -400 && sx < W + 400) drawSign(s, i, sx);
  });
  const fx = WORLD - 260 - cam;
  if (fx > -50 && fx < W + 50) {
    rect(fx, g - 120, 4, 120, '#C9CCE8');
    ctx.fillStyle = '#FFC861';
    ctx.beginPath();
    ctx.moveTo(fx + 4, g - 120);
    ctx.lineTo(fx + 60, g - 104);
    ctx.lineTo(fx + 4, g - 88);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 13px Outfit, sans-serif';
    ctx.fillText('Today', fx - 14, g - 128);
  }
  const t = performance.now() / 400;
  ctx.textAlign = 'center';
  for (const c of coins) {
    if (c.got) continue;
    const x = c.x - cam;
    if (x < -40 || x > W + 40) continue;
    const y = g - (c.hi ? 150 : 64) + (reduce ? 0 : Math.sin(t + c.x) * 4);
    ctx.fillStyle = '#FFC861';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#E0A63E';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3A2A00';
    ctx.font = `600 ${c.label.length > 5 ? 8.5 : 10}px JetBrains Mono, monospace`;
    ctx.fillText(c.label, x, y + 3.5);
  }
  ctx.textAlign = 'left';
  drawPlayer(P.x - cam, g + P.y);
}

function renderHud(): void {
  const n = STAGES.filter((s) => s.seen).length;
  $('stages').innerHTML =
    STAGES.map((s) => `<i class="${s.seen ? 'on' : ''}"></i>`).join('') +
    `<b>${active >= 0 ? `Stage ${active + 1} of ${STAGES.length} · ${esc(STAGES[active].name)}` : `${n} of ${STAGES.length} visited`}</b>`;
}
let lastSk = '';
function renderSkills(): void {
  const t = `${coins.filter((c) => c.got).length} / ${coins.length}`;
  if (t !== lastSk) {
    lastSk = t;
    $('sk').textContent = t;
  }
}
function renderCard(): void {
  const card = $('card');
  if (active < 0 || !started) {
    card.classList.remove('show');
    return;
  }
  const s = STAGES[active];
  $('cardBody').innerHTML = `<div class="st">STAGE ${active + 1} · ${esc(s.period)}</div><div class="co">${esc(s.name)}</div><div class="ro">${esc(s.role)}</div>
    <div class="big"><b>${esc(s.big[0])}</b><span>${esc(s.big[1])}</span></div><ul>${s.pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    <div class="act"><kbd>E</kbd> full story <kbd>→</kbd> keep walking</div>`;
  card.classList.add('show');
}
function placeCard(): void {
  const s = STAGES[active];
  const card = $('card');
  const top = Math.max(70, G() - HEIGHT[s.kind] - card.offsetHeight - 30);
  const left = Math.min(Math.max(16, P.x - cam - 160), W - card.offsetWidth - 16);
  card.style.left = `${left}px`;
  card.style.top = `${Math.min(top, G() - card.offsetHeight - 110)}px`;
  $('arrow').style.left = `${Math.min(Math.max(20, P.x - cam - left - 8), card.offsetWidth - 36)}px`;
}

let returnFocus: HTMLElement = cv;
function openSheet(html: string): void {
  const sheet = $('sheet');
  sheet.innerHTML = html;
  $('modal').classList.add('show');
  modalOpen = true;
  keys.left = keys.right = false;
  returnFocus = (document.activeElement as HTMLElement) ?? cv;
  sheet.focus();
}
function openFull(): void {
  if (active < 0) return;
  const s = STAGES[active];
  openSheet(`<div class="st">STAGE ${active + 1} · ${esc(s.period)}</div><h2>${esc(s.name)}</h2><div class="ro">${esc(s.role)}</div>
    <ul>${s.full.map((f) => `<li>${esc(f)}</li>`).join('')}</ul><div class="chips">${s.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    <div class="foot"><kbd>Esc</kbd> back to the street · <a href="${s.href}">read this role on the main page</a></div>`);
}
function closeFull(): void {
  $('modal').classList.remove('show');
  modalOpen = false;
  returnFocus.focus();
}
function showEnd(): void {
  const got = coins.filter((c) => c.got).length;
  openSheet(`<div class="st">YOU REACHED TODAY</div><h2>Thanks for walking with me</h2><div class="ro">${STAGES.filter((s) => s.seen).length} of ${STAGES.length} stages visited · ${got} of ${coins.length} skills collected</div>
    <ul><li>Read every role in full in the <a href="/#experience">terminal view</a>.</li><li>Ask anything in the <a href="/#play">q console</a>.</li><li>Or say hello: <a href="mailto:${site.email}">email</a>, <a href="${site.linkedin}">LinkedIn</a>, <a href="${site.github}">GitHub</a>.</li></ul>
    <div class="foot"><kbd>Esc</kbd> keep exploring</div>`);
}

function jump(): void {
  if (!P.ground) return;
  P.vy = -640;
  P.ground = false;
  P.y = -1;
}
function begin(): void {
  if (started) return;
  started = true;
  $('intro').style.display = 'none';
  renderCard();
  cv.focus();
}

let last = performance.now();
function step(now: number): void {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (started && !modalOpen) {
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) P.face = dir;
    P.x = Math.max(60, Math.min(WORLD - 120, P.x + dir * 300 * dt));
    if (!P.ground) {
      P.vy += 1800 * dt;
      P.y += P.vy * dt;
      if (P.y >= 0) {
        P.y = 0;
        P.vy = 0;
        P.ground = true;
      }
    }
    if (dir && P.ground) P.walk += dt * 14;
    for (const c of coins) {
      if (c.got) continue;
      const cy = c.hi ? -150 : -64;
      if (Math.abs(c.x - P.x) < 28 && Math.abs(P.y - 40 - cy) < 52) c.got = true;
    }
  }
  cam = Math.max(0, Math.min(WORLD - W, P.x - W * 0.42));
  let a = -1;
  STAGES.forEach((s, i) => {
    if (P.x > s.x - 60 && P.x < s.x + s.w + 70) a = i;
  });
  if (a !== active) {
    active = a;
    if (a >= 0) STAGES[a].seen = true;
    renderCard();
    renderHud();
  }
  if (active >= 0) placeCard();
  if (!ended && P.x > WORLD - 270) {
    ended = true;
    showEnd();
  }
  draw();
  renderSkills();
  requestAnimationFrame(step);
}

$('start').onclick = begin;
$('modal').addEventListener('click', (e) => {
  if ((e.target as HTMLElement).id === 'modal') closeFull();
});
addEventListener('keydown', (e) => {
  const k = e.key;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const target = e.target as HTMLElement;
  // Let links and buttons keep Enter and Space, so keyboard users can reach every control.
  const onControl = target.closest('a, button') !== null;
  if (!started) {
    if (!onControl && (k === 'Enter' || k === ' ' || k.startsWith('Arrow'))) {
      begin();
      e.preventDefault();
    }
    return;
  }
  if (modalOpen) {
    if (k === 'Escape' || (!onControl && (k === 'e' || k === 'E'))) {
      closeFull();
      e.preventDefault();
    }
    return;
  }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
    keys.left = true;
    e.preventDefault();
  }
  if (k === 'ArrowRight' || k === 'd' || k === 'D') {
    keys.right = true;
    e.preventDefault();
  }
  if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
    if (onControl) return;
    jump();
    e.preventDefault();
  }
  if (k === 'e' || k === 'E' || (k === 'Enter' && !onControl)) {
    openFull();
    e.preventDefault();
  }
});
addEventListener('keyup', (e) => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
});
document.querySelectorAll<HTMLButtonElement>('.touch button').forEach((b) => {
  const k = b.dataset.k!;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    begin();
    if (k === 'left' || k === 'right') keys[k] = true;
    if (k === 'jump') jump();
    if (k === 'open') (modalOpen ? closeFull : openFull)();
  });
  const off = (e: Event) => {
    e.preventDefault();
    if (k === 'left' || k === 'right') keys[k] = false;
  };
  b.addEventListener('pointerup', off);
  b.addEventListener('pointerleave', off);
  b.addEventListener('pointercancel', off);
});
renderHud();
requestAnimationFrame(step);
