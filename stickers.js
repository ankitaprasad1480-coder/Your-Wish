// Every sticker is drawn here as SVG around (0,0). `c` is the main colour, which people can change.
const INK = '#5b1f3d';
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const dk = (c, t = .22) => mix(c, '#7a1748', t), lt = (c, t = .45) => mix(c, '#ffffff', t);
const ci = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const el = (x, y, rx, ry, f, rot = 0, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" transform="rotate(${rot} ${x} ${y})" ${more}/>`;
const pa = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const ln = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, s, inner, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;
const ring = (n, fn, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${off + i * 360 / n})">${fn(i)}</g>`).join('');
const face = (x, y, s = 1, ink = INK) => at(x, y, s, ci(-8, 0, 2.3, ink) + ci(8, 0, 2.3, ink) + ln('M-3.5 2.5Q-1.7 5.5 0 2.5Q1.7 5.5 3.5 2.5', ink, 1.7) + el(-13, 4.5, 3.4, 2.1, '#ff8fab') + el(13, 4.5, 3.4, 2.1, '#ff8fab'));
const heartD = 'M0 34C-58-2-34-38 0-15 34-38 58-2 0 34Z';
const starD = (R, r, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; return (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); }).join('L') + 'Z';
const puffy = (d, c, w = 8) => pa(d, c, `stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`);
const bow = c => puffy('M0 0C-12-16-34-18-34-4-34 12-12 10 0 0Z', c, 3) + puffy('M0 0C12-16 34-18 34-4 34 12 12 10 0 0Z', c, 3) + ln('M-26-5Q-16-5-7-1M26-5Q16-5 7-1', dk(c), 2) + el(0, 0, 6.5, 7.5, dk(c, .14));

// Flower heads, about 24 units in radius, shared by single flowers and bouquets.
export const HEADS = {
  rose: { label: 'Rose', c: '#f0567f', d: c => ring(6, () => ci(0, -13, 11.5, dk(c, .1))) + ring(5, () => ci(0, -8, 10, c), 20) + ci(0, 0, 11, lt(c, .22)) + ln('M-1 1C2-3 6 1 3 5-2 10-10 4-8-3-5-12 9-12 11-1', dk(c, .3), 2.2) },
  tulip: { label: 'Tulip', c: '#ff8fa8', d: c => pa('M-19-14C-9-16-5-8 0-24 5-8 9-16 19-14 24 14 10 22 0 22-10 22-24 14-19-14Z', c) + pa('M0-24C13-8 13 12 0 22-13 12-13-8 0-24Z', lt(c, .3)) + ln('M0-10V8', dk(c, .12), 1.8) },
  daisy: { label: 'Daisy', c: '#ffffff', d: c => ring(12, () => el(0, -15, 5.2, 10, c, 0, `stroke="${dk(c, .16)}" stroke-width="1"`)) + ci(0, 0, 9.5, '#ffd257') + face(0, -1, .5) },
  sunflower: { label: 'Sunflower', c: '#ffc93c', d: c => ring(12, () => el(0, -17, 5, 9, mix(c, '#e07b12', .4)), 15) + ring(12, () => el(0, -15, 5, 10, c)) + ci(0, 0, 11, '#8a4a2f') + face(0, -1, .6, '#fff3dc') },
  sakura: { label: 'Cherry blossom', c: '#ffb7cd', d: c => ring(5, () => pa('M0-1C-15-9-12-24-4-25L0-20 4-25C12-24 15-9 0-1Z', c)) + ring(5, () => ln('M0 0V-9', dk(c, .35), 1.2) + ci(0, -10, 1.5, '#ffd257'), 0) + ci(0, 0, 3, dk(c, .35)) },
  peony: { label: 'Peony', c: '#f7a1c4', d: c => ring(9, () => ci(0, -15, 8.5, lt(c, .35))) + ring(7, () => ci(0, -9, 8, c), 12) + ring(5, () => ci(0, -4, 6, dk(c, .14))) + ci(0, 0, 4, '#ffe38a') },
  forget: { label: 'Forget-me-not', c: '#8ec9f0', d: c => ring(5, () => ci(0, -13, 10.5, c)) + ring(5, () => ln('M0-6V-11', '#fff', 2)) + ci(0, 0, 6, '#ffd257') },
  hydrangea: { label: 'Hydrangea', c: '#b6a4ea', d: c => [[0, 0], [-13, -6], [13, -6], [0, -15], [-9, 9], [9, 9], [-18, 5], [18, 5], [0, 16]].map(([x, y], i) => at(x, y, 1, ring(4, () => ci(0, -4.6, 4.8, i % 2 ? c : lt(c, .32)), 45) + ci(0, 0, 1.8, '#fff6c9'))).join('') },
  lavender: { label: 'Lavender', c: '#a98be0', d: c => ln('M0 22V-20', '#6fae6a', 2.5) + [14, 6, -2, -10, -18].map((y, i) => { const s = 1 - i * .11; return el(-6 * s, y, 6 * s, 4.4 * s, c, 32) + el(6 * s, y, 6 * s, 4.4 * s, dk(c, .14), -32); }).join('') + el(0, -24, 3.2, 5, c) },
};
const LEAF = '#8cc47d', STEM = '#6fae6a';
const flower = k => c => ln('M0 0C2 18-2 30 0 47', STEM, 4) + pa('M0 34C-6 20-22 18-27 21-23 34-10 39 0 34Z', LEAF) + pa('M0 42C5 27 20 24 26 27 23 40 10 46 0 42Z', STEM) + at(0, -19, 1.18, HEADS[k].d(c));

