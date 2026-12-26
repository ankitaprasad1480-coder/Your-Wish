import { h, renderPage, ambient, reduced } from './render.js';
import { mountSite } from './site.js';
import { wrapSvg, cake, bouquetSvg, stickerSvg } from './stickers.js';

const wait = ms => new Promise(r => setTimeout(r, reduced() ? 0 : ms));

// The partner's view: an opening scene, then the journal with turning pages.
export function openReader(root, doc, { close, closeLabel, trial } = {}) {
  const sky = h('canvas', { class: 'sky', 'aria-hidden': 'true' });
  const pop = h('canvas', { class: 'sky', 'aria-hidden': 'true' });
  const scene = h('main', { class: 'scene' });
  const view = h('div', { class: 'reader gingham' }, sky, scene, pop,
    close && h('button', { class: 'btn quiet leave', onclick: () => { stop(); close(); } }, closeLabel));
  root.replaceChildren(view);
  // Background music starts with the first tap, because browsers block sound before that.
  const song = doc.music && doc.media[doc.music.media] ? new Audio(doc.media[doc.music.media]) : null;
  let musicOn = !!song, talking = false;
  const mbtn = song && h('button', { class: 'btn quiet music', hidden: true, onclick: () => { musicOn = !musicOn; tune(); } });
  const tune = () => { mbtn.textContent = musicOn ? 'Turn music off' : 'Turn music on'; if (musicOn && !talking) song.play().catch(() => {}); else song.pause(); };
  if (song) { song.loop = true; song.volume = .45; view.append(mbtn); view.addEventListener('voice', () => { talking = !!view.querySelector('.voice.playing') || [...view.querySelectorAll('video')].some(v => !v.paused && !v.ended); tune(); }); }
  let stopSky = () => {}, stopPop = () => {}, onKey;
  let unmount = () => {};
  const begin = () => doc.format === 'scroll' ? scroll() : book();
  const stop = () => { unmount(); musicOn = false; song?.pause(); stopSky(); stopPop(); removeEventListener('keydown', onKey); view.querySelectorAll('.voice').forEach(v => v.stop()); };

  function opening() {
    const name = doc.to || 'you', kind = doc.opening;
    let lit = 3, busy = false;
    const say = h('p', { class: 'say', 'aria-live': 'polite' });
    const btn = h('button', { class: 'gift', type: 'button' });
    if (kind === 'cake') {
      btn.innerHTML = wrapSvg(cake('#ffb3c8', 3), [112, 112], true);
      btn.setAttribute('aria-label', 'Blow out a candle'); say.textContent = 'Make a wish, then tap the cake to blow out each candle.';
    } else if (kind === 'bouquet') {
      btn.innerHTML = bouquetSvg(['peony', 'rose', 'daisy', 'forget', 'sakura', 'tulip', 'hydrangea'], '#ffd3e0'); btn.classList.add('bud');
      btn.setAttribute('aria-label', 'Open the bouquet'); say.textContent = 'Tap the bouquet to make it bloom.';
    } else {
      btn.innerHTML = '<span class="env"><span class="env-back"></span><span class="env-note"></span><span class="env-front"></span><span class="env-flap"></span><span class="env-seal"></span></span>';
      btn.querySelector('.env-note').textContent = `For ${name}`;
      btn.querySelector('.env-seal').innerHTML = stickerSvg('heart', '#ef4f7f');
      btn.setAttribute('aria-label', 'Open the letter'); say.textContent = 'Tap the heart to open your letter.';
    }
    btn.addEventListener('click', async () => {
      if (busy) return;
      if (song && mbtn.hidden) { mbtn.hidden = false; tune(); }
      if (kind === 'cake') {
        btn.querySelectorAll('.flame')[3 - lit].classList.add('out');
        if (--lit) { say.textContent = lit === 2 ? 'Two more.' : 'One more.'; return; }
        say.textContent = 'Your wish is on its way.';
      }
      busy = true; btn.classList.add('open');
      await wait(kind === 'cake' ? 900 : 1700);
      if (view.isConnected) begin();
    });
    scene.replaceChildren(h('h1', { class: 'forname' }, `${name}, this is for you`), btn, say);
  }

  function scroll() {
    const wrap = h('main', { class: 'sitewrap', tabIndex: 0, 'aria-label': `A website for ${doc.to}` });
    scene.replaceWith(wrap); unmount = mountSite(wrap, doc.site, doc.media, { trial }); wrap.focus({ preventScroll: true });
    stopSky = ambient(sky, doc.ambient);
    if (doc.opening !== 'none') stopPop = ambient(pop, 'confetti', { burst: true, seconds: 2.4 });
    else if (song) { mbtn.hidden = false; musicOn = false; tune(); }
  }
  function book() {
    let i = 0, busy = false;
    const n = doc.pages.length, stage = h('div', { class: 'bookstage' });
    const prev = h('button', { class: 'btn turn', type: 'button', onclick: () => go(-1) }, 'Back');
    const next = h('button', { class: 'btn turn main', type: 'button', onclick: () => go(1) }, 'Turn the page');
    const count = h('span', { class: 'count', 'aria-live': 'polite' });
    const label = () => { prev.disabled = i === 0; next.disabled = i === n - 1; count.textContent = n > 1 ? `Page ${i + 1} of ${n}` : ''; prev.hidden = next.hidden = n < 2; };
    async function go(d) {
      if (busy || i + d < 0 || i + d >= n) return;
      busy = true; i += d; label();
      const old = stage.firstChild, neu = renderPage(doc.pages[i], doc.media);
      old.querySelectorAll('.voice').forEach(v => v.stop());
      if (d > 0) { stage.prepend(neu); old.classList.add('turn-away'); } else { stage.append(neu); neu.classList.add('turn-back'); }
      await wait(720); old.remove(); neu.classList.remove('turn-back'); busy = false;
    }
    onKey = e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', onKey);
    let sx = null;
    stage.addEventListener('pointerdown', e => { sx = e.clientX; });
    stage.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 60) go(e.clientX < sx ? 1 : -1); sx = null; });
    stage.append(renderPage(doc.pages[0], doc.media)); label();
    scene.replaceChildren(h('h1', { class: 'sr' }, `A birthday journal for ${doc.to}`), h('div', { class: 'bookwrap' }, stage), h('div', { class: 'turns' }, prev, count, next));
    stopSky = ambient(sky, doc.ambient);
    stopPop = ambient(pop, 'confetti', { burst: true, seconds: 2.4 });
  }
  if (doc.format === 'scroll' && doc.opening === 'none') scroll(); else opening();
  return stop;
}
