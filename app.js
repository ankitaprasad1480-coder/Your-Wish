import { STICKERS, GROUPS, HEADS, MAX_FLOWERS, stickerSvg, headSvg, bouquetSvg } from './stickers.js';
import { h, renderPage, renderItem, placeItem, ambient, placePhoto, strokeEl, svgBox, EFFECTS, FILTERS, SHAPES, BRUSHES, FONTS, MOVES, FRAMES, PATTERNS, PAPERS, AMBIENTS, OPENINGS } from './render.js';
import { mountSite, starterSite, modern, isEmpty, TYPES } from './site.js';
import { siteEditor } from './siteeditor.js';
import { openReader } from './reader.js';
import { STATIC, uploadUrl, newPassword, isLive, localApi } from './locker.js';

const app = document.getElementById('app');
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
let leave = () => {};
function go(url) { history.pushState(null, '', STATIC ? '#' + url : url); route(); }
const here = () => STATIC ? location.hash.slice(1) || '/' : location.pathname; // GitHub Pages has one page, so addresses go after a #
const save = (blob, name) => { const u = URL.createObjectURL(blob); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
addEventListener('popstate', route);

async function api(method, url, data) {
  if (STATIC) return localApi(method, url, data);
  let r;
  try { r = await fetch(url, { method, headers: data ? { 'content-type': 'application/json' } : {}, body: data && JSON.stringify(data) }); }
  catch { throw new Error("Can't reach the server. Check your connection and try again."); }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(out.error || 'Something went wrong. Try again.'), { status: r.status });
  return out;
}
function toast(msg) { const t = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(t); setTimeout(() => t.remove(), 4200); }

// Drafts live in this browser until the journal is created.
const dbp = new Promise((ok, no) => { const q = indexedDB.open('petal-post', 1); q.onupgradeneeded = () => q.result.createObjectStore('drafts', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
dbp.catch(() => {});
const tx = async (mode, fn) => { const db = await dbp; return new Promise((ok, no) => { const t = db.transaction('drafts', mode), q = fn(t.objectStore('drafts')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
const drafts = { all: () => tx('readonly', s => s.getAll()), get: id => tx('readonly', s => s.get(id)), put: d => tx('readwrite', s => s.put(d)), del: id => tx('readwrite', s => s.delete(id)) };

const T = (text, x, y, w, size, font, color, more) => ({ id: uid(), type: 'text', text, x, y, w, size, font, color, align: 'center', r: 0, move: 'none', ...more });
const K = (name, x, y, w, r = 0, move = 'none', color) => ({ id: uid(), type: 'sticker', name, x, y, w, r, move, ...(color && { color }) });
function firstPage(to) {
  return { paper: '#ffe9f0', pattern: 'grid', items: [
    K('tape', 50, 4.5, 34, -3), T('Happy birthday', 50, 18, 92, 12.5, 'bubble', '#ef4f7f'), T(to + '!', 50, 30, 88, 11, 'bubble', '#5b1f3d'),
    { id: uid(), type: 'bouquet', flowers: ['peony', 'rose', 'daisy', 'forget', 'sakura', 'tulip', 'hydrangea'], wrap: '#cfe9fa', x: 50, y: 62, w: 62, r: 0, move: 'sway' },
    K('bunny', 18, 84, 26, -6, 'none'), K('cake', 83, 84, 27, 5), K('star', 12, 44, 14, -12, 'twinkle'), K('heart', 88, 46, 15, 12, 'beat'), K('sparkle', 85, 10, 12, 0, 'twinkle')] };
}
const secondPage = (to, from) => ({ paper: '#fffdfe', pattern: 'lines', items: [
  T(`Dear ${to},`, 36, 13, 60, 8.5, 'hand', '#5b1f3d', { align: 'left' }),
  T('Another year of you is the best thing I could ask for. I made you this little book so you can open it whenever you want to smile.', 50, 36, 84, 6.6, 'hand', '#5b1f3d', { align: 'left' }),
  T(`Love, ${from}`, 66, 62, 56, 8, 'hand', '#ef4f7f', { align: 'right' }), K('letter', 24, 82, 28, -8), K('sakura', 78, 82, 24, 8, 'sway')] });

const slot = (x, y, w, r, frame = 'polaroid', more) => ({ id: uid(), type: 'photo', media: null, frame, caption: '', x, y, w, r, move: 'none', ...more });
const TEMPLATES = {
  blank: ['Blank page', () => ({ paper: '#fffdfe', pattern: 'dots', items: [] })],
  collage: ['Photo collage', () => ({ paper: '#e2f3fc', pattern: 'gingham', items: [T('Us', 50, 9, 60, 13, 'bubble', '#ef4f7f', { fx: 'outline' }), slot(28, 36, 44, -5), slot(73, 38, 42, 4), slot(30, 77, 42, 3), slot(73, 79, 44, -4), K('heart', 50, 57, 15, 8, 'beat'), K('bow', 90, 10, 15, 14), K('daisy', 9, 9, 16, -10)] })],
  reasons: ['Reasons I love you', () => ({ paper: '#fff6d6', pattern: 'lines', items: [T('Reasons I love you', 50, 10, 90, 9, 'puff', '#ef4f7f'), ...['You laugh at my worst jokes', 'You always save me the last bite', 'You make home feel like home', 'You are you'].map((t, i) => T(t, 56, 27 + i * 15, 72, 6.2, 'gochi', '#5b1f3d', { align: 'left' })), ...['rose', 'daisy', 'sakura', 'sunflower'].map((k, i) => K(k, 11, 27 + i * 15, 15, 0, 'sway')), K('bear', 82, 88, 24, 6)] })],
  coupons: ['Love coupons', () => ({ paper: '#ffe9f0', pattern: 'stripes', items: [T('Love coupons', 50, 9, 90, 10, 'pop', '#ef4f7f', { fx: 'outline' }), ...['One breakfast in bed', 'One long back rub', 'One movie night, your pick'].map((t, i) => T(t, 50, 28 + i * 20, 78, 6.4, 'patrick', '#5b1f3d', { fx: 'card' })), K('strawberry', 12, 20, 15, -12), K('boba', 88, 58, 15, 10), K('bunny', 24, 88, 22, -5), K('heartshine', 78, 88, 17, 10, 'beat')] })],
  story: ['Our story', () => ({ paper: '#efe9fc', pattern: 'grid', items: [T('Our story so far', 50, 10, 90, 11, 'pacifico', '#7d63c4'), { id: uid(), type: 'days', date: '', label: 'we met', x: 50, y: 29, w: 52, r: 0, move: 'none' }, slot(50, 62, 66, -2, 'tape', { shape: 'wide' }), T('Still my favourite adventure', 50, 90, 84, 7, 'caveat', '#5b1f3d'), K('moon', 13, 26, 18, 0, 'float'), K('sparkle', 88, 27, 14, 0, 'twinkle')] })],
  surprise: ['Little surprises', () => ({ paper: '#e9f6df', pattern: 'dots', items: [T('Tap each one', 50, 10, 90, 11, 'chewy', '#4f8f57'), ...[['gift', 'You are my favourite person', 28, 35], ['letter', 'Dinner is on me tonight', 72, 35], ['heart', 'I love you more every year', 28, 73], ['cupcake', 'Happy birthday, sweetheart', 72, 73]].map(([cover, text, x, y]) => ({ id: uid(), type: 'secret', cover, text, hint: 'Tap to open', x, y, w: 40, r: 0, move: 'none' }))] })],
};

/* Home */
async function home() {
  document.title = 'Petal Post: birthday journals';
  const right = h('div', { class: 'leaf right', 'aria-hidden': 'true', inert: true }, renderPage(firstPage('Mia'), {}));
  const to = h('input', { id: 'to', required: true, maxlength: '30', placeholder: 'Mia', autocomplete: 'off' });
  const from = h('input', { id: 'from', required: true, maxlength: '30', placeholder: 'Theo', autocomplete: 'off' });
  const list = h('div', { class: 'mine' });
  let format = 'scroll', unmount = () => {};
  const show = () => {
    const name = to.value.trim() || 'Mia', by = from.value.trim() || 'Theo'; unmount(); unmount = () => {};
    const live = format === 'scroll'; right.classList.toggle('live', live); right.inert = !live; right.setAttribute('aria-hidden', String(!live));
    if (!live) return right.replaceChildren(renderPage(firstPage(name), {}));
    const w = h('div', { class: 'sitewrap', tabIndex: 0, role: 'region', 'aria-label': 'Example website' }); right.replaceChildren(w); unmount = mountSite(w, starterSite(name, by), {});
  };
  leave = () => unmount();
  const opt = (v, cls, t, d) => h('label', {}, h('input', { type: 'radio', name: 'format', value: v, checked: v === format, onchange: () => { format = v; show(); } }), h('span', { class: cls }), h('span', {}, h('b', {}, t), h('br'), d));
  let typing; to.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { if (right.isConnected) show(); }, 350); });
  app.replaceChildren(h('div', { class: 'home gingham' },
    h('header', { class: 'top' }, h('span', { class: 'logo' }, 'Petal Post'), h('button', { class: 'btn quiet', onclick: () => go('/login') }, 'Open a journal made for you')),
    h('main', { class: 'spread' },
      h('div', { class: 'leaf left' },
        h('h1', {}, 'Make them a birthday surprise'),
        h('p', {}, 'Fill it with photos, your voice, flowers and stickers. They open it with their own login.'),
        h('form', { class: 'dedicate', onsubmit: async e => {
          e.preventDefault();
          const a = to.value.trim(), b = from.value.trim();
          if (!a || !b) return (a ? from : to).focus();
          const d = { id: uid(), updated: Date.now(), doc: { to: a, from: b, format, site: format === 'scroll' ? starterSite(a, b) : null, opening: 'envelope', ambient: 'petals', media: {}, music: null, pages: [firstPage(a), secondPage(a, b)] } };
          try { await drafts.put(d); go('/edit/' + d.id); } catch { toast("This browser won't save drafts. Turn off private browsing and try again."); }
        } },
          h('fieldset', { class: 'pick' }, h('legend', {}, 'What are you making?'), opt('scroll', 'icosite', 'Scrolling website', 'One long page'), opt('card', 'icocard', 'Greeting card', 'Pages that turn')),
          h('div', { class: 'fill' }, h('label', { for: 'to' }, 'This is for'), to), h('div', { class: 'fill' }, h('label', { for: 'from' }, 'With love from'), from),
          h('button', { class: 'btn main big' }, 'Start making it')), list), right)));
  show();
  const openCopy = h('input', { type: 'file', class: 'sr', id: 'copy', accept: '.json,application/json', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const { petalPost, doc } = JSON.parse(await f.text());
      if (petalPost !== 1 || typeof doc?.to !== 'string' || !Array.isArray(doc.pages) || !doc.pages.length || !doc.pages.every(p => Array.isArray(p?.items)) || !doc.media || (doc.site && !Array.isArray(doc.site.sections))) throw 0;
      const d = { id: uid(), updated: Date.now(), doc }; await drafts.put(d); go('/edit/' + d.id);
    } catch { toast("That isn't a saved copy of a journal. Choose a file made with Save a copy."); }
  } });
  list.after(h('p', { class: 'carry' }, openCopy, h('label', { for: 'copy', class: 'link' }, 'Open a saved copy'), ' from another browser or computer.'));
  const mine = await drafts.all().catch(() => []);
  if (mine.length) list.append(h('h2', {}, 'Your journals'), ...mine.sort((a, b) => b.updated - a.updated).map(d => {
    const row = h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => go('/edit/' + d.id) }, `For ${d.doc.to}`), h('span', {}, `${d.doc.format === 'scroll' ? 'Website' : 'Card'}, ${d.published ? 'created' : 'draft'}`),
      h('button', { class: 'link faint', 'aria-label': `Save a copy of the journal for ${d.doc.to}`, onclick: () => save(new Blob([JSON.stringify({ petalPost: 1, doc: d.doc })], { type: 'application/json' }), `${d.doc.to.replace(/[^\p{L}\p{N}]+/gu, '-')}-draft.json`) }, 'Save a copy'),
      h('button', { class: 'link', 'aria-label': `Remove the journal for ${d.doc.to} from this list`, onclick: async () => {
        if (!confirm(d.published ? `Remove "${d.doc.to}" from this list? Their link keeps working, but you won't be able to edit it any more.` : `Delete the draft for ${d.doc.to}? This can't be undone.`)) return;
        await drafts.del(d.id); row.remove();
      } }, 'Remove'));
    return row;
  }));
}

