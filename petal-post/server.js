// Petal Post server. No dependencies: `node server.js`, then open http://localhost:4173
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
const ROOT = import.meta.dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const PORT = +process.env.PORT || 4173;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY = 40 * 1024 * 1024;
const SESSION_MS = 30 * 24 * 3600e3;

await fs.mkdir(DATA, { recursive: true });
const users = new Map(); // username -> journal id
for (const f of await fs.readdir(DATA)) {
  if (!f.endsWith('.json')) continue;
  try { const r = JSON.parse(await fs.readFile(path.join(DATA, f), 'utf8')); users.set(r.username, r.id); }
  catch { console.error('Skipping unreadable journal file', f); }
}
const sessions = new Map(); // token -> { id, until }
const failures = new Map(); // ip+username -> { n, until }

const sha = s => createHash('sha256').update(s).digest('hex');
const file = id => path.join(DATA, id + '.json');
const validId = id => /^[a-f0-9]{16}$/.test(id);
const load = async id => {
  if (!validId(id)) return null;
  try { return JSON.parse(await fs.readFile(file(id), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return null; throw e; }
};
const save = async r => {
  const tmp = file(r.id) + '.' + randomBytes(4).toString('hex') + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(r), { mode: 0o600 });
  await fs.rename(tmp, file(r.id));
};
const hash = async (pw, salt = randomBytes(16).toString('hex')) =>
  ({ salt, hash: (await scrypt(pw, salt, 64)).toString('hex') });
const DUMMY = await hash('nobody');
const matches = async (pw, rec) =>
  timingSafeEqual(Buffer.from((await hash(pw, rec.salt)).hash, 'hex'), Buffer.from(rec.hash, 'hex'));

class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
};
async function body(req) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Fail(415, 'Send JSON.');
  const parts = []; let n = 0;
  for await (const c of req) {
    if ((n += c.length) > MAX_BODY) throw new Fail(413, 'This journal is too large. Remove a few photos or shorten a voice message.');
    parts.push(c);
  }
  try { return JSON.parse(Buffer.concat(parts)); } catch { throw new Fail(400, 'That request could not be read.'); }
}
function checkDoc(d) {
  if (!d || typeof d !== 'object') throw new Fail(400, 'That journal could not be read.');
  const scroll = d.format === 'scroll';
  if (scroll) {
    if (!Array.isArray(d.site?.sections) || !d.site.sections.length || d.site.sections.length > 60) throw new Fail(400, 'A website needs between 1 and 60 sections.');
    d.pages = [];
  } else if (!Array.isArray(d.pages) || !d.pages.length || d.pages.length > 30) throw new Fail(400, 'A journal needs between 1 and 30 pages.');
  for (const p of d.pages) if (!Array.isArray(p?.items) || p.items.length > 200) throw new Fail(400, 'A page has too many items.');
  for (const src of Object.values(d.media || {}))
    if (typeof src !== 'string' || !/^data:(image\/(png|jpeg|webp|gif)|audio\/[\w.+-]+|video\/(webm|mp4))[;,]/.test(src))
      throw new Fail(400, 'One of the photos or recordings is not a supported type.');
  return { to: String(d.to || '').slice(0, 60), from: String(d.from || '').slice(0, 60),
    format: scroll ? 'scroll' : 'card', site: scroll ? d.site : null, opening: String(d.opening || 'envelope'), ambient: String(d.ambient || 'none'), pages: d.pages, media: d.media || {},
    music: typeof d.music?.media === 'string' ? { media: d.music.media, name: String(d.music.name || '').slice(0, 80) } : null };
}
function checkPassword(p) {
  if (typeof p !== 'string' || p.length < 6 || p.length > 200) throw new Fail(400, 'Use a password with at least 6 characters.');
  return p;
}
const cookie = req => /(?:^|;\s*)pp=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];

async function api(req, res, url) {
  const [, , kind, id] = url.pathname.split('/');
  if (req.method === 'POST' && kind === 'journals' && !id) {
    const b = await body(req);
    const username = String(b.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Fail(400, 'Usernames are 3 to 30 letters, numbers, dots or dashes.');
    checkPassword(b.password);
    const doc = checkDoc(b.doc);
    if (users.has(username)) throw new Fail(409, 'That username is taken. Try adding a number or a nickname.');
    const jid = randomBytes(8).toString('hex'), editKey = randomBytes(24).toString('hex');
    users.set(username, jid); // reserve before the first await
    try { await save({ id: jid, username, password: await hash(b.password), editKey: sha(editKey), doc, created: new Date().toISOString() }); }
    catch (e) { users.delete(username); throw e; }
    return json(res, 201, { id: jid, editKey, username });
  }
  if (req.method === 'PUT' && kind === 'journals' && id) {
    const b = await body(req), r = await load(id);
    if (!r || sha(String(b.editKey || '')) !== r.editKey) throw new Fail(403, 'Only the person who made this journal can change it.');
    r.doc = checkDoc(b.doc);
    if (b.password) {
      r.password = await hash(checkPassword(b.password));
      for (const [t, s] of sessions) if (s.id === id) sessions.delete(t);
    }
    await save(r);
    return json(res, 200, { id, username: r.username });
  }
  if (req.method === 'POST' && kind === 'login') {
    const b = await body(req);
    const username = String(b.username || '').trim().toLowerCase(), password = String(b.password || '').slice(0, 200);
    const key = req.socket.remoteAddress + '|' + username, now = Date.now();
    for (const [k, v] of failures) if (v.until < now) failures.delete(k);
    const f = failures.get(key) || { n: 0, until: now + 10 * 60e3 };
    if (f.n >= 8) throw new Fail(429, 'Too many tries. Wait 10 minutes, then try again.');
    f.n++; failures.set(key, f);
    const r = users.has(username) ? await load(users.get(username)) : null;
    const ok = await matches(password, r?.password || DUMMY);
    if (!r || !ok) throw new Fail(401, "That username and password don't match. Check for typos and try again.");
    failures.delete(key);
    for (const [t, s] of sessions) if (s.until < now) sessions.delete(t);
    const token = randomBytes(32).toString('hex');
    sessions.set(token, { id: r.id, until: now + SESSION_MS });
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return json(res, 200, { id: r.id }, { 'set-cookie': `pp=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}${secure}` });
  }
  if (req.method === 'POST' && kind === 'logout') {
    sessions.delete(cookie(req));
    return json(res, 200, {}, { 'set-cookie': 'pp=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
  }
  if (req.method === 'GET' && kind === 'journals' && id) {
    const s = sessions.get(cookie(req));
    if (!s || s.id !== id || s.until < Date.now()) throw new Fail(401, 'Log in to open this journal.');
    const r = await load(id);
    if (!r) throw new Fail(404, 'This journal no longer exists.');
    return json(res, 200, r.doc);
  }
  throw new Fail(404, 'Not found.');
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('content-security-policy', "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src data: blob:; base-uri 'none'; form-action 'self'");
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new Fail(405, 'Not allowed.');
    const isPage = /^\/($|login$|edit\/|j\/)/.test(url.pathname);
    const p = path.join(PUBLIC, isPage ? 'index.html' : path.normalize(decodeURIComponent(url.pathname)));
    if (!p.startsWith(PUBLIC + path.sep)) throw new Fail(404, 'Not found.');
    const data = await fs.readFile(p).catch(() => { throw new Fail(404, 'Not found.'); });
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent) json(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong on the server. Try again.' });
  }
}).listen(PORT, HOST, () => console.log(`Petal Post is open at http://localhost:${PORT}`));
