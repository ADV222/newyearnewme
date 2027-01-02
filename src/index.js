/* Poslužitelj: računi, prijava i sinkronizacija. Sve ostalo su statične datoteke iz mape public. */
import { DurableObject } from 'cloudflare:workers';

const DAY = 864e5, SESSION = 90 * DAY, COOKIE = '__Host-mojdan';
/* obavijesti idu samo na adrese poznatih preglednika */
const PUSH = /^(fcm\.googleapis\.com|[\w-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/;
const PHOTO_MAX = 9e5, PHOTO_ALL = 1e8;
/* dijeljeni projekti: samo ova polja idu drugima, sve ostalo (raspored, ciljevi, vrijeme) ostaje u osobnoj bazi */
const POLJA = { wproj: ['title', 'client', 'due', 'st', 'color', 'note'], task: ['title', 'note', 'start', 'due', 'prio', 'dur', 'rep', 'subs', 'st', 'doneOn', 'doneBy', 'nextId', 'log', 'who'], wkom: ['task', 't', 'by', 'at'] };
const PID = /^i[a-z0-9]{6,30}$/, NAJ_DOK = 1e5, NAJ_BROJ = 5000, NAJ_LJUDI = 20, NAJ_PROJ = 40;
const samo = (kind, o) => { const r = {}; for (const k of POLJA[kind]) if (Object.hasOwn(o, k)) r[k] = o[k]; return r; };
/* rad na zajedničkom zadatku: najviše 2 sata, a dok traje nitko drugi ne može mijenjati taj zadatak */
const RAD = 72e5;
/* kopije projekta: zadnjih 300, a od starijih po jedna na dan kroz 90 dana; najviše 20 MB po bazi */
const KOP_BROJ = 300, KOP_DANA = 90, KOP_MB = 2e7, DIO = 1.5e6;
const gzip = async s => new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const gunzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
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
      CREATE INDEX IF NOT EXISTS tries_k ON tries(k, t);
      CREATE TABLE IF NOT EXISTS people(user TEXT PRIMARY KEY, name TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY, user TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS friends(a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY(a, b));
      CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, owner TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS members(project TEXT NOT NULL, user TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(project, user));
      CREATE INDEX IF NOT EXISTS members_user ON members(user);
      CREATE TABLE IF NOT EXISTS asks(project TEXT NOT NULL, user TEXT NOT NULL, sender TEXT NOT NULL, title TEXT NOT NULL, PRIMARY KEY(project, user));
      CREATE INDEX IF NOT EXISTS asks_user ON asks(user);`);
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
    /* projekti u kojima ima drugih ljudi prelaze najstarijem članu, ostali se brišu */
    const wipe = []; for (const p of this.all('SELECT id FROM projects WHERE owner = ?', id)) { const n = this.one('SELECT user FROM members WHERE project = ? AND user <> ? ORDER BY t LIMIT 1', p.id, id); if (n) this.sql.exec('UPDATE projects SET owner = ? WHERE id = ?', n.user, p.id); else { this.drop(p.id); wipe.push(p.id); } }
    for (const q of ['DELETE FROM members WHERE user = ?', 'DELETE FROM asks WHERE user = ?', 'DELETE FROM asks WHERE sender = ?', 'DELETE FROM friends WHERE a = ?', 'DELETE FROM friends WHERE b = ?', 'DELETE FROM codes WHERE user = ?', 'DELETE FROM people WHERE user = ?', 'DELETE FROM sessions WHERE user = ?', 'DELETE FROM users WHERE id = ?']) this.sql.exec(q, id);
    return { ok: true, wipe };
  }
  /* ---- prijatelji i dijeljeni projekti ----
     Prijatelj vidi samo ime. E-mail se nikad ne šalje drugima, a račun se ne može tražiti po e-mailu. */
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  name(id) { return this.one('SELECT name FROM people WHERE user = ?', id)?.name || 'Bez imena'; }
  setName(id, name) { this.sql.exec('INSERT INTO people(user, name) VALUES(?, ?) ON CONFLICT(user) DO UPDATE SET name = excluded.name WHERE name <> excluded.name', id, name); }
  drop(p) { for (const q of ['DELETE FROM asks WHERE project = ?', 'DELETE FROM members WHERE project = ?', 'DELETE FROM projects WHERE id = ?']) this.sql.exec(q, p); }
  areFriends(a, b) { return !!this.one('SELECT 1 AS x FROM friends WHERE a = ? AND b = ?', a, b); }
  role(id, p) { const o = this.owner(p); return !o ? '' : o === id ? 'vlasnik' : this.one('SELECT 1 AS x FROM members WHERE project = ? AND user = ?', p, id) ? 'clan' : ''; }
  owner(p) { return this.one('SELECT owner FROM projects WHERE id = ?', p)?.owner || null; }
  overview(id, name) {
    if (name) this.setName(id, name);
    return { friends: this.all('SELECT b AS id FROM friends WHERE a = ?', id).map(f => ({ id: f.id, name: this.name(f.id) })),
      asks: this.all('SELECT project, sender, title FROM asks WHERE user = ?', id).map(a => ({ project: a.project, title: a.title, from: this.name(a.sender) })),
      projects: this.all('SELECT p.id, p.owner FROM members m JOIN projects p ON p.id = m.project WHERE m.user = ?', id).map(p => ({ id: p.id, owner: p.owner, members: this.all('SELECT user AS id FROM members WHERE project = ? ORDER BY t', p.id).map(m => ({ id: m.id, name: this.name(m.id) })), asked: p.owner === id ? this.all('SELECT user AS id FROM asks WHERE project = ?', p.id).map(m => ({ id: m.id, name: this.name(m.id) })) : [] })) };
  }
  friendCode(id, name) {
    if (!this.limit([['f:' + id, 30, DAY]])) return { error: 'limit' }; this.setName(id, name);
    this.sql.exec('DELETE FROM codes WHERE expires < ?', Date.now()); const code = cleanCode(recovery()).slice(0, 10), expires = Date.now() + 7 * DAY;
    this.sql.exec('INSERT INTO codes(code, user, expires) VALUES(?, ?, ?)', code, id, expires); this.sql.exec('DELETE FROM codes WHERE user = ? AND code NOT IN (SELECT code FROM codes WHERE user = ? ORDER BY expires DESC LIMIT 10)', id, id); return { code, expires };
  }
  /* pogled tko poziva pa prihvaćanje; kod vrijedi jednom i 7 dana */
  friendJoin(id, code, name) {
    if (!this.limit([['j:' + id, 30, 36e5]])) return { error: 'limit' };
    const c = this.one('SELECT user FROM codes WHERE code = ? AND expires > ?', code, Date.now()); if (!c) return { error: 'nocode' }; if (c.user === id) return { error: 'self' };
    if (!name) return { name: this.name(c.user), already: this.areFriends(id, c.user) };
    this.setName(id, name); for (const [a, b] of [[id, c.user], [c.user, id]]) this.sql.exec('INSERT OR IGNORE INTO friends(a, b) VALUES(?, ?)', a, b); this.sql.exec('DELETE FROM codes WHERE code = ?', code); return { ok: true, name: this.name(c.user) };
  }
  friendDrop(id, other) { for (const [a, b] of [[id, other], [other, id]]) { this.sql.exec('DELETE FROM friends WHERE a = ? AND b = ?', a, b); this.sql.exec('DELETE FROM asks WHERE sender = ? AND user = ?', a, b); } return { ok: true }; }
  share(id, p) {
    const o = this.owner(p); if (o) return o === id ? { ok: true, old: true } : { error: 'taken' };
    if (this.one('SELECT count(*) AS n FROM projects WHERE owner = ?', id).n >= NAJ_PROJ) return { error: 'many' };
    this.sql.exec('INSERT INTO projects(id, owner) VALUES(?, ?)', p, id); this.sql.exec('INSERT INTO members(project, user, t) VALUES(?, ?, ?)', p, id, Date.now()); return { ok: true };
  }
  ask(id, p, to, title) {
    if (this.owner(p) !== id || !this.areFriends(id, to)) return { error: 'denied' }; if (!this.limit([['a:' + id, 100, DAY]])) return { error: 'limit' };
    if (this.one('SELECT 1 AS x FROM members WHERE project = ? AND user = ?', p, to)) return { ok: true };
    if (this.one('SELECT (SELECT count(*) FROM members WHERE project = ?) + (SELECT count(*) FROM asks WHERE project = ?) AS n', p, p).n >= NAJ_LJUDI) return { error: 'many' };
    this.sql.exec('INSERT OR REPLACE INTO asks(project, user, sender, title) VALUES(?, ?, ?, ?)', p, to, id, title); return { ok: true };
  }
  answer(id, p, yes) {
    if (!this.one('SELECT 1 AS x FROM asks WHERE project = ? AND user = ?', p, id)) return { error: 'gone' };
    this.sql.exec('DELETE FROM asks WHERE project = ? AND user = ?', p, id); if (yes) this.sql.exec('INSERT OR IGNORE INTO members(project, user, t) VALUES(?, ?, ?)', p, id, Date.now()); return { ok: true };
  }
  /* vlasnik miče druge, a svatko drugi može izaći sam */
  kick(id, p, who) {
    const o = this.owner(p); if (!o || who === o || (who !== id && id !== o)) return { error: 'denied' };
    this.sql.exec('DELETE FROM members WHERE project = ? AND user = ?', p, who); this.sql.exec('DELETE FROM asks WHERE project = ? AND user = ?', p, who); return { ok: true };
  }
  end(id, p) { if (this.owner(p) !== id) return { error: 'denied' }; this.drop(p); return { ok: true }; }
}

/* opis jedne izmjene za popis kopija */
const sto = (a, b, t) => { const d = b || a || {}, n = String(t || d.title || '').slice(0, 120);
  return { t: n, w: d.kind === 'wproj' ? (a && b ? 'projekt' : b ? 'pocetak' : 'brisan') : d.kind === 'wkom' ? (b ? 'komentar' : 'kombris') : !a ? 'novi' : !b ? 'brisan' : b.doneOn && !a.doneOn ? 'gotov' : !b.doneOn && a.doneOn ? 'vracen' : 'izmjena' }; };

/* Svaki korisnik ima svoju, odvojenu bazu. */
export class UserData extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.setup(); }
  setup() {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY, data TEXT, rev INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS docs_rev ON docs(rev);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS pushes(endpoint TEXT PRIMARY KEY, t INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS locks(task TEXT PRIMARY KEY, user TEXT NOT NULL, k TEXT NOT NULL, start INTEGER NOT NULL, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS copies(id INTEGER PRIMARY KEY AUTOINCREMENT, project TEXT NOT NULL, t INTEGER NOT NULL, user TEXT NOT NULL, what TEXT NOT NULL, title TEXT NOT NULL, tasks INTEGER NOT NULL, done INTEGER NOT NULL, size INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS copies_p ON copies(project, id);
      CREATE TABLE IF NOT EXISTS copydata(id INTEGER NOT NULL, part INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(id, part));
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
  async sync(since, changes) {
    if (changes.length && this.sql.databaseSize - this.photoBytes() - this.copyBytes() > 60e6) return { error: 'full' };
    const dir = new Map(), dok = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } }, proj = (id, d) => d?.kind === 'wproj' ? id : d?.kind === 'task' && d.cat === 'ps' && typeof d.project === 'string' ? d.project : '';
    const r = this.ctx.storage.transactionSync(() => {
      let rev = this.sql.exec("SELECT v FROM meta WHERE k = 'rev'").toArray()[0]?.v || 0;
      if (since > rev) since = 0;
      if (changes.length) {
        rev++; this.sql.exec("INSERT INTO meta(k, v) VALUES('rev', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", rev);
        for (const c of changes) {
          const old = this.sql.exec('SELECT data FROM docs WHERE id = ?', c.id).toArray()[0]?.data || null;
          if (old !== c.data) { const a = dok(old), b = dok(c.data); for (const pid of new Set([proj(c.id, a), proj(c.id, b)])) if (pid) { if (!dir.has(pid)) dir.set(pid, []); dir.get(pid).push(sto(proj(c.id, a) === pid ? a : null, proj(c.id, b) === pid ? b : null)); } }
          this.sql.exec('INSERT INTO docs(id, data, rev) VALUES(?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, rev = excluded.rev', c.id, c.data, rev);
        }
      }
      let rows = this.sql.exec('SELECT id, data, rev FROM docs WHERE rev > ? ORDER BY rev, id LIMIT 1001', since).toArray(), more = false;
      if (rows.length > 1000) { const last = rows[1000].rev; rows = rows.filter(r => r.rev < last); more = true; rev = rows[rows.length - 1].rev; }
      return { rev, more, docs: rows.map(r => ({ id: r.id, data: r.data })) };
    });
    for (const [pid, what] of dir) { const l = this.sql.exec("SELECT id, data FROM docs WHERE data IS NOT NULL AND (id = ? OR json_extract(data, '$.kind') = 'task' AND json_extract(data, '$.project') = ?)", pid, pid).toArray(), main = dok(l.find(x => x.id === pid)?.data); if (main?.kind === 'wproj' && !main.demo) await this.copy(pid, '', what, l); }
    return r;
  }
  /* ---- kopije projekta ---- */
  copyBytes() { return this.sql.exec('SELECT coalesce(sum(size), 0) AS n FROM copies').one().n; }
  async copy(pid, user, what, rows) {
    try {
      const d = rows.map(x => JSON.parse(x.data)), main = d[rows.findIndex(x => x.id === pid)], tl = d.filter(x => x.kind === 'task'), opis = JSON.stringify({ l: what.slice(0, 3), n: what.length });
      const id = this.sql.exec('INSERT INTO copies(project, t, user, what, title, tasks, done, size) VALUES(?, ?, ?, ?, ?, ?, ?, 0) RETURNING id', pid, Date.now(), user, opis, String(main?.title || '').slice(0, 200), tl.length, tl.filter(x => x.doneOn).length).one().id;
      const z = await gzip(JSON.stringify(rows.map(x => [x.id, x.data]))); this.ctx.storage.transactionSync(() => { for (let n = 0; n * DIO < z.length; n++) this.sql.exec('INSERT INTO copydata(id, part, data) VALUES(?, ?, ?)', id, n, z.slice(n * DIO, (n + 1) * DIO)); this.sql.exec('UPDATE copies SET size = ? WHERE id = ?', z.length, id); });
      this.copyTrim(pid);
    } catch (e) { console.error('kopija', e?.message); }
  }
  copyTrim(pid) {
    const cut = this.sql.exec('SELECT id FROM copies WHERE project = ? ORDER BY id DESC LIMIT 1 OFFSET ?', pid, KOP_BROJ - 1).toArray()[0]?.id || 0, del = ids => { for (const { id } of ids) { this.sql.exec('DELETE FROM copydata WHERE id = ?', id); this.sql.exec('DELETE FROM copies WHERE id = ?', id); } };
    if (cut) del(this.sql.exec('SELECT id FROM copies WHERE project = ? AND id < ? AND (t < ? OR id NOT IN (SELECT max(id) FROM copies WHERE project = ? GROUP BY t / 86400000))', pid, cut, Date.now() - KOP_DANA * DAY, pid).toArray());
    for (let n = 0; n < 500 && this.copyBytes() > KOP_MB; n++) { const o = this.sql.exec('SELECT id FROM copies WHERE id NOT IN (SELECT max(id) FROM copies GROUP BY project) ORDER BY id LIMIT 1').toArray(); if (!o.length) break; del(o); }
  }
  copyList(pid) { return this.sql.exec('SELECT id, t, user, what, tasks, done FROM copies WHERE project = ? AND size > 0 ORDER BY id DESC LIMIT 400', pid).toArray().map(x => ({ ...x, what: JSON.parse(x.what) })); }
  /* projekti kojih više nema, a kopija je ostala */
  copyGone() { return this.sql.exec('SELECT c.project, c.title, c.t, c.id FROM copies c JOIN (SELECT max(id) AS m FROM copies WHERE size > 0 GROUP BY project) x ON x.m = c.id LEFT JOIN docs d ON d.id = c.project AND d.data IS NOT NULL WHERE d.id IS NULL ORDER BY c.t DESC LIMIT 50').toArray(); }
  async copyRead(pid, id) {
    if (!this.sql.exec('SELECT 1 AS x FROM copies WHERE id = ? AND project = ? AND size > 0', id, pid).toArray().length) return null;
    const l = this.sql.exec('SELECT data FROM copydata WHERE id = ? ORDER BY part', id).toArray().map(x => new Uint8Array(x.data)), b = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of l) { b.set(x, o); o += x.length; } return JSON.parse(await gunzip(b));
  }
  copyExport() { const out = []; let n = 0; for (const c of this.sql.exec('SELECT * FROM copies WHERE size > 0 ORDER BY id DESC').toArray()) { n += c.size; if (n > 1.5e7) break; out.push({ ...c, parts: this.sql.exec('SELECT data FROM copydata WHERE id = ? ORDER BY part', c.id).toArray().map(x => x.data) }); } return out.reverse(); }
  copyImport(pid, list) { this.ctx.storage.transactionSync(() => { for (const c of list) { const id = this.sql.exec('INSERT INTO copies(project, t, user, what, title, tasks, done, size) VALUES(?, ?, ?, ?, ?, ?, ?, ?) RETURNING id', pid, c.t, c.user, c.what, c.title, c.tasks, c.done, c.size).one().id; c.parts.forEach((d, n) => this.sql.exec('INSERT INTO copydata(id, part, data) VALUES(?, ?, ?)', id, n, d)); } }); this.copyTrim(pid); }
  /* zajednički projekt na stanje iz kopije; i samo vraćanje je nova kopija, pa se može poništiti */
  async copyBack(user, pid, id) {
    const l = await this.copyRead(pid, id); if (!l) return { error: 'gone' }; if (this.locks().some(x => x.user !== user)) return { error: 'locked' };
    const ima = new Map(l); this.ctx.storage.transactionSync(() => {
      const rev = (this.sql.exec("SELECT v FROM meta WHERE k = 'rev'").toArray()[0]?.v || 0) + 1, put = (i, d) => this.sql.exec('INSERT INTO docs(id, data, rev) VALUES(?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, rev = excluded.rev', i, d, rev);
      for (const x of this.sql.exec('SELECT id, data FROM docs WHERE data IS NOT NULL').toArray()) if (!ima.has(x.id)) put(x.id, null); else if (ima.get(x.id) === x.data) ima.delete(x.id);
      for (const [i, d] of ima) put(i, d); this.sql.exec("INSERT INTO meta(k, v) VALUES('rev', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", rev); });
    await this.copy(pid, user, [{ w: 'vraceno', t: '' }], this.sql.exec('SELECT id, data FROM docs WHERE data IS NOT NULL').toArray()); return { ok: true };
  }
  /* ---- tko radi na kojem zadatku ---- */
  locks() { this.sql.exec('DELETE FROM locks WHERE until <= ?', Date.now()); return this.sql.exec('SELECT task, user, k, start, until FROM locks').toArray(); }
  lock(user, task, k) {
    const now = Date.now(), l = this.locks().find(x => x.task === task); if (l && l.user !== user) return { error: 'locked' };
    const d = this.sql.exec('SELECT data FROM docs WHERE id = ? AND data IS NOT NULL', task).toArray()[0]; if (!d || JSON.parse(d.data).kind !== 'task') return { error: 'gone' };
    if (l) { if (k === 'rad') this.sql.exec("UPDATE locks SET k = 'rad' WHERE task = ?", task); } else this.sql.exec('INSERT INTO locks(task, user, k, start, until) VALUES(?, ?, ?, ?, ?)', task, user, k, now, now + (this.env.LOCAL && +this.env.RAD_MS || RAD)); /* RAD_MS: samo za probu na računalu */
    return { ok: true, now, lock: this.locks().find(x => x.task === task) };
  }
  unlock(user, task) { if (task) this.sql.exec('DELETE FROM locks WHERE user = ? AND task = ?', user, task); else this.sql.exec('DELETE FROM locks WHERE user = ?', user); return { ok: true }; }
  /* baza jednog dijeljenog projekta (ime objekta počinje s 'p:'). Mijenjaju se samo poslana polja, pa dvoje ljudi može istovremeno uređivati isti zadatak. */
  async psync(user, owner, pid, since, changes) {
    const what = [], zak = new Map(this.locks().filter(l => l.user !== user).map(l => [l.task, l])), locked = [];
    const r = this.ctx.storage.transactionSync(() => {
      let rev = this.sql.exec("SELECT v FROM meta WHERE k = 'rev'").toArray()[0]?.v || 0; if (since > rev) since = 0;
      const naslovZ = id => { const d = typeof id === 'string' && this.sql.exec('SELECT data FROM docs WHERE id = ? AND data IS NOT NULL', id).toArray()[0]; return d ? JSON.parse(d.data).title : ''; }, back = new Set(), next = rev + 1, put = (id, o) => this.sql.exec('INSERT INTO docs(id, data, rev) VALUES(?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, rev = excluded.rev', id, o && JSON.stringify(o), next);
      let n = changes.length ? this.sql.exec('SELECT count(*) AS n FROM docs').one().n : 0, full = changes.length && this.sql.databaseSize - this.copyBytes() > 3e7;
      for (const c of changes) {
        const row = this.sql.exec('SELECT data FROM docs WHERE id = ?', c.id).toArray()[0], cur = row?.data ? JSON.parse(row.data) : null; back.add(c.id); if (zak.has(c.id)) { locked.push(c.id); continue; }
        if (c.del) {
          if (!cur || cur.kind === 'wproj' || cur.kind === 'wkom' && cur.by !== user && !owner) continue; put(c.id, null); what.push(sto(cur, null)); this.sql.exec('DELETE FROM locks WHERE task = ?', c.id);
          if (cur.kind === 'task') for (const k of this.sql.exec("SELECT id FROM docs WHERE data IS NOT NULL AND json_extract(data, '$.kind') = 'wkom' AND json_extract(data, '$.task') = ?", c.id).toArray()) put(k.id, null);
          rev = next; continue;
        }
        if (full) continue; let o;
        if (cur) { if (cur.kind === 'wkom') continue; o = { ...cur, ...samo(cur.kind, c.set || {}) }; for (const k of c.unset || []) if (POLJA[cur.kind].includes(k)) delete o[k]; }
        else { /* obrisano se ne vraća izmjenom, samo novim zapisom (npr. kad se zadatak vrati u projekt) */
          if (!c.kind || (c.kind === 'wproj') !== (c.id === pid) || ++n > NAJ_BROJ) continue; o = { ...samo(c.kind, c.set || {}), kind: c.kind }; if (c.kind === 'wkom') { o.by = user; o.at = Date.now(); } }
        const s = JSON.stringify(o); if (s.length > NAJ_DOK || row?.data === s) continue; put(c.id, o); rev = next; what.push(sto(cur, o, o.kind === 'wkom' && naslovZ(o.task)));
      }
      if (rev === next) this.sql.exec("INSERT INTO meta(k, v) VALUES('rev', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", rev);
      let rows = this.sql.exec('SELECT id, data, rev FROM docs WHERE rev > ? ORDER BY rev, id LIMIT 1001', since).toArray(), more = false;
      if (rows.length > 1000) { const last = rows[1000].rev, x = rows.filter(r => r.rev < last); if (x.length) { rows = x; more = true; rev = rows[rows.length - 1].rev; } else rows = this.sql.exec('SELECT id, data, rev FROM docs WHERE rev > ?', since).toArray(); }
      /* odbijena izmjena: vrati pravo stanje, da uređaj ne ostane na svojem */
      const have = new Set(rows.map(r => r.id)); for (const id of back) if (!have.has(id)) { const r = this.sql.exec('SELECT id, data FROM docs WHERE id = ?', id).toArray()[0]; rows.push(r || { id, data: null }); }
      return { rev, more, full, docs: rows.map(r => ({ id: r.id, data: r.data })) };
    });
    if (what.length) await this.copy(pid, user, what, this.sql.exec('SELECT id, data FROM docs WHERE data IS NOT NULL').toArray());
    return { ...r, locked, locks: this.locks(), now: Date.now() };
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
  /* podsjetnici: 'trening' i 'rad' (otvoren rad na zajedničkom zadatku). Kroz obavijest ne prolazi sadržaj, uređaj ga sam dohvati uz prijavu. */
  rem() { const r = JSON.parse(this.kv('rem') || '{}'); return r && typeof r.l === 'object' ? r : { l: {} }; }
  async remind(k, at, origin, title) { const r = this.rem(); r.origin = origin; if (at === null) delete r.l[k]; else r.l[k] = { at, title }; await this.remNext(r); return { ok: true }; }
  async remNext(r) { const l = Object.values(r.l); if (!l.length) { this.setKv('rem', null); await this.ctx.storage.deleteAlarm(); } else { this.setKv('rem', JSON.stringify(r)); await this.ctx.storage.setAlarm(Math.min(...l.map(x => x.at))); } }
  pushWhat() { return JSON.parse(this.kv('sto') || '{}'); }
  async alarm() {
    const r = this.rem(), now = Date.now() + 1000, due = Object.keys(r.l).filter(k => r.l[k].at <= now); for (const k of due) { this.setKv('sto', JSON.stringify({ k, title: r.l[k].title || '' })); delete r.l[k]; } await this.remNext(r); if (!due.length) return;
    const v = await this.vapid(), key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), part = o => b64(enc.encode(JSON.stringify(o)));
    for (const { endpoint } of this.sql.exec('SELECT endpoint FROM pushes').toArray()) try {
      const head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: r.origin }), sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)));
      const x = await fetch(endpoint, { method: 'POST', redirect: 'manual', headers: { authorization: `vapid t=${head}.${sig}, k=${v.pub}`, ttl: '1800', urgency: 'high', topic: due[due.length - 1] } });
      if (x.status === 404 || x.status === 410) this.pushDel(endpoint); else if (x.status >= 300) console.error('push', x.status);
    } catch (e) { console.error('push', e?.message); }
  }
  async wipe() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.setup(); }
}

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const setCookie = t => ({ 'set-cookie': `${COOKIE}=${t}; Path=/; Max-Age=${t ? SESSION / 1000 : 0}; HttpOnly; Secure; SameSite=Lax` });
const CODES = { locked: 423, limit: 429, denied: 403, taken: 409, gone: 404, nocode: 404, self: 400, many: 413, exists: 409, bad: 401, badcode: 401, full: 413 };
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
  if (path === 'delete') { if (!isKey(b.key)) return json({ error: 'input' }, 400); const r = await acc.remove(u.id, b.key); if (r.error) return out(r); for (const p of r.wipe) await eu(env.USERDATA).getByName('p:' + p).wipe(); await data.wipe(); return json({ ok: true }, 200, setCookie('')); }
  if (path === 'push/kljuc') return json({ key: await data.pushKey() });
  if (path === 'push/prijavi' || path === 'push/odjavi') {
    let p = null; try { p = new URL(b.endpoint); } catch { /* nije adresa */ }
    if (!p || b.endpoint.length > 1000 || !(p.protocol === 'https:' && !p.port && PUSH.test(p.hostname) || env.LOCAL && p.hostname === '127.0.0.1')) return json({ error: 'input' }, 400);
    return json(path === 'push/prijavi' ? await data.pushAdd(p.href) : await data.pushDel(p.href));
  }
  if (path === 'push/trening' || path === 'push/rad') { const at = b.at, now = Date.now(); return at === null || Number.isSafeInteger(at) && at < now + DAY ? json(await data.remind(path.slice(5), at === null ? null : Math.max(at, now + 1000), url.origin, typeof b.title === 'string' ? b.title.slice(0, 100) : '')) : json({ error: 'input' }, 400); }
  if (path === 'push/sto') return json(await data.pushWhat());
  if (path.startsWith('zajedno')) return zajedno(path.slice(8), b, u, acc, p => eu(env.USERDATA).getByName('p:' + p), data);
  /* kopije: zajednički projekt ih drži u svojoj bazi, a osobni u bazi korisnika */
  if (path === 'kopije' || path === 'kopija' || path === 'kopija/vrati') {
    if (path === 'kopije' && b.project === undefined) return json({ gone: await data.copyGone() });
    if (typeof b.project !== 'string' || !PID.test(b.project)) return json({ error: 'input' }, 400); const role = await acc.role(u.id, b.project), db = role ? eu(env.USERDATA).getByName('p:' + b.project) : data, id = b.id;
    if (path === 'kopije') return json({ copies: await db.copyList(b.project) });
    if (!Number.isSafeInteger(id)) return json({ error: 'input' }, 400);
    if (path === 'kopija') { const d = await db.copyRead(b.project, id); return d ? json({ docs: d }) : json({ error: 'gone' }, 404); }
    if (role !== 'vlasnik') return json({ error: 'denied' }, 403); const x = await db.copyBack(u.id, b.project, id); return json(x, x.error ? CODES[x.error] : 200);
  }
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

/* prijatelji i dijeljeni projekti; u svakom zahtjevu se iznova provjerava tko je član */
const izmjene = l => { if (!Array.isArray(l) || l.length > 400) return null; const out = []; for (const c of l) { if (!c || typeof c.id !== 'string' || !PID.test(c.id)) return null; if (c.del) { out.push({ id: c.id, del: true }); continue; }
  if (!c.set || typeof c.set !== 'object' || Array.isArray(c.set) || c.kind !== undefined && !Object.hasOwn(POLJA, c.kind)) return null; out.push({ id: c.id, kind: c.kind, set: c.set, unset: Array.isArray(c.unset) ? c.unset.slice(0, 20).map(String) : [] }); } return out; };
async function zajedno(path, b, u, acc, baza, data) {
  const r = x => json(x, x.error ? CODES[x.error] || 400 : 200), bad = json({ error: 'input' }, 400), name = typeof b.name === 'string' ? b.name.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, '').trim().slice(0, 40) : '', pid = typeof b.project === 'string' && PID.test(b.project) ? b.project : '', who = typeof b.who === 'string' && /^[\w-]{16}$/.test(b.who) ? b.who : '', title = typeof b.title === 'string' ? b.title.trim().slice(0, 200) : '';
  if (b.user !== u.id) return json({ error: 'user' }, 409);
  if (path === '') {
    const o = await acc.overview(u.id, name), want = new Map(); for (const p of Array.isArray(b.projects) ? b.projects.slice(0, 100) : []) { const c = izmjene(p?.changes || []); if (!c || typeof p.id !== 'string') return bad; want.set(p.id, { since: Number.isSafeInteger(p.since) && p.since >= 0 ? p.since : 0, c }); }
    await Promise.all(o.projects.slice(0, 45).map(async p => { const w = want.get(p.id) || { since: 0, c: [] }; Object.assign(p, await baza(p.id).psync(u.id, p.owner === u.id, p.id, w.since, w.c)); })); return json(o);
  }
  if (path === 'kod') return name ? r(await acc.friendCode(u.id, name)) : bad;
  if (path === 'prihvati') { const code = cleanCode(b.code); return code.length === 10 ? r(await acc.friendJoin(u.id, code, b.yes ? name : '')) : json({ error: 'nocode' }, 404); }
  if (path === 'makni') return who ? r(await acc.friendDrop(u.id, who)) : bad;
  if (!pid) return bad;
  if (path === 'podijeli') {
    const c = izmjene(b.changes); if (!c || !c.some(x => x.id === pid && x.kind === 'wproj')) return bad;
    const x = await acc.share(u.id, pid); if (x.error) return r(x); return json(await baza(pid).psync(u.id, true, pid, 0, c));
  }
  if (path === 'pozovi') return who && title ? r(await acc.ask(u.id, pid, who, title)) : bad;
  if (path === 'odgovori') return r(await acc.answer(u.id, pid, b.yes === true));
  if (path === 'izbaci') { if (!who) return bad; const x = await acc.kick(u.id, pid, who); if (!x.error) await baza(pid).unlock(who, null); return r(x); }
  /* početak i kraj rada na zadatku */
  if (path === 'radi') {
    if (typeof b.task !== 'string' || !PID.test(b.task)) return bad; if (!await acc.role(u.id, pid)) return json({ error: 'denied' }, 403);
    return r(b.stop === true ? await baza(pid).unlock(u.id, b.task) : await baza(pid).lock(u.id, b.task, b.k === 'rad' ? 'rad' : 'uredi'));
  }
  if (path === 'ugasi') {
    /* vlasnik dobije cijeli projekt natrag u svoju osobnu bazu, pa se zajednička briše */
    const o = await acc.overview(u.id, ''), p = o.projects.find(x => x.id === pid); if (!p || p.owner !== u.id) return json({ error: 'denied' }, 403);
    const all = []; let since = 0, more = true; while (more) { const s = await baza(pid).psync(u.id, true, pid, since, []); all.push(...s.docs); more = s.more; since = s.rev; }
    try { await data.copyImport(pid, await baza(pid).copyExport()); } catch (e) { console.error('kopije', e?.message); }
    const x = await acc.end(u.id, pid); if (x.error) return r(x); await baza(pid).wipe(); return json({ docs: all.filter(d => d.data) });
  }
  return json({ error: 'path' }, 404);
}