/* Login */
function login(id) {
  document.title = 'Open your journal';
  const err = h('p', { class: 'err', role: 'alert' });
  const user = h('input', { id: 'u', required: true, autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
  const pass = h('input', { id: 'p', type: 'password', required: true, autocomplete: 'current-password' });
  const btn = h('button', { class: 'btn main big' }, 'Open my journal');
  app.replaceChildren(h('main', { class: 'gate gingham' }, h('form', { class: 'gatecard', onsubmit: async e => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    try { const r = await api('POST', '/api/login', { username: user.value, password: pass.value }); if (id && r.id !== id) { await api('POST', '/api/logout', {}); throw new Error("That username and password don't match this link. Check for typos and try again."); } go('/j/' + r.id); }
    catch (x) { err.textContent = x.message; btn.disabled = false; }
  } }, h('div', { class: 'gateart', html: stickerSvg('letter') }), h('h1', {}, 'Someone made you a journal'), h('p', {}, 'Log in with the username and password they gave you.'),
    h('label', { for: 'u' }, 'Username'), user, h('label', { for: 'p' }, 'Password'), pass, err, btn),
    !id && h('button', { class: 'link', onclick: () => go('/') }, 'Make a journal instead')));
  user.focus();
}
async function read(id) {
  app.replaceChildren(h('main', { class: 'gate gingham' }, h('p', {}, 'Opening…')));
  try {
    const doc = await api('GET', '/api/journals/' + id);
    if (here() !== '/j/' + id) return;
    document.title = `For ${doc.to}`;
    leave = openReader(app, doc, { closeLabel: 'Log out', close: async () => { await api('POST', '/api/logout', {}).catch(() => {}); go('/j/' + id); } });
  } catch (e) { if (e.status === 401) login(id); else app.replaceChildren(h('main', { class: 'gate gingham' }, h('p', { class: 'err' }, e.message), h('button', { class: 'btn', onclick: () => read(id) }, 'Try again'))); }
}

/* Editor */
const INKS = ['#5b1f3d', '#ef4f7f', '#ff8fab', '#e08a1e', '#4f8f57', '#3c86b8', '#7d63c4', '#ffffff'];
const TINTS = ['#ff6f94', '#ffb3c8', '#ffb27a', '#ffd34f', '#b5dc9c', '#8ec9f0', '#b9a6f0', '#ffffff'];
const WRAPS = ['#ffd3e0', '#cfe9fa', '#fff0c2', '#d6edc9', '#e0d8fa', '#f3d9bd'];
const TABS = { stickers: ['Stickers', 'star'], bouquet: ['Bouquet', 'tulip'], words: ['Words', 'letter'], photos: ['Photos', 'butterfly'], draw: ['Draw', 'rainbow'], surprises: ['Surprises', 'gift'], voice: ['Voice', 'cat'], music: ['Music', 'chick'], pages: ['Pages', 'bunny'], paper: ['Paper', 'tape'], magic: ['Animation', 'comet'] };
const COVERS = ['gift', 'letter', 'heart', 'cupcake', 'bear', 'bunny', 'star', 'strawberry'];
const FRAMECOLORS = ['#ffffff', '#ffd3e0', '#cfe9fa', '#fff0c2', '#d6edc9', '#e0d8fa', '#5b1f3d'];

async function editor(id) {
  const draft = await drafts.get(id).catch(() => null);
  if (!draft) { go('/'); return toast("That draft isn't saved in this browser."); }
  const doc = draft.doc;
  doc.music ??= null; doc.format ??= 'card'; doc.site ??= null;
  const scrolling = () => doc.format === 'scroll';
  doc.site?.sections.forEach(s => { s.stickers = (s.stickers || []).map(modern); });
  document.title = `Journal for ${doc.to}`;
  let pi = 0, sel = null, tab = 'stickers', timer, stopFx = () => {}, rec = null, alive = true;
  let picked = ['rose', 'peony', 'daisy'], wrap = WRAPS[0];
  let adjusting = null, inkId = null, brush = { b: 'pen', c: '#ef4f7f', s: 1.2 };
  const undo = [], redo = [];
  // The list that new or selected items belong to: a card page, or a section of the website.
  const homes = () => doc.site.sections.flatMap(s => [{ s, o: s, k: 'stickers' }, s.page && { s, o: s.page, k: 'items' }].filter(Boolean));
  const page = () => {
    if (!scrolling()) return doc.pages[pi];
    const q = (sel && homes().find(q => q.o[q.k].some(i => i.id === sel))) || site.target();
    return { get items() { return q.o[q.k]; }, set items(v) { q.o[q.k] = v; }, y: q.y, step: q.step };
  };
  const item = () => sel ? page().items.find(i => i.id === sel) : undefined;
  const areaOf = e => e.closest('.fw') ? e.closest('.sec') : e.parentElement;
  const snap = () => JSON.stringify({ format: doc.format, site: doc.site, pages: doc.pages, opening: doc.opening, ambient: doc.ambient, music: doc.music });
  let current = snap();

  const status = h('span', { class: 'saved', role: 'status' }, 'Saved');
  const drawer = h('section', { class: 'drawer', 'aria-label': 'Tools' }), tabs = h('nav', { class: 'tabs', 'aria-label': 'Things to add' });
  const fx = h('canvas', { class: 'sky', 'aria-hidden': 'true' }), holder = h('div', { class: 'holder' }), strip = h('div', { class: 'strip' });
  const bUndo = h('button', { class: 'btn quiet', onclick: () => travel(undo, redo) }, 'Undo'), bRedo = h('button', { class: 'btn quiet', onclick: () => travel(redo, undo) }, 'Redo');
  const bCreate = h('button', { class: 'btn main', onclick: createDialog });
  const fmt = h('div', { class: 'fmt' });
  const shell = h('div', { class: 'editor' },
    h('header', { class: 'bar' }, h('button', { class: 'logo', 'aria-label': 'Petal Post home', onclick: () => go('/') }, 'Petal Post'), h('span', { class: 'who' }, `For ${doc.to}`), status,
      h('div', { class: 'acts' }, bUndo, bRedo, h('button', { class: 'btn', onclick: preview }, 'Preview'), bCreate)),
    tabs, drawer, h('main', { class: 'desk gingham' }, fx, fmt, holder, strip));
  app.replaceChildren(shell);

  async function persist() {
    clearTimeout(timer); timer = null;
    const states = [current, ...undo, ...redo];
    for (const k in doc.media) if (!states.some(s => s.includes(`"${k}"`))) delete doc.media[k];
    draft.updated = Date.now();
    try { await drafts.put(draft); status.textContent = 'Saved'; } catch { status.textContent = "Couldn't save. This browser may be out of space."; }
  }
  const later = () => { status.textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(persist, 500); };
  let lastTag = null;
  // Edits with the same tag in a row, such as typing, become one undo step.
  function commit(tag = null) {
    const s = snap(); if (s === current) return;
    if (!tag || tag !== lastTag) { undo.push(current); if (undo.length > 60) undo.shift(); }
    lastTag = tag; redo.length = 0; current = s; chrome(); later();
  }
  function travel(a, b) {
    if (!a.length) return;
    b.push(current); current = a.pop(); adjusting = null; Object.assign(doc, JSON.parse(current)); lastTag = null;
    pi = Math.min(pi, doc.pages.length - 1); if (!item()) sel = null; draw(); panel(); later();
  }
  function chrome() {
    bUndo.disabled = !undo.length; bRedo.disabled = !redo.length;
    bCreate.textContent = draft.published ? 'Update' : 'Create';
    fmt.replaceChildren(h('div', { role: 'group', 'aria-label': 'Format' }, ...[['scroll', 'Scrolling website'], ['card', 'Greeting card']].map(([k, t]) => h('button', { class: k === doc.format ? 'on' : '', 'aria-pressed': String(k === doc.format), onclick: () => {
      if (k === doc.format) return; if (rec) return toast('Stop the recording first.');
      doc.format = k; doc.site ??= starterSite(doc.to, doc.from); sel = adjusting = inkId = null; draw(); panel(); commit();
    } }, t))));
    if (scrolling()) return site.chrome();
    const n = doc.pages.length;
    strip.replaceChildren(...doc.pages.map((_, i) => h('button', { class: 'pg' + (i === pi ? ' on' : ''), 'aria-label': `Page ${i + 1}`, 'aria-current': i === pi ? 'page' : null, onclick: () => turnTo(i) }, String(i + 1))),
      n < 30 && h('button', { class: 'btn quiet', onclick: () => { tab = 'pages'; sel = null; draw(); panel(); } }, 'Add page'),
      n > 1 && h('button', { class: 'btn quiet', onclick: () => { doc.pages.splice(pi, 1); pi = Math.min(pi, doc.pages.length - 1); sel = null; draw(); panel(); commit(); toast('Page deleted. Undo brings it back.'); } }, 'Delete page'));
  }
  function turnTo(i) { pi = i; sel = adjusting = inkId = null; draw(); panel(); }
  function draw() {
    holder.querySelectorAll('.voice').forEach(v => v.stop());
    if (scrolling()) { site.draw(); return chrome(); }
    site.stop();
    const p = renderPage(page(), doc.media);
    [...p.children].forEach((e, i) => wire(e, page().items[i]));
    if (!page().items.length) p.append(h('p', { class: 'blank' }, 'A fresh page. Pick a sticker, write something or add a photo.'));
    p.addEventListener('pointerdown', e => { if (e.target === p) select(null); });
    holder.replaceChildren(p); chrome();
  }
  function redrawItem() {
    const old = holder.querySelector('.item.sel'), it = item(); if (!old || !it) return;
    old.querySelector('.voice')?.stop();
    const e = renderItem(it, doc.media); wire(e, it); old.replaceWith(e);
  }
  const name = it => it.type === 'text' ? 'Words: ' + it.text.slice(0, 30) : it.type === 'sticker' ? STICKERS[it.name]?.[1] : { photo: 'Photo', voice: 'Voice message', bouquet: 'Bouquet', doodle: 'Drawing', days: 'Day counter', secret: 'Surprise' }[it.type];
  function select(i) {
    if (sel === i) return; sel = i; adjusting = null; holder.querySelector('.adjusting')?.classList.remove('adjusting');
    holder.querySelectorAll('.item').forEach(e => { const on = e.dataset.id === i; e.classList.toggle('sel', on); if (on && !e.querySelector('.grip')) grips(e, item()); if (!on) e.querySelectorAll('.grip').forEach(g => g.remove()); });
    panel();
  }
  function wire(e, it) {
    e.dataset.id = it.id; e.tabIndex = 0; e.setAttribute('role', 'group'); e.setAttribute('aria-label', name(it));
    if (it.id === sel) { e.classList.add('sel'); grips(e, it); }
    if (it.id === adjusting) e.classList.add('adjusting');
    if (it.type === 'photo') { e.addEventListener('dblclick', () => { if (it.media) adjust(true); }); e.addEventListener('wheel', ev => { if (adjusting !== it.id) return; ev.preventDefault(); zoomTo(it, (it.zoom || 1) * Math.exp(-ev.deltaY / 400)); }, { passive: false }); }
    if (it.type === 'photo' && !it.media) {
      let at0; e.addEventListener('pointerdown', ev => { at0 = [ev.clientX, ev.clientY]; });
      e.addEventListener('click', ev => { if (!ev.target.closest('.grip') && at0 && Math.hypot(ev.clientX - at0[0], ev.clientY - at0[1]) < 5) choosePhoto(it); });
    }
    e.addEventListener('focus', () => { if (e.matches(':focus-visible')) select(it.id); });
    e.addEventListener('pointerdown', ev => {
      if (ev.button || ev.target.closest('.grip')) return;
      select(it.id); if (ev.target.closest('.vplay')) return;
      ev.preventDefault(); e.focus({ preventScroll: true });
      if (adjusting === it.id) return pan(ev, e, it);
      const box = areaOf(e).getBoundingClientRect(), x = it.x, y = it.y;
      track(ev, m => { it.x = clamp(x + (m.clientX - ev.clientX) / box.width * 100, 0, 100); it.y = clamp(y + (m.clientY - ev.clientY) / box.height * 100, 0, 100); placeItem(e, it); });
    });
    e.addEventListener('keydown', ev => {
      if (ev.target !== e) return;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (d && adjusting === it.id) { ev.preventDefault(); it.px = clamp((it.px ?? 50) + d[0] * 4, 0, 100); it.py = clamp((it.py ?? 50) + d[1] * 4, 0, 100); placePhoto(e.querySelector('img'), it); return commit('pan' + it.id); }
      if (d) { ev.preventDefault(); const q = ev.shiftKey ? 5 : 1; it.x = clamp(it.x + d[0] * q, 0, 100); it.y = clamp(it.y + d[1] * q, 0, 100); placeItem(e, it); commit('nudge' + it.id); }
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); remove(); }
      if (ev.key === 'Escape') adjusting ? adjust(false) : select(null);
    });
  }
  // Picture inside its frame
  function adjust(on) { adjusting = on ? sel : null; redrawItem(); panel(); }
  function pan(ev, e, it, moved) {
    const img = e.querySelector('img'), box = img.parentElement, x = it.px ?? 50, y = it.py ?? 50, a = -(it.r || 0) * Math.PI / 180;
    const bw = box.clientWidth, bh = box.clientHeight, k = Math.max(bw / img.naturalWidth, bh / img.naturalHeight) * (it.zoom || 1), ox = img.naturalWidth * k - bw, oy = img.naturalHeight * k - bh;
    track(ev, m => {
      const dx = m.clientX - ev.clientX, dy = m.clientY - ev.clientY;
      if (ox > 1) it.px = clamp(x - (dx * Math.cos(a) - dy * Math.sin(a)) / ox * 100, 0, 100);
      if (oy > 1) it.py = clamp(y - (dx * Math.sin(a) + dy * Math.cos(a)) / oy * 100, 0, 100);
      placePhoto(img, it); moved?.();
    });
  }
  function zoomTo(it, z) {
    it.zoom = clamp(z, 1, 4); const img = holder.querySelector('.item.sel img'), s = drawer.querySelector('.zoom');
    if (img) placePhoto(img, it); if (s) s.value = it.zoom; commit('zoom' + it.id);
  }
  // Rotating or flipping makes a new picture, so Undo still works.
  async function remake(it, turn, after) {
    const img = new Image(); img.src = doc.media[it.media]; await img.decode();
    const w = img.naturalWidth, t = img.naturalHeight, c = h('canvas', { width: turn ? t : w, height: turn ? w : t }), g = c.getContext('2d');
    if (turn) { g.translate(t, 0); g.rotate(Math.PI / 2); } else { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(img, 0, 0); if (!alive || !(after || page().items.includes(it))) return;
    const m = uid(), x = it.px ?? 50, y = it.py ?? 50; doc.media[m] = c.toDataURL('image/jpeg', .9);
    it.media = m; [it.px, it.py] = turn ? [100 - y, x] : [100 - x, y]; after ? after() : redrawItem(); commit();
  }
  function choosePhoto(it) { h('input', { type: 'file', accept: 'image/*', onchange: e => files(e.target.files, it.id) }).click(); }

  // Drawing: every line joins one doodle until you leave the tab or start another.
  function inkLayer() {
    holder.querySelectorAll('.inklayer').forEach(e => e.remove());
    if ((scrolling() ? site.tab() : tab) !== 'draw' || sel) return;
    if (!scrolling()) return inkOn(holder.querySelector('.page'), () => page().items, 100, 125);
    // One drawing unit is a hundredth of a card page's width, whatever the screen size.
    for (const s of doc.site.sections) {
      const e = site.el(s.id), u = clamp(e.offsetWidth / 1000, .5, 1.15) * 5;
      if (s.page) inkOn(e.querySelector('.page'), () => s.page.items, 100, 125); else inkOn(e, () => s.stickers, e.offsetWidth / u, e.offsetHeight / u);
    }
  }
  function inkOn(pg, items, W, H) {
    const top = svgBox([0, 0, W, H], 'inklayer');
    top.addEventListener('pointerdown', ev => {
      if (ev.button) return; ev.preventDefault();
      const b = pg.getBoundingClientRect(), at = m => [+(clamp((m.clientX - b.left) / b.width, 0, 1) * W).toFixed(1), +(clamp((m.clientY - b.top) / b.height, 0, 1) * H).toFixed(1)];
      const line = { ...brush, pts: [at(ev)] }; let live = strokeEl(line); top.append(live);
      const move = m => { if (m.pointerId !== ev.pointerId) return; const p = at(m), q = line.pts.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < .6) return; line.pts.push(p); const n = strokeEl(line); live.replaceWith(n); live = n; };
      track(ev, move, () => {
        let d = items().find(i => i.id === inkId);
        if (!d) { d = { id: uid(), type: 'doodle', strokes: [], r: 0, move: 'none' }; inkId = d.id; items().push(d); }
        d.strokes.push(line);
        let x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (const k of d.strokes) { const o = k.s * (k.b === 'marker' ? 1.6 : .6); for (const [x, y] of k.pts) { x0 = Math.min(x0, x - o); y0 = Math.min(y0, y - o); x1 = Math.max(x1, x + o); y1 = Math.max(y1, y + o); } }
        if (x1 - x0 < 6) { x0 -= 3; x1 += 3; }
        Object.assign(d, { vb: [x0, y0, x1 - x0, y1 - y0], x: (x0 + x1) / 2 / W * 100, y: (y0 + y1) / 2 / H * 100, w: x1 - x0 }); draw(); inkLayer();
      });
    });
    pg.append(top);
  }
  function track(ev, move, finish) {
    const end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (alive) { finish?.(); commit(); } };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  function grips(e, it) {
    const mid = () => { const b = areaOf(e).getBoundingClientRect(); return [b.left + it.x / 100 * b.width, b.top + it.y / 100 * b.height]; };
    const size = h('span', { class: 'grip size', title: 'Drag to resize' }), turn = h('span', { class: 'grip rot', title: 'Drag to rotate' });
    size.addEventListener('pointerdown', ev => {
      ev.preventDefault(); ev.stopPropagation(); const [cx, cy] = mid(), d0 = Math.hypot(ev.clientX - cx, ev.clientY - cy) || 1, w = it.w, s = it.size;
      track(ev, m => { const q = clamp(Math.hypot(m.clientX - cx, m.clientY - cy) / d0, 6 / w, 120 / w); it.w = w * q; if (s) it.size = s * q; placeItem(e, it); });
    });
    turn.addEventListener('pointerdown', ev => {
      ev.preventDefault(); ev.stopPropagation(); const [cx, cy] = mid();
      track(ev, m => { let a = Math.atan2(m.clientY - cy, m.clientX - cx) * 180 / Math.PI + 90; if (Math.abs(((a + 540) % 360) - 180) < 4) a = 0; it.r = Math.round(a); placeItem(e, it); });
    });
    e.append(size, turn);
  }
  function add(it) {
    if (scrolling() && it.y == null) sel = null; // place it where you are looking, not beside the last thing added
    const pg = page(), n = pg.items.length % 5;
    if (pg.items.length >= 200) return toast('This part is full. Add another page or section.');
    if (pg.y != null) it = { y: clamp(pg.y + (n - 2) * pg.step, 1, 99), ...it };
    it = { id: uid(), x: 42 + n * 4, y: 42 + n * 4, w: 28, r: 0, move: 'none', ...it };
    pg.items.push(it); sel = it.id; draw(); panel(); commit();
  }
  function remove() { page().items = page().items.filter(i => i.id !== sel); sel = null; draw(); panel(); commit(); }

  /* Drawer */
  const swatches = (label, list, cur, pick) => h('div', { class: 'field' }, h('span', { class: 'lab' }, label), h('div', { class: 'sw', role: 'group', 'aria-label': label },
    ...list.map(c => h('button', { class: 'dot' + (c === cur ? ' on' : ''), style: { '--c': c }, 'aria-label': `Colour ${c}`, 'aria-pressed': String(c === cur), onclick: () => pick(c) })),
    h('input', { type: 'color', value: cur || '#ff8fab', 'aria-label': 'Any other colour', onchange: e => pick(e.target.value) })));
  const chips = (label, opts, cur, pick) => h('div', { class: 'field' }, h('span', { class: 'lab' }, label), h('div', { class: 'chips', role: 'group', 'aria-label': label },
    ...Object.entries(opts).map(([k, v]) => h('button', { class: 'chip' + (k === cur ? ' on' : ''), 'aria-pressed': String(k === cur), style: Array.isArray(v) ? { 'font-family': v[1] } : {}, onclick: () => pick(k) }, Array.isArray(v) ? v[0] : v))));
  function panel() {
    if (scrolling()) return site.panel();
    tabs.replaceChildren(...Object.entries(TABS).map(([k, [t, art]]) => h('button', { class: 'tab' + (k === tab && !sel ? ' on' : ''), 'aria-pressed': String(k === tab && !sel), onclick: () => { tab = k; inkId = null; if (sel) select(null); else panel(); drawer.scrollTop = 0; } }, h('span', { html: stickerSvg(art) }), t)));
    drawer.replaceChildren(...(item() ? inspect(item()) : { stickers, bouquet, words, photos, draw: drawing, surprises, voice, music, pages: pagesTab, paper, magic }[tab]()).filter(Boolean));
    inkLayer();
  }
  function set(it, k, v, tag) { it[k] = v; redrawItem(); commit(tag); if (!tag) panel(); }
  const slider = (label, it, k, min, max, step, val) => h('label', { class: 'field' }, h('span', { class: 'lab' }, label), h('input', { type: 'range', min, max, step, value: String(val), oninput: e => set(it, k, +e.target.value, k + it.id) }));
  const field = (label, it, k, more = {}) => h('label', { class: 'field' }, h('span', { class: 'lab' }, label), h('input', { value: it[k] || '', maxlength: '40', oninput: e => set(it, k, e.target.value, k + it.id), ...more }));
  function inspect(it) {
    if (it.id === adjusting) return [h('div', { class: 'dhead' }, h('h2', {}, 'Adjust picture'), h('button', { class: 'btn main', onclick: () => adjust(false) }, 'Done')),
      h('p', {}, 'Drag the picture to move it inside the frame. Scroll or use the slider to zoom.'),
      h('label', { class: 'field' }, h('span', { class: 'lab' }, 'Zoom'), h('input', { class: 'zoom', type: 'range', min: '1', max: '4', step: '.01', value: String(it.zoom || 1), oninput: e => zoomTo(it, +e.target.value) })),
      h('div', { class: 'chips' }, h('button', { class: 'chip', onclick: () => remake(it, true) }, 'Rotate picture'), h('button', { class: 'chip', onclick: () => remake(it, false) }, 'Flip picture'),
        h('button', { class: 'chip', onclick: () => { it.zoom = 1; it.px = it.py = 50; redrawItem(); panel(); commit(); } }, 'Reset'))];
    const out = [h('div', { class: 'dhead' }, h('h2', {}, it.type === 'text' ? 'Words' : name(it)), h('button', { class: 'btn', onclick: () => select(null) }, 'Done'))];
    if (it.type === 'text') out.push(h('label', { class: 'field' }, h('span', { class: 'lab' }, 'Your words'), h('textarea', { rows: '5', value: it.text, maxlength: '3000', oninput: e => set(it, 'text', e.target.value, 'type' + it.id) }, it.text)),
      chips('Lettering', FONTS, it.font, v => set(it, 'font', v)), swatches('Ink', INKS, it.color, v => set(it, 'color', v)), chips('Align', { left: 'Left', center: 'Centre', right: 'Right' }, it.align, v => set(it, 'align', v)),
      chips('Effect', EFFECTS, it.fx || 'none', v => set(it, 'fx', v)), slider('Letter size', it, 'size', '3', '24', '.2', it.size), slider('Letter spacing', it, 'gap', '-5', '40', '1', it.gap || 0), slider('Line width', it, 'w', '15', '100', '1', it.w));
    if (it.type === 'sticker') out.push(swatches('Colour', TINTS, it.color || STICKERS[it.name][2], v => set(it, 'color', v)));
    if (it.type === 'bouquet') out.push(swatches('Wrapping paper', WRAPS, it.wrap, v => set(it, 'wrap', v)));
    if (it.type === 'photo') out.push(h('div', { class: 'chips' }, it.media && h('button', { class: 'btn main', onclick: () => adjust(true) }, 'Adjust picture'), h('button', { class: 'btn' + (it.media ? '' : ' main'), onclick: () => choosePhoto(it) }, it.media ? 'Replace' : 'Choose photo')));
    if (it.type === 'days') out.push(field('Date', it, 'date', { type: 'date' }), field('Days since or until', it, 'label', { placeholder: 'we met' }));
    if (it.type === 'secret') out.push(h('label', { class: 'field' }, h('span', { class: 'lab' }, 'Hidden message'), h('textarea', { rows: '3', maxlength: '300', oninput: e => set(it, 'text', e.target.value, 'sec' + it.id) }, it.text)), field('Hint', it, 'hint'),
      h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Hidden behind'), h('div', { class: 'sheet' }, ...COVERS.map(k => h('button', { class: 'peel', 'aria-label': STICKERS[k][1], html: stickerSvg(k), onclick: () => set(it, 'cover', k) })))));
    if (it.type === 'photo') out.push(chips('Frame', FRAMES, it.frame, v => set(it, 'frame', v)), ['rounded', 'stamp', 'tape'].includes(it.frame) && chips('Shape', SHAPES, it.shape || 'original', v => set(it, 'shape', v)), chips('Filter', FILTERS, it.filter || 'none', v => set(it, 'filter', v)), !['heart', 'flower', 'star'].includes(it.frame) && swatches('Frame colour', FRAMECOLORS, it.fc || '#ffffff', v => set(it, 'fc', v)), it.frame === 'polaroid' && h('label', { class: 'field' }, h('span', { class: 'lab' }, 'Caption'), h('input', { value: it.caption || '', maxlength: '40', oninput: e => set(it, 'caption', e.target.value, 'cap' + it.id) })));
    if (it.type === 'voice') out.push(h('label', { class: 'field' }, h('span', { class: 'lab' }, 'Label'), h('input', { value: it.label || '', maxlength: '40', oninput: e => set(it, 'label', e.target.value, 'lab' + it.id) })));
    const order = d => { const a = page().items, i = a.indexOf(it); a.splice(i, 1); d > 0 ? a.push(it) : a.unshift(it); draw(); commit(); };
    out.push(chips('Animation', MOVES, it.move || 'none', v => set(it, 'move', v)),
      h('div', { class: 'field' }, h('span', { class: 'lab' }, 'Arrange'), h('div', { class: 'chips' },
        h('button', { class: 'chip', onclick: () => order(1) }, 'Bring to front'), h('button', { class: 'chip', onclick: () => order(-1) }, 'Send to back'),
        h('button', { class: 'chip', onclick: () => { const { id, ...c } = structuredClone(it); add({ ...c, x: clamp(it.x + 6, 0, 100), y: clamp(it.y + 6, 0, 100) }); } }, 'Duplicate'), h('button', { class: 'chip', onclick: remove }, 'Delete'))));
    return out;
  }
  const head = (t, p) => h('div', {}, h('h2', {}, t), p && h('p', {}, p));
  const stickers = () => [head('Stickers', 'Tap one to stick it on the page.'), ...GROUPS.map(g => h('div', { class: 'field' }, h('h3', {}, g), h('div', { class: 'sheet' },
    ...Object.entries(STICKERS).filter(([, s]) => s[0] === g).map(([k, s]) => h('button', { class: 'peel', title: s[1], 'aria-label': s[1], html: stickerSvg(k), onclick: () => add({ type: 'sticker', name: k, w: k === 'tape' ? 34 : 26, r: Math.round(Math.random() * 16 - 8) }) })))))];
  const bouquet = () => [head('Make a bouquet', `Choose up to ${MAX_FLOWERS} flowers. Repeats are fine.`),
    h('div', { class: 'bq' }, h('div', { html: bouquetSvg(picked, wrap) })),
    h('div', { class: 'picked' }, ...picked.map((k, i) => h('button', { 'aria-label': `Take out ${HEADS[k].label}`, title: 'Take out', html: headSvg(k), onclick: () => { picked.splice(i, 1); panel(); } }))),
    h('div', { class: 'sheet' }, ...Object.keys(HEADS).map(k => h('button', { class: 'peel', disabled: picked.length >= MAX_FLOWERS, 'aria-label': `Add ${HEADS[k].label}`, title: HEADS[k].label, html: headSvg(k), onclick: () => { picked.push(k); panel(); } }))),
    swatches('Wrapping paper', WRAPS, wrap, c => { wrap = c; panel(); }),
    h('button', { class: 'btn main big', disabled: !picked.length, onclick: () => add({ type: 'bouquet', flowers: [...picked], wrap, w: 48, move: 'sway' }) }, 'Add bouquet to page')];
  const words = () => [head('Words', 'Pick a style, then write.'), ...[['Big title', { text: 'You make every day sweeter', font: 'bubble', size: 10, color: '#ef4f7f', w: 80 }], ['Letter', { text: 'I still think about the day we met.', font: 'hand', size: 6.6, color: '#5b1f3d', w: 76, align: 'left' }], ['Neat note', { text: 'Ten things I love about you', font: 'pen', size: 5.6, color: '#5b1f3d', w: 70 }], ['Love note', { text: 'Forever yours', font: 'script', size: 12, color: '#ef4f7f', w: 70 }], ['Caption', { text: 'Our favourite place', font: 'round', size: 4.6, color: '#5b1f3d', w: 50 }]]
    .map(([l, o]) => h('button', { class: 'style', style: { 'font-family': FONTS[o.font][1] }, onclick: () => { add({ type: 'text', align: 'center', x: 50, ...o }); const t = drawer.querySelector('textarea'); t?.focus(); t?.select(); } }, l))];
  const photos = () => {
    const f = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr', id: 'ph', onchange: e => files(e.target.files) });
    return [head('Photos', 'They stay in this browser until you create the journal.'), f, h('label', { class: 'drop', for: 'ph' }, h('span', { class: 'btn main' }, 'Choose photos'), h('span', {}, 'or drop them on the page'))];
  };
  async function shrink(f) {
    try {
      const b = await createImageBitmap(f), q = Math.min(1, 1200 / Math.max(b.width, b.height)), c = h('canvas', { width: Math.round(b.width * q), height: Math.round(b.height * q) }), g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
      if (!alive) return null;
      const m = uid(); doc.media[m] = c.toDataURL('image/jpeg', .84); return m;
    } catch { toast(`${f.name} can't be opened here. Save it as a JPG or PNG and try again.`); return null; }
  }
  const isPhoto = f => f.type.startsWith('image/') || /\.hei[cf]$/i.test(f.name);
  async function files(list, into) {
    for (const f of [...list].filter(isPhoto)) {
      const it = into && page().items.find(i => i.id === into), m = await shrink(f); if (!m) continue;
      if (it) { Object.assign(it, { media: m, zoom: 1, px: 50, py: 50 }); sel = it.id; draw(); panel(); commit(); }
      else add({ type: 'photo', media: m, frame: 'polaroid', caption: '', w: 46, r: Math.round(Math.random() * 8 - 4) });
    }
  }
  const asData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  let voiceTo = null; // set while a website section is asking for a recording
  const addVoice = async (blob, secs, send = voiceTo) => { const src = await asData(blob); if (!alive) return; if (!/^data:(audio\/|video\/(webm|mp4))/.test(src)) return toast("That file isn't a recording. Try an MP3 or M4A."); const m = uid(); doc.media[m] = src; if (send) return send({ media: m, secs }); add({ type: 'voice', media: m, secs, label: 'A message for you', w: 62, x: 50 }); };
  const voice = (send = null) => {
    if (!rec) voiceTo = send;
    const f = h('input', { type: 'file', accept: 'audio/*', class: 'sr', id: 'au', onchange: e => {
      const a = e.target.files[0]; if (!a) return;
      if (a.size > 8e6) return toast('That recording is over 8 MB. Choose a shorter one.');
      const u = URL.createObjectURL(a), t = new Audio(u); t.onloadedmetadata = () => { URL.revokeObjectURL(u); addVoice(a, Number.isFinite(t.duration) ? t.duration : 0); }; t.onerror = () => toast("That file can't be played here. Try an MP3 or M4A.");
    } });
    return [head('Voice message', 'Say it in your own voice, up to 3 minutes.'),
      h('div', { class: 'mic' + (rec ? ' live' : '') }, h('button', { class: 'micbtn', 'aria-label': rec ? 'Stop recording' : 'Start recording', onclick: () => rec ? rec.stop() : record() }), h('span', { class: 'clock', role: rec ? null : 'status' }, rec ? '0:00' : 'Tap to record')),
      f, h('label', { class: 'drop slim', for: 'au' }, h('span', { class: 'btn' }, 'Use a recording you have'))];
  };
  async function record() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Recording needs a secure page. Use a recording you have instead.');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { return toast(e.name === 'NotFoundError' ? 'No microphone found. Plug one in, or use a recording you have.' : 'The microphone is blocked. Allow it in your browser settings, then try again.'); }
    if (!alive) return stream.getTracks().forEach(t => t.stop());
    const parts = [], t0 = Date.now(), send = voiceTo; rec = new MediaRecorder(stream, { audioBitsPerSecond: 64000 });
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    const tick = setInterval(() => { const s = (Date.now() - t0) / 1000, c = drawer.querySelector('.mic.live .clock'); if (c) c.textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')} Tap to stop`; if (s >= 180) rec?.stop(); }, 250);
    rec.onstop = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); const type = rec.mimeType || 'audio/webm'; rec = null; if (alive) addVoice(new Blob(parts, { type }), (Date.now() - t0) / 1000, send); };
    rec.start(); if (!scrolling()) { sel = null; tab = 'voice'; draw(); } panel();
  }
  const drawing = () => [head('Draw', 'Draw straight onto the page with your mouse or finger.'),
    chips('Brush', BRUSHES, brush.b, v => { brush.b = v; panel(); }), swatches('Colour', INKS, brush.c, v => { brush.c = v; panel(); }),
    h('label', { class: 'field' }, h('span', { class: 'lab' }, 'Thickness'), h('input', { type: 'range', min: '.4', max: '4', step: '.1', value: String(brush.s), oninput: e => { brush.s = +e.target.value; } })),
    h('p', {}, 'Lines you draw together move as one. Open another tab when you want to move them.'), h('button', { class: 'btn', onclick: () => { inkId = null; toast('Your next line starts a new drawing.'); } }, 'Start a separate drawing')];
  const surprises = () => [head('Surprises', `Things ${doc.to} can tap and discover.`),
    h('div', { class: 'field' }, h('h3', {}, 'Hidden message'), h('div', { class: 'sheet' }, ...COVERS.map(k => h('button', { class: 'peel', 'aria-label': `Hide a message behind: ${STICKERS[k][1]}`, title: STICKERS[k][1], html: stickerSvg(k), onclick: () => add({ type: 'secret', cover: k, text: 'You are my favourite person', hint: 'Tap to open', w: 38 }) })))),
    h('div', { class: 'field' }, h('h3', {}, 'Day counter'), h('p', {}, 'Counts the days since you met, or until your next trip. It updates every day.'), h('button', { class: 'btn main', onclick: () => add({ type: 'days', date: '', label: 'we met', w: 50, x: 50 }) }, 'Add day counter'))];
  const music = () => {
    const song = doc.music, f = h('input', { type: 'file', accept: 'audio/*', class: 'sr', id: 'mu', onchange: async e => {
      const a = e.target.files[0]; if (!a) return;
      if (a.size > 8e6) return toast('That song is over 8 MB. Choose a shorter or smaller file.');
      const src = await asData(a); if (!alive) return;
      if (!src.startsWith('data:audio/')) return toast("That file isn't a song. Try an MP3 or M4A.");
      const m = uid(); doc.media[m] = src; doc.music = { media: m, name: a.name.slice(0, 80) }; panel(); commit();
    } });
    return [head('Music', `Plays softly while ${doc.to} reads. It pauses during voice messages.`), song && h('p', { class: 'note' }, song.name), f,
      h('label', { class: 'drop', for: 'mu' }, h('span', { class: 'btn main' }, song ? 'Change song' : 'Choose a song'), h('span', {}, 'MP3 or M4A, up to 8 MB')),
      song && h('button', { class: 'btn', onclick: () => { doc.music = null; panel(); commit(); } }, 'Remove song')];
  };
  const pagesTab = () => {
    const shift = d => { const a = doc.pages, [p] = a.splice(pi, 1); a.splice(pi + d, 0, p); turnTo(pi + d); commit(); };
    return [head('Pages', 'Pick a layout to add it after this page.'),
      h('div', { class: 'tpls' }, ...Object.values(TEMPLATES).map(([t, make]) => h('button', { class: 'tpl', disabled: doc.pages.length >= 30, onclick: () => { doc.pages.splice(pi + 1, 0, make()); turnTo(pi + 1); commit(); } }, h('span', { class: 'mini', 'aria-hidden': 'true', inert: true }, renderPage(make(), {})), t))),
      h('div', { class: 'field' }, h('h3', {}, `Page ${pi + 1}`), h('div', { class: 'chips' },
        h('button', { class: 'chip', disabled: pi === 0, onclick: () => shift(-1) }, 'Move earlier'), h('button', { class: 'chip', disabled: pi === doc.pages.length - 1, onclick: () => shift(1) }, 'Move later'),
        h('button', { class: 'chip', disabled: doc.pages.length >= 30, onclick: () => { const c = structuredClone(page()); c.items.forEach(i => { i.id = uid(); }); doc.pages.splice(pi + 1, 0, c); turnTo(pi + 1); commit(); } }, 'Duplicate page')))];
  };
  const paper = () => [head('Paper', 'Changes this page only.'),
    chips('Pattern', PATTERNS, page().pattern, v => { page().pattern = v; draw(); panel(); commit(); }), swatches('Colour', PAPERS, page().paper, v => { page().paper = v; draw(); panel(); commit(); })];
  const magic = () => [head('Animation', 'To animate one thing, tap it on the page.'),
    chips('In the air', AMBIENTS, doc.ambient, v => { doc.ambient = v; stopFx(); stopFx = ambient(fx, v, { seconds: 5 }); panel(); commit(); }),
    h('div', { class: 'field' }, h('span', { class: 'lab' }, `How ${doc.to} opens it`), h('div', { class: 'opens' }, ...Object.entries(OPENINGS).map(([k, v]) => h('button', { class: 'open-opt' + (k === doc.opening ? ' on' : ''), 'aria-pressed': String(k === doc.opening), onclick: () => { doc.opening = k; panel(); commit(); } },
      h('span', { html: k === 'bouquet' ? bouquetSvg(['peony', 'rose', 'daisy'], '#cfe9fa') : stickerSvg(k === 'cake' ? 'cake' : 'letter') }), v))))];

  let endPreview = () => {};
  function preview() {
    holder.querySelectorAll('.voice').forEach(v => v.stop());
    const over = h('div', { class: 'over', role: 'dialog', 'aria-label': 'Preview' }); shell.inert = true; app.append(over);
    endPreview = openReader(over, doc, { trial: true, closeLabel: 'Back to editing', close: () => { over.remove(); shell.inert = false; } });
    over.querySelector('.gift,.sitewrap')?.focus();
  }
  // Send only the format that was chosen, and only the photos and sounds it uses.
  function outgoing() {
    const o = { to: doc.to, from: doc.from, format: doc.format, opening: doc.opening, ambient: doc.ambient, music: doc.music, pages: scrolling() ? [] : doc.pages, site: scrolling() ? doc.site : null }, s = JSON.stringify(o);
    return { ...o, media: Object.fromEntries(Object.entries(doc.media).filter(([k]) => s.includes(`"${k}"`))) };
  }
  function createDialog() {
    if (rec) return toast('Stop the recording first.');
    const hidden = scrolling() ? doc.site.sections.filter(s => isEmpty(s, doc.media) && !s.stickers.length) : [];
    if (scrolling() && hidden.length === doc.site.sections.length) return toast('Every section is still empty. Add something for them to see first.');
    const pub = draft.published, dlg = h('dialog', { class: 'dlg', 'aria-labelledby': 'dt', onclose: () => dlg.remove() });
    const err = h('p', { class: 'err', role: 'alert' });
    const user = h('input', { id: 'nu', required: true, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', minlength: '3', maxlength: '30' });
    const pass = h('input', { id: 'np', type: 'text', required: !pub, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', minlength: STATIC ? '10' : '6', value: STATIC && !pub ? newPassword() : null });
    const btn = h('button', { class: 'btn main big' }, pub ? 'Update' : 'Create');
    dlg.append(h('form', { onsubmit: async e => {
      e.preventDefault(); err.textContent = ''; btn.disabled = true; const password = pass.value;
      try {
        await persist();
        const r = pub ? await api('PUT', '/api/journals/' + pub.id, { editKey: pub.editKey, doc: outgoing(), password, ...(STATIC && { username: pub.username }) }) : await api('POST', '/api/journals', { username: user.value, password, doc: outgoing() });
        draft.published = { ...pub, id: r.id, username: r.username, ...(r.editKey && { editKey: r.editKey }) };
        await persist(); chrome(); done(dlg, password, !!pub, r.file);
      } catch (x) { err.textContent = x.message; btn.disabled = false; }
    } }, h('h2', { id: 'dt' }, pub ? `Update ${doc.to}'s journal` : `Create a login for ${doc.to}`),
      h('p', {}, pub ? 'Their link and username stay the same.' : 'They will use this to open the journal. Only someone with it can see inside.'),
      !pub && h('label', { for: 'nu' }, 'Username'), !pub && user, h('label', { for: 'np' }, pub ? 'New password (leave empty to keep the old one)' : `Password (at least ${STATIC ? 10 : 6} characters)`), pass,
      hidden.length > 0 && h('p', { class: 'note' }, `${doc.to} won't see these until you fill them in: ${[...new Set(hidden.map(s => TYPES[s.type][0]))].join(', ')}.`), err,
      h('div', { class: 'dacts' }, h('button', { class: 'btn quiet', type: 'button', onclick: () => dlg.close() }, 'Keep editing'), btn)));
    document.body.append(dlg); dlg.showModal();
  }
  function done(dlg, password, updated, file) {
    const p = draft.published, link = STATIC ? `${location.href.split('#')[0]}#/j/${p.id}` : `${location.origin}/j/${p.id}`, local = /^(localhost|127\.|\[::1)/.test(location.host);
    const msg = `Happy birthday, ${doc.to}! I made you something: ${link}\nUsername: ${p.username}` + (password ? `\nPassword: ${password}` : '');
    dlg.replaceChildren(h('div', { class: 'made' }, h('div', { class: 'gateart', html: stickerSvg('gift') }), h('h2', { id: 'dt' }, file ? `Put ${doc.to}'s surprise online` : `${doc.to}'s surprise is ${updated ? 'updated' : 'ready'}`),
      file && publishSteps(p.id, file),
      h('dl', {}, h('dt', {}, 'Link'), h('dd', {}, link), h('dt', {}, 'Username'), h('dd', {}, p.username), password && h('dt', {}, 'Password'), password && h('dd', {}, password)),
      password && h('p', {}, "Save the password now. It won't be shown again."), !STATIC && local && h('p', { class: 'note' }, 'This link only works on this computer until the site is put online.'),
      h('div', { class: 'dacts' }, h('button', { class: 'btn', onclick: async e => { try { await navigator.clipboard.writeText(msg); e.target.textContent = 'Copied'; } catch { toast("Couldn't copy. Select the details above instead."); } } }, 'Copy message'),
        h('a', { class: 'btn main', href: link, target: '_blank', rel: 'noopener' }, `Open as ${doc.to}`)), h('button', { class: 'link', onclick: () => dlg.close() }, 'Back to editing')));
  }
  // GitHub Pages can't save files itself, so the owner adds the locked file to the repository.
  function publishSteps(id, file) {
    const say = h('p', { role: 'status' }), check = h('button', { class: 'btn', onclick: async () => {
      check.disabled = true; say.textContent = 'Checking…'; const ok = await isLive(id, file.size); check.disabled = false;
      say.textContent = ok ? `It's online. You can send ${doc.to} the link now.` : 'Not online yet. GitHub can take a few minutes after you commit.';
    } }, 'Check if it is online');
    return h('div', { class: 'steps' }, h('ol', {},
      h('li', {}, h('p', {}, 'Download the locked file. Keep its name the same.'), h('button', { class: 'btn main', onclick: () => save(file, id + '.petal') }, 'Download file')),
      h('li', {}, h('p', {}, 'Drop it on this GitHub page, then press Commit changes. You need to be signed in as the owner of this site.'), h('a', { class: 'btn', href: uploadUrl, target: '_blank', rel: 'noopener' }, 'Open GitHub upload')),
      h('li', {}, h('p', {}, 'Wait a few minutes, then check it.'), check, say)));
  }
  const desk = shell.querySelector('.desk');
  desk.addEventListener('dragover', e => e.preventDefault());
  desk.addEventListener('drop', e => { e.preventDefault(); const fs = [...e.dataTransfer.files].filter(isPhoto); if (!scrolling() || !site.gallery(fs)) files(fs); });
  const keys = e => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || shell.inert || document.querySelector('dialog[open]') || e.target.matches('input,textarea')) return;
    e.preventDefault(); e.shiftKey ? travel(redo, undo) : travel(undo, redo);
  };
  addEventListener('keydown', keys);
  leave = () => { alive = false; endPreview(); if (timer) persist(); stopFx(); site.stop(); rec?.stop(); removeEventListener('keydown', keys); document.querySelector('dialog')?.remove(); holder.querySelectorAll('.voice').forEach(v => v.stop()); };
  const site = siteEditor({ doc, holder, drawer, tabs, strip, commit, toast, swatches, chips, head, shrink, asData, pan, remake, item, inspect, select, ink: inkLayer, templates: TEMPLATES,
    leaveItem: () => { sel = adjusting = inkId = null; holder.querySelectorAll('.item.sel').forEach(e => { e.classList.remove('sel', 'adjusting'); e.querySelectorAll('.grip').forEach(g => g.remove()); }); },
    fresh: p => { const c = structuredClone(p); c.items.forEach(i => { i.id = uid(); }); return c; },
    wireAll: root => { const all = new Map(homes().flatMap(q => q.o[q.k]).map(i => [i.id, i])); root.querySelectorAll('.item').forEach(e => { const i = all.get(e.dataset.id); if (i) wire(e, i); }); },
    tools: { stickers, bouquet, words, photos, draw: drawing, surprises, voice: () => voice() }, alive: () => alive, mic: cb => voice(cb).slice(1), music, air: v => { stopFx(); stopFx = ambient(fx, v, { seconds: 5 }); } });
  draw(); panel();
}

function route() {
  leave(); leave = () => {};
  const [, a, b] = here().split('/');
  if (a === 'edit' && b) editor(b); else if (a === 'j' && b) read(b); else if (a === 'login') login(); else home();
}
route();
