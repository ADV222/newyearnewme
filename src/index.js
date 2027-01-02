/* Poslužitelj: računi, prijava i sinkronizacija. Sve ostalo su statične datoteke iz mape public. */
import { DurableObject } from 'cloudflare:workers';

const DAY = 864e5, SESSION = 90 * DAY, COOKIE = '__Host-mojdan';
/* obavijesti idu samo na adrese poznatih preglednika */
const PUSH = /^(fcm\.googleapis\.com|[\w-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/;
const PHOTO_MAX = 9e5, PHOTO_ALL = 1e8;
const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { const x = enc.encode(a), y = enc.encode(b); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y); };
/* kod za oporavak: 25 znakova bez onih koji se lako zamijene */
const ABC = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
function recovery() { let s = ''; while (s.length < 25) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 240) s += ABC[b % 30]; } return s.match(/.{5}/g).join('-'); }
const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/* Jedan objekt drži popis računa i prijave. Lozinka nikad ne stiže ovamo: preglednik šalje ključ izveden iz nje (PBKDF2, 600 000 koraka), a ovdje se čuva samo njegov posoljeni sažetak. */
export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, pass TEXT NOT NULL, code TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user);
      CREATE TABLE IF NOT EXISTS tries(k TEXT NOT NULL, t INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS tries_k ON tries(k, t);`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  health() { return this.one('SELECT 1 AS ok').ok === 1; }
  /* ograničenje broja pokušaja */
  limit(rules) {
    const now = Date.now(); this.sql.exec('DELETE FROM tries WHERE t < ?', now - DAY);
    for (const [k, max, ms] of rules) if (this.one('SELECT count(*) AS n FROM tries WHERE k = ? AND t > ?', k, now - ms).n >= max) return false;
    for (const [k] of rules) this.sql.exec('INSERT INTO tries(k, t) VALUES(?, ?)', k, now);
    return true;
  }
  async open(user) {
    const token = rnd(32), h = await sha(token), now = Date.now();
    this.sql.exec('DELETE FROM sessions WHERE expires < ?', now);
    this.sql.exec('INSERT INTO sessions(token, user, expires) VALUES(?, ?, ?)', h, user.id, now + SESSION);
    return { token, user: { id: user.id, email: user.email } };
  }
  async register(email, key, ip) {
    if (!this.limit([['r:' + ip, 5, DAY]])) return { error: 'limit' };
    const salt = rnd(16), code = recovery(), pass = await sha(salt + key), ch = await sha(salt + cleanCode(code));
    if (this.one('SELECT id FROM users WHERE email = ?', email)) return { error: 'exists' };
    const user = { id: rnd(12), email };
    this.sql.exec('INSERT INTO users(id, email, salt, pass, code, created) VALUES(?, ?, ?, ?, ?, ?)', user.id, email, salt, pass, ch, Date.now());
    return { ...(await this.open(user)), code };
  }
  async login(email, key, ip) {
    if (!this.limit([['l:' + ip + ':' + email, 10, 9e5], ['l:' + ip, 40, 9e5], ['l:' + email, 100, 36e5]])) return { error: 'limit' };
    const u = this.one('SELECT * FROM users WHERE email = ?', email), h = await sha((u ? u.salt : 'x') + key);
    if (!u || !same(h, u.pass)) return { error: 'bad' };
    this.sql.exec('DELETE FROM tries WHERE k = ?', 'l:' + ip + ':' + email);
    return this.open(u);
  }
  async session(token) {
    const h = await sha(token), now = Date.now(), s = this.one('SELECT s.expires, u.id, u.email FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.expires > ?', h, now);
    if (!s) return null; const renew = s.expires - now < SESSION - 7 * DAY;
    if (renew) this.sql.exec('UPDATE sessions SET expires = ? WHERE token = ?', now + SESSION, h);
    return { id: s.id, email: s.email, renew };
  }
  async logout(token) { this.sql.exec('DELETE FROM sessions WHERE token = ?', await sha(token)); }
  async check(id, key, ip) {
    if (!this.limit([['c:' + id, 15, 36e5]])) return { error: 'limit' };
    const u = this.one('SELECT * FROM users WHERE id = ?', id); return u && same(await sha(u.salt + key), u.pass) ? { u } : { error: 'bad' };
  }
  async password(id, key, next) {
    const c = await this.check(id, key); if (c.error) return c;
    const salt = rnd(16), code = recovery(), pass = await sha(salt + next), ch = await sha(salt + cleanCode(code));
    this.sql.exec('UPDATE users SET salt = ?, pass = ?, code = ? WHERE id = ?', salt, pass, ch, id); this.sql.exec('DELETE FROM sessions WHERE user = ?', id);
    return { ...(await this.open(c.u)), code };
  }
  async newCode(id, key) {
    const c = await this.check(id, key); if (c.error) return c; const code = recovery();
    this.sql.exec('UPDATE users SET code = ? WHERE id = ?', await sha(c.u.salt + cleanCode(code)), id); return { code };
  }
  async reset(email, given, next, ip) {
    if (!this.limit([['z:' + ip, 10, 36e5], ['z:' + email, 20, DAY]])) return { error: 'limit' };
    const u = this.one('SELECT * FROM users WHERE email = ?', email), h = await sha((u ? u.salt : 'x') + cleanCode(given));
    if (!u || !same(h, u.code)) return { error: 'badcode' };
    const salt = rnd(16), code = recovery(), pass = await sha(salt + next), ch = await sha(salt + cleanCode(code));
    this.sql.exec('UPDATE users SET salt = ?, pass = ?, code = ? WHERE id = ?', salt, pass, ch, u.id); this.sql.exec('DELETE FROM sessions WHERE user = ?', u.id);
    return { ...(await this.open(u)), code };
  }
  async remove(id, key) {
    const c = await this.check(id, key); if (c.error) return c;
    this.sql.exec('DELETE FROM sessions WHERE user = ?', id); this.sql.exec('DELETE FROM users WHERE id = ?', id); return { ok: true };
  }
}

/* Svaki korisnik ima svoju, odvojenu bazu. */
export class UserData extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.setup(); }
  setup() {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY, data TEXT, rev INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS docs_rev ON docs(rev);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS pushes(endpoint TEXT PRIMARY KEY, t INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, data BLOB NOT NULL, size INTEGER NOT NULL);`);
  }
  /* fotografije iz dnevnika: odvojeno od ostalih podataka, najviše 100 MB po korisniku */
  photoBytes() { return this.sql.exec('SELECT coalesce(sum(size), 0) AS n FROM photos').one().n; }
  putPhoto(id, buf) {
    const old = this.sql.exec('SELECT size FROM photos WHERE id = ?', id).toArray()[0]?.size || 0;
    if (this.photoBytes() - old + buf.byteLength > PHOTO_ALL) return { error: 'full' };
    this.sql.exec('INSERT INTO photos(id, data, size) VALUES(?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, size = excluded.size', id, buf, buf.byteLength); return { ok: true };
  }
  getPhoto(id) { return this.sql.exec('SELECT data FROM photos WHERE id = ?', id).toArray()[0]?.data || null; }
  delPhoto(id) { this.sql.exec('DELETE FROM photos WHERE id = ?', id); return { ok: true }; }
  sync(since, changes) {
    if (changes.length && this.sql.databaseSize - this.photoBytes() > 60e6) return { error: 'full' };
    return this.ctx.storage.transactionSync(() => {
      let rev = this.sql.exec("SELECT v FROM meta WHERE k = 'rev'").toArray()[0]?.v || 0;
      if (since > rev) since = 0;
      if (changes.length) {
        rev++; this.sql.exec("INSERT INTO meta(k, v) VALUES('rev', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", rev);
        for (const c of changes) this.sql.exec('INSERT INTO docs(id, data, rev) VALUES(?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, rev = excluded.rev', c.id, c.data, rev);
      }
      let rows = this.sql.exec('SELECT id, data, rev FROM docs WHERE rev > ? ORDER BY rev, id LIMIT 1001', since).toArray(), more = false;
      if (rows.length > 1000) { const last = rows[1000].rev; rows = rows.filter(r => r.rev < last); more = true; rev = rows[rows.length - 1].rev; }
      return { rev, more, docs: rows.map(r => ({ id: r.id, data: r.data })) };
    });
  }
  /* podsjetnik za trening: svaki korisnik ima svoj ključ za potpis, koji nikad ne izlazi odavde */
  kv(k) { return this.sql.exec('SELECT v FROM kv WHERE k = ?', k).toArray()[0]?.v || null; }
  setKv(k, v) { if (v === null) this.sql.exec('DELETE FROM kv WHERE k = ?', k); else this.sql.exec('INSERT INTO kv(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v); }
  async vapid() {
    let s = this.kv('vapid'); if (!s) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), n = JSON.stringify({ priv: await crypto.subtle.exportKey('jwk', p.privateKey), pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)) }); s = this.kv('vapid'); if (!s) { s = n; this.setKv('vapid', s); } }
    return JSON.parse(s);
  }
  async pushKey() { return (await this.vapid()).pub; }
  pushAdd(endpoint) { this.sql.exec('INSERT INTO pushes(endpoint, t) VALUES(?, ?) ON CONFLICT(endpoint) DO UPDATE SET t = excluded.t', endpoint, Date.now()); this.sql.exec('DELETE FROM pushes WHERE endpoint NOT IN (SELECT endpoint FROM pushes ORDER BY t DESC LIMIT 10)'); return { ok: true }; }
  pushDel(endpoint) { this.sql.exec('DELETE FROM pushes WHERE endpoint = ?', endpoint); return { ok: true }; }
  async remind(at, origin) { if (at === null) { this.setKv('rem', null); await this.ctx.storage.deleteAlarm(); } else { this.setKv('rem', JSON.stringify({ at, origin })); await this.ctx.storage.setAlarm(at); } return { ok: true }; }
  async alarm() {
    const r = JSON.parse(this.kv('rem') || 'null'); if (!r) return; this.setKv('rem', null);
    const v = await this.vapid(), key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), part = o => b64(enc.encode(JSON.stringify(o)));
    for (const { endpoint } of this.sql.exec('SELECT endpoint FROM pushes').toArray()) try {
      const head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: r.origin }), sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)));
      const x = await fetch(endpoint, { method: 'POST', redirect: 'manual', headers: { authorization: `vapid t=${head}.${sig}, k=${v.pub}`, ttl: '1800', urgency: 'high', topic: 'trening' } });
      if (x.status === 404 || x.status === 410) this.pushDel(endpoint); else if (x.status >= 300) console.error('push', x.status);
    } catch (e) { console.error('push', e?.message); }
  }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.setup(); }
}

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const setCookie = t => ({ 'set-cookie': `${COOKIE}=${t}; Path=/; Max-Age=${t ? SESSION / 1000 : 0}; HttpOnly; Secure; SameSite=Lax` });
const CODES = { limit: 429, exists: 409, bad: 401, badcode: 401, full: 413 };
const isEmail = e => typeof e === 'string' && e.length <= 200 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(e);
const isKey = k => typeof k === 'string' && /^[\w-]{43}$/.test(k);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await api(req, env, url, path.slice(5)); } catch (e) { console.error(path, e?.message); return json({ error: 'server' }, 500); }
  }
};

