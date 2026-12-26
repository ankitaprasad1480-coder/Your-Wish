// The scrolling website: sections, themes, and the vine that grows as you scroll.
import { HEADS, STICKERS, stickerSvg, bouquetSvg, wrapSvg, cake } from './stickers.js';
import { h, FONTS, FRAMES, FILTERS, SHAPES, PATTERNS, placePhoto, placeItem, renderItem, renderPage, voiceNote, secret, ambient, reduced } from './render.js';

const uid = () => Math.random().toString(36).slice(2, 10);
const has = (o, k, d) => Object.hasOwn(o, k) ? k : d;
const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
const num = (n, d) => Number.isFinite(+n) ? +n : d;
const list = a => Array.isArray(a) ? a : [];

export const THEMES = {
  strawberry: ['Strawberry milk', ['#ffe4ec', '#fffafc', '#ffd0de'], '#c92c60'],
  lavender: ['Lavender sky', ['#e9e2fc', '#fbf9ff', '#d5e6fb'], '#6a48b8'],
  matcha: ['Matcha garden', ['#e2f1d6', '#fbfef7', '#ffe6ec'], '#38773f'],
  butter: ['Butter sunshine', ['#fff0bd', '#fffdf3', '#ffdcc4'], '#b4480f'],
  sea: ['Seaside', ['#d2edf9', '#f7fcff', '#ffeec9'], '#1d6794'],
  candy: ['Candy shop', ['#ffd3e4', '#fff3b8', '#cdeefc', '#dff3cd'], '#c0267a'],
  night: ['Starry night', ['#2c2358', '#3a2c6c', '#221b49'], '#ffc2d9'],
};
export const VINES = { vine: 'Flower vine', ribbon: 'Ribbon and bows', stars: 'Trail of stars', hearts: 'Trail of hearts', none: 'None' };
export const EDGES = { scallop: 'Scallops', wave: 'Waves', zigzag: 'Zigzag', none: 'Straight' };
export const ENTERS = { pop: 'Pop', rise: 'Float up', swing: 'Swing in', unfold: 'Unfold', none: 'None' };
export const COVERS = ['gift', 'letter', 'heart', 'cupcake', 'bear', 'bunny', 'star', 'strawberry'];
const ARTS = { bouquet: 'Bouquet', cake: 'Cake', bunny: 'Bunny', bear: 'Bear', heartshine: 'Heart', photo: 'My photo', none: 'None' };
const LAYOUTS = { wall: 'Pinned wall', grid: 'Neat grid', strip: 'Swipe sideways', big: 'One big photo at a time' };

