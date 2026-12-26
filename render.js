import { stickerSvg, bouquetSvg, HEADS, heartPath } from './stickers.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v; // only used with artwork from stickers.js
    else if (k === 'style') for (const [p, val] of Object.entries(v)) e.style.setProperty(p, val);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const FONTS = { bubble: ['Bubble', '"Cherry Bomb One"'], hand: ['Handwritten', '"Gaegu"'], pen: ['Neat pen', '"Klee One"'], script: ['Love note', '"Sacramento"'], round: ['Soft round', '"Zen Maru Gothic"'],
  chewy: ['Candy', '"Chewy"'], puff: ['Puffy', '"DynaPuff"'], pop: ['Pop', '"Mochiy Pop One"'], bubbles: ['Soap bubbles', '"Rubik Bubbles"'], fredoka: ['Jelly', '"Fredoka"'], maru: ['Kawaii pen', '"Hachi Maru Pop"'],
  caveat: ['Quick note', '"Caveat"'], patrick: ['Tidy hand', '"Patrick Hand"'], indie: ['Diary', '"Indie Flower"'], shadows: ['Thin marker', '"Shadows Into Light"'], gochi: ['Doodle', '"Gochi Hand"'],
  pacifico: ['Seaside', '"Pacifico"'], dancing: ['Dancing', '"Dancing Script"'], vibes: ['Wedding', '"Great Vibes"'], playfair: ['Storybook', '"Playfair Display"'], elite: ['Typewriter', '"Special Elite"'] };
export const EFFECTS = { none: 'Plain', outline: 'Sticker outline', shadow: 'Pop shadow', glow: 'Glow', marker: 'Highlighter', card: 'Note card', bubble: 'Speech bubble' };
export const FILTERS = { none: 'Original', warm: 'Warm', rosy: 'Rosy', dreamy: 'Dreamy', vintage: 'Vintage', vivid: 'Vivid', mono: 'Black and white' };
export const SHAPES = { original: 'Original', square: 'Square', tall: 'Tall', wide: 'Wide' };
export const BRUSHES = { pen: 'Pen', marker: 'Highlighter', dots: 'Dotted' };
export const MOVES = { none: 'Still', float: 'Float', sway: 'Sway', wiggle: 'Wiggle', beat: 'Heartbeat', twinkle: 'Twinkle', bounce: 'Bounce', spin: 'Spin' };
export const FRAMES = { polaroid: 'Polaroid', rounded: 'Rounded', heart: 'Heart', circle: 'Circle', stamp: 'Stamp', flower: 'Flower', star: 'Star', arch: 'Arch', tape: 'Taped' };
export const PATTERNS = { plain: 'Plain', grid: 'Grid', dots: 'Dots', lines: 'Lined', gingham: 'Gingham', stripes: 'Stripes' };
export const PAPERS = ['#fffdfe', '#ffe9f0', '#fff6d6', '#e9f6df', '#e2f3fc', '#efe9fc'];
export const AMBIENTS = { none: 'None', petals: 'Falling petals', hearts: 'Floating hearts', stars: 'Twinkling stars', confetti: 'Confetti', bubbles: 'Bubbles' };
export const OPENINGS = { envelope: 'Love letter', bouquet: 'Blooming bouquet', cake: 'Birthday candles' };
const key = (o, k, d) => Object.hasOwn(o, k) ? k : d;
const color = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
const num = (n, d) => Number.isFinite(+n) ? +n : d;

export function placeItem(e, it) {
  const spot = e.parentElement?.classList.contains('fw') ? e.parentElement : e; // on a website section, the wrapper holds the position
  spot.style.left = num(it.x, 50) + '%'; spot.style.top = num(it.y, 50) + '%';
  e.style.width = num(it.w, 30) + '%';
  e.style.setProperty('--rot', num(it.r, 0) + 'deg');
  if (it.type === 'text') e.style.fontSize = num(it.size, 6) + 'cqw';
}