const SPOTS = [[0, -26, .72], [-19, -20, .68], [19, -20, .68], [-29, -3, .62], [29, -3, .62], [-11, -5, .74], [12, -4, .74]];
export const MAX_FLOWERS = SPOTS.length;
export function bouquet(flowers, wrap = '#ffd3e0') {
  const list = flowers.slice(0, MAX_FLOWERS);
  const spots = { 1: [[0, -13, 1.15]], 2: [[-14, -12, .95], [14, -12, .95]], 3: [[0, -24, .85], [-17, -7, .85], [17, -7, .85]] }[list.length] || SPOTS;
  return [[-34, -14, -48], [34, -14, 48], [-20, -36, -22], [20, -36, 22], [0, -43, 0]].map(([x, y, r]) => at(x, y, 1, el(0, 0, 5, 11, LEAF) + ln('M0 9V-5', STEM, 1.4), r)).join('')
    + pa('M-40-2 40-2 8 48-8 48Z', dk(wrap, .1))
    + list.map((k, i) => at(spots[i][0], spots[i][1], spots[i][2], `<g class="bloom" style="--i:${i}">${(HEADS[k] || HEADS.rose).d((HEADS[k] || HEADS.rose).c)}</g>`)).join('')
    + pa('M-42-4C-26 8-10 12 3 9L10 48H-9Z', wrap) + pa('M42-4C28 8 12 10-4 14L-6 48H9Z', lt(wrap, .4)) + at(0, 29, .52, ln('M-3 4-13 26M3 4 13 26', '#ef4f7f', 6) + bow('#ef4f7f'));
}