// Each section type: name, icon, starting content, and the fields its form shows.
const L = (add, make, fields) => ({ add, make, fields });
const HEIGHTS = { small: 'Small', medium: 'Medium', tall: 'Tall', full: 'Full screen' };
export const TITLEFX = { none: 'Plain', outline: 'Sticker outline', shadow: 'Pop shadow', glow: 'Glow' };
export const TYPES = {
  page: ['Card page', 'gift', () => ({ title: '', page: { paper: '#fffdfe', pattern: 'dots', items: [] } }), [['title', 'Title above the page (optional)', 'text'], ['page', 'Layout', 'page']]],
  free: ['Blank space', 'sparkle', () => ({ height: 'medium' }), [['height', 'Height', 'choice', HEIGHTS]]],
  hero: ['Welcome', 'bow', (to) => ({ title: `Happy birthday, ${to}!`, text: 'I made you a whole website. Keep scrolling.', art: 'bouquet' }), [['title', 'Title', 'text'], ['text', 'Under the title', 'area'], ['art', 'Picture', 'choice', ARTS], ['photo', 'Photo', 'photo', s => s.art === 'photo']]],
  letter: ['Letter', 'letter', (to, from) => ({ title: `Dear ${to},`, text: 'Another year of you is the best thing I could ask for. I wanted to put everything I love about us in one place, so here it is.', sign: `Love, ${from}` }), [['title', 'Greeting', 'text'], ['text', 'Letter', 'area'], ['sign', 'Signed', 'text']]],
  photos: ['Photo gallery', 'butterfly', () => ({ title: 'My favourite pictures of us', layout: 'wall', frame: 'polaroid', shape: 'square', fc: '#ffffff', filter: 'none', photos: [] }), [['title', 'Title', 'text'], ['photos', 'Photos', 'photos'], ['layout', 'Layout', 'choice', LAYOUTS], ['frame', 'Frame', 'choice', FRAMES], ['shape', 'Shape', 'choice', SHAPES, s => ['rounded', 'stamp', 'tape'].includes(s.frame)], ['fc', 'Frame colour', 'color', ['#ffffff', '#ffd3e0', '#cfe9fa', '#fff0c2', '#d6edc9', '#e0d8fa', '#5b1f3d'], s => !['heart', 'flower', 'star'].includes(s.frame)], ['filter', 'Filter', 'choice', FILTERS]]],
  story: ['Our story', 'rainbow', () => ({ title: 'Our story', items: [{ id: uid(), date: '', title: 'The day we met', text: '' }, { id: uid(), date: '', title: 'Our first trip', text: '' }, { id: uid(), date: '', title: 'Today', text: 'Still my favourite person.' }] }), [['title', 'Title', 'text'], ['items', 'Moments', 'list', L('Add a moment', () => ({ title: 'A new moment', date: '', text: '' }), [['title', 'What happened', 'text'], ['date', 'When', 'text'], ['text', 'More about it', 'area'], ['photo', 'Photo', 'photo']])]]],
  reasons: ['Reasons I love you', 'heart', () => ({ title: 'Reasons I love you', text: 'Tap a card to turn it over.', items: ['You laugh at my worst jokes', 'You always save me the last bite', 'You make home feel like home', 'You are kind when nobody is looking', 'Your sleepy morning face', 'You are you'].map(text => ({ id: uid(), text })) }), [['title', 'Title', 'text'], ['text', 'Under the title', 'text'], ['items', 'Reasons', 'list', L('Add a reason', () => ({ text: 'Another reason' }), [['text', 'Reason', 'area']])]]],
  days: ['Time together', 'moon', () => ({ title: 'We have been us for', date: '', after: 'and I would do it all again' }), [['title', 'Title', 'text'], ['date', 'Since, or until', 'date'], ['after', 'Under the numbers', 'text']]],
  words: ['Big words', 'star', () => ({ title: 'You are my favourite hello and my hardest goodbye', text: '' }), [['title', 'Words', 'area'], ['text', 'Smaller line', 'text']]],
  banner: ['Running banner', 'tape', to => ({ title: `Happy birthday ${to}`, icon: 'heart' }), [['title', 'Words', 'text'], ['icon', 'Between the words', 'sticker']]],
  voice: ['Voice message', 'cat', () => ({ title: 'Press play', text: 'Best with headphones.', label: 'A message for you' }), [['title', 'Title', 'text'], ['text', 'Under the title', 'text'], ['voice', 'Recording', 'voice'], ['label', 'Label', 'text']]],
  video: ['Video', 'comet', () => ({ title: 'Watch this', text: '' }), [['title', 'Title', 'text'], ['text', 'Under the title', 'text'], ['video', 'Video', 'video']]],
  bouquet: ['Bouquet', 'tulip', () => ({ title: 'These are for you', text: 'They never need water.', flowers: ['peony', 'rose', 'daisy', 'forget', 'sakura', 'tulip', 'hydrangea'], wrap: '#cfe9fa' }), [['title', 'Title', 'text'], ['text', 'Card on the bouquet', 'text'], ['flowers', 'Flowers', 'flowers'], ['wrap', 'Wrapping paper', 'color', ['#ffd3e0', '#cfe9fa', '#fff0c2', '#d6edc9', '#e0d8fa', '#f3d9bd']]]],
  cake: ['Make a wish', 'cake', () => ({ title: 'Make a wish', text: 'Tap the cake to blow out each candle.', after: 'I hope it comes true.' }), [['title', 'Title', 'text'], ['text', 'Instruction', 'text'], ['after', 'After the last candle', 'text']]],
  gifts: ['Hidden gifts', 'gift', () => ({ title: 'Unwrap these', items: [['gift', 'Dinner is on me tonight'], ['cupcake', 'You get the last slice of cake'], ['heart', 'I love you more every year']].map(([cover, text]) => ({ id: uid(), cover, text })) }), [['title', 'Title', 'text'], ['items', 'Gifts', 'list', L('Add a gift', () => ({ cover: 'gift', text: 'A new surprise' }), [['text', 'Hidden message', 'area'], ['cover', 'Hidden behind', 'sticker']])]]],
  openwhen: ['Open when letters', 'cloud', () => ({ title: 'Open when', items: [['you miss me', 'Close your eyes. I am thinking about you too.'], ['you had a bad day', 'It is over now. Come here, I have snacks.'], ['you need a laugh', 'Remember my haircut? Exactly.']].map(([title, text]) => ({ id: uid(), title, text })) }), [['title', 'Title', 'text'], ['items', 'Letters', 'list', L('Add a letter', () => ({ title: 'you feel lonely', text: 'Call me. Any time.' }), [['title', 'Open when', 'text'], ['text', 'Letter', 'area']])]]],
  coupons: ['Love coupons', 'boba', () => ({ title: 'Love coupons', text: 'Tap one to use it.', items: ['One breakfast in bed', 'One long back rub', 'One movie night, your pick', 'One day with no chores'].map(text => ({ id: uid(), text })) }), [['title', 'Title', 'text'], ['text', 'Under the title', 'text'], ['items', 'Coupons', 'list', L('Add a coupon', () => ({ text: 'One big hug' }), [['text', 'Good for', 'text']])]]],
  quiz: ['Quiz', 'chick', () => ({ title: 'How well do you know us?', items: [{ id: uid(), q: 'Who said "I love you" first?', a: 'You', b: 'Me', c: 'We said it together', right: 'b', note: 'I had been practising all week.' }] }), [['title', 'Title', 'text'], ['items', 'Questions', 'list', L('Add a question', () => ({ q: 'A new question?', a: 'First answer', b: 'Second answer', c: '', right: 'a', note: '' }), [['q', 'Question', 'text'], ['a', 'Answer 1', 'text'], ['b', 'Answer 2', 'text'], ['c', 'Answer 3 (optional)', 'text'], ['right', 'Right answer', 'choice', { a: '1', b: '2', c: '3' }], ['note', 'Shown after answering', 'text']])]]],
  scratch: ['Scratch card', 'sparkle', () => ({ title: 'Scratch to find your present', text: 'We are going away for the weekend' }), [['title', 'Title', 'text'], ['text', 'Hidden message', 'area'], ['photo', 'Hidden photo (optional)', 'photo']]],
  bucket: ['Things to do together', 'balloon', () => ({ title: 'Things we still have to do', items: ['See the northern lights', 'Learn one song on the piano', 'Eat breakfast for dinner'].map(text => ({ id: uid(), text })) }), [['title', 'Title', 'text'], ['items', 'Plans', 'list', L('Add a plan', () => ({ text: 'A new plan' }), [['text', 'Plan', 'text']])]]],
  ending: ['The end', 'heartballoon', (to, from) => ({ title: 'I love you', text: 'Thank you for scrolling all the way down. Here is to your best year yet.', sign: `Yours, ${from}` }), [['title', 'Title', 'text'], ['text', 'Last words', 'area'], ['sign', 'Signed', 'text']]],
};
export const newSection = (type, to, from) => ({ id: uid(), type, ...TYPES[type][2](to, from), bg: '', pattern: 'plain', stickers: [] });
export function starterSite(to, from) {
  const s = Object.fromEntries(['hero', 'letter', 'photos', 'banner', 'reasons', 'bouquet', 'gifts', 'openwhen', 'cake', 'ending'].map(t => [t, newSection(t, to, from)]));
  const st = (name, x, y, w, r, move) => ({ id: uid(), type: 'sticker', name, x, y, w: w / 5, r, move });
  s.hero.stickers = [st('cloud', 12, 20, 130, -6, 'float'), st('star', 88, 16, 100, 12, 'twinkle'), st('bunny', 12, 88, 140, -8, 'none'), st('heart', 89, 90, 110, 10, 'beat')];
  s.hero.pattern = 'dots'; s.reasons.pattern = 'grid'; s.cake.pattern = 'dots';
  s.ending.stickers = [st('heartballoon', 14, 17, 130, -8, 'float'), st('balloon', 87, 16, 130, 8, 'float')];
  return { theme: 'strawberry', title: 'bubble', body: 'round', vine: 'vine', edge: 'scallop', enter: 'pop', sections: Object.values(s) };
}

