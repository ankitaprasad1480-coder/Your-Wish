import { STICKERS, HEADS, MAX_FLOWERS, stickerSvg, headSvg } from './stickers.js';
import { h, placePhoto, renderPage, FONTS, PATTERNS, PAPERS, AMBIENTS, OPENINGS } from './render.js';
import { THEMES, VINES, EDGES, ENTERS, COVERS, TYPES, TITLEFX, newSection, renderSection, mountSite } from './site.js';

const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const TABS = { sections: ['Sections', 'letter'], stickers: ['Stickers', 'star'], bouquet: ['Bouquet', 'tulip'], words: ['Words', 'heart'], photos: ['Photos', 'butterfly'], draw: ['Draw', 'rainbow'], surprises: ['Surprises', 'gift'], voice: ['Voice', 'cat'], pages: ['Card pages', 'bunny'], style: ['Style', 'bow'], magic: ['Animation', 'comet'], music: ['Music', 'chick'] };

// The section editor. `x` carries the parts it shares with the greeting card editor.
export function siteEditor(x) {
  const { doc, holder, drawer, tabs, strip, commit, toast, swatches, chips, head } = x;
  let tab = 'sections', sel = null, phone = false, unmount = () => {}, vis = null;
  const open = new Set(), frame = h('div', { class: 'siteframe', tabIndex: 0, 'aria-label': 'Your website' });
  const secs = () => doc.site.sections, sec = () => secs().find(s => s.id === sel);
  const el = id => frame.querySelector(`.sec[data-id="${id}"]`);

  function mark() {
    frame.querySelectorAll('.sec').forEach(e => e.classList.toggle('sel', e.dataset.id === sel));
  }
  function draw() {
    const top = frame.scrollTop; unmount();
    frame.classList.toggle('phone', phone); if (frame.parentElement !== holder) holder.replaceChildren(frame);
    if (!sec()) sel = null;
    unmount = mountSite(frame, doc.site, doc.media, { edit: true }); frame.scrollTop = top; x.wireAll(frame); mark();
  }
  function refresh(s) {
    const old = el(s.id); if (!old) return;
    old.querySelectorAll('.voice').forEach(v => v.stop());
    const e = renderSection(s, secs().indexOf(s), doc.site, doc.media, true); e.querySelectorAll('.bud').forEach(b => b.classList.add('open')); old.replaceWith(e); x.wireAll(e); mark();
  }
  const reveal = id => { const e = el(id); if (e) frame.scrollTo({ top: e.offsetTop - 30, behavior: 'smooth' }); };
  function choose(id) { const moved = id !== sel; sel = id; mark(); if (moved || tab !== 'sections') { tab = 'sections'; panel(); drawer.scrollTop = 0; } }
  const inView = () => { const y = frame.scrollTop + frame.clientHeight / 2; return secs().find(s => { const e = el(s.id); return e && e.offsetTop <= y && e.offsetTop + e.offsetHeight > y; }) || secs()[0]; };

  frame.addEventListener('click', ev => {
    if (ev.target.closest('.item,.inklayer')) return;
    if (x.item()) return x.select(null);
    const s = ev.target.closest('.sec'); if (s) choose(s.dataset.id);
  });
  // Where a new item goes: the section on screen, at the height you are looking at.
  function target() {
    const a = sec(), e = a && el(a.id), on = e && e.offsetTop < frame.scrollTop + frame.clientHeight - 80 && e.offsetTop + e.offsetHeight > frame.scrollTop + 80, s = on ? a : inView(), b = el(s.id);
    if (s.page) return { s, o: s.page, k: 'items' };
    const from = Math.max(frame.scrollTop, b?.offsetTop || 0), to = Math.min(frame.scrollTop + frame.clientHeight, (b?.offsetTop || 0) + (b?.offsetHeight || 1));
    return { s, o: s, k: 'stickers', y: b ? clamp(((from + to) / 2 - b.offsetTop) / b.offsetHeight * 100, 2, 98) : 50, step: b ? 2400 / b.offsetHeight : 2 }; // each new item sits 24px lower than the last
  }

  /* Fields */
  const lab = (t, ...k) => h('div', { class: 'field' }, h('span', { class: 'lab' }, t), ...k);
  function field(s, o, [k, label, kind, arg, extra]) {
    const put = (v, tag) => { o[k] = v; refresh(s); commit(tag && tag + k + (o.id || '')); if (!tag) panel(); };
    if ((typeof arg === 'function' && !arg(o)) || (extra && !extra(o))) return null;
    switch (kind) {
      case 'text': return h('label', { class: 'field' }, h('span', { class: 'lab' }, label), h('input', { value: o[k] || '', maxlength: '160', oninput: e => put(e.target.value, 't') }));
      case 'area': return h('label', { class: 'field' }, h('span', { class: 'lab' }, label), h('textarea', { rows: '4', maxlength: '5000', oninput: e => put(e.target.value, 't') }, o[k] || ''));
      case 'date': return h('label', { class: 'field' }, h('span', { class: 'lab' }, label), h('input', { type: 'date', value: o[k] || '', oninput: e => put(e.target.value, 't') }));
      case 'choice': return chips(label, arg, o[k], v => put(v));
      case 'color': return swatches(label, arg, o[k], v => put(v));
      case 'sticker': return lab(label, h('div', { class: 'sheet' }, ...COVERS.map(c => h('button', { class: 'peel', 'aria-label': STICKERS[c][1], 'aria-pressed': String(o[k] === c), html: stickerSvg(c), onclick: () => put(c) }))));
      case 'flowers': return h('div', { class: 'field' }, h('span', { class: 'lab' }, `${label} (up to ${MAX_FLOWERS}, tap one to take it out)`), h('div', { class: 'picked' }, ...o[k].map((f, i) => h('button', { 'aria-label': `Take out ${HEADS[f].label}`, html: headSvg(f), disabled: o[k].length < 2, onclick: () => put(o[k].filter((_, j) => j !== i)) }))),
        h('div', { class: 'sheet' }, ...Object.keys(HEADS).map(f => h('button', { class: 'peel', disabled: o[k].length >= MAX_FLOWERS, 'aria-label': `Add ${HEADS[f].label}`, html: headSvg(f), onclick: () => put([...o[k], f]) }))));
      case 'voice': return lab(label, o[k] && h('div', { class: 'chips' }, h('span', {}, 'Recording added.'), h('button', { class: 'chip', onclick: () => put(null) }, 'Remove')), ...x.mic(v => put(v)));
      case 'video': return lab(label, o[k] && h('div', { class: 'chips' }, h('span', {}, 'Video added.'), h('button', { class: 'chip', onclick: () => put(null) }, 'Remove')), pick(`v-${s.id}`, 'video/mp4,video/webm', false, o[k] ? 'Change video' : 'Choose a video', 'MP4 or WebM, up to 15 MB', async ([f]) => {
        if (f.size > 15e6) return toast('That video is over 15 MB. Trim it, or export it at a smaller size.');
        if (!/^video\/(mp4|webm)$/.test(f.type)) return toast('Save the video as an MP4 and try again.');
        const src = await x.asData(f), m = uid(); if (!x.alive()) return; doc.media[m] = src; put(m);
      }));
      case 'photo': return lab(label, o[k]?.media && cropper(s, o[k]), pick(`p-${s.id}-${k}-${o.id || ''}`, 'image/*', false, o[k]?.media ? 'Replace photo' : 'Choose photo', '', async ([f]) => { const m = await x.shrink(f); if (m) put({ id: uid(), media: m, caption: '', zoom: 1, px: 50, py: 50 }); }), o[k]?.media && h('button', { class: 'link', onclick: () => put(null) }, 'Remove photo'));
      case 'photos': return h('div', { class: 'field' }, pick('p-' + s.id, 'image/*', true, 'Add photos', 'or drop them on the page', fs => addPhotos(s, fs)),
        h('div', { style: { 'margin-top': '12px' } }, ...o[k].map((p, i) => row(o[k], p, i, s, p.caption || `Photo ${i + 1}`, () => [cropper(s, p), field(s, p, ['caption', 'Caption', 'text'])]))));
      case 'page': { const p = o[k], up = (a, v) => { p[a] = v; refresh(s); panel(); commit(); };
        return h('div', { class: 'field', style: { display: 'grid', gap: '16px' } }, h('p', {}, 'Tap anything on the page to change it. Add more with the tools on the left.'), layouts(q => { o[k] = q; draw(); panel(); commit(); toast('Layout changed. Undo brings the old one back.'); }), chips('Paper', PATTERNS, p.pattern, v => up('pattern', v)), swatches('Paper colour', PAPERS, p.paper, v => up('paper', v))); }
      case 'list': return h('div', { class: 'field' }, h('span', { class: 'lab' }, label), ...o[k].map((it, i) => row(o[k], it, i, s, it.title || it.q || it.text || 'Untitled', () => arg.fields.map(f => field(s, it, f)))),
        h('button', { class: 'btn', style: { 'margin-top': '10px' }, disabled: o[k].length >= 40, onclick: () => { const it = { id: uid(), ...arg.make() }; open.add(it.id); put([...o[k], it]); } }, arg.add));
    }
  }
  const pick = (id, accept, multiple, label, hint, done) => [h('input', { type: 'file', class: 'sr', id, accept, multiple, onchange: e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) done(f); } }), h('label', { class: 'drop slim', for: id }, h('span', { class: 'btn main' }, label), hint && h('span', {}, hint))];
  function row(arr, it, i, s, title, body) {
    const d = h('details', { class: 'lrow', open: open.has(it.id), ontoggle: () => { d.open ? open.add(it.id) : open.delete(it.id); } }, h('summary', {}, title));
    const move = n => { arr.splice(i, 1); arr.splice(i + n, 0, it); refresh(s); panel(); commit(); };
    d.append(h('div', {}, ...body().filter(Boolean), h('div', { class: 'chips' }, h('button', { class: 'chip', disabled: !i, onclick: () => move(-1) }, 'Move up'), h('button', { class: 'chip', disabled: i === arr.length - 1, onclick: () => move(1) }, 'Move down'), h('button', { class: 'chip', onclick: () => { arr.splice(i, 1); refresh(s); panel(); commit(); } }, 'Remove'))));
    return d;
  }
  // Move and zoom a photo inside its frame, using a small copy in the panel.
  function cropper(s, p) {
    const img = h('img', { src: doc.media[p.media], alt: '', draggable: 'false' }), box = h('div', { class: 'cropper' }, img);
    const show = () => { placePhoto(img, p); frame.querySelectorAll(`img[data-p="${p.id}"]`).forEach(i => placePhoto(i, p)); };
    show(); box.addEventListener('pointerdown', ev => { ev.preventDefault(); x.pan(ev, box, p, show); });
    const range = (k, l, a, b, st, def) => h('label', { class: 'field' }, h('span', { class: 'lab' }, l), h('input', { type: 'range', min: a, max: b, step: st, value: String(p[k] ?? def), oninput: e => { p[k] = +e.target.value; show(); commit(k + p.id); } }));
    return h('div', { style: { display: 'grid', gap: '8px' } }, box, h('p', {}, 'Drag to move the photo inside its frame.'), range('zoom', 'Zoom', '1', '4', '.01', 1), h('div', { class: 'chips' }, ...[[true, 'Rotate picture'], [false, 'Flip picture']].map(([t, n]) => h('button', { class: 'chip', onclick: () => x.remake(p, t, () => { refresh(s); panel(); }) }, n))));
  }
  async function addPhotos(s, files) {
    for (const f of files) { const m = await x.shrink(f); if (m) { s.photos.push({ id: uid(), media: m, caption: '', zoom: 1, px: 50, py: 50 }); commit('photos' + s.id); } }
    refresh(s); panel();
  }

  /* Panels */
  const shift = (s, n) => { const a = secs(), i = a.indexOf(s); if (i + n < 0 || i + n >= a.length) return; a.splice(i, 1); a.splice(i + n, 0, s); draw(); panel(); commit(); reveal(s.id); };
  const drop1 = s => { doc.site.sections = secs().filter(q => q !== s); sel = null; draw(); panel(); commit(); toast('Section deleted. Undo brings it back.'); };
  const label = s => TYPES[s.type][0];
  function add(type, more) {
    if (secs().length >= 60) return void toast('A website can have up to 60 sections.');
    const s = { ...newSection(type, doc.to, doc.from), ...more }, a = secs(), last = a.at(-1)?.type === 'ending' && type !== 'ending';
    a.splice(sel ? a.indexOf(sec()) + 1 : last ? a.length - 1 : a.length, 0, s); sel = s.id; draw(); panel(); commit(); reveal(s.id); drawer.scrollTop = 0;
  }
  const adder = () => h('div', { class: 'field' }, h('h3', {}, 'Add a section'), h('div', { class: 'addgrid' }, ...Object.entries(TYPES).map(([k, t]) => h('button', { onclick: () => add(k) }, h('span', { html: stickerSvg(t[1]) }), h('span', {}, t[0])))));
  const tpl = (t, page, use) => h('button', { class: 'tpl', onclick: () => use(x.fresh(page)) }, h('span', { class: 'mini', 'aria-hidden': 'true', inert: true }, renderPage(page, doc.media)), t);
  const layouts = use => h('div', { class: 'tpls' }, ...Object.values(x.templates).map(([t, make]) => tpl(t, make(), use)), ...doc.pages.slice(0, 30).map((p, i) => tpl(`Page ${i + 1} of your card`, p, use)));
  const views = {
    ...x.tools,
    pages: () => [head('Card pages', 'Pick one to add it as a new section. You can change everything on it.'), layouts(p => { tab = 'sections'; add('page', { page: p }); })],
    draw: () => [...x.tools.draw(), h('div', { class: 'chips' }, ...[[-1, 'Move up the website'], [1, 'Move down the website']].map(([d, t]) => h('button', { class: 'chip', onclick: () => frame.scrollBy({ top: d * frame.clientHeight * .7, behavior: 'smooth' }) }, t)))],
    sections() {
      const s = sec();
      if (!s) return [head('Sections', 'Tap a section to change it. Use the arrows to move it.'), h('div', { class: 'srows' }, ...secs().map((q, i) => h('div', { class: 'srow' }, h('button', { onclick: () => { choose(q.id); reveal(q.id); } }, h('span', { html: stickerSvg(TYPES[q.type][1]) }), h('span', {}, label(q))),
        h('button', { class: 'mv', 'aria-label': `Move ${label(q)} up`, disabled: !i, onclick: () => shift(q, -1) }), h('button', { class: 'mv dn', 'aria-label': `Move ${label(q)} down`, disabled: i === secs().length - 1, onclick: () => shift(q, 1) })))), adder()];
      const i = secs().indexOf(s), pal = THEMES[doc.site.theme][1];
      return [h('div', { class: 'dhead' }, h('h2', {}, label(s)), h('button', { class: 'btn', onclick: () => { sel = null; mark(); panel(); } }, 'All sections')), ...TYPES[s.type][3].map(f => field(s, s, f)),
        swatches('Background', [...new Set([...pal, '#ffffff', '#fff0c2', '#cfe9fa', '#e0d8fa', '#d6edc9', '#2c2358'])], s.bg || pal[i % pal.length], v => { s.bg = v; refresh(s); panel(); commit(); }), chips('Pattern', PATTERNS, s.pattern, v => { s.pattern = v; refresh(s); panel(); commit(); }),
        lab('Arrange', h('div', { class: 'chips' }, h('button', { class: 'chip', disabled: !i, onclick: () => shift(s, -1) }, 'Move up'), h('button', { class: 'chip', disabled: i === secs().length - 1, onclick: () => shift(s, 1) }, 'Move down'),
          h('button', { class: 'chip', onclick: () => { const c = structuredClone(s); c.id = uid(); c.stickers.forEach(k => { k.id = uid(); }); if (c.page) c.page = x.fresh(c.page); for (const k of ['items', 'photos']) c[k]?.forEach(k => { k.id = uid(); if (k.photo) k.photo.id = uid(); }); if (c.photo) c.photo.id = uid(); secs().splice(i + 1, 0, c); sel = c.id; draw(); panel(); commit(); reveal(c.id); } }, 'Duplicate'), h('button', { class: 'chip', disabled: secs().length < 2, onclick: () => drop1(s) }, 'Delete')))];
    },
    style: () => { const t = doc.site, up = (k, v) => { t[k] = v; draw(); panel(); commit(); }, font = (k, l) => h('label', { class: 'field' }, h('span', { class: 'lab' }, l), h('select', { class: 'fontsel', style: { 'font-family': FONTS[t[k]][1] }, onchange: e => up(k, e.target.value) }, ...Object.entries(FONTS).map(([f, [n, fam]]) => h('option', { value: f, selected: f === t[k], style: { 'font-family': fam } }, n))));
      return [head('Style', 'Changes the whole website.'), lab('Colours', h('div', { class: 'themes' }, ...Object.entries(THEMES).map(([k, [n, cs]]) => h('button', { class: k === t.theme ? 'on' : '', 'aria-pressed': String(k === t.theme), onclick: () => up('theme', k) }, h('span', {}, ...cs.slice(0, 3).map(c => h('i', { style: { background: c } }))), n)))),
        font('title', 'Title lettering'), font('body', 'Text lettering'), chips('Title effect', TITLEFX, t.titlefx || 'none', v => up('titlefx', v)), chips('Growing down the page', VINES, t.vine, v => up('vine', v)), chips('Between sections', EDGES, t.edge, v => up('edge', v))]; },
    magic: () => [head('Animation', 'Press Preview to see these move.'), chips('How things appear', ENTERS, doc.site.enter, v => { doc.site.enter = v; panel(); commit(); }), chips('In the air', AMBIENTS, doc.ambient, v => { doc.ambient = v; x.air(v); panel(); commit(); }), chips(`How ${doc.to} opens it`, { ...OPENINGS, none: 'Straight in' }, doc.opening, v => { doc.opening = v; panel(); commit(); })],
    music: () => x.music(),
  };
  function panel() {
    tabs.replaceChildren(...Object.entries(TABS).map(([k, [t, art]]) => h('button', { class: 'tab' + (k === tab && !x.item() ? ' on' : ''), 'aria-pressed': String(k === tab && !x.item()), onclick: () => { tab = k; sel = null; x.leaveItem(); mark(); panel(); drawer.scrollTop = 0; } }, h('span', { html: stickerSvg(art) }), t)));
    const it = x.item(), now = it ? it.id : tab + sel, top = vis === now ? drawer.scrollTop : 0; vis = now;
    drawer.replaceChildren(...(it ? x.inspect(it) : views[tab]()).filter(Boolean)); drawer.scrollTop = top; x.ink();
  }
  const chrome = () => strip.replaceChildren(...[[false, 'Computer view'], [true, 'Phone view']].map(([v, t]) => h('button', { class: 'btn' + (v === phone ? '' : ' quiet'), 'aria-pressed': String(v === phone), onclick: () => { phone = v; draw(); chrome(); } }, t)));
  return { draw, panel, chrome, stop: () => unmount(), tab: () => tab, el, target, gallery: files => sec()?.type === 'photos' && !!addPhotos(sec(), files) };
}
