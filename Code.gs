/* stupop backend v3 — วางทับ Code.gs เดิม แล้ว Deploy > Manage deployments > Edit > New version
 * (คงค่า SALT เดิมไว้! ถ้าเปลี่ยน ทุกคนจะล็อกอินไม่ได้)
 * เร็วขึ้น (ไม่บังคับ): Triggers > Add trigger > warm > Time-driven > ทุก 10 นาที */
const SALT = 'เปลี่ยนข้อความนี้ก่อนใช้งานจริง';
const H = { U: ['u', 'n', 'p', 't', 'ts', 'b', 'a', 'lk'], P: ['id', 'u', 'x', 'm', 'k', 'r', 'ts', 'w', 'e', 's', 'cw'], L: ['id', 'u', 'ts'], B: ['id', 'u', 'ts'], F: ['f', 't', 'ts'], M: ['id', 'f', 't', 'x', 'm', 'ts'] };
const SS = SpreadsheetApp.getActive(), TTL = 1800, WIN = 600000; // แก้ไขได้ภายใน 10 นาที
const WR = ['reg', 'post', 'like', 'send', 'upd', 'edit', 'del', 'cen', 'follow', 'bm'];

function sh(n) {
  let s = SS.getSheetByName(n);
  if (!s) { s = SS.insertSheet(n); s.appendRow(H[n]); }
  else if (s.getLastColumn() < H[n].length) s.getRange(1, 1, 1, H[n].length).setValues([H[n]]); // เพิ่มคอลัมน์ใหม่ให้ชีตเดิมอัตโนมัติ
  return s;
}
function cget(k) { const c = CacheService.getScriptCache(), n = c.get(k + '#'); if (!n) return null; const p = []; for (let i = 0; i < +n; i++) { const s = c.get(k + i); if (s == null) return null; p.push(s); } return JSON.parse(p.join('')); }
function bust(k) { CacheService.getScriptCache().remove(k + '#'); }
function cput(n, r) { try { const s = JSON.stringify(r), o = {}; let c = 0; if (s.length >= 300000) return bust(n); for (let i = 0; i < s.length; i += 30000) o[n + c++] = s.slice(i, i + 30000); o[n + '#'] = String(c); CacheService.getScriptCache().putAll(o, TTL); } catch (x) { bust(n); } }
function all(n, fresh) {
  let r = fresh ? null : cget(n); if (r) return r;
  const v = sh(n).getDataRange().getValues(), k = v.shift();
  r = v.map(row => { const o = {}; k.forEach((c, i) => o[c] = row[i]); return o; });
  cput(n, r); return r;
}
// เขียนแถวใหม่ + อัปเดตแคชทันที (ไม่ต้องอ่านชีตใหม่ทั้งก้อน → เร็วขึ้น)
function add(n, vals) { sh(n).appendRow(vals); const r = cget(n); if (r) { const o = {}; H[n].forEach((c, i) => o[c] = vals[i] === undefined ? '' : vals[i]); r.push(o); cput(n, r); } }
function dropRows(s, v, dead) { const keep = v.slice(1).filter(r => !dead[r[0]]); if (keep.length == v.length - 1) return; const w = v[0].length; s.getRange(2, 1, v.length - 1, w).clearContent(); if (keep.length) s.getRange(2, 1, keep.length, w).setValues(keep); }
function warm() { ['U', 'P', 'L', 'M', 'F', 'B'].forEach(n => all(n, 1)); }
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const hx = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + s).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
const id8 = () => Utilities.getUuid().slice(0, 8);
const has = (s, k) => String(s).toLowerCase().indexOf(k) > -1;
const sf = s => /^[=+\-@]/.test(s) ? '\u200b' + s : s; // กันสูตรชีต (formula injection)
const sid = s => /^[\w-]{1,12}$/.test(s) ? String(s) : '';
const mv = m => /^[iv]:[\w-]{10,60}$/.test(m) ? m : '';

function doPost(e) {
  const q = JSON.parse(e.postData.contents), w = WR.indexOf(q.a) > -1, l = LockService.getScriptLock();
  try { if (w) l.waitLock(20000); return out(run(q)); }
  catch (x) { return out({ e: 'เกิดข้อผิดพลาด: ' + x.message }); }
  finally { if (w) l.releaseLock(); }
}