// A card page with only unfilled photo spots or undated counters has nothing to show.
const blankPage = (p, media) => !list(p?.items).some(i => i.type === 'photo' ? media[i.media] : i.type === 'days' ? i.date : true);
export const isEmpty = (s, media) => ({ page: () => blankPage(s.page, media), photos: () => !list(s.photos).some(p => media[p.media]), voice: () => !media[s.voice?.media], video: () => !media[s.video], days: () => !s.date }[s.type]?.()) || (Array.isArray(s.items) && !s.items.length);
// Safari won't stream video from a data: address, so hand it a blob.
const blobs = new Map(); // media id -> address, so typing a title doesn't reload the video
function blobUrl(id, src) {
  if (blobs.has(id)) return blobs.get(id);
  const [head, b64] = src.split(','), bin = atob(b64), a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([a], { type: head.slice(5).split(';')[0] })); blobs.set(id, url); return url;
}
function photo(p, media, frame, filter, alt, shape = 'square', fc) {
  const src = media[p?.media]; if (!src) return null;
  const img = h('img', { src, alt: p.caption || alt || 'Photo', draggable: 'false', class: 'f-' + has(FILTERS, filter, 'none'), 'data-p': p.id });
  placePhoto(img, p);
  const f = has(FRAMES, frame, 'polaroid');
  return h('figure', { class: `photo sp ${f} s-${['rounded', 'stamp', 'tape'].includes(f) ? has(SHAPES, shape, 'square') : 'original'}`, style: { '--fc': hex(fc, '#ffffff') } }, h('div', { class: 'crop' }, img), (f === 'polaroid' || p.caption) && h('figcaption', {}, p.caption || ''));
}
let remember = true; // false while previewing, so trying a coupon doesn't use it up
const keep = { get: k => { if (!remember) return []; try { return JSON.parse(localStorage[k] || '[]'); } catch { return []; } }, set: (k, v) => { if (remember) try { localStorage[k] = JSON.stringify(v); } catch {} } };
const h2 = t => t && h('h2', { class: 'rv' }, t);
const sub = t => t && h('p', { class: 'sub rv' }, t);
const boom = el => { const c = h('canvas', { class: 'sky' }); el.append(c); ambient(c, 'confetti', { burst: true, seconds: 2.4 }); setTimeout(() => c.remove(), 4500); };
const todo = t => h('p', { class: 'todo' }, t);

