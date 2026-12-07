/* stupop backend
 * 1) สร้าง Google Sheet ใหม่ > Extensions > Apps Script > วางไฟล์นี้
 * 2) เปลี่ยน SALT เป็นข้อความลับของคุณเอง
 * 3) Deploy > New deployment > Web app > Execute as: Me / Who has access: Anyone
 * 4) คัดลอก URL ที่ลงท้าย /exec ไปใส่ API ใน index.html
 */
const SALT = 'เปลี่ยนข้อความนี้ก่อนใช้งานจริง';
const H = { U: ['u', 'n', 'p', 't', 'ts'], P: ['id', 'u', 'x', 'm', 'k', 'r', 'ts'], L: ['id', 'u'], M: ['id', 'f', 't', 'x', 'm', 'ts'] };
const SS = SpreadsheetApp.getActive();

function sh(n) { let s = SS.getSheetByName(n); if (!s) { s = SS.insertSheet(n); s.appendRow(H[n]); } return s; }
function cget(k) { const c = CacheService.getScriptCache(), n = c.get(k + '#'); if (!n) return null; const p = []; for (let i = 0; i < +n; i++) { const s = c.get(k + i); if (s == null) return null; p.push(s); } return JSON.parse(p.join('')); }
function bust(k) { CacheService.getScriptCache().remove(k + '#'); }
function all(n, fresh) {
  let r = fresh ? null : cget(n); if (r) return r;
  const v = sh(n).getDataRange().getValues(), k = v.shift();
  r = v.map(row => { const o = {}; k.forEach((c, i) => o[c] = row[i]); return o; });
  try { const s = JSON.stringify(r), o = {}; let c = 0; if (s.length < 300000) { for (let i = 0; i < s.length; i += 30000) o[n + c++] = s.slice(i, i + 30000); o[n + '#'] = String(c); CacheService.getScriptCache().putAll(o, 20); } } catch (x) {}
  return r;
}
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const hx = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + s).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
const id8 = () => Utilities.getUuid().slice(0, 8);

function doPost(e) {
  const q = JSON.parse(e.postData.contents), w = ['reg', 'post', 'like', 'send'].indexOf(q.a) > -1, l = LockService.getScriptLock();
  try { if (w) l.waitLock(20000); return out(run(q)); }
  catch (x) { return out({ e: 'เกิดข้อผิดพลาด: ' + x.message }); }
  finally { if (w) l.releaseLock(); }
}

function run(q) {
  const a = q.a, now = Date.now();
  if (a == 'reg') {
    if (!/^[a-z0-9_]{3,20}$/.test(q.u)) return { e: 'ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 _ (3-20 ตัว)' };
    const n = String(q.n || '').trim().slice(0, 30);
    if (!n || String(q.p).length != 64) return { e: 'กรอกข้อมูลให้ครบ' };
    if (all('U', 1).some(r => r.u == q.u)) return { e: 'ชื่อผู้ใช้นี้ถูกใช้แล้ว' };
    const t = Utilities.getUuid(); sh('U').appendRow([q.u, n, hx(q.p), t, now]); bust('U');
    return { u: q.u, n: n, t: t };
  }
  if (a == 'login') {
    const r = all('U').find(r => r.u == q.u && r.p == hx(q.p));
    return r ? { u: r.u, n: r.n, t: r.t } : { e: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
  }
  const U = all('U'), me = U.find(r => r.t && r.t == q.t);
  if (!me) return { e: 'auth' };
  const nm = {}; U.forEach(r => nm[r.u] = r.n);

  if (a == 'feed') {
    const P = all('P'), c = { l: {}, r: {}, q: {}, m: {}, rm: {} }, by = {};
    all('L').forEach(r => { c.l[r.id] = (c.l[r.id] || 0) + 1; if (r.u == me.u) c.m[r.id] = 1; });
    P.forEach(r => { by[r.id] = r; if (r.k == 'r' || r.k == 'q') { c[r.k][r.r] = (c[r.k][r.r] || 0) + 1; if (r.k == 'r' && r.u == me.u) c.rm[r.r] = 1; } });
    const f = r => ({ id: r.id, u: r.u, n: nm[r.u] || r.u, x: r.x, m: r.m, k: r.k, ts: r.ts, l: c.l[r.id] || 0, rp: c.r[r.id] || 0, q: c.q[r.id] || 0, lm: !!c.m[r.id], rm: !!c.rm[r.id] });
    return { p: P.filter(r => !q.u || r.u == q.u).slice(-400).map(r => { const o = f(r); if (by[r.r]) o.o = f(by[r.r]); return o; }) };
  }
  if (a == 'post') {
    const x = String(q.x || '').trim().slice(0, 300), k = q.k == 'r' || q.k == 'q' ? q.k : 'p';
    if (!x && !q.m && k != 'r') return { e: 'เขียนอะไรสักหน่อย' };
    if (k == 'r' && all('P').some(r => r.k == 'r' && r.r == q.r && r.u == me.u)) return { ok: 1 };
    sh('P').appendRow([id8(), me.u, x, q.m || '', k, k == 'p' ? '' : q.r, now]); bust('P');
    return { ok: 1 };
  }
  if (a == 'like') {
    const s = sh('L'), v = s.getDataRange().getValues();
    for (let i = v.length - 1; i > 0; i--) if (v[i][0] == q.id && v[i][1] == me.u) { s.deleteRow(i + 1); bust('L'); return { on: 0 }; }
    s.appendRow([q.id, me.u]); bust('L'); return { on: 1 };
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
    return { c: Object.keys(g).map(p => ({ u: p, n: nm[p] || p, x: g[p].x || '📎 สื่อ', ts: g[p].ts })).sort((a, b) => b.ts - a.ts) };
  }
  return { e: 'ไม่รู้จักคำสั่ง' };
}