// Zoom and position of a picture inside its frame. x and y run from 0 to 100, so the frame is always filled.
export function placePhoto(img, it) {
  const x = num(it.px, 50) + '%', y = num(it.py, 50) + '%';
  img.style.objectPosition = img.style.transformOrigin = `${x} ${y}`;
  img.style.transform = `scale(${Math.min(5, Math.max(1, num(it.zoom, 1)))})`;
}
export const pathOf = pts => pts.length < 2 ? `M${pts[0]}l.01 0` : `M${pts[0]}` + pts.slice(1, -1).map((p, i) => `Q${p} ${(p[0] + pts[i + 2][0]) / 2},${(p[1] + pts[i + 2][1]) / 2}`).join('') + `L${pts.at(-1)}`;
export function strokeEl(k) {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), s = num(k.s, 1);
  const pts = (Array.isArray(k.pts) ? k.pts : []).map(q => [num(q[0], 0), num(q[1], 0)]);
  const a = { d: pts.length ? pathOf(pts) : '', fill: 'none', stroke: color(k.c, '#ef4f7f'), 'stroke-width': k.b === 'marker' ? s * 3 : s, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (k.b === 'marker') a.opacity = .4;
  if (k.b === 'dots') a['stroke-dasharray'] = `.01 ${s * 2.2}`;
  for (const n in a) p.setAttribute(n, a[n]);
  return p;
}
export function svgBox(vb, cls) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', vb.map(v => num(v, 1)).join(' ')); s.setAttribute('class', cls); return s; }
function daysCard(it) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(it.date || '');
  if (!m) return h('div', { class: 'days empty' }, h('span', {}, 'Pick a date in the panel'));
  const now = new Date(), n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(+m[1], m[2] - 1, +m[3])) / 864e5), k = Math.abs(n);
  return h('div', { class: 'days' }, h('b', {}, k.toLocaleString()), h('span', {}, `${k === 1 ? 'day' : 'days'} ${n < 0 ? 'until' : 'since'} ${it.label || 'we met'}`));
}
export function secret(it) {
  const btn = h('button', { class: 'secret', type: 'button', 'aria-expanded': 'false' },
    h('span', { class: 'shut' }, h('span', { class: 'art', html: stickerSvg(it.cover || 'gift') }), h('span', { class: 'hint' }, it.hint || 'Tap to open')), h('span', { class: 'inside' }, it.text || ''));
  btn.addEventListener('click', () => btn.setAttribute('aria-expanded', String(btn.classList.toggle('shown'))));
  return btn;
}

const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function voiceNote(it, src) {
  const audio = src ? new Audio(src) : null;
  const time = h('span', { class: 'vtime' }, fmt(num(it.secs, 0)));
  const btn = h('button', { class: 'vplay', type: 'button', 'aria-label': 'Play voice message' });
  const el = h('div', { class: 'voice' }, btn,
    h('div', { class: 'vbody' }, h('span', { class: 'vlabel' }, it.label || 'Press play'),
      h('div', { class: 'vwave' }, ...Array.from({ length: 22 }, (_, i) => h('i', { style: { height: 25 + 70 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * .7)) + '%' } })))), time);
  const bars = el.querySelectorAll('i');
  const sync = () => {
    const on = audio && !audio.paused;
    el.classList.toggle('playing', !!on);
    btn.setAttribute('aria-label', on ? 'Pause voice message' : 'Play voice message');
    el.dispatchEvent(new CustomEvent('voice', { bubbles: true, detail: !!on }));
  };
  btn.addEventListener('click', () => {
    if (!audio) return;
    if (!audio.paused) return audio.pause();
    document.querySelectorAll('.voice.playing .vplay').forEach(b => b.click());
    document.querySelectorAll('video').forEach(v => v.pause());
    audio.play().catch(() => { time.textContent = "Can't play"; });
  });
  if (audio) {
    for (const ev of ['play', 'pause', 'ended']) audio.addEventListener(ev, sync);
    audio.addEventListener('timeupdate', () => {
      const p = audio.currentTime / (num(it.secs, 0) || audio.duration || 1);
      bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < p && !audio.ended));
      time.textContent = fmt(audio.ended ? num(it.secs, 0) : audio.currentTime);
    });
  }
  el.stop = () => audio?.pause();
  return el;
}

export function renderItem(it, media) {
  let inner;
  if (it.type === 'text') {
    inner = h('div', { class: 'words fx-' + key(EFFECTS, it.fx, 'none'), style: { color: color(it.color, '#5b1f3d'), 'font-family': FONTS[key(FONTS, it.font, 'hand')][1] + ',cursive', 'letter-spacing': num(it.gap, 0) / 100 + 'em', 'text-align': ['left', 'center', 'right'].includes(it.align) ? it.align : 'center' } }, h('span', {}, String(it.text ?? '')));
  } else if (it.type === 'photo') {
    const img = media[it.media] && h('img', { src: media[it.media], alt: it.caption || 'Photo', draggable: 'false', class: 'f-' + key(FILTERS, it.filter, 'none') });
    if (img) placePhoto(img, it);
    inner = h('figure', { class: `photo ${key(FRAMES, it.frame, 'polaroid')} s-${key(SHAPES, it.shape, 'original')}${img ? '' : ' slot'}`, style: { '--fc': color(it.fc, '#ffffff') } }, h('div', { class: 'crop' }, img || h('span', {}, 'Tap to add a photo')));
    if (it.frame === 'polaroid') inner.append(h('figcaption', {}, it.caption || ''));
  } else if (it.type === 'voice') inner = voiceNote(it, media[it.media]);
  else if (it.type === 'doodle') { inner = svgBox(it.vb || [0, 0, 100, 125], 'doodle'); inner.append(...(it.strokes || []).map(strokeEl)); }
  else if (it.type === 'days') inner = daysCard(it);
  else if (it.type === 'secret') inner = secret(it);
  else inner = h('div', { class: 'art', html: it.type === 'bouquet' ? bouquetSvg(it.flowers, it.wrap) : stickerSvg(it.name, it.color) });
  const e = h('div', { class: 'item t-' + (['text', 'photo', 'voice', 'doodle', 'days', 'secret'].includes(it.type) ? it.type : 'sticker') },
    h('div', { class: 'move m-' + key(MOVES, it.move, 'none') }, inner));
  placeItem(e, it);
  return e;
}
export function renderPage(page, media) {
  const e = h('div', { class: 'page p-' + key(PATTERNS, page.pattern, 'plain'), style: { '--paper': color(page.paper, '#fffdfe') } });
  for (const it of page.items) e.append(renderItem(it, media));
  return e;
}