function player(src) {
  const v = h('video', { class: 'rv', controls: true, playsinline: true, preload: 'metadata', src });
  v.addEventListener('play', () => document.querySelectorAll('.voice.playing').forEach(o => o.stop()));
  for (const ev of ['play', 'pause', 'ended']) v.addEventListener(ev, () => v.dispatchEvent(new CustomEvent('voice', { bubbles: true }))); // the music listens for this
  return v;
}
const DRAW = {
  page: (s, { media }) => [h2(s.title), h('div', { class: 'pagewrap rv' }, renderPage({ ...s.page, items: list(s.page?.items) }, media))],
  free: s => h('div', { class: 'space h-' + has(HEIGHTS, s.height, 'medium') }),
  hero: (s, { media, edit }) => [
    s.art === 'photo' ? h('div', { class: 'heroart rv' }, photo(s.photo, media, 'heart', 'none') || (edit && todo('Choose a photo in the panel.'))) : s.art !== 'none' && h('div', { class: 'heroart rv', html: s.art === 'bouquet' ? bouquetSvg(['peony', 'rose', 'daisy', 'forget', 'sakura', 'tulip', 'hydrangea'], '#cfe9fa') : stickerSvg(has(STICKERS, s.art, 'cake')) }),
    h('h1', { class: 'rv' }, s.title || ''), sub(s.text), h('div', { class: 'down', 'aria-hidden': 'true' })],
  letter: s => h('div', { class: 'sheetpaper rv' }, h('h2', {}, s.title || ''), h('p', { class: 'pre' }, s.text || ''), h('p', { class: 'sign' }, s.sign || '')),
  photos: (s, { media }) => {
    const ps = list(s.photos).map(p => photo(p, media, s.frame, s.filter, s.title, s.shape, s.fc)).filter(Boolean);
    return [h2(s.title), ps.length ? h('div', { class: 'gal g-' + has(LAYOUTS, s.layout, 'wall'), tabIndex: s.layout === 'strip' ? 0 : null }, ...ps.map((p, i) => h('div', { class: 'rv', style: { '--tilt': [-4, 3, -2, 5, -3, 2][i % 6] + 'deg', '--i': i % 4 } }, p))) : todo('Add photos in the panel. This section stays hidden until you do.')];
  },
  story: (s, { media }) => [h2(s.title), h('ol', { class: 'line' }, ...list(s.items).map(m => h('li', { class: 'rv' }, h('div', { class: 'cardlet' }, m.date && h('span', { class: 'when' }, m.date), h('h3', {}, m.title || ''), m.text && h('p', { class: 'pre' }, m.text), photo(m.photo, media, 'rounded', 'none', m.title)))))],
  reasons: s => [h2(s.title), sub(s.text), h('div', { class: 'flips' }, ...list(s.items).map((r, i) => {
    const n = (r.text || '').length, b = h('button', { class: 'flip rv' + (n > 160 ? ' tiny' : n > 80 ? ' small' : ''), type: 'button', 'aria-pressed': 'false', style: { '--i': i % 4 } }, h('span', { class: 'fin' }, h('span', { class: 'ff', html: stickerSvg(['heart', 'star', 'sakura', 'strawberry', 'bear', 'moon'][i % 6]) }), h('span', { class: 'fb' }, r.text || '')));
    b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.classList.toggle('turned'))));
    return b;
  }))],
  days: s => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s.date || '');
    if (!m) return [h2(s.title), todo('Pick a date in the panel. This section stays hidden until you do.')];
    const at = new Date(+m[1], m[2] - 1, +m[3]).getTime(), cells = ['days', 'hours', 'minutes', 'seconds'].map(n => [h('b', {}), n]);
    const tick = () => { const t = Math.abs(Date.now() - at) / 1000; [t / 86400, t / 3600 % 24, t / 60 % 60, t % 60].forEach((v, i) => { cells[i][0].textContent = Math.floor(v).toLocaleString(); }); };
    tick(); let seen = false; const box = h('div', { class: 'clockrow rv' }, ...cells.map(([b, n]) => h('div', {}, b, h('span', {}, n))));
    const iv = setInterval(() => { if (box.isConnected) seen = true; else if (seen) return clearInterval(iv); tick(); }, 1000);
    return [h2(s.title), box, sub(s.after)];
  },
  words: s => [h('p', { class: 'huge rv' }, s.title || ''), sub(s.text)],
  banner: s => { const run = () => h('span', { class: 'run', 'aria-hidden': 'true' }, ...Array.from({ length: Math.max(4, Math.ceil(3000 / ((s.title || '').length * 20 + 90))) }, () => [h('span', {}, s.title || ''), h('i', { html: stickerSvg(s.icon || 'heart') })]).flat()); return [h('p', { class: 'sr' }, s.title || ''), h('div', { class: 'belt' }, run(), run())]; },
  voice: (s, { media }) => [h2(s.title), sub(s.text), media[s.voice?.media] ? h('div', { class: 'rv sv' }, voiceNote({ secs: s.voice.secs, label: s.label }, media[s.voice.media])) : todo('Record your message in the panel. This section stays hidden until you do.')],
  video: (s, { media }) => [h2(s.title), sub(s.text), media[s.video] ? player(blobUrl(s.video, media[s.video])) : todo('Add a video in the panel. This section stays hidden until you do.')],
  bouquet: s => [h2(s.title), h('div', { class: 'bigbq bud', html: bouquetSvg(s.flowers, s.wrap) }), s.text && h('p', { class: 'tag rv' }, s.text)],
  cake: s => {
    let lit = 3; const say = h('p', { class: 'sub', 'aria-live': 'polite' }, s.text || '');
    const b = h('button', { class: 'bigcake rv', type: 'button', 'aria-label': 'Blow out a candle', html: wrapSvg(cake('#ffb3c8', 3), [112, 112], true) });
    b.addEventListener('click', () => { if (!lit) return; b.querySelectorAll('.flame')[3 - lit].classList.add('out'); if (!--lit) { say.textContent = s.after || ''; boom(b.closest('.sec')); } });
    return [h2(s.title), b, say];
  },
  gifts: s => [h2(s.title), h('div', { class: 'giftrow' }, ...list(s.items).map(g => h('div', { class: 'rv' }, secret({ cover: g.cover, text: g.text, hint: 'Tap to open' }))))],
  openwhen: s => [h2(s.title), h('div', { class: 'envs' }, ...list(s.items).map(l => {
    const b = h('button', { class: 'envb rv', type: 'button' }, h('span', { html: stickerSvg('letter') }), h('span', {}, l.title || ''));
    b.addEventListener('click', () => {
      const d = h('dialog', { class: 'dlg oletter', 'aria-label': `Open when ${l.title || ''}` }, h('h2', {}, `Open when ${l.title || ''}`), h('p', { class: 'pre' }, l.text || ''), h('div', { class: 'dacts' }, h('button', { class: 'btn main', onclick: () => d.close() }, 'Fold it back up')));
      d.addEventListener('close', () => d.remove()); b.closest('.site').append(d); d.showModal();
    });
    return b;
  }))],
  coupons: s => {
    const k = 'used-' + s.id, used = new Set(keep.get(k));
    return [h2(s.title), sub(s.text), h('div', { class: 'coups' }, ...list(s.items).map(c => {
      const b = h('button', { class: 'coup rv' + (used.has(c.id) ? ' used' : ''), type: 'button', 'aria-pressed': String(used.has(c.id)) }, h('span', {}, c.text || ''), h('em', {}, 'Used'));
      b.addEventListener('click', () => { const on = b.classList.toggle('used'); b.setAttribute('aria-pressed', String(on)); on ? used.add(c.id) : used.delete(c.id); keep.set(k, [...used]); });
      return b;
    }))];
  },
  quiz: s => {
    let done = 0, good = 0; const qs = list(s.items).filter(q => q.a || q.b || q.c), score = h('p', { class: 'sub', 'aria-live': 'polite' });
    return [h2(s.title), ...qs.map(q => {
      const right = q[q.right] ? q.right : ['a', 'b', 'c'].find(k => q[k]); // the chosen answer may have been left empty
      const note = h('p', { class: 'qnote', 'aria-live': 'polite' });
      const bs = ['a', 'b', 'c'].filter(k => q[k]).map(k => h('button', { class: 'ans', type: 'button', 'data-k': k, onclick: e => {
        const ok = k === right; done++; if (ok) good++;
        bs.forEach(b => { b.disabled = true; if (b.dataset.k === right) b.classList.add('yes'); }); if (!ok) e.currentTarget.classList.add('no');
        note.textContent = `${ok ? 'Right!' : 'Not quite.'} ${q.note || ''}`;
        if (done === qs.length) { score.textContent = `You got ${good} of ${qs.length}.`; if (good === qs.length) boom(e.currentTarget.closest('.sec')); }
      } }, q[k]));
      return h('div', { class: 'cardlet q rv' }, h('h3', {}, q.q || ''), ...bs, note);
    }), score];
  },
  scratch: (s, { media, edit }) => {
    const c = h('canvas', { 'aria-hidden': 'true' }), box = h('div', { class: 'scr rv' }, h('div', { class: 'under' }, photo(s.photo, media, 'rounded', 'none'), h('p', {}, s.text || '')), c);
    const show = () => box.classList.add('clear'), b = h('button', { class: 'btn', type: 'button', onclick: show }, 'Show it');
    let g, last;
    const paint = () => { const w = c.clientWidth, t = c.clientHeight; if (!w || box.classList.contains('clear')) return; c.width = w; c.height = t; g = c.getContext('2d'); g.fillStyle = '#ff9dba'; g.fillRect(0, 0, w, t); g.fillStyle = '#ffc2d3'; for (let y = 12, r = 0; y < t; y += 26, r++) for (let x = r % 2 ? 26 : 12; x < w; x += 28) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.globalCompositeOperation = 'destination-out'; g.lineWidth = 46; g.lineCap = 'round'; };
    new ResizeObserver(paint).observe(c);
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); last = pt(e); });
    c.addEventListener('pointermove', e => { if (!last || !g) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; });
    c.addEventListener('pointercancel', () => { last = null; });
    c.addEventListener('pointerup', () => { last = null; if (!g) return; const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0, all = 0; for (let i = 3; i < d.length; i += 160) { all++; if (!d[i]) n++; } if (n / all > .5) { show(); boom(box.closest('.sec')); } });
    if (edit) box.classList.add('peek');
    return [h2(s.title), box, b];
  },
  bucket: s => {
    const k = 'done-' + s.id, done = new Set(keep.get(k));
    return [h2(s.title), h('ul', { class: 'bucket' }, ...list(s.items).map(p => h('li', { class: 'rv' }, h('label', {}, h('input', { type: 'checkbox', checked: done.has(p.id), onchange: e => { e.target.checked ? done.add(p.id) : done.delete(p.id); keep.set(k, [...done]); } }), h('span', {}, p.text || '')))))];
  },
  ending: s => [h('h2', { class: 'huge rv' }, s.title || ''), sub(s.text), h('p', { class: 'sign rv' }, s.sign || '')],
};

