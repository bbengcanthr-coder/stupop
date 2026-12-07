/* stupop backend v2 — วางทับ Code.gs เดิม แล้ว Deploy > Manage deployments > Edit > New version
 * (คงค่า SALT เดิมไว้! ถ้าเปลี่ยน ทุกคนจะล็อกอินไม่ได้) */
const SALT = 'เปลี่ยนข้อความนี้ก่อนใช้งานจริง';
const H = { U: ['u', 'n', 'p', 't', 'ts', 'b', 'a', 'lk'], P: ['id', 'u', 'x', 'm', 'k', 'r', 'ts', 'w'], L: ['id', 'u', 'ts'], M: ['id', 'f', 't', 'x', 'm', 'ts'] };
const SS = SpreadsheetApp.getActive();

function sh(n) {
  let s = SS.getSheetByName(n);
  if (!s) { s = SS.insertSheet(n); s.appendRow(H[n]); }
  else if (s.getLastColumn() < H[n].length) s.getRange(1, 1, 1, H[n].length).setValues([H[n]]); // เพิ่มคอลัมน์ใหม่ให้ชีตเดิมอัตโนมัติ
  return s;
}
function cget(k) { const c = CacheService.getScriptCache(), n = c.get(k + '#'); if (!n) return null; const p = []; for (let i = 0; i < +n; i++) { const s = c.get(k + i); if (s == null) return null; p.push(s); } return JSON.parse(p.join('')); }
function bust(k) { CacheService.getScriptCache().remove(k + '#'); }
function all(n, fresh) {
  let r = fresh ? null : cget(n); if (r) return r;
  const v = sh(n).getDataRange().getValues(), k = v.shift();
  r = v.map(row => { const o = {}; k.forEach((c, i) => o[c] = row[i]); return o; });
  try { const s = JSON.stringify(r), o = {}; let c = 0; if (s.length < 300000) { for (let i = 0; i < s.length; i += 30000) o[n + c++] = s.slice(i, i + 30000); o[n + '#'] = String(c); CacheService.getScriptCache().putAll(o, 300); } } catch (x) {}
  return r;
}
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const hx = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + s).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
const id8 = () => Utilities.getUuid().slice(0, 8);
const has = (s, k) => String(s).toLowerCase().indexOf(k) > -1;

function doPost(e) {
  const q = JSON.parse(e.postData.contents), w = ['reg', 'post', 'like', 'send', 'upd'].indexOf(q.a) > -1, l = LockService.getScriptLock();
  try { if (w) l.waitLock(20000); return out(run(q)); }
  catch (x) { return out({ e: 'เกิดข้อผิดพลาด: ' + x.message }); }
  finally { if (w) l.releaseLock(); }
}

// รวมโพสต์ + ยอดไลก์/รีโพสต์/อ้างอิง/คอมเมนต์ (k: p=โพสต์ r=รีโพสต์ q=อ้างอิง c=คอมเมนต์)
function view(me, nm, ua) {
  const P = all('P'), c = { l: {}, r: {}, q: {}, c: {}, m: {}, rm: {} }, by = {};
  all('L').forEach(r => { c.l[r.id] = (c.l[r.id] || 0) + 1; if (r.u == me.u) c.m[r.id] = 1; });
  P.forEach(r => { by[r.id] = r; if (r.k != 'p') { c[r.k][r.r] = (c[r.k][r.r] || 0) + 1; if (r.k == 'r' && r.u == me.u) c.rm[r.r] = 1; } });
  const f = r => ({ id: r.id, u: r.u, n: nm[r.u] || r.u, a: ua[r.u] || '', w: r.w || '', x: r.x, m: r.m, k: r.k, ts: r.ts, l: c.l[r.id] || 0, rp: c.r[r.id] || 0, q: c.q[r.id] || 0, c: c.c[r.id] || 0, lm: !!c.m[r.id], rm: !!c.rm[r.id] });
  const g = r => { const o = f(r); if (by[r.r]) o.o = f(by[r.r]); return o; };
  return { P, f, g, by };
}