// Falling petals, hearts and so on, drawn on one canvas.
const PETAL = 'M0-10C9-6 8 8 0 11-8 8-9-6 0-10Z';
const STAR = 'M0-12Q2-2 11 0 2 2 0 12-2 2-11 0-2-2 0-12Z';
const COLORS = { petals: ['#ffb7cd', '#ffd3e0', '#ff9dba'], hearts: ['#ff6f94', '#ffb3c8', '#ef4f7f'], stars: ['#ffd34f', '#ffb7cd', '#a5d6f3'], confetti: ['#ff6f94', '#ffd34f', '#a5d6f3', '#b5dc9c', '#b9a6f0'], bubbles: ['#a5d6f3', '#ffc2d3', '#c9bcf4'] };
export function ambient(canvas, kind, { seconds = Infinity, burst = false } = {}) {
  if (!COLORS[kind] || reduced()) return () => {};
  const g = canvas.getContext('2d'), path = { petals: new Path2D(PETAL), hearts: new Path2D(heartPath), stars: new Path2D(STAR) }[kind];
  const up = kind === 'hearts' || kind === 'bubbles', cols = COLORS[kind], t0 = performance.now();
  let W, H, raf, last = t0, bits = [];
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const make = first => ({ x: Math.random() * W, y: kind === 'stars' || first ? Math.random() * H : up ? H + 30 : -30, s: .6 + Math.random() * .9, v: 22 + Math.random() * 34, a: Math.random() * 6.3, w: (Math.random() - .5) * 1.6, p: Math.random() * 6.3, c: cols[Math.random() * cols.length | 0] });
  size(); addEventListener('resize', size);
  if (burst) bits = Array.from({ length: 110 }, () => { const a = Math.random() * 6.3, q = 160 + Math.random() * 520; return { ...make(), x: W / 2, y: H * .5, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 260 }; });
  else bits = Array.from({ length: Math.min(34, Math.round(W / 28)) }, () => make(true));
  const stop = () => { cancelAnimationFrame(raf); removeEventListener('resize', size); g.clearRect(0, 0, W, H); };
  (function frame(now) {
    const dt = Math.min((now - last) / 1000, .05), t = (now - t0) / 1000; last = now;
    g.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.a += b.w * dt;
      if (burst) { b.vy += 620 * dt; b.vx *= .985; b.x += b.vx * dt; b.y += b.vy * dt; }
      else if (kind !== 'stars') { b.y += (up ? -b.v : b.v) * dt; b.x += Math.sin(t + b.p) * 18 * dt; if (t < seconds && (up ? b.y < -40 : b.y > H + 40)) Object.assign(b, make()); }
      g.save(); g.translate(b.x, b.y); g.fillStyle = g.strokeStyle = b.c;
      g.globalAlpha = (kind === 'stars' ? .35 + .65 * Math.abs(Math.sin(t * .9 + b.p)) : .9) * Math.max(0, Math.min(1, seconds + 1.5 - t));
      if (kind === 'bubbles') { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 13 * b.s, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 8 * b.s, 3.6, 4.5); g.stroke(); }
      else { g.rotate(up ? Math.sin(b.a) * .3 : b.a); g.scale(b.s, b.s); if (kind === 'confetti') { g.scale(1, Math.cos(b.a * 3 + b.p)); g.fillRect(-4, -7, 8, 14); } else { if (kind === 'hearts') g.scale(.3, .3); g.fill(path); } }
      g.restore();
    }
    if (t < seconds + 1.5) raf = requestAnimationFrame(frame); else stop();
  })(t0);
  return stop;
}
export const headName = k => HEADS[k].label;