const light = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 140; };
// Stickers from before sections could hold every kind of item had no type and a different size unit.
export const modern = i => i.type ? i : { ...i, type: 'sticker', w: num(i.w, 110) / 5 };
// Each loose item sits in a wrapper as wide as a card page, so it looks exactly as it does on a card.
function loose(it, media) { const e = renderItem(it, media), f = h('div', { class: 'fw rv' }, e); e.dataset.id = it.id; placeItem(e, it); return f; }
export function renderSection(s, i, site, media, edit, first = !i) {
  const theme = THEMES[has(THEMES, site.theme, 'strawberry')], bg = hex(s.bg, theme[1][i % theme[1].length]), day = light(bg);
  const accent = day ? (light(theme[2]) ? '#c92c60' : theme[2]) : (light(theme[2]) ? theme[2] : '#ffc2d9');
  const e = h('section', { class: `sec sec-${s.type} pat-${has(PATTERNS, s.pattern, 'plain')} edge-${first ? 'none' : has(EDGES, site.edge, 'scallop')}`, 'data-id': s.id, style: { '--bg': bg, '--fg': day ? '#5b1f3d' : '#fff5fa', '--accent': accent } },
    h('div', { class: 'secin' }, ...(!edit && isEmpty(s, media) ? [] : [(DRAW[s.type] || (() => []))(s, { media, edit })].flat().filter(Boolean))));
  if (s.page) e.querySelectorAll('.page>.item').forEach((k, n) => { k.dataset.id = s.page.items[n].id; });
  for (const it of list(s.stickers)) e.append(loose(modern(it), media));
  return e;
}