// รวมโพสต์ + ยอดไลก์/รีโพสต์/อ้างอิง/คอมเมนต์ (k: p=โพสต์ r=รีโพสต์ q=อ้างอิง c=คอมเมนต์ · e=แก้ไขแล้ว)
function view(me, nm, ua) {
  const P = all('P'), c = { l: {}, r: {}, q: {}, c: {}, m: {}, rm: {}, bk: {} }, by = {};
  all('L').forEach(r => { c.l[r.id] = (c.l[r.id] || 0) + 1; if (r.u == me.u) c.m[r.id] = 1; });
  all('B').forEach(r => { if (r.u == me.u) c.bk[r.id] = 1; });
  P.forEach(r => { by[r.id] = r; if (r.k != 'p') { c[r.k][r.r] = (c[r.k][r.r] || 0) + 1; if (r.k == 'r' && r.u == me.u) c.rm[r.r] = 1; } });
  const f = r => ({ id: r.id, u: r.u, n: nm[r.u] || r.u, a: ua[r.u] || '', w: r.w || '', x: r.x, m: r.m, k: r.k, ts: r.ts, e: r.e ? 1 : 0, s: r.s ? 1 : 0, cw: r.cw || '', l: c.l[r.id] || 0, rp: c.r[r.id] || 0, q: c.q[r.id] || 0, c: c.c[r.id] || 0, lm: !!c.m[r.id], rm: !!c.rm[r.id], bm: !!c.bk[r.id] });
  const g = r => { const o = f(r); if (by[r.r]) o.o = f(by[r.r]); return o; };
  return { P, f, g, by };
}