const critter = (c, ears, extra = '') => ears + el(0, 8, 33, 28, c) + face(0, 9, 1.25) + extra;
const S = {
  heart: ['Hearts', 'Heart', '#ff6f94', c => puffy(heartD, c) + face(0, -1, 1.1)],
  hearts: ['Hearts', 'Two hearts', '#ff8fab', c => at(-13, -7, .72, puffy(heartD, c), -14) + at(16, 13, .56, puffy(heartD, dk(c, .16)), 12)],
  heartshine: ['Hearts', 'Shiny heart', '#ef4f7f', c => puffy(heartD, c) + ln('M-27-8Q-26-20-15-21', '#fff', 5) + ci(-28, 2, 2.6, '#fff')],
  heartarrow: ['Hearts', "Cupid's heart", '#ff7d9d', c => ln('M-44 24 44-24', '#d89a4a', 4) + pa('M36-32 48-27 43-15Z', '#d89a4a') + at(0, 0, .86, puffy(heartD, c)) + ln('M-44 24-36 28M-44 24-44 15M-38 21-30 25M-38 21-38 12', '#8ec9f0', 3)],
  letter: ['Hearts', 'Love letter', '#ffc2d3', c => `<rect x="-42" y="-28" width="84" height="58" rx="7" fill="${c}"/>` + ln('M-39 26-10 3M39 26 10 3', dk(c, .13), 2.5) + pa('M-41-24Q-36-28-30-28H30Q36-28 41-24L5 6Q0 10-5 6Z', lt(c, .4), `stroke="${dk(c, .13)}" stroke-width="2"`) + at(0, 4, .33, puffy(heartD, '#ef4f7f'))],
  star: ['Stars and sky', 'Star', '#ffd34f', c => puffy(starD(37, 20), c, 12) + face(0, 2, 1.1)],
  sparkle: ['Stars and sky', 'Sparkles', '#ffd34f', c => [[-9, 6, 1], [25, -25, .5], [26, 27, .36]].map(([x, y, s]) => at(x, y, s, pa('M0-38Q5-5 34 0 5 5 0 38-5 5-34 0-5-5 0-38Z', c))).join('')],
  comet: ['Stars and sky', 'Shooting star', '#ffd34f', c => ln('M-42 34-4 6', '#ff9fb8', 7) + ln('M-42 18-10-2', '#ffe08a', 7) + ln('M-26 42 6 16', '#9fd6f3', 7) + at(16, -13, .7, puffy(starD(37, 20), c, 12) + face(0, 2, 1.1), 14)],
  moon: ['Stars and sky', 'Moon', '#ffe08a', c => pa('M10-41A41 41 0 1 0 38 24 33 33 0 0 1 10-41Z', c) + face(-15, 11, .85) + at(26, -14, .3, puffy(starD(37, 20), '#ffb7cd', 12))],
  cloud: ['Stars and sky', 'Cloud', '#cfe9fa', c => ci(-22, 8, 19, c) + ci(22, 8, 19, c) + ci(-5, -9, 24, c) + ci(15, -6, 17, c) + `<rect x="-24" y="4" width="48" height="23" fill="${c}"/>` + face(0, 6, 1.1)],
  rainbow: ['Stars and sky', 'Rainbow', '#ff8fab', c => [[36, c], [28, '#ffd979'], [20, '#b5dc9c'], [12, '#a5d6f3']].map(([r, k]) => `<path d="M${-r} 20A${r} ${r} 0 0 1 ${r} 20" fill="none" stroke="${k}" stroke-width="8.5"/>`).join('') + [-24, 24].map(x => ci(x - 10, 23, 9, '#fff', 'stroke="#d9ecf8"') + ci(x + 10, 23, 9, '#fff', 'stroke="#d9ecf8"') + ci(x, 18, 11, '#fff')).join('')],
  bunny: ['Friends', 'Bunny', '#fff3f6', c => critter(c, el(-14, -26, 8.5, 21, c, -7, `stroke="#f6cbd8" stroke-width="1.4"`) + el(14, -26, 8.5, 21, c, 7, `stroke="#f6cbd8" stroke-width="1.4"`) + el(-14, -25, 4, 14, '#ffb7cd', -7) + el(14, -25, 4, 14, '#ffb7cd', 7) + el(0, 8, 34, 29, '#f6cbd8'), at(21, -14, .42, bow('#ef4f7f'), 18))],
  bear: ['Friends', 'Bear', '#d9a273', c => critter(c, ci(-23, -17, 12, c) + ci(23, -17, 12, c) + ci(-23, -17, 6, '#ffc9bd') + ci(23, -17, 6, '#ffc9bd'), '')],
  cat: ['Friends', 'Cat', '#ffcf9a', c => critter(c, puffy('M-28 0-27-28-8-15ZM28 0 27-28 8-15Z', c, 5) + pa('M-24-9-23-22-13-15ZM24-9 23-22 13-15Z', '#ff9fb8'), ln('M-4-17V-10M4-17V-10', dk(c), 3) + ln('M-34 8-43 6M-34 14-42 16M34 8 43 6M34 14 42 16', INK, 1.4))],
  chick: ['Friends', 'Chick', '#ffe07a', c => ln('M-4-28Q-7-36 0-37M2-28Q2-40 9-39', dk(c), 3.5) + el(-34, 14, 8, 12, dk(c, .08), 25) + el(34, 14, 8, 12, dk(c, .08), -25) + ci(0, 6, 34, c) + ci(-10, 2, 3, INK) + ci(10, 2, 3, INK) + pa('M-6 7H6L0 14Z', '#ff9d4d', 'stroke="#ff9d4d" stroke-width="3" stroke-linejoin="round"') + el(-18, 9, 4.5, 2.8, '#ff9fa8') + el(18, 9, 4.5, 2.8, '#ff9fa8')],
  butterfly: ['Friends', 'Butterfly', '#b9a6f0', c => [-1, 1].map(s => `<g transform="scale(${s} 1)">${el(21, -12, 19, 17, c, -28) + el(17, 17, 13, 14, lt(c, .3), 20) + ci(23, -13, 7, lt(c, .6)) + ci(17, 18, 4.5, '#ffb7cd') + ln('M1-20Q5-35 13-35', INK, 2)}</g>`).join('') + el(0, 0, 4.5, 22, INK)],
  cake: ['Birthday treats', 'Birthday cake', '#ffb3c8', c => cake(c, 3)],
  cupcake: ['Birthday treats', 'Cupcake', '#ffb3c8', c => pa('M-27 8H27L19 43H-19Z', '#a5d6f3') + ln('M-14 14-10 38M0 14V38M14 14 10 38', '#fff', 2.5) + el(0, 6, 32, 11, c) + el(0, -7, 24, 11, lt(c, .3)) + el(0, -19, 15, 9, c) + ci(0, -32, 7.5, '#ef4f7f') + ln('M1-39Q4-46 11-45', STEM, 2.5) + ln('M-19 4-14 6M15 1 20 4M-9-9-5-7M8-19 11-16', '#ffd34f', 2.6) + face(0, 25, .85)],
  strawberry: ['Birthday treats', 'Strawberry', '#f65e76', c => puffy('M0 38C-20 30-34 4-29-12-22-26 22-26 29-12 34 4 20 30 0 38Z', c, 5) + pa('M0-14C-10-7-22-9-27-17-17-18-17-26-12-27-6-28-3-24 0-20 3-24 6-28 12-27 17-26 17-18 27-17 22-9 10-7 0-14Z', STEM) + ln('M0-20V-33', STEM, 4) + [[-19, -1], [19, -1], [-13, 19], [13, 19], [0, 27], [0, -5]].map(([x, y]) => el(x, y, 1.6, 2.6, '#ffe38a')).join('') + face(0, 8, .95)],
  boba: ['Birthday treats', 'Bubble tea', '#eec3a0', c => ln('M6-20 13-45', '#ef4f7f', 6) + pa('M-25-20H25L18 41Q17 44 14 44H-14Q-17 44-18 41Z', c) + [[-9, 37], [0, 38], [9, 37], [-13, 29], [-4, 30], [5, 30], [13, 29]].map(([x, y]) => ci(x, y, 4.4, '#6b3a35')).join('') + `<rect x="-30" y="-27" width="60" height="9" rx="4.5" fill="#ffd3e0"/>` + face(0, 4, 1)],
  gift: ['Birthday treats', 'Present', '#a9d8f2', c => `<rect x="-33" y="-6" width="66" height="47" rx="6" fill="${c}"/><rect x="-38" y="-17" width="76" height="16" rx="5" fill="${lt(c, .3)}"/><rect x="-6" y="-17" width="12" height="58" fill="#ef4f7f"/>` + at(0, -24, .8, bow('#ef4f7f')) + ci(-19, 18, 2.4, INK) + ci(19, 18, 2.4, INK)],
  balloon: ['Birthday treats', 'Balloon', '#ff8fab', c => ln('M0 22C-7 31 7 37 0 48', INK, 1.6) + pa('M-5 26 0 19 5 26Z', dk(c)) + el(0, -13, 27, 32, c) + ln('M-17-20Q-14-33-6-37', '#fff', 4) + face(0, -8, 1)],
  heartballoon: ['Birthday treats', 'Heart balloon', '#ef4f7f', c => ln('M0 16C-7 27 7 35 0 48', INK, 1.6) + at(0, -15, .85, puffy(heartD, c) + ln('M-27-8Q-26-20-15-21', '#fff', 5))],
  bow: ['Finishing touches', 'Ribbon bow', '#ff8fab', c => at(0, -6, 1.15, ln('M-3 4C-7 14-13 18-15 30M3 4C7 14 13 18 15 30', dk(c, .1), 8) + bow(c))],
  mushroom: ['Finishing touches', 'Mushroom', '#f65e76', c => pa('M-15 4H15Q13 22 19 36 0 46-19 36-13 22-15 4Z', '#fff0df') + pa('M-40 6C-40-48 40-48 40 6 40 14-40 14-40 6Z', c) + ci(-19, -11, 6.5, '#fff') + ci(5, -23, 7.5, '#fff') + ci(24, -5, 5.5, '#fff') + face(0, 23, .8)],
  tape: ['Finishing touches', 'Washi tape', '#ffd3e0', c => { let d = 'M-50-11'; for (let y = -11, i = 0; y < 11; y += 5.5, i++) d += `L${i % 2 ? -50 : -47} ${y + 5.5}`; d += 'L50 11'; for (let y = 11, i = 0; y > -11; y -= 5.5, i++) d += `L${i % 2 ? 50 : 47} ${y - 5.5}`; return `<g opacity=".88">${pa(d + 'Z', c)}${[-36, -18, 0, 18, 36].map(x => at(x, 0, .16, puffy(heartD, dk(c, .3)))).join('')}</g>`; }, [106, 28], true],
};
export const FLAME = '<g class="flame"><path d="M0-11C6-4 6 3 0 4-6 3-6-4 0-11Z" fill="#ffb02e"/><path d="M0-5C3-1 3 2 0 3-3 2-3-1 0-5Z" fill="#fff3b0"/></g>';
export function cake(c = '#ffb3c8', candles = 3) {
  const xs = candles === 3 ? [-15, 0, 15] : [0];
  return el(0, 38, 45, 6, '#cfe9fa') + `<rect x="-37" y="6" width="74" height="33" rx="8" fill="#fff0df"/><rect x="-25" y="-15" width="50" height="26" rx="7" fill="#fff0df"/>`
    + pa('M-37 14Q-37 5-28 5H28Q37 5 37 14C37 22 28 22 27 16 25 24 16 24 14 17 12 26 2 26 0 18-2 25-12 25-14 17-16 23-25 23-27 16-29 22-37 21-37 14Z', c)
    + pa('M-25-8Q-25-16-17-16H17Q25-16 25-8C25-2 18-2 17-7 15 0 7 0 5-6 3 1-6 1-7-6-9 0-16 0-17-7-19-2-25-2-25-8Z', lt(c, .25))
    + face(0, 27, .9) + xs.map((x, i) => `<rect x="${x - 2.5}" y="-31" width="5" height="16" rx="2" fill="${['#8ec9f0', '#ef4f7f', '#b5dc9c'][i]}"/>` + at(x, -35, .9, FLAME)).join('');
}
for (const k in HEADS) S[k] = ['Flowers', HEADS[k].label, HEADS[k].c, flower(k)];

export const STICKERS = S;
export const GROUPS = ['Flowers', 'Hearts', 'Stars and sky', 'Friends', 'Birthday treats', 'Finishing touches'];
export const wrapSvg = (inner, [w, h] = [112, 112], plain = false) =>
  `<svg viewBox="${-w / 2} ${-h / 2} ${w} ${h}" aria-hidden="true">${plain ? '' : `<g class="cut">${inner}</g>`}${inner}</svg>`;
const okColor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
export function stickerSvg(name, color) {
  const s = Object.hasOwn(S, name) ? S[name] : S.heart;
  return wrapSvg(s[3](okColor(color) ? color : s[2]), s[4], s[5]);
}
export const headSvg = k => `<svg viewBox="-29 -29 58 58" aria-hidden="true">${HEADS[k].d(HEADS[k].c)}</svg>`;
export const bouquetSvg = (flowers, wrap) => wrapSvg(bouquet((flowers || []).filter(k => Object.hasOwn(HEADS, k)), okColor(wrap) ? wrap : undefined));
export const heartPath = heartD;