// Draws a path down the side of each section, crossing at the joins, and reveals it to the reading position.
function growVine(site, scroller, kind) {
  if (!Object.hasOwn(VINES, kind) || kind === 'none') return () => {};
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'vine'); svg.setAttribute('aria-hidden', 'true'); site.append(svg);
  let line, total = 0, table = [], buds = [], raf = 0;
  const bits = { vine: Object.keys(HEADS).filter(k => k !== 'lavender').map(k => HEADS[k].d(HEADS[k].c)), ribbon: ['bow'], stars: ['star', 'sparkle', 'moon'], hearts: ['heart', 'heartshine'] }[kind].map(b => b.startsWith('<') ? b : `<g transform="scale(.62)">${STICKERS[b][3](STICKERS[b][2])}</g>`);
  function build() {
    const W = site.clientWidth, H = site.scrollHeight, small = W < 700, side = small ? 9 : Math.max(34, W * .055);
    svg.style.height = '0'; const secs = [...site.querySelectorAll(':scope>.sec')]; if (!secs.length || !W) return;
    const height = site.clientHeight; svg.style.height = height + 'px'; svg.setAttribute('viewBox', `0 0 ${W} ${height}`);
    let left = true, d = `M${W / 2} ${secs[0].offsetHeight - 70}`, y = secs[0].offsetHeight - 70;
    secs.slice(1).forEach((s, i) => {
      const x = left ? side : W - side, top = s.offsetTop + 60, end = Math.max(top + 40, s.offsetTop + s.offsetHeight - 60);
      const px = i ? W - x : W / 2; d += `C${px} ${y + 95} ${x} ${top - 95} ${x} ${top}`;
      const n = Math.max(1, Math.round((end - top) / 220)), step = (end - top) / n, sway = small ? 5 : 22;
      for (let k = 0; k < n; k++) d += `q${(k % 2 ? -1 : 1) * sway * (left ? 1 : -1)} ${step / 2} 0 ${step}`;
      y = end; left = !left;
    });
    const paint = { vine: ['#6fae6a', small ? 3 : 5, ''], ribbon: ['#ff8fab', small ? 5 : 10, ''], stars: ['#ffd34f', small ? 3 : 5, '1 16'], hearts: ['#ff8fab', small ? 3 : 4, '9 11'] }[kind];
    svg.innerHTML = `<defs><clipPath id="vc"><rect x="0" y="0" width="${W}" height="0"/></clipPath></defs><path d="${d}" fill="none" stroke="${paint[0]}" stroke-width="${paint[1]}" stroke-linecap="round"/><g></g>`;
    line = svg.querySelector('path'); total = line.getTotalLength(); table = [];
    if (paint[2]) line.setAttribute('stroke-dasharray', paint[2]);
    for (let i = 0; i <= 500; i++) { const p = line.getPointAtLength(total * i / 500); table.push(p.y); }
    let html = ''; const gap = small ? 210 : 170; buds = [];
    for (let l = 90, i = 0; l < total; l += gap, i++) {
      const p = line.getPointAtLength(l), q = line.getPointAtLength(l + 2), a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI, flower = i % 2 || kind === 'ribbon', big = small ? .5 : 1;
      if (flower || kind !== 'vine') html += `<g transform="translate(${p.x} ${p.y}) scale(${(flower ? 1.05 : .55) * big})"><g class="vb">${bits[i % bits.length]}</g></g>`;
      else html += `<g transform="translate(${p.x} ${p.y}) rotate(${a}) scale(${big})"><g class="vb"><path d="M0 0C6-20 26-24 34-20 32-6 16 4 0 0Z" fill="#8cc47d"/><path d="M4 0C12 18 30 20 38 15 34 2 18-4 4 0Z" fill="#6fae6a"/></g></g>`;
      buds.push(l);
    }
    svg.querySelector('g:last-of-type').innerHTML = html; buds = [...svg.querySelectorAll('.vb')].map((e, i) => [e, buds[i]]);
    if (!paint[2]) line.setAttribute('stroke-dasharray', `${total} ${total}`); else line.setAttribute('clip-path', 'url(#vc)');
    show();
  }
  function show() {
    raf = 0; if (!line) return;
    const box = scroller.getBoundingClientRect(), y = reduced() ? Infinity : box.top + box.height * .72 - site.getBoundingClientRect().top;
    const endReached = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
    let i = table.findIndex(v => v > y); if (i < 0 || endReached) i = 500;
    const at = total * i / 500;
    if (line.hasAttribute('clip-path')) svg.querySelector('rect').setAttribute('height', i === 500 ? 1e6 : Math.max(0, y)); else line.style.strokeDashoffset = total - at;
    for (const [e, l] of buds) e.classList.toggle('on', l <= at);
  }
  const onScroll = () => { raf ||= requestAnimationFrame(show); };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  const ro = new ResizeObserver(build); ro.observe(site); build();
  return () => { ro.disconnect(); scroller.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); svg.remove(); };
}