function run(q) {
  const a = q.a, now = Date.now();
  if (a == 'reg') {
    if (!/^[a-z0-9_]{3,20}$/.test(q.u)) return { e: 'ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 _ (3-20 ตัว)' };
    const n = String(q.n || '').trim().slice(0, 30);
    if (!n || String(q.p).length != 64) return { e: 'กรอกข้อมูลให้ครบ' };
    if (all('U', 1).some(r => r.u == q.u)) return { e: 'ชื่อผู้ใช้นี้ถูกใช้แล้ว' };
    const t = Utilities.getUuid(); sh('U').appendRow([q.u, n, hx(q.p), t, now, '', '', '']); bust('U');
    return { u: q.u, n: n, t: t, b: '', a: '', lk: '' };
  }
  if (a == 'login') {
    const r = all('U').find(r => r.u == q.u && r.p == hx(q.p));
    return r ? { u: r.u, n: r.n, t: r.t, b: r.b || '', a: r.a || '', lk: r.lk || '' } : { e: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
  }
  const U = all('U'), me = U.find(r => r.t && r.t == q.t);
  if (!me) return { e: 'auth' };
  const nm = {}, ua = {}; U.forEach(r => { nm[r.u] = r.n; ua[r.u] = r.a || ''; });

  if (a == 'feed') { const v = view(me, nm, ua); return { p: v.P.filter(r => r.k != 'c').slice(-150).map(v.g) }; }
  if (a == 'thread') {
    const v = view(me, nm, ua), r = v.by[q.id]; if (!r) return { e: 'ไม่พบโพสต์นี้' };
    return { p: v.g(r), c: v.P.filter(x => x.k == 'c' && x.r == q.id).map(v.f) };
  }
  if (a == 'prof') {
    const t = U.find(r => r.u == q.u); if (!t) return { e: 'ไม่พบผู้ใช้นี้' };
    const v = view(me, nm, ua);
    return { u: t.u, n: t.n, b: t.b || '', a: t.a || '', lk: t.lk || '', ts: t.ts, p: v.P.filter(r => r.u == t.u && r.k != 'c').slice(-100).reverse().map(v.g) };
  }
  if (a == 'upd') {
    const n = String(q.n || '').trim().slice(0, 30), b = String(q.b || '').trim().slice(0, 160),
      lk = String(q.lk || '').split(/\s+/).filter(s => /^https?:\/\/\S{4,200}$/.test(s)).slice(0, 5).join('\n'),
      av = /^i:[\w-]{10,60}$/.test(q.a) ? q.a : null;
    if (!n) return { e: 'กรอกชื่อ' };
    const s = sh('U'), v = s.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] == me.u) { s.getRange(i + 1, 2).setValue(n); s.getRange(i + 1, 6).setValue(b); s.getRange(i + 1, 8).setValue(lk); if (av) s.getRange(i + 1, 7).setValue(av); bust('U'); return { n: n, b: b, lk: lk, a: av || v[i][6] || '' }; }
    return { e: 'ไม่พบผู้ใช้' };
  }
  if (a == 'search') {
    const s = String(q.s || '').toLowerCase().replace(/^@/, '').trim().slice(0, 40); if (!s) return { u: [], p: [] };
    const v = view(me, nm, ua);
    return {
      u: U.filter(r => has(r.u, s) || has(r.n, s)).slice(0, 15).map(r => ({ u: r.u, n: r.n, b: r.b || '', a: r.a || '' })),
      p: v.P.filter(r => (r.k == 'p' || r.k == 'q') && has(r.x, s)).slice(-30).reverse().map(v.g)
    };
  }
  if (a == 'notif') { // สร้างจากข้อมูลจริง: ไลก์ / รีโพสต์ / อ้างอิง / คอมเมนต์ ที่เกิดกับโพสต์ของเรา
    const P = all('P'), own = {}, o = []; P.forEach(r => { if (r.u == me.u) own[r.id] = r.x; });
    all('L').forEach(r => { if (own[r.id] !== undefined && r.u != me.u) o.push({ k: 'l', u: r.u, n: nm[r.u] || r.u, a: ua[r.u] || '', id: r.id, x: own[r.id], ts: +r.ts || 0 }); });
    P.forEach(r => { if (r.k == 'p' || r.u == me.u) return; const rep = r.k == 'c' && r.w && own[r.w] !== undefined; // ตอบกลับคอมเมนต์ของเรา
      if (rep || own[r.r] !== undefined) o.push({ k: rep ? 'w' : r.k, u: r.u, n: nm[r.u] || r.u, a: ua[r.u] || '', id: r.r, x: r.k == 'c' ? r.x : own[r.r], ts: r.ts }); });
    return { n: o.sort((a, b) => b.ts - a.ts).slice(0, 60) };
  }
  if (a == 'post') {
    const x = String(q.x || '').trim().slice(0, 300), k = ['r', 'q', 'c'].indexOf(q.k) > -1 ? q.k : 'p';
    if (!x && !q.m && k != 'r') return { e: 'เขียนอะไรสักหน่อย' };
    if (k == 'r' && all('P').some(r => r.k == 'r' && r.r == q.r && r.u == me.u)) return { ok: 1 };
    sh('P').appendRow([id8(), me.u, x, q.m || '', k, k == 'p' ? '' : q.r, now, k == 'c' && q.w ? String(q.w).slice(0, 8) : '']); bust('P');
    return { ok: 1 };
  }
  if (a == 'like') {
    const s = sh('L');
    if (all('L').some(r => r.id == q.id && r.u == me.u)) { // เช็กจากแคชก่อน ไม่ต้องอ่านทั้งชีตเวลากดไลก์ใหม่
      const v = s.getDataRange().getValues();
      for (let i = v.length - 1; i > 0; i--) if (v[i][0] == q.id && v[i][1] == me.u) { s.deleteRow(i + 1); bust('L'); return { on: 0 }; }
    }
    s.appendRow([q.id, me.u, now]); bust('L'); return { on: 1 };
  }
  if (a == 'up') {
    const it = DriveApp.getFoldersByName('stupop-media'), fo = it.hasNext() ? it.next() : DriveApp.createFolder('stupop-media');
    const f = fo.createFile(Utilities.newBlob(Utilities.base64Decode(q.d), q.ty, String(now)));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { id: f.getId() };
  }
  if (a == 'find') return { ok: U.some(r => r.u == q.u) };
  if (a == 'send') {
    if (!U.some(r => r.u == q.to)) return { e: 'ไม่พบผู้ใช้นี้' };
    sh('M').appendRow([id8(), me.u, q.to, String(q.x || '').slice(0, 1000), q.m || '', now]); bust('M');
    return { ok: 1 };
  }
  if (a == 'chat') return { m: all('M').filter(r => (r.f == me.u && r.t == q.to) || (r.f == q.to && r.t == me.u)).slice(-100) };
  if (a == 'inbox') {
    const g = {};
    all('M').forEach(r => { if (r.f == me.u || r.t == me.u) g[r.f == me.u ? r.t : r.f] = r; });
    return { c: Object.keys(g).map(p => ({ u: p, n: nm[p] || p, a: ua[p] || '', x: g[p].x || '📎 สื่อ', ts: g[p].ts })).sort((a, b) => b.ts - a.ts) };
  }
  return { e: 'ไม่รู้จักคำสั่ง' };
}
