// Used when the site is on GitHub Pages, where there is no server to check passwords or save files.
// Each journal becomes one file, compressed and then locked with AES-256. Only the username and password open it.
export const REPO = document.documentElement.dataset.repo || ''; // "owner/name", set by build-pages.sh
export const STATIC = !!REPO;
export const uploadUrl = `https://github.com/${REPO}/upload/main/journals`;
const MAX = 24e6; // GitHub's upload page takes files up to 25 MB
const enc = new TextEncoder(), MAGIC = enc.encode('PETAL1');
const clean = u => String(u || '').trim().toLowerCase();
const fail = (status, msg) => Object.assign(new Error(msg), { status });
const fileUrl = id => new URL(`journals/${id}.petal`, location.href.split('#')[0]).href;
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

async function idFor(username) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('petal-post:' + clean(username))));
  return [...d.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function keyFor(username, password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(clean(username) + '\n' + password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(doc, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), plain = await pipe(enc.encode(JSON.stringify(doc)), new CompressionStream('gzip'));
  const file = new Blob([MAGIC, salt, iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)]);
  if (file.size > MAX) throw fail(413, 'This is too large for GitHub (24 MB at most). Remove a video, a song or a few photos.');
  return file;
}
// A password nobody can guess matters here, because anyone can download the locked file.
export function newPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789', out = [];
  while (out.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && out.length < 12) out.push(abc[b % 31]);
  return [0, 4, 8].map(i => out.slice(i, i + 4).join('')).join('-');
}
export async function isLive(id, size) {
  const r = await fetch(fileUrl(id), { cache: 'no-store' }).catch(() => null);
  return !!r?.ok && (await r.blob()).size === size;
}

let opened = null; // the journal unlocked in this tab
// Answers the same requests as server.js.
export async function localApi(method, url, data) {
  const [, , kind, id] = url.split('/');
  if (kind === 'logout') { opened = null; return {}; }
  if (method === 'GET') { if (opened?.id !== id) throw fail(401, 'Log in to open this journal.'); return opened.doc; }
  if (kind === 'login') {
    const bad = () => fail(401, "That username and password don't match. Check for typos and try again."), jid = await idFor(data.username);
    let r; try { r = await fetch(fileUrl(jid), { cache: 'no-cache' }); } catch { throw fail(0, "Can't reach the site. Check your connection and try again."); }
    if (r.status === 404) throw bad(); if (!r.ok) throw fail(r.status, 'Something went wrong. Try again.');
    const b = new Uint8Array(await r.arrayBuffer()); if (!MAGIC.every((v, i) => b[i] === v)) throw bad();
    const key = await keyFor(data.username, data.password, b.slice(6, 22));
    let plain; try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(22, 34) }, key, b.slice(34))); } catch { throw bad(); }
    opened = { id: jid, doc: JSON.parse(new TextDecoder().decode(await pipe(plain, new DecompressionStream('gzip')))) };
    return { id: jid };
  }
  if (data.password && data.password.length < 10) throw fail(400, 'Use a password with at least 10 characters.');
  if (method === 'POST') {
    const username = clean(data.username);
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw fail(400, 'Usernames are 3 to 30 letters, numbers, dots or dashes.');
    if (!data.password) throw fail(400, 'Use a password with at least 10 characters.');
    const jid = await idFor(username), there = await fetch(fileUrl(jid), { method: 'HEAD', cache: 'no-store' }).catch(() => null);
    if (there?.ok) throw fail(409, 'That username is taken. Try adding a number or a nickname.');
    const salt = crypto.getRandomValues(new Uint8Array(16)), key = await keyFor(username, data.password, salt);
    return { id: jid, username, editKey: { key, salt }, file: await lock(data.doc, key, salt) };
  }
  // Update: the key stays in this browser's draft, so the old password keeps working without being stored.
  let editKey = data.editKey;
  if (data.password) { const salt = crypto.getRandomValues(new Uint8Array(16)); editKey = { salt, key: await keyFor(data.username, data.password, salt) }; }
  return { id, username: data.username, editKey, file: await lock(data.doc, editKey.key, editKey.salt) };
}