async function api(req, env, url, path) {
  /* podaci ostaju u EU; LOCAL postoji samo pri probi na računalu */
  const eu = ns => env.LOCAL ? ns : ns.jurisdiction('eu'), acc = eu(env.ACCOUNTS).getByName('main');
  if (path === 'health') return json({ ok: await acc.health() });
  const token = (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  if (req.method === 'GET' && path === 'me') { const u = token ? await acc.session(token) : null; return u ? json({ user: { id: u.id, email: u.email } }, 200, u.renew ? setCookie(token) : {}) : json({ error: 'login' }, 401); }
  const origin = req.headers.get('origin');
  /* fotografije: samo vlasnik, samo JPEG, i samo s ove stranice */
  const foto = path.match(/^foto\/([\w-]{8,60})$/);
  if (foto) {
    const u = token ? await acc.session(token) : null; if (!u) return json({ error: 'login' }, 401); const data = eu(env.USERDATA).getByName(u.id);
    if (req.method === 'GET') { const b = await data.getPhoto(foto[1]); return b ? new Response(b, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'", 'cross-origin-resource-policy': 'same-origin' } }) : json({ error: 'path' }, 404); }
    if (origin !== url.origin) return json({ error: 'origin' }, 403);
    if (req.method === 'DELETE') return json(await data.delPhoto(foto[1]));
    if (req.method !== 'PUT' || req.headers.get('content-type') !== 'image/jpeg') return json({ error: 'method' }, 405);
    if (+(req.headers.get('content-length') || 0) > PHOTO_MAX) return json({ error: 'big' }, 413);
    const buf = await req.arrayBuffer(), h = new Uint8Array(buf, 0, Math.min(3, buf.byteLength)); if (buf.byteLength > PHOTO_MAX) return json({ error: 'big' }, 413);
    if (h[0] !== 0xff || h[1] !== 0xd8 || h[2] !== 0xff) return json({ error: 'input' }, 400);
    const r = await data.putPhoto(foto[1], buf); return json(r, r.error ? CODES[r.error] : 200);
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if ((origin && origin !== url.origin) || !(req.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'origin' }, 403);
  const text = await req.text(); if (text.length > 2e6) return json({ error: 'big' }, 413);
  let b; try { b = JSON.parse(text); } catch { b = null; } if (!b || typeof b !== 'object') return json({ error: 'json' }, 400);
  const ip = await sha('ip|' + (req.headers.get('cf-connecting-ip') || 'x')), email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const out = r => r.error ? json({ error: r.error }, CODES[r.error] || 400) : json({ user: r.user, code: r.code }, 200, r.token ? setCookie(r.token) : {});

  if (path === 'register') return isEmail(email) && isKey(b.key) ? out(await acc.register(email, b.key, ip)) : json({ error: 'input' }, 400);
  if (path === 'login') return isEmail(email) && isKey(b.key) ? out(await acc.login(email, b.key, ip)) : json({ error: 'bad' }, 401);
  if (path === 'reset') return isEmail(email) && isKey(b.next) ? out(await acc.reset(email, b.code, b.next, ip)) : json({ error: 'input' }, 400);
  if (path === 'logout') { if (token) await acc.logout(token); return json({ ok: true }, 200, setCookie('')); }

  const u = token ? await acc.session(token) : null; if (!u) return json({ error: 'login' }, 401);
  if (path === 'password') return isKey(b.key) && isKey(b.next) ? out(await acc.password(u.id, b.key, b.next)) : json({ error: 'input' }, 400);
  if (path === 'recovery') return isKey(b.key) ? out(await acc.newCode(u.id, b.key)) : json({ error: 'input' }, 400);
  const data = eu(env.USERDATA).getByName(u.id);
  if (path === 'delete') { if (!isKey(b.key)) return json({ error: 'input' }, 400); const r = await acc.remove(u.id, b.key); if (r.error) return out(r); await data.wipe(); return json({ ok: true }, 200, setCookie('')); }
  if (path === 'push/kljuc') return json({ key: await data.pushKey() });
  if (path === 'push/prijavi' || path === 'push/odjavi') {
    let p = null; try { p = new URL(b.endpoint); } catch { /* nije adresa */ }
    if (!p || b.endpoint.length > 1000 || !(p.protocol === 'https:' && !p.port && PUSH.test(p.hostname) || env.LOCAL && p.hostname === '127.0.0.1')) return json({ error: 'input' }, 400);
    return json(path === 'push/prijavi' ? await data.pushAdd(p.href) : await data.pushDel(p.href));
  }
  if (path === 'push/trening') { const at = b.at, now = Date.now(); return at === null || Number.isSafeInteger(at) && at < now + DAY ? json(await data.remind(at === null ? null : Math.max(at, now + 1000), url.origin)) : json({ error: 'input' }, 400); }
  if (path === 'sync') {
    if (b.user !== u.id) return json({ error: 'user' }, 409);
    const ch = Array.isArray(b.changes) ? b.changes : [], since = Number.isSafeInteger(b.since) && b.since >= 0 ? b.since : 0;
    if (ch.length > 200) return json({ error: 'input' }, 400);
    for (const c of ch) if (!c || typeof c.id !== 'string' || !/^[\w-]{1,100}$/.test(c.id) || !(c.data === null || (typeof c.data === 'string' && c.data.length <= 5e5))) return json({ error: 'input' }, 400);
    const r = await data.sync(since, ch.map(c => ({ id: c.id, data: c.data })));
    return r.error ? out(r) : json(r, 200, u.renew ? setCookie(token) : {});
  }
  return json({ error: 'path' }, 404);
}
