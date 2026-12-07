const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const BASE = 'https://banan-bls.com/ControlPanel/';
const KEY = crypto.createHash('sha256').update(process.env.ENC_KEY || crypto.randomBytes(32)).digest();
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

// --- encryption: credentials live only inside an encrypted, httpOnly cookie; never returned or logged
function enc(obj) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv); const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url'); }
function dec(s) { try { const b = Buffer.from(s, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); } catch (e) { return null; } }

// --- Banan (plain HTTP form login, read-only)
async function req(url, jar, opt = {}) {
  const h = Object.assign({ 'User-Agent': 'Mozilla/5.0', Cookie: Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ') }, opt.headers || {});
  const r = await fetch(url, { redirect: 'manual', ...opt, headers: h, signal: AbortSignal.timeout(20000) });
  for (const c of (r.headers.getSetCookie ? r.headers.getSetCookie() : [])) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar[kv.slice(0, i).trim()] = kv.slice(i + 1); }
  return r;
}
async function follow(url, jar, opt) { let r = await req(url, jar, opt); for (let i = 0; i < 5 && r.status >= 300 && r.status < 400; i++) { r = await req(new URL(r.headers.get('location'), url).href, jar); } return r; }
const sessions = new Map();
async function login(u, p) {
  const jar = {}; await follow(BASE + 'login.php', jar);
  await follow(BASE + 'CheckUsers.php', jar, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ usermail: u, 'login-password': p }).toString() });
  const r = await follow(BASE + 'index.php', jar); const html = await r.text();
  if (!/تسجيل خروج/.test(html)) return null;
  return { jar, html };
}
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function parseHome(html) {
  const m = html.match(/مرحباً\s*([^<(]+)/) || html.match(/مـرحـباً\s*([^<(✋]+)/);
  const name = m ? strip(m[1]) : '';
  const day = (html.match(/جدول حصص اليوم \(([^)]+)\)/) || [])[1] || '';
  const today = [...html.matchAll(/lesson-number">\s*(\d+)\s*<\/span>\s*<span class="lesson-name">([^<]+)</g)].map(x => ({ n: +x[1], name: strip(x[2]) }));
  return { name, day, today };
}
function parseWeek(html) {
  const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']; const seen = {}, out = {};
  for (const m of html.matchAll(/getElementById\("Subject_D(\d)_No(\d+)_Or(\d+)"\)\.innerHTML = "([^"]*)"/g)) {
    const k = m[1] + '_' + m[2] + '_' + m[3]; if (seen[k]) continue;
    const g = html.match(new RegExp('getElementById\\("GradeClass_D' + m[1] + '_No' + m[2] + '_Or' + m[3] + '"\\)\\.innerHTML = "([^"]*)"'));
    seen[k] = 1; const d = days[+m[1] - 1] || ('يوم ' + m[1]); (out[d] = out[d] || []).push({ n: +m[2], subject: strip(m[4]), cls: strip(g ? g[1] : '') });
  }
  const o2 = {}; for (const d of days) if (out[d]) o2[d] = out[d].sort((a, b) => a.n - b.n); return o2;
}
async function data(u, p) {
  let s = sessions.get(u); if (!s || Date.now() - s.t > 600000) { const l = await login(u, p); if (!l) return null; s = { ...l, t: Date.now() }; sessions.set(u, s); }
  const home = parseHome((await (await follow(BASE + 'index.php', s.jar)).text()));
  if (!home.name) { sessions.delete(u); return null; }
  let week = {}; try { week = parseWeek(await (await follow(BASE + 'Services/TimeTable/TeacherTimeTable.php', s.jar)).text()); } catch (e) {}
  const dn = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Riyadh' })).getDay()];
  if (!home.today.length && week[dn]) home.today = week[dn].slice().sort((a, b) => a.n - b.n).map(x => ({ n: x.n, name: x.subject + ' - ' + x.cls }));
  if (!home.day) home.day = dn;
  return { ...home, week };
}
// --- tiny rate limit for login attempts
const hits = new Map(); function limited(ip) { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000); a.push(n); hits.set(ip, a); return a.length > 5; }
const cookie = (req, k) => ((req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(k + '=')) || '').slice(k.length + 1);
const body = r => new Promise(ok => { let b = ''; r.on('data', c => { b += c; if (b.length > 10000) r.destroy(); }); r.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { ok({}); } }); });
const json = (res, c, o, h = {}) => { res.writeHead(c, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...h }); res.end(JSON.stringify(o)); };
const CK = 'HttpOnly; Secure; SameSite=Lax; Path=/';

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  try {
    if (url === '/health') { res.end('ok'); return; }
    if (url === '/api/banan/link' && req.method === 'POST') {
      if (limited(req.socket.remoteAddress + (req.headers['x-forwarded-for'] || ''))) return json(res, 429, { error: 'many' });
      const { email, password } = await body(req); if (!email || !password) return json(res, 400, { error: 'missing' });
      const d = await data(String(email).trim(), String(password)); if (!d) return json(res, 401, { error: 'bad' });
      return json(res, 200, d, { 'Set-Cookie': `bn=${enc({ u: String(email).trim(), p: String(password) })}; Max-Age=2592000; ${CK}` });
    }
    if (url === '/api/banan/data') {
      const c = dec(cookie(req, 'bn')); if (!c) return json(res, 200, { linked: false });
      const d = await data(c.u, c.p); if (!d) return json(res, 200, { linked: false, expired: true }, { 'Set-Cookie': `bn=; Max-Age=0; ${CK}` });
      return json(res, 200, { linked: true, email: c.u, ...d });
    }
    if (url === '/api/teams/link' && req.method === 'POST') {
      const { email, password } = await body(req); if (!email || !password) return json(res, 400, { error: 'missing' });
      return json(res, 200, { linked: true, email: String(email).trim() }, { 'Set-Cookie': `tm=${enc({ u: String(email).trim(), p: String(password) })}; Max-Age=2592000; ${CK}` });
    }
    if (url === '/api/teams/status') { const c = dec(cookie(req, 'tm')); return json(res, 200, c ? { linked: true, email: c.u } : { linked: false }); }
    if (url === '/api/teams/unlink' && req.method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': `tm=; Max-Age=0; ${CK}` });
    if (url === '/api/banan/unlink' && req.method === 'POST') { const c = dec(cookie(req, 'bn')); if (c) sessions.delete(c.u); return json(res, 200, { ok: true }, { 'Set-Cookie': `bn=; Max-Age=0; ${CK}` }); }
  } catch (e) { return json(res, 502, { error: 'banan' }); }
  const f = path.join(__dirname, url === '/' ? 'index.html' : path.normalize(url).replace(/^(\.\.[\/\\])+/, ''));
  if (/server\.js|package\.json/.test(f)) { res.statusCode = 404; res.end('not found'); return; }
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end('not found'); return; } res.setHeader('Content-Type', types[path.extname(f)] || 'text/plain'); res.setHeader('Cache-Control', 'no-store'); res.end(d); });
}).listen(PORT, () => console.log('listening', PORT));