function run(q) {
  const a = q.a, now = Date.now();
  if (a == 'reg') {
    if (!/^[a-z0-9_]{3,20}$/.test(q.u)) return { e: 'ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 _ (3-20 ตัว)' };
    const n = sf(String(q.n || '').trim().slice(0, 30));
    if (!n || String(q.p).length != 64) return { e: 'กรอกข้อมูลให้ครบ' };
    if (all('U', 1).some(r => r.u == q.u)) return { e: 'ชื่อผู้ใช้นี้ถูกใช้แล้ว' };
    const t = Utilities.getUuid(); add('U', [q.u, n, hx(q.p), t, now, '', '', '']);
    return { u: q.u, n: n, t: t, b: '', a: '', lk: '' };
  }
  if (a == 'login') {
    const r = all('U').find(r => r.u == q.u && r.p == hx(q.p));
    return r ? { u: r.u, n: r.n, t: r.t, b: r.b || '', a: r.a || '', lk: r.lk || '' } : { e: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
  }
  const U = all('U'), me = U.find(r => r.t && r.t == q.t);
  if (!me) return { e: 'auth' };
  const nm = {}, ua = {}; U.forEach(r => { nm[r.u] = r.n; ua[r.u] = r.a || ''; });

  if (a == 'feed') { // fl=1 → เฉพาะคนที่ติดตาม (และตัวเอง)
    const v = view(me, nm, ua); let P = v.P.filter(r => r.k != 'c');
    if (q.fl) { const fo = {}; all('F').forEach(r => { if (r.f == me.u) fo[r.t] = 1; }); fo[me.u] = 1; P = P.filter(r => fo[r.u]); }
    return { p: P.slice(-120).map(v.g) };
  }
  if (a == 'thread') {
    const v = view(me, nm, ua), r = v.by[q.id]; if (!r) return { e: 'ไม่พบโพสต์นี้' };
    return { p: v.g(r), c: v.P.filter(x => x.k == 'c' && x.r == q.id).map(v.f) };
  }
  if (a == 'prof') {
    const t = U.find(r => r.u == q.u); if (!t) return { e: 'ไม่พบผู้ใช้นี้' };
    const v = view(me, nm, ua);
    const F = all('F');
    return { u: t.u, n: t.n, fo: F.filter(r => r.t == t.u).length, fg: F.filter(r => r.f == t.u).length, fm: F.some(r => r.f == me.u && r.t == t.u), fb: F.some(r => r.f == t.u && r.t == me.u), b: t.b || '', a: t.a || '', lk: t.lk || '', ts: t.ts, p: v.P.filter(r => r.u == t.u && r.k != 'c').slice(-100).reverse().map(v.g) };
  }
  if (a == 'upd') { // โปรไฟล์: ชื่อ / ไบโอ / ลิงก์ / รูป (รูปส่งมาในฟิลด์ av ไม่ชนกับ a ที่เป็นชื่อคำสั่ง)
    const n = sf(String(q.n || '').trim().slice(0, 30)), b = sf(String(q.b || '').trim().slice(0, 160)),
      lk = String(q.lk || '').split(/\s+/).filter(s => /^https?:\/\/\S{4,200}$/.test(s)).slice(0, 5).join('\n'),
      av = /^i:[\w-]{10,60}$/.test(q.av) ? q.av : null;
    if (!n) return { e: 'กรอกชื่อ' };
    const s = sh('U'), v = s.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (v[i][0] == me.u) {
      const ar = av || v[i][6] || '';
      s.getRange(i + 1, 2).setValue(n); s.getRange(i + 1, 6, 1, 3).setValues([[b, ar, lk]]); bust('U');
      return { n: n, b: b, lk: lk, a: ar };
    }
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
    all('F').forEach(r => { if (r.t == me.u) o.push({ k: 'f', u: r.f, n: nm[r.f] || r.f, a: ua[r.f] || '', id: '', x: '', ts: +r.ts || 0 }); });
    P.forEach(r => { if (r.k == 'p' || r.u == me.u) return; const rep = r.k == 'c' && r.w && own[r.w] !== undefined; // ตอบกลับคอมเมนต์ของเรา
      if (rep || own[r.r] !== undefined) o.push({ k: rep ? 'w' : r.k, u: r.u, n: nm[r.u] || r.u, a: ua[r.u] || '', id: r.r, x: r.k == 'c' ? r.x : own[r.r], ts: r.ts }); });
    return { n: o.sort((a, b) => b.ts - a.ts).slice(0, 60) };
  }
  if (a == 'post') {
    const x = String(q.x || '').trim().slice(0, 300), k = ['r', 'q', 'c'].indexOf(q.k) > -1 ? q.k : 'p', r = sid(q.r), m = mv(q.m), w = sid(q.w).slice(0, 8), sn = m && q.sn ? 1 : '', cw = k == 'p' || k == 'q' ? sf(String(q.cw || '').trim().slice(0, 40)) : '';
    if (k != 'p' && !r) return { e: 'ไม่พบโพสต์ต้นทาง' };
    if (!x && !m && k != 'r') return { e: 'เขียนอะไรสักหน่อย' };
    if (k == 'r' && all('P').some(p => p.k == 'r' && p.r == r && p.u == me.u)) return { ok: 1 };
    add('P', [id8(), me.u, sf(x), m, k, k == 'p' ? '' : r, now, k == 'c' ? w : '', '', sn, cw]);
    return { ok: 1 };
  }
  if (a == 'edit') { // แก้ไขโพสต์/คอมเมนต์ของตัวเอง ภายใน 10 นาที
    const s = sh('P'), v = s.getDataRange().getValues(); let i = 1;
    while (i < v.length && !(v[i][0] == q.id && v[i][1] == me.u)) i++;
    if (i >= v.length) return { e: 'ไม่พบโพสต์หรือไม่มีสิทธิ์แก้ไข' };
    if (v[i][4] == 'r') return { e: 'รีโพสต์แก้ไขไม่ได้' };
    if (now - +v[i][6] > WIN + 5000) return { e: 'แก้ไขได้ภายใน 10 นาทีหลังโพสต์เท่านั้น' };
    const x = String(q.x || '').trim().slice(0, 300);
    if (!x && !v[i][3]) return { e: 'เขียนอะไรสักหน่อย' };
    s.getRange(i + 1, 3).setValue(sf(x)); s.getRange(i + 1, 9).setValue(1); bust('P');
    return { ok: 1, x: x };
  }
  if (a == 'del') { // ลบโพสต์/คอมเมนต์ของตัวเอง (ลบรีโพสต์ คอมเมนต์ และไลก์ที่ผูกอยู่ด้วย)
    const s = sh('P'), v = s.getDataRange().getValues();
    if (!v.some((r, i) => i && r[0] == q.id && r[1] == me.u)) return { e: 'ไม่พบโพสต์หรือไม่มีสิทธิ์ลบ' };
    const dead = {}; dead[q.id] = 1; let n;
    do { n = 0; v.forEach((r, i) => { if (i && !dead[r[0]] && (((r[4] == 'r' || r[4] == 'c') && dead[r[5]]) || (r[4] == 'c' && dead[r[7]]))) { dead[r[0]] = 1; n++; } }); } while (n);
    dropRows(s, v, dead); const l = sh('L'); dropRows(l, l.getDataRange().getValues(), dead); const b = sh('B'); dropRows(b, b.getDataRange().getValues(), dead); bust('B');
    bust('P'); bust('L'); return { ok: 1 };
  }
  if (a == 'cen') { // เซ็นเซอร์ภาพ (sn) / ซ่อนโพสต์ด้วยคำเตือน (cw) · เจ้าของทำได้ตลอด ไม่จำกัด 10 นาที
    const s = sh('P'), v = s.getDataRange().getValues(); let i = 1;
    while (i < v.length && !(v[i][0] == q.id && v[i][1] == me.u)) i++;
    if (i >= v.length) return { e: 'ไม่พบโพสต์หรือไม่มีสิทธิ์' };
    const sn = v[i][3] && q.sn ? 1 : '', cw = v[i][4] == 'r' || v[i][4] == 'c' ? '' : sf(String(q.cw || '').trim().slice(0, 40));
    s.getRange(i + 1, 10, 1, 2).setValues([[sn, cw]]); bust('P');
    return { ok: 1, s: sn ? 1 : 0, cw: cw };
  }
  if (a == 'follow') { // กดติดตาม / เลิกติดตาม (สลับสถานะ)
    const to = String(q.to || '');
    if (to == me.u || !U.some(r => r.u == to)) return { e: 'ไม่พบผู้ใช้นี้' };
    if (all('F').some(r => r.f == me.u && r.t == to)) {
      const s = sh('F'), v = s.getDataRange().getValues();
      for (let i = v.length - 1; i > 0; i--) if (v[i][0] == me.u && v[i][1] == to) { s.deleteRow(i + 1); bust('F'); return { on: 0 }; }
    }
    add('F', [me.u, to, now]); return { on: 1 };
  }
  if (a == 'fl') { // รายชื่อผู้ติดตาม (in) / กำลังติดตาม (out) ของ q.u
    const F = all('F'), out = q.k == 'out', key = out ? 'f' : 't', oth = out ? 't' : 'f', mine = {};
    F.forEach(r => { if (r.f == me.u) mine[r.t] = 1; });
    return { l: F.filter(r => r[key] == q.u).sort((x, y) => y.ts - x.ts).slice(0, 200).map(r => { const p = U.find(x => x.u == r[oth]); return p ? { u: p.u, n: p.n, b: p.b || '', a: p.a || '', fm: !!mine[p.u] } : null; }).filter(Boolean) };
  }
  if (a == 'bm') { // บันทึก / เลิกบันทึกโพสต์ (ส่วนตัว เห็นเฉพาะเจ้าของบัญชี)
    if (!sid(q.id)) return { e: 'ไม่ถูกต้อง' };
    if (all('B').some(r => r.id == q.id && r.u == me.u)) {
      const s = sh('B'), v = s.getDataRange().getValues();
      for (let i = v.length - 1; i > 0; i--) if (v[i][0] == q.id && v[i][1] == me.u) { s.deleteRow(i + 1); bust('B'); return { on: 0 }; }
    }
    if (!all('P').some(r => r.id == q.id && r.k != 'c')) return { e: 'ไม่พบโพสต์นี้' };
    add('B', [q.id, me.u, now]); return { on: 1 };
  }
  if (a == 'bms') {
    const v = view(me, nm, ua), ids = all('B').filter(r => r.u == me.u).sort((x, y) => y.ts - x.ts).map(r => r.id);
    return { p: ids.map(id => v.by[id]).filter(r => r && r.k != 'c').slice(0, 100).map(v.g) };
  }
  if (a == 'like') {
    if (!sid(q.id)) return { e: 'ไม่ถูกต้อง' };
    if (all('L').some(r => r.id == q.id && r.u == me.u)) {
      const s = sh('L'), v = s.getDataRange().getValues();
      for (let i = v.length - 1; i > 0; i--) if (v[i][0] == q.id && v[i][1] == me.u) { s.deleteRow(i + 1); bust('L'); return { on: 0 }; }
    }
    add('L', [q.id, me.u, now]); return { on: 1 };
  }
  if (a == 'up') {
    if (!/^(image|video)\/[\w.+-]{2,20}$/.test(q.ty)) return { e: 'ไฟล์ไม่รองรับ' };
    const it = DriveApp.getFoldersByName('stupop-media'), fo = it.hasNext() ? it.next() : DriveApp.createFolder('stupop-media');
    const f = fo.createFile(Utilities.newBlob(Utilities.base64Decode(q.d), q.ty, String(now)));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { id: f.getId() };
  }
  if (a == 'find') return { ok: U.some(r => r.u == q.u) };
  if (a == 'send') {
    if (!U.some(r => r.u == q.to)) return { e: 'ไม่พบผู้ใช้นี้' };
    add('M', [id8(), me.u, q.to, sf(String(q.x || '').slice(0, 1000)), mv(q.m), now]);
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