// Puts the whole site in `scroller`. Returns a cleanup function.
export function mountSite(scroller, site, media, { edit = false, trial = false } = {}) {
  remember = !edit && !trial;
  const el = h('div', { class: `site tfx-${has(TITLEFX, site.titlefx, 'none')} enter-` + (edit || reduced() ? 'none' : has(ENTERS, site.enter, 'pop')), style: { '--tf': FONTS[has(FONTS, site.title, 'bubble')][1] + ',cursive', '--bf': FONTS[has(FONTS, site.body, 'round')][1] + ',sans-serif' } });
  list(site.sections).forEach((s, i) => { if (edit || !isEmpty(s, media) || list(s.stickers).length) el.append(renderSection(s, i, site, media, edit, !el.firstChild)); });
  scroller.replaceChildren(el);
  let pending = [], raf = 0, ro;
  // Shows everything on screen or already scrolled past, so a fast scroll or a slow phone never leaves a gap.
  const reveal = () => {
    raf = 0; const box = scroller.getBoundingClientRect();
    if (!box.height) return;
    pending = pending.filter(e => {
      const r = e.getBoundingClientRect(); if (r.top + Math.min(r.height * .25, 100) >= box.bottom || r.left >= box.right) return true;
      e.classList.add(e.classList.contains('bud') ? 'open' : 'in'); if (e.matches('.sec-ending .huge')) boom(e.closest('.sec')); return false;
    });
  };
  const soon = () => { raf ||= requestAnimationFrame(reveal); };
  if (edit) el.querySelectorAll('.bud').forEach(b => b.classList.add('open'));
  else {
    pending = [...el.querySelectorAll('.rv,.bud')];
    scroller.addEventListener('scroll', soon, { passive: true, capture: true }); // capture also hears the sideways gallery
    ro = new ResizeObserver(soon); ro.observe(el); ro.observe(scroller);
  }
  const stopVine = growVine(el, scroller, site.vine);
  return () => { ro?.disconnect(); scroller.removeEventListener('scroll', soon, { capture: true }); cancelAnimationFrame(raf); stopVine(); el.querySelectorAll('.voice').forEach(v => v.stop()); };
}
