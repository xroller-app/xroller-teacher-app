const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const PORT = process.env.PORT || 3000;
const BASE = 'https://banan-bls.com/ControlPanel/';
const KEY = crypto.createHash('sha256').update(process.env.ENC_KEY || crypto.randomBytes(32)).digest();
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
// --- gzip text responses so the first paint is fast on a slow link
function sendBuf(req, res, buf, type) {
  const ae = String(req.headers['accept-encoding'] || '');
  if (/\bgzip\b/.test(ae) && buf.length > 1024) {
    try {
      const gz = zlib.gzipSync(buf, { level: 6 });
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', type || 'application/octet-stream');
      res.setHeader('Content-Length', gz.length);
      return res.end(gz);
    } catch (e) {}
  }
  res.setHeader('Content-Type', type || 'application/octet-stream');
  res.setHeader('Content-Length', buf.length);
  return res.end(buf);
}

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

// --- Demo accounts (approved demo-login mode): fake data only, isolated from Banan, reversible. Salted SHA-256 hashes only; plaintext passwords live only in the owner's vault.
const DEMO = {
  'demo.teacher1@xroller.app': { name: 'حساب تجريبي ١', salt: '8133f37bf0575bcd47b39030c6300bf6', hash: 'f916eb5ac384b945b7d10d7f07cac07d83377bc850b68496c6a7be06e36c90ac' },
  'demo.teacher2@xroller.app': { name: 'حساب تجريبي ٢', salt: 'e78a143b708ad29cd51b3bae4b2250b6', hash: '025dd345d23a61edabdf1d46d2a00c4fe440f8b17bf0d2e13a21ac5e9aeab170' },
  'demo.qa@xroller.app': { name: 'حساب QA التجريبي', salt: '66b5dcaa80771b16c2bb4066891f0732', hash: 'c415f0d2efcdcee9262be0d5b40381eefadd7b50216fb39589103bb28fe7328a' },
};
const demoHash = (salt, pw) => crypto.createHash('sha256').update(salt + ':' + pw).digest('hex');
// Demo accounts come from the DEMO_ACCOUNTS_JSON env var: no credentials in the public repo.
// --- answer-key sanity for shared games: every question must mark the option that matches its answer
async function gamesList() {
  const ids = [];
  if (tdbState.on) {
    try {
      const r = await tdb("SELECT k FROM app_settings WHERE k LIKE 'game_%'");
      (r.rows || []).forEach(function (row) { const v = row[0] && row[0].value !== undefined ? row[0].value : row[0]; const s = String(v || ''); if (s.indexOf('game_') === 0) ids.push(s.slice(5)); });
    } catch (e) {}
  }
  try { const idx = (await kvGet('games_index')) || []; idx.forEach(function (x) { if (x && x.id && ids.indexOf(x.id) < 0) ids.push(x.id); }); } catch (e) {}
  return ids;
}
async function gamesAuditAll() {
  const ids = await gamesList();
  const rows = [];
  for (const id of ids) {
    const g = await kvGet('game_' + id);
    if (!g || !g.html) continue;
    const issues = gameKeyIssues(g.html);
    rows.push({ id: id, title: String(g.title || ''), issues: issues });
  }
  return rows;
}
async function gamesFixAll() {
  const rows = await gamesAuditAll();
  const fixed = [];
  for (const row of rows) {
    if (!row.issues.length) continue;
    const g = await kvGet('game_' + row.id); if (!g || !g.html) continue;
    let html = g.html, changed = 0;
    for (const it of row.issues) {
      if (typeof it.shouldBe !== 'number' || it.shouldBe < 0) continue;
      const find = 'a:"' + it.answer + '",c:' + (it.q ? '' : '');
      const re = new RegExp('a:"' + it.answer.replace(/[.*+?^${}()|[\]\\]/g, '\\function gameKeyIssues(html) {') + '",\\s*c:\\d+');
      const before = html;
      html = html.replace(re, 'a:"' + it.answer + '",c:' + it.shouldBe);
      if (html !== before) changed++;
    }
    if (changed) { await kvSet('game_' + row.id, { title: g.title, html: html, at: g.at, patched: new Date().toISOString() }); fixed.push(row.id); }
  }
  return fixed;
}
function gameKeyIssues(html) {
  const bad = [];
  const re = /a:"([^"]*)"\s*,\s*c:(\d+)\s*,\s*options:\[([^\]]*)\]/g;
  let m, i = 0;
  while ((m = re.exec(String(html)))) {
    i++;
    const ans = m[1], ci = parseInt(m[2], 10);
    const opts = m[3].split(',').map(function (x) { return x.trim().replace(/^["']|["']$/g, ''); });
    if (!opts[ci] || opts[ci] !== ans) bad.push({ q: i, answer: ans, marked: opts[ci] || '—', shouldBe: opts.indexOf(ans) });
  }
  return bad;
}
function demoAccounts() {
  try { const j = JSON.parse(process.env.DEMO_ACCOUNTS_JSON || '[]'); return Array.isArray(j) ? j : []; } catch (e) { return []; }
}
const DEMO_PAGE_TOKEN = 't-8f42bd6c1a';
function demoPageHtml(host) {
  const acc = demoAccounts();
  const roleAr = { admin: 'مدير', teacher: 'معلم', teacher2: 'معلم', student: 'طالب', parent: 'ولي أمر' };
  const rows = acc.map(function (x, i) {
    const em = String(x.email || ''), pw = String(x.pw || ''), nm = String(x.name || ''), rl = roleAr[String(x.role || '')] || String(x.role || '');
    return '<div class="row"><div class="hd"><span class="chip">' + rl + '</span><b>' + nm + '</b></div>'
      + '<div class="fld"><span class="lb">الإيميل</span><code dir="ltr">' + em + '</code><button onclick="cp(this,\'' + em + '\')">نسخ</button></div>'
      + '<div class="fld"><span class="lb">كلمة المرور</span><code dir="ltr">' + pw + '</code><button onclick="cp(this,\'' + pw + '\')">نسخ</button></div>'
      + '<div class="ft"><button onclick="cp(this,\'' + em + '\\n' + pw + '\')">نسخ الاتنين</button><a class="go" href="https://' + host + '/#/login" target="_blank">فتح صفحة الدخول</a></div></div>';
  }).join('');
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>حسابات التجربة</title><style>'
    + 'body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#0b1020;color:#e8ecf7;margin:0;padding:22px 14px 60px}'
    + 'h1{font-size:20px;margin:0 0 6px}.w{background:#3b1d1d;border:1px solid #a33;color:#ffd9d9;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.7;margin:12px 0 18px}'
    + '.row{background:#131a30;border:1px solid #22304f;border-radius:14px;padding:12px;margin-bottom:12px}'
    + '.hd{display:flex;gap:8px;align-items:center;margin-bottom:8px}.hd b{font-size:15px}'
    + '.chip{background:#2b3a63;color:#bcd0ff;border-radius:999px;padding:2px 10px;font-size:12px}'
    + '.fld{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}.lb{color:#93a2c4;font-size:12px;min-width:72px}'
    + 'code{background:#0b1020;border:1px solid #22304f;border-radius:8px;padding:5px 8px;font-size:13px;color:#d6e2ff}'
    + 'button{background:#3b4a7a;color:#fff;border:0;border-radius:8px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}'
    + '.ft{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.go{background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;padding:6px 12px;font-size:12px}'
    + '</style></head><body><h1>حسابات التجربة — X Roller</h1>'
    + '<div class="w">البيانات في كل الحسابات دي وهمية بالكامل — مفيش أي بيانات طلاب حقيقية، والحسابات دي مش بتوصل بنان ولا للكشف الحقيقي. متبعتش اللينك ده لحد غير اللي بتديله الحساب.</div>'
    + (rows || '<div class="row">مش متاح — حسابات التجربة مش متظبطة على السيرفر.</div>')
    + '<script>function cp(b,t){navigator.clipboard.writeText(t).then(function(){var o=b.textContent;b.textContent="اتنسخ ✓";setTimeout(function(){b.textContent=o},1200)})}<\/script>'
    + '</body></html>';
}


// --- Tasks screen (T505): parse TASK_TRACKER.md on demand; the tracker file stays the single source of truth
let tkCache = { mtime: 0, data: null };
function parseTasks() {
  try {
    const p = path.join(__dirname, 'TASK_TRACKER.md');
    const mt = fs.statSync(p).mtimeMs;
    if (tkCache.data && tkCache.mtime === mt) return tkCache.data;
    const md = fs.readFileSync(p, 'utf8');
    const modules = []; const counts = {}; let cur = null;
    for (const line of md.split('\n')) {
      const mh = line.match(/^## (MODULE .+)$/);
      if (mh) { cur = { name: mh[1], tasks: [] }; modules.push(cur); continue; }
      const t = line.match(/^- \[(.+?)\] (T\d+)\s*—\s*(.+)$/);
      if (t && cur) { cur.tasks.push({ id: t[2], st: t[1], t: t[3] }); counts[t[1]] = (counts[t[1]] || 0) + 1; }
    }
    tkCache = { mtime: mt, data: { modules, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) } };
    return tkCache.data;
  } catch (e) { return { modules: [], counts: {}, total: 0, error: true }; }
}
async function login(u, p) {
  const jar = {}; await follow(BASE + 'login.php', jar);
  await follow(BASE + 'CheckUsers.php', jar, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ usermail: u, 'login-password': p }).toString() });
  const r = await follow(BASE + 'index.php', jar); const html = await r.text();
  if (!/تسجيل خروج/.test(html)) return null;
  return { jar, html };
}

// --- Banan weekly plan: read the real grid, then one approved submit ---
function wpDecode(s) { return String(s || '').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); }
function wpFormFields(html) {
  const i = html.search(/<form[^>]*action="[^"]*WeeklyPlanAction\.php"/i);
  if (i < 0) return null;
  const j = html.indexOf('</form>', i);
  const seg = html.slice(i, j > 0 ? j : i + 40000);
  const fields = []; const re = /<(input|textarea)\b[^>]*>/gi; let m;
  while ((m = re.exec(seg))) {
    const tag = m[0];
    const nm = tag.match(/\bname="([^"]*)"/);
    if (!nm) continue;
    const vl = tag.match(/\bvalue="([^"]*)"/);
    fields.push({ n: nm[1], v: wpDecode(vl ? vl[1] : '') });
  }
  return fields;
}
function wpFieldsIn(seg) {
  const out = []; const re = /<(?:input|textarea)\b[^>]*>/gi; let m;
  while ((m = re.exec(seg))) {
    const t = m[0]; const nm = t.match(/\bname="([^"]*)"/); if (!nm) continue;
    const vl = t.match(/\bvalue="([^"]*)"/);
    out.push({ n: nm[1], v: wpDecode(vl ? vl[1] : '') });
  }
  return out;
}
function wpRowsHtml(html) {
  const i = html.search(/<form[^>]*action="[^"]*WeeklyPlanAction\.php"/i);
  if (i < 0) return [];
  const j = html.indexOf('</form>', i);
  const seg = html.slice(i, j > 0 ? j : i + 60000);
  const trs = seg.split(/<tr[\s>]/i).slice(1);
  const out = [];
  trs.forEach(function (tr) {
    const cw = tr.match(/name="ClassWork_(\d+)_(\d+)"/);
    if (!cw) return;
    const k = cw[1], g = cw[2];
    const fields = wpFieldsIn(tr); const by = {}; fields.forEach(function (f) { if (by[f.n] === undefined) by[f.n] = f.v; });
    const pick = function (pre) { const hit = fields.filter(function (f) { return f.n.indexOf(pre) === 0; })[0]; return hit ? hit.v : ''; };
    out.push({
      key: k + '_' + g,
      day: pick('DayCode_'),
      classCode: pick('ClassCode_'),
      sessionNo: pick('SessionNo_'),
      label: strip(tr).slice(0, 60),
      classWork: by['ClassWork_' + k + '_' + g] || '',
      homeWork: by['HomeWork_' + k + '_' + g] || '',
      notes: by['Notes_' + k + '_' + g] || ''
    });
  });
  return out;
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
  let alerts = 0, forum = { groups: 0, withMsgs: 0 };
  try { const a = await (await follow(BASE + 'AjaxPages/ShowCountAlertAjax1.php', s.jar)).text(); alerts = parseInt(a.trim(), 10) || 0; } catch (e) {}
  try { const f = await (await follow(BASE + 'Services/CommunicationForums/CommunicationForumTeacher.php', s.jar)).text();
    const f2 = f.replace(/<script[\s\S]*?<\/script>/g, ''); const g = new Set([...f2.matchAll(/قسم البنين \(([^)]*)\)/g)].map(m => m[1].trim())).size, nm = (f2.match(/لا توجد رسائل بعد/g) || []).length;
    forum = { groups: g, withMsgs: Math.max(0, g - nm) }; } catch (e) {}
  return { ...home, week, alerts, forum };
}
// --- Banan read-only reports mirror (session/performance style reports)
const SVC = BASE + 'Services/SessionManagement/';
async function sess(u, p) { let s = sessions.get(u); if (!s || Date.now() - s.t > 600000) { const l = await login(u, p); if (!l) return null; s = { ...l, t: Date.now() }; sessions.set(u, s); } return s; }
function opts(html, re) { return [...html.matchAll(re)].map(m => ({ v: m[1], t: strip(m[2]) })).filter(x => x.v); }
async function reportMeta(u, p) {
  const s = await sess(u, p); if (!s) return null;
  if (s.meta && Date.now() - s.meta.t < 600000) return s.meta.d;
  const page = await (await follow(SVC + 'SessionManageRep.php', s.jar)).text();
  const tc = (page.match(/ShowSubjectClasses\(this\.value,'(\d+)'/) || [])[1] || '';
  const terms = opts(page, /<option value="(\d+)"[^>]*>([^<]*\u0627\u0644\u0641\u0635\u0644[^<]*)</g);
  const subjects = opts(page, /<option value="(\d+)"[^>]*>([^<]+)</g).filter(x => /science/i.test(x.t));
  const classes = {};
  for (const sj of subjects) {
    try { const t = await (await follow(SVC + 'AjaxPages/ShowSubjectClasses.php?SubjectCode=' + sj.v + '&TeacherCode=' + tc + '&TermId=1', s.jar)).text(); classes[sj.v] = opts(t, /<option value=(\d+)>([^<]+)</g); } catch (e) { classes[sj.v] = []; }
  }
  const d = { terms, subjects, classes };
  sessions.set(u, { ...s, meta: { d, t: Date.now() } });
  return d;
}
function parseExcelTable(h) {
  const m = h.match(/<table[^>]*id="exceltable"[\s\S]*?<\/table>/); if (!m) return null;
  const rows = [...m[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(c => strip(c[1])));
  const title = rows[0] ? (rows[0][0] || '') : '';
  const columns = rows[1] || [];
  return { title, columns, rows: rows.slice(2).filter(r => r.length > 1).slice(0, 200) };
}
async function reportSession(u, p, term, subject, cls) {
  const s = await sess(u, p); if (!s) return null;
  const page = await (await follow(SVC + 'SessionManageRep.php', s.jar)).text();
  const csrf = (page.match(/name="csrf_token"\s+value="([^"]+)"/) || page.match(/value="([0-9a-f]{40,})"\s+name="csrf_token"/) || [])[1];
  if (!csrf) return null;
  const params = new URLSearchParams({ csrf_token: csrf, TermId: String(term), SubjectCode: String(subject), ClassCode: String(cls), btnsubmit: '' });
  const r = await req(SVC + 'SessionManageRep.php', s.jar, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params.toString() });
  return parseExcelTable(await r.text());
}
// --- activity log (in-memory; persists until restart; permanent storage needs a tiny free DB)

// --- AI assistant proxy (provider-agnostic: the key lives only in env, never in the frontend)
const AI_MODEL = process.env.AI_MODEL || 'openai/gpt-oss-120b';
const AI_SYS = 'أنت «مساعد المعلم» في موقع أ/ سيد جعفر، معلم الساينس (Science). أجب بالعربية الواضحة والبسيطة وبشكل عملي ومختصر. قواعد ثابتة: كل ما تكتبه مسودة يراجعها المعلم قبل الاستخدام؛ لا تدّعي أبداً أنك أرسلت شيئاً لطالب أو ولي أمر؛ لا تكتب في منصة بنان؛ استخدم المصطلحات العلمية بالإنجليزية مع شرحها بالعربية؛ في رسائل أولياء الأمور اكتب English أولاً ثم العربية واختم دائماً بـ«مع تحياتي / أ / سيد جعفر / معلم الساينس»؛ لا تستخدم كلمة «العلوم» بل «الساينس (Science)»؛ أجب بلغة سؤال المعلم (إن سأل بالعربية فأجب بالعربية الكاملة لا بالإنجليزية وحدها)؛ التزم بموضوع الطلب بدقة: التأخر (late) غير الغياب (absent) والحضور غير الانصراف؛ إن لم تكن متأكداً من معلومة قل ذلك بوضوح؛ إذا طلب المعلم لغة محددة صراحة (مثل «بالعربية فقط» أو «English only») فالتزم بها حرفياً في كل الرد؛ التوقيع «مع تحياتي / أ / سيد جعفر / معلم الساينس» يُستخدم فقط في الرسائل الموجهة لأولياء الأمور ولا يُضاف أبداً للإجابات أو المعلومات العادية؛ عناوين الأقسام والنقاط بالعربية دائماً، والإنجليزية فقط للمصطلحات العلمية بين قوسين.';
const aiHits = new Map();
const aiStats = { calls: 0, ok: 0, err: 0, truncated: 0, latencyMsSum: 0, lastLatencyMs: 0, since: new Date().toLocaleString('en-GB', { timeZone: 'Asia/Riyadh' }) };
function aiLimited(ip) { const n = Date.now(), a = (aiHits.get(ip) || []).filter(t => n - t < 3600000); a.push(n); aiHits.set(ip, a); return a.length > 30; }
function looksRefusal(t) {
  const s = String(t || '').toLowerCase();
  return /i'm sorry|i am sorry|cannot help|can't help|unable to help|as an ai|لا أستطيع المساعدة|لا يمكنني المساعدة|أعتذر/.test(s) && s.length < 400;
}
async function aiChatOnce(msgs, ctx, model) {
  const gk = process.env.GEMINI_API_KEY;
  if (gk) {
    const gsys = AI_SYS + (ctx && ctx.screen ? '\nسياق المعلم الآن: شاشة «' + String(ctx.screen).slice(0, 60) + '»' : '');
    const gm = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const contents = msgs.slice(-10).map(function (m) { return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content) }] }; });
    try {
      const gr = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + gm + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gk },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: gsys }] }, contents: contents, generationConfig: { maxOutputTokens: 4096, temperature: 0.7 } }),
        signal: AbortSignal.timeout(40000)
      });
      if (gr.status === 429) return { err: 'busy' };
      const gj = await gr.json().catch(function () { return null; });
      const gt = gj && gj.candidates && gj.candidates[0] && gj.candidates[0].content && gj.candidates[0].content.parts ? gj.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('') : '';
      if (!gr.ok || !gt) return { err: 'api', detail: gj && gj.error && gj.error.status ? String(gj.error.status) : '' };
      if (looksRefusal(gt)) return { err: 'refused', text: String(gt) };
      return { text: String(gt), provider: 'gemini' };
    } catch (e) { return { err: 'api', detail: 'net' }; }
  }
  const key = process.env.GROQ_API_KEY; if (!key) return { err: 'nokey' };
  const sys = AI_SYS + (ctx && ctx.screen ? '\nسياق المعلم الآن: شاشة «' + String(ctx.screen).slice(0, 60) + '»' : '');
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model, messages: [{ role: 'system', content: sys }, ...msgs.slice(-10)], max_tokens: 8000, reasoning_effort: 'low' }), signal: AbortSignal.timeout(40000) });
  if (r.status === 429) return { err: 'busy' };
  const j = await r.json().catch(() => null);
  const t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!r.ok || !t) return { err: 'api' };
  if (looksRefusal(t)) return { err: 'refused', text: String(t) };
  return { text: String(t) };
}
async function aiChat(msgs, ctx) {
  const key = process.env.GROQ_API_KEY; if (!key) return { err: 'nokey' };
  const sys = AI_SYS + (ctx && ctx.screen ? '\nسياق المعلم الآن: شاشة «' + String(ctx.screen).slice(0, 60) + '»' + (ctx.day ? '، اليوم: ' + String(ctx.day).slice(0, 20) : '') + (ctx.classes ? '، حصص اليوم: ' + String(ctx.classes).slice(0, 200) : '') + '.' : '');
  const t0 = Date.now();
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: AI_MODEL, messages: [{ role: 'system', content: sys }, ...msgs.slice(-10)], max_tokens: 8000, reasoning_effort: 'low' }), signal: AbortSignal.timeout(40000) });
    if (r.status === 429) { aiStats.calls++; aiStats.err++; return { err: 'busy' }; }
    const j = await r.json().catch(() => null);
    const t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    const fin = j && j.choices && j.choices[0] && j.choices[0].finish_reason;
    if (!r.ok || !t) { aiStats.calls++; aiStats.err++; return { err: 'api' }; }
    const lat = Date.now() - t0; aiStats.calls++; aiStats.ok++; aiStats.latencyMsSum += lat; aiStats.lastLatencyMs = lat; if (fin === 'length') aiStats.truncated++;
    return { text: t, truncated: fin === 'length' };
  } catch (e) { aiStats.calls++; aiStats.err++; return { err: 'api' }; }
}

const actlog = [];
// --- permanent storage: Turso over HTTPS (no npm dependency). Falls back to memory when env is missing or Turso is unreachable.
const TURSO_HOST = (process.env.TURSO_URL || '').replace(/^libsql:\/\//, '').replace(/^https?:\/\//, '').replace(/\/$/, '');
const tdbState = { on: !!(TURSO_HOST && process.env.TURSO_TOKEN), ok: false, lastErr: '', writes: 0 };
async function tdb(sql, args) {
  if (!tdbState.on) throw new Error('no-turso');
  const r = await fetch('https://' + TURSO_HOST + '/v2/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.TURSO_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql, args: (args || []).map(v => ({ type: 'text', value: String(v) })) } }, { type: 'close' }] }) });
  const j = await r.json();
  const e = j && j.results && j.results[0];
  if (!r.ok || !e || e.type !== 'ok') throw new Error('turso ' + r.status + ' ' + JSON.stringify(e && e.error || j).slice(0, 120));
  return e.response.result;
}
async function tdbInit() {
  if (!tdbState.on) return;
  try {
    await tdb('CREATE TABLE IF NOT EXISTS activity_log (id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, who TEXT, what TEXT)');
    const r = await tdb('SELECT t, who, what FROM activity_log ORDER BY id DESC LIMIT 200');
    if (!actlog.length) for (const row of r.rows) actlog.push({ t: row[0].value, who: row[1].value, what: row[2].value });
    tdbState.ok = true; tdbState.lastErr = '';
    logEv('system', 'بدء تشغيل الخادم (قاعدة Turso متصلة)');
  } catch (e) { tdbState.ok = false; tdbState.lastErr = String(e.message || e).slice(0, 160); }
}
function logEv(u, what) {
  const ev = { t: new Date().toLocaleString('en-GB', { timeZone: 'Asia/Riyadh' }), who: (u || '').replace(/(.{3}).+(@.+)/, '$1***$2'), what };
  actlog.unshift(ev); if (actlog.length > 200) actlog.pop();
  if (tdbState.on) tdb('INSERT INTO activity_log (t, who, what) VALUES (?, ?, ?)', [ev.t, ev.who, ev.what]).then(() => { tdbState.writes++; tdbState.ok = true; }).catch(e => { tdbState.ok = false; tdbState.lastErr = String(e.message || e).slice(0, 160); });
}
// --- tiny rate limit for login attempts
const hits = new Map(); function limited(ip) { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000); a.push(n); hits.set(ip, a); return a.length > 5; }
const cookie = (req, k) => ((req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(k + '=')) || '').slice(k.length + 1);
const body = (r, lim = 10000) => new Promise(ok => { let b = ''; r.on('data', c => { b += c; if (b.length > lim) r.destroy(); }); r.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { ok({}); } }); });
const json = (res, c, o, h = {}) => { res.writeHead(c, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...h }); res.end(JSON.stringify(o)); };
const CK = 'HttpOnly; Secure; SameSite=Lax; Path=/';

const memKV = {};
async function kvGet(k) { if (!tdbState.on) return memKV[k] || null; try { const r = await tdb('SELECT v FROM app_settings WHERE k=?', [k]); return r.rows[0] ? JSON.parse(r.rows[0][0].value) : null; } catch (e) { return memKV[k] || null; } }
async function kvSet(k, v) { memKV[k] = v; if (!tdbState.on) return; try { await tdb('CREATE TABLE IF NOT EXISTS app_settings (k TEXT PRIMARY KEY, v TEXT)'); await tdb('INSERT OR REPLACE INTO app_settings (k, v) VALUES (?, ?)', [k, JSON.stringify(v)]); tdbState.writes++; } catch (e) { tdbState.lastErr = String(e.message || e).slice(0, 120); } }
const bigBody = (r, cap) => new Promise(ok => { let b = ''; r.on('data', c => { b += c; if (b.length > cap) { r.destroy(); ok({}); } }); r.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { ok({}); } }); });
const SEC_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' };
const OWNER_USER = (process.env.OWNER_USER || '').trim().toLowerCase(), OWNER_HASH = process.env.OWNER_HASH || '';
const SESS = new Map();
const AUTO = { on: false, updated: null };
async function sessLoad() {
  try {
    const m = await kvGet('sessions');
    if (!m || typeof m !== 'object') return;
    const now = Date.now();
    Object.keys(m).forEach(function (k) { const v = m[k]; if (v && v.exp > now) SESS.set(k, v); });
  } catch (e) {}
}
function sessSave() {
  try { const o = {}; SESS.forEach(function (v, k) { o[k] = v; }); kvSet('sessions', o); } catch (e) {}
}
setTimeout(sessLoad, 2500).unref();
async function autoLoad() { if (!tdbState.on) return; try { await tdb('CREATE TABLE IF NOT EXISTS app_settings (k TEXT PRIMARY KEY, v TEXT)'); const r = await tdb("SELECT v FROM app_settings WHERE k='autojoin'"); if (r.rows[0]) { const j = JSON.parse(r.rows[0][0].value); AUTO.on = !!j.on; AUTO.updated = j.updated || null; } } catch (e) {} }
setTimeout(autoLoad, 3000).unref();
function bkOk(req) { const bk = process.env.BACKUP_KEY || '', got = String(req.headers['x-backup-key'] || ''); return bk.length >= 24 && got.length === bk.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(bk)); }
const JOBS = {};
function bgJob(name, everyMs, fn) { JOBS[name] = { everyMs, runs: 0, last: null, err: '' }; const run = () => { try { fn(); JOBS[name].runs++; JOBS[name].last = new Date().toISOString(); JOBS[name].err = ''; } catch (e) { JOBS[name].err = String(e.message || e).slice(0, 80); } }; setInterval(run, everyMs).unref(); setTimeout(run, 2000).unref(); }
bgJob('sessions-cleanup', 600000, () => { const n = Date.now(); let dropped = 0; for (const [k, v] of SESS) if (v.exp < n) { SESS.delete(k); dropped++; } if (dropped) sessSave(); for (const [k, a] of hits) if (!a.some(t => n - t < 60000)) hits.delete(k); });
function ownerOk(u, p) {
  const [salt, h] = OWNER_HASH.split(':'); const x = crypto.scryptSync(String(p), salt || 'x', 32), y = Buffer.from(h || '', 'hex');
  const okH = y.length === 32 && crypto.timingSafeEqual(x, y); return okH && String(u).trim().toLowerCase() === OWNER_USER;
}
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
async function ownerAuthRec() {
  const o = await kvGet('owner_auth');
  if (o && o.salt && o.hash) return o;
  const [salt, h] = String(OWNER_HASH || '').split(':');
  return { salt: salt || 'x', hash: h || '' };
}
const OWNER_ALIASES = ['sayedahmed45511@gmail.com'];
async function ownerOk2(u, p) {
  if (!OWNER_USER) return false;
  let uu = String(u || '').trim().toLowerCase();
  if (OWNER_ALIASES.indexOf(uu) >= 0) uu = OWNER_USER;
  if (uu !== OWNER_USER) return false;
  const a = await ownerAuthRec();
  const y = Buffer.from(a.hash || '', 'hex');
  if (y.length !== 32) return false;
  const x = crypto.scryptSync(String(p || ''), a.salt || 'x', 32);
  return crypto.timingSafeEqual(x, y);
}
function rcHash(c) { return crypto.scryptSync(String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), 'xr-rc', 32).toString('hex'); }
function newRc() { const b = crypto.randomBytes(10); let t = ''; for (let i = 0; i < 10; i++) t += B32[b[i] % 32]; return t.slice(0, 5) + '-' + t.slice(5); }
function pwOk(p) { return typeof p === 'string' && p.length >= 8 && p.length <= 200; }
async function setOwnerPassword(p) {
  const salt = crypto.randomBytes(16).toString('hex');
  await kvSet('owner_auth', { salt: salt, hash: crypto.scryptSync(String(p), salt, 32).toString('hex'), at: new Date().toISOString() });
}
function authSess(req) { const c = dec(cookie(req, 'xs')); if (!c || !c.sid) return null; const s = SESS.get(c.sid); if (!s || s.exp < Date.now()) { SESS.delete(c.sid); return null; } return { sid: c.sid, s }; }
http.createServer(async (req, res) => {
  let url = req.url.split('?')[0];
  if (url.startsWith('/api/v1/')) { url = '/api/' + url.slice(8); res.setHeader('X-API-Version', '1'); }
    // --- one-time owner login link: /t/<token>, valid 60 minutes, single use
    if (url.indexOf('/t/') === 0 && req.method === 'GET') {
      const token = url.slice(3).replace(/[^a-f0-9]/gi, '').slice(0, 64);
      const page = function (title, msg) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><style>body{font-family:system-ui,sans-serif;background:#0b1020;color:#e8eaf2;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}div{max-width:460px;padding:28px;border:1px solid #2a3350;border-radius:16px;text-align:center;background:#121a30}h1{font-size:20px;margin:0 0 10px}p{color:#9aa4c0;line-height:1.7;margin:0}a{display:inline-block;margin-top:16px;color:#0b1020;background:#f5c451;padding:10px 18px;border-radius:10px;text-decoration:none}</style></head><body><div><h1>' + title + '</h1><p>' + msg + '</p><a href="/#/login">صفحة الدخول</a></div></body></html>');
      };
      const links = (await kvGet('magic_links')) || {};
      const rec = links[token];
      if (!rec) return page('الرابط غير صالح', 'الرابط ده مش موجود. اطلب رابط جديد من المالك.');
      if (rec.used) return page('الرابط مستخدم بالفعل', 'الرابط ده اتستخدم قبل كده، وبيشتغل مرة واحدة بس. اطلب رابط جديد.');
      if (Number(rec.exp) < Date.now()) return page('انتهت صلاحية الرابط', 'الرابط صالح لمدة ساعة واحدة من وقت إنشائه. اطلب رابط جديد.');
      rec.used = true;
      rec.usedAt = new Date().toISOString();
      rec.ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').slice(0, 60);
      rec.ua = String(req.headers['user-agent'] || '').slice(0, 120);
      links[token] = rec;
      await kvSet('magic_links', links);
      const sid = crypto.randomBytes(16).toString('hex');
      const now = Date.now();
      SESS.set(sid, { t: now, o: 1, ua: rec.ua.slice(0, 70), exp: now + 8 * 3600 * 1000 });
      sessSave();
      logEv('owner', 'دخول برابط مؤقت · IP ' + rec.ip + ' · ' + rec.ua);
      res.writeHead(302, { 'Set-Cookie': 'xs=' + enc({ sid }) + '; Max-Age=28800; ' + CK, Location: '/#/today', 'Cache-Control': 'no-store' });
      return res.end();
    }  // --- every /api/* route requires the owner session except these public ones.
  // Anything that reads the teacher's Banan account, roster, settings or finance stays owner-only.
  const PUBLIC_API = { '/api/auth/login': 1, '/api/auth/status': 1, '/api/auth/logout': 1, '/api/demo/login': 1, '/api/demo/status': 1, '/api/demo/logout': 1, '/api/auth/recovery/status': 1, '/api/auth/recovery/use': 1, '/api/health': 1, '/api/sys/health': 1 };
  if (url.indexOf('/api/') === 0 && !PUBLIC_API[url] && !bkOk(req)) {
    const _ga = authSess(req);
    if (!(_ga && _ga.s && _ga.s.o === 1)) {
      const _dmq = dec(cookie(req, 'dm'));
      const DEMO_OK = ['/api/settings', '/api/doctor/checks', '/api/teams/status', '/api/exceptions', '/api/roster', '/api/roster/stats', '/api/ai/health', '/api/ai/test', '/api/ai/chat', '/api/banan/messages', '/api/banan/cred', '/api/banan/report/meta', '/api/banan/data'];
      if (!(_dmq && _dmq.demo && DEMO_OK.indexOf(url) >= 0)) return json(res, 401, { error: 'auth' });
    }
  }
    // --- DEMO DATA LAYER: demo sessions get clearly fake data, never the teacher's real data
    if (url.indexOf('/api/') === 0 && !bkOk(req)) {
      const _dm = dec(cookie(req, 'dm'));
      const _isOwnerNow = (function () { try { const a = authSess(req); return !!(a && a.s && a.s.o === 1); } catch (e) { return false; } })();
      if (_dm && _dm.demo && !_isOwnerNow) {
        const DRO = String(_dm.role || 'teacher');
        const names = ['أحمد محمد', 'سارة خالد', 'عمر علي', 'ليان فهد', 'يوسف ناصر', 'نور سعد', 'مها عبدالله', 'خالد سعيد'];
        const demoStudents = names.map(function (n, i) { return { id: 'demo' + i, name: n, cls: '5/1', grade: 'الخامس الابتدائي', phone: '', notes: '', demo: true }; });
        if (url === '/api/settings' && req.method === 'GET') return json(res, 200, { late: 5, absent: 15, demo: true });
        if (url === '/api/doctor/checks') return json(res, 200, { demo: true, items: [
          { id: 'demo', name: 'وضع تجريبي', ok: true, detail: 'كل الفحوصات هنا على بيانات وهمية', fix: null },
          { id: 'banan', name: 'منصة بنان', ok: true, detail: 'ربط وهمي — لا يقرأ حساب حقيقي', fix: null },
          { id: 'ai', name: 'المساعد', ok: true, detail: 'يعمل في الوضع التجريبي بردود وهمية', fix: null }
        ] });
        if (url === '/api/teams/status') return json(res, 200, { linked: false, demo: true });
        if (url === '/api/exceptions') {
          if (req.method === 'GET') return json(res, 200, { count: 0, items: [], demo: true });
          return json(res, 200, { ok: true, demo: true });
        }
        if (url === '/api/roster/stats') return json(res, 200, { imported: true, count: demoStudents.length, grades: [{ name: 'الخامس الابتدائي', count: demoStudents.length }], classes: [{ name: '5/1', count: demoStudents.length }], flagged: 0, demo: true });
        if (url === '/api/roster') return json(res, 200, { imported: true, total: demoStudents.length, page: 1, pages: 1, rows: demoStudents, demo: true });
        if (url === '/api/ai/health') return json(res, 200, { ok: true, provider: 'demo', model: 'demo', demo: true });
        if (url === '/api/ai/test' && req.method === 'POST') return json(res, 200, { ok: true, text: 'وضع تجريبي — الردود وهمية.', demo: true });
        if (url === '/api/ai/chat' && req.method === 'POST') return json(res, 200, { text: 'وضع تجريبي: المساعد هنا بيرد بردود وهمية بس، ومش بيقرأ أي بيانات حقيقية. جرّب في حساب المالك عشان الردود الحقيقية.', demo: true });
        if (url === '/api/banan/cred') return json(res, 200, { linked: false, demo: true });
        if (url === '/api/banan/data') {
          const DEMO_BANAN = (function () {
            const dn = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Riyadh' })).getDay()];
            const cls = ['الخامس /1ت', 'الرابع /2', 'السادس /1'];
            const today = cls.map(function (c, i) { return { n: i + 1, name: 'الساينس (Science) - ' + c }; });
            const week = {};
            week[dn] = cls.map(function (c, i) { return { n: i + 1, subject: 'الساينس (Science)', cls: c }; });
            return { name: 'أ. سيد جعفر (تجريبي)', day: dn, today: today, week: week, alerts: 3, forum: { groups: 2, withMsgs: 1 } };
          })();
          return json(res, 200, Object.assign({ linked: true, demo: true, email: 'demo@xroller.app' }, DEMO_BANAN));
        }
        if (url === '/api/banan/messages') return json(res, 200, { linked: true, demo: true, groups: [
          { id: 'g1', name: 'الصف الخامس /1 (تجريبي)', unread: 2, last: 'سؤال عن الواجب' },
          { id: 'g2', name: 'أولياء أمور 4/2 (تجريبي)', unread: 0, last: 'شكراً يا أستاذ' }
        ] });
        if (url === '/api/banan/report/meta' && req.method === 'POST') return json(res, 200, { linked: true, demo: true, classes: [{ id: '5/1', name: 'الخامس /1 (تجريبي)' }], subjects: [{ id: 'sci', name: 'الساينس' }] });
      }
    }
  for (const k in SEC_HEADERS) res.setHeader(k, SEC_HEADERS[k]);
  try {
    if (url === '/health') { res.end('ok'); return; }
    if (url === '/api/banan/link' && req.method === 'POST') {
      if (limited(req.socket.remoteAddress + (req.headers['x-forwarded-for'] || ''))) return json(res, 429, { error: 'many' });
      const { email, password } = await body(req); if (!email || !password) return json(res, 400, { error: 'missing' });
      const d = await data(String(email).trim(), String(password)); if (!d) return json(res, 401, { error: 'bad' });
      logEv(String(email).trim(), 'ربط حساب بنان');
      return json(res, 200, d, { 'Set-Cookie': `bn=${enc({ u: String(email).trim(), p: String(password) })}; Max-Age=2592000; ${CK}` });
    }
    if (url === '/api/banan/data') {
      let c = dec(cookie(req, 'bn')), fromStore = false;
      if (!c) { const raw = await kvGet('banan_cred'); c = raw ? dec(raw) : null; fromStore = !!c; }
      if (!c) return json(res, 200, { linked: false, reason: 'no-credentials' });
      const d = await data(c.u, c.p);
      if (!d) return fromStore
        ? json(res, 200, { linked: false, connected: true, reason: 'banan-read-failed', email: c.u })
        : json(res, 200, { linked: false, expired: true, reason: 'banan-read-failed' }, { 'Set-Cookie': `bn=; Max-Age=0; ${CK}` });
      return json(res, 200, { linked: true, email: c.u, ...d });
    }
    if (url === '/api/teams/link' && req.method === 'POST') {
      const { email, password } = await body(req); if (!email || !password) return json(res, 400, { error: 'missing' });
      return json(res, 200, { linked: true, email: String(email).trim() }, { 'Set-Cookie': `tm=${enc({ u: String(email).trim(), p: String(password) })}; Max-Age=2592000; ${CK}` });
    }
    if (url === '/api/teams/status') { const c = dec(cookie(req, 'tm')); return json(res, 200, c ? { linked: true, email: c.u } : { linked: false }); }
    if (url === '/api/teams/unlink' && req.method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': `tm=; Max-Age=0; ${CK}` });
    if (url === '/api/demo/login' && req.method === 'POST') {
      if (limited(req.socket.remoteAddress + (req.headers['x-forwarded-for'] || ''))) return json(res, 429, { error: 'many' });
      const { email, password } = await body(req); if (!email || !password) return json(res, 400, { error: 'missing' });
      const cm = (await kvGet('closed_users')) || {};
      const ck = String(email).trim().toLowerCase();
      if (cm[ck] && cm[ck].until && cm[ck].until > Date.now()) return json(res, 403, { error: 'closed', daysLeft: Math.ceil((cm[ck].until - Date.now()) / 86400000) });
      const em = String(email).trim().toLowerCase(), pw = String(password);
      const envAcc = demoAccounts().filter(function (x) { return x && String(x.email || '').toLowerCase() === em; })[0] || null;
      let accName = '', accRole = 'teacher', pass = false;
      if (envAcc) {
        const h1 = crypto.createHash('sha256').update(pw).digest(), h2 = crypto.createHash('sha256').update(String(envAcc.pw || '')).digest();
        pass = crypto.timingSafeEqual(h1, h2);
        accName = String(envAcc.name || 'حساب تجريبي'); accRole = String(envAcc.role || 'teacher');
      } else {
        const a = DEMO[em];
        const h = a ? demoHash(a.salt, pw) : crypto.createHash('sha256').update('x').digest('hex');
        pass = !!(a && h === a.hash); accName = a ? a.name : ''; accRole = 'teacher';
      }
      if (!pass) return json(res, 401, { error: 'bad' });
      logEv(em, 'دخول تجريبي (وضع وهمي)');
      return json(res, 200, { ok: true, name: accName, role: accRole }, { 'Set-Cookie': `dm=${enc({ u: em, name: accName, role: accRole, demo: true })}; Max-Age=28800; ${CK}` });
    }
    if (url === '/api/demo/status') { const c = dec(cookie(req, 'dm')); return json(res, 200, c && c.demo ? { demo: true, name: c.name, role: c.role || 'teacher' } : { demo: false }); }
    if (url === '/api/demo/logout' && req.method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': `dm=; Max-Age=0; ${CK}` });
    if (url === '/api/tasks') { const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' }); return json(res, 200, parseTasks()); }
    const T0 = global.__xrT0 || (global.__xrT0 = Date.now());
    if (url === '/api/auth/login' && req.method === 'POST') {
      const ip = req.socket.remoteAddress + (req.headers['x-forwarded-for'] || '');
      if (limited(ip)) return json(res, 429, { error: 'many' });
      const { email, password } = await body(req);
      if (!email || !password) return json(res, 400, { error: 'missing' });
      if (!OWNER_USER) return json(res, 503, { error: 'not-configured' });
      const _em = String(email).trim().toLowerCase(), _pw = String(password);
      const _env = demoAccounts().filter(function (x) { return x && String(x.email || '').toLowerCase() === _em; })[0] || null;
      if (_env) {
        const _h1 = crypto.createHash('sha256').update(_pw).digest(), _h2 = crypto.createHash('sha256').update(String(_env.pw || '')).digest();
        if (!crypto.timingSafeEqual(_h1, _h2)) { logEv(_em, 'محاولة دخول فاشلة'); return json(res, 401, { error: 'bad' }); }
        logEv(_em, 'دخول تجريبي (وضع وهمي)');
        return json(res, 200, { ok: true, demo: true, name: String(_env.name || 'حساب تجريبي'), role: String(_env.role || 'teacher') },
          { 'Set-Cookie': `dm=${enc({ u: _em, name: String(_env.name || ''), role: String(_env.role || 'teacher'), demo: true })}; Max-Age=28800; ${CK}` });
      }
      if (!(await ownerOk2(email, password))) { logEv('owner', 'محاولة دخول فاشلة'); return json(res, 401, { error: 'bad' }); }
      const sid = crypto.randomBytes(16).toString('hex'), now = Date.now();
      SESS.set(sid, { t: now, o: 1, ua: String(req.headers['user-agent'] || '').slice(0, 70), exp: now + 8 * 3600 * 1000 });
      sessSave();
      logEv('owner', 'دخول المالك');
      return json(res, 200, { ok: true }, { 'Set-Cookie': [`xs=${enc({ sid })}; Max-Age=28800; ${CK}`, `dm=; Max-Age=0; ${CK}`] });
    }
    if (url === '/api/auth/magic' && req.method === 'POST') {
      const _m = authSess(req);
      if (!(_m && _m.s && _m.s.o === 1)) return json(res, 401, { error: 'auth' });
      const token = crypto.randomBytes(24).toString('hex');
      const now = Date.now();
      const links = (await kvGet('magic_links')) || {};
      Object.keys(links).forEach(function (k) { const v = links[k]; if (!v || Number(v.exp) < now || v.used) delete links[k]; });
      links[token] = { exp: now + 60 * 60 * 1000, used: false, at: new Date().toISOString() };
      await kvSet('magic_links', links);
      logEv('owner', 'إنشاء رابط دخول مؤقت');
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'xroller-teacher-app.onrender.com');
      return json(res, 200, { ok: true, url: 'https://' + host + '/t/' + token, expiresInMin: 60 });
    }
    if (url === '/api/auth/status') { const a = authSess(req); return json(res, 200, a ? { auth: true, user: 'owner', expiresInMin: Math.round((a.s.exp - Date.now()) / 60000) } : { auth: false }); }
    if (url === '/api/auth/logout' && req.method === 'POST') { const a = authSess(req); if (a) { SESS.delete(a.sid); sessSave(); logEv('owner', 'خروج المالك'); } return json(res, 200, { ok: true }, { 'Set-Cookie': `xs=; Max-Age=0; ${CK}` }); }
    if (url === '/api/auth/sessions') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      return json(res, 200, { sessions: [...SESS.entries()].filter(([, v]) => v.exp > Date.now()).map(([k, v]) => ({ id: k.slice(0, 6), since: new Date(v.t).toISOString(), device: v.ua, current: k === a.sid })) });
    }
    if (url === '/api/auth/revoke-all' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      for (const k of [...SESS.keys()]) if (k !== a.sid) SESS.delete(k);
      sessSave();
      logEv('owner', 'إنهاء كل الجلسات الأخرى'); return json(res, 200, { ok: true });
    }
    if (url === '/api/activity/export') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const out = JSON.stringify({ exportedAt: new Date().toISOString(), count: actlog.length, events: actlog }, null, 1);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="activity-log.json"', 'Cache-Control': 'no-store' });
      return res.end(out);
    }
    if (url === '/api/activity') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      return json(res, 200, { events: actlog.slice(0, 200) });
    }
    if (url === '/api/auth/history') {
      const aO = authSess(req); if (!(aO && aO.s && aO.s.o === 1)) return json(res, 401, { error: 'auth' });
      return json(res, 200, { events: actlog.filter(e => /دخول المالك|خروج المالك|محاولة دخول فاشلة|إنهاء كل/.test(e.what)).slice(0, 50) });
    }

    /* ---- Account recovery without any paid service: one-time backup codes,
       stored only as scrypt hashes, plus a password change from an active session.
       No SMS, no email provider, no third party. */
    if (url === '/api/auth/recovery/status') {
      const aO = authSess(req); if (!(aO && aO.s && aO.s.o === 1)) return json(res, 401, { error: 'auth' });
      const rc = (await kvGet('recovery_codes')) || null;
      const codes = (rc && Array.isArray(rc.codes)) ? rc.codes : [];
      return json(res, 200, { generated: !!codes.length, at: rc ? rc.at : null, remaining: codes.filter(c => !c.used).length, total: codes.length });
    }
    if (url === '/api/auth/recovery/setup' && req.method === 'POST') {
      const aO = authSess(req); if (!(aO && aO.s && aO.s.o === 1)) return json(res, 401, { error: 'auth' });
      const codes = [], recs = [];
      for (let i = 0; i < 10; i++) { const c = newRc(); codes.push(c); recs.push({ h: rcHash(c), used: false, at: null }); }
      await kvSet('recovery_codes', { at: new Date().toISOString(), codes: recs });
      logEv('owner', 'إنشاء أكواد استرجاع جديدة (10)');
      return json(res, 200, { ok: true, codes: codes });
    }
    if (url === '/api/auth/recovery/use' && req.method === 'POST') {
      const ip = req.socket.remoteAddress + (req.headers['x-forwarded-for'] || '');
      if (limited(ip)) return json(res, 429, { error: 'many' });
      const b = await body(req);
      const code = String(b.code || '').trim(), np = String(b.password || '');
      if (!code || !pwOk(np)) return json(res, 400, { error: 'missing' });
      const rc = (await kvGet('recovery_codes')) || null;
      const codes = (rc && Array.isArray(rc.codes)) ? rc.codes : [];
      const want = Buffer.from(rcHash(code), 'hex');
      let idx = -1;
      for (let i = 0; i < codes.length; i++) { const c = codes[i]; if (c.used) continue; const got = Buffer.from(String(c.h || ''), 'hex'); if (got.length === want.length && crypto.timingSafeEqual(got, want)) { idx = i; break; } }
      if (idx < 0) { logEv('owner', 'محاولة استرجاع بكود غير صالح'); return json(res, 401, { error: 'bad-code' }); }
      codes[idx].used = true; codes[idx].at = new Date().toISOString();
      await kvSet('recovery_codes', { at: rc.at, codes: codes });
      await setOwnerPassword(np);
      for (const k of [...SESS.keys()]) SESS.delete(k);
      sessSave();
      logEv('owner', 'استرجاع الحساب بكود احتياطي + كلمة مرور جديدة');
      return json(res, 200, { ok: true, remaining: codes.filter(c => !c.used).length });
    }
    if (url === '/api/auth/password' && req.method === 'POST') {
      const aO = authSess(req); if (!(aO && aO.s && aO.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req);
      const cur = String(b.current || ''), np = String(b.next || '');
      if (!pwOk(np)) return json(res, 400, { error: 'weak' });
      if (!(await ownerOk2(OWNER_USER, cur))) return json(res, 401, { error: 'bad' });
      await setOwnerPassword(np);
      logEv('owner', 'تغيير كلمة المرور');
      return json(res, 200, { ok: true });
    }
    if (url === '/api/auto/state') { if (!authSess(req) && !bkOk(req)) return json(res, 401, { error: 'auth' }); return json(res, 200, { autoJoin: AUTO.on, updated: AUTO.updated }); }
    if (url === '/api/auto/join' && req.method === 'POST') {
      const aO = authSess(req); if (!(aO && aO.s && aO.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req); AUTO.on = b.on === true; AUTO.updated = new Date().toISOString();
      if (tdbState.on) tdb('INSERT OR REPLACE INTO app_settings (k, v) VALUES (?, ?)', ['autojoin', JSON.stringify({ on: AUTO.on, updated: AUTO.updated })]).catch(() => {});
      logEv('owner', AUTO.on ? 'تشغيل الدخول التلقائي للحصص' : 'إيقاف الدخول التلقائي للحصص');
      return json(res, 200, { autoJoin: AUTO.on, updated: AUTO.updated });
    }
    if (url === '/api/sys/backup') {
      const bk = process.env.BACKUP_KEY || '';
      const got = String(req.headers['x-backup-key'] || '');
      const okKey = bk.length >= 24 && got.length === bk.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(bk));
      if (!okKey) return json(res, 403, { error: 'forbidden' });
      if (!tdbState.on) return json(res, 503, { error: 'no-turso' });
      try { const r = await tdb('SELECT id, t, who, what FROM activity_log ORDER BY id ASC'); return json(res, 200, { exportedAt: new Date().toISOString(), table: 'activity_log', columns: ['id', 't', 'who', 'what'], rows: r.rows.map(x => x.map(c => c && c.value !== undefined ? c.value : null)), count: r.rows.length }); }
      catch (e) { return json(res, 500, { error: 'export-failed' }); }
    }
    if (url === '/api/sys/health') {
      const m = process.memoryUsage();
      return json(res, 200, { jobs: JOBS, apiVersion: 1, ok: true, uptimeSec: Math.round((Date.now() - T0) / 1000), memMB: Math.round(m.rss / 1048576), node: process.version, aiConfigured: !!process.env.GROQ_API_KEY, model: AI_MODEL, freePlanSleep: true,
        db: { type: tdbState.on ? 'turso' : 'in-memory', connected: tdbState.ok, persistent: tdbState.on && tdbState.ok, writes: tdbState.writes, lastError: tdbState.lastErr, sessions: sessions.size, activityEvents: actlog.length },
        aiUsage: { calls: aiStats.calls, ok: aiStats.ok, errors: aiStats.err, truncated: aiStats.truncated, avgLatencyMs: aiStats.ok ? Math.round(aiStats.latencyMsSum / aiStats.ok) : 0, lastLatencyMs: aiStats.lastLatencyMs, since: aiStats.since } });
    }
    if (url === '/api/ai/test' && req.method === 'POST') {
      if (aiLimited(req.socket.remoteAddress + (req.headers['x-forwarded-for'] || ''))) return json(res, 429, { error: 'busy' });
      if (!process.env.GROQ_API_KEY) return json(res, 503, { error: 'nokey' });
      const t0 = Date.now();
      const out = await aiChat([{ role: 'user', content: 'رد بكلمة واحدة فقط: جاهز' }], {});
      if (out.err === 'busy') return json(res, 429, { error: 'busy' });
      if (out.err) return json(res, 502, { error: 'api' });
      return json(res, 200, { ok: true, latencyMs: Date.now() - t0, reply: String(out.text).slice(0, 80) });
    }
    if (url === '/api/ai/vision' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const key = process.env.GROQ_API_KEY; if (!key) return json(res, 503, { error: 'nokey' });
      const b = await body(req, 4000000);
      const img = String(b.image || '');
      if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 3500000) return json(res, 400, { error: 'bad-image' });
      const prompt = String(b.prompt || 'صِف تخطيط هذه الصفحة بدقة: مكان الشعارات، العناوين ونصوصها، ترتيب الحقول، الألوان، الخطوط، وأماكن التوقيعات.').slice(0, 1500);
      const model = process.env.VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';
      try {
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model, max_tokens: 2000, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: img } }] }] }), signal: AbortSignal.timeout(60000) });
        const j = await r.json().catch(() => null);
        const txt = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (!r.ok || !txt) return json(res, 502, { error: 'api', status: r.status, detail: (j && j.error && j.error.message ? String(j.error.message).slice(0, 160) : '') });
        logEv('owner', 'قراءة تخطيط قالب بالصور');
        return json(res, 200, { ok: true, text: String(txt).slice(0, 6000), model: model });
      } catch (e) { return json(res, 502, { error: 'timeout' }); }
    }
    if (url === '/api/ai/health') {
      const gp = !!process.env.GEMINI_API_KEY;
      return json(res, 200, { ok: gp || !!process.env.GROQ_API_KEY, provider: gp ? 'gemini' : 'groq', model: gp ? (process.env.GEMINI_MODEL || 'gemini-2.5-flash') : AI_MODEL });
    }
    if (url === '/api/ai/chat' && req.method === 'POST') {
      if (aiLimited(req.socket.remoteAddress + (req.headers['x-forwarded-for'] || ''))) return json(res, 429, { error: 'busy' });
      const b = await body(req);
      const msgs = Array.isArray(b.messages) ? b.messages.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-10) : [];
      if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json(res, 400, { error: 'missing' });
      for (const m of msgs) m.content = m.content.slice(0, 2000);
      const out = await aiChat(msgs, b.context || {});
      if (out.err === 'nokey') return json(res, 503, { error: 'nokey' });
      if (out.err === 'busy') return json(res, 429, { error: 'busy' });
      if (out.err === 'refused') {
        const m2 = process.env.AI_MODEL2 || 'llama-3.3-70b-versatile';
        const alt = await aiChatOnce(msgs, b.context || {}, m2);
        if (alt && alt.text && !alt.err) return json(res, 200, { text: alt.text, model: m2 });
        return json(res, 422, { error: 'refused' });
      }
      if (out.err) return json(res, 502, { error: 'api' });
      return json(res, 200, { text: out.text, truncated: !!out.truncated });
    }
    if (url === '/api/profile' && req.method === 'GET') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const p = (await kvGet('profile')) || {};
      return json(res, 200, { name: p.name || '', phone: p.phone || '', email: p.email || '', contacts: p.contacts || '', photo: !!(await kvGet('photo')) });
    }
    if (url === '/api/profile' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req);
      const p = { name: String(b.name || '').slice(0, 80), phone: String(b.phone || '').slice(0, 30), email: String(b.email || '').slice(0, 120), contacts: String(b.contacts || '').slice(0, 300), at: new Date().toISOString() };
      await kvSet('profile', p); logEv('owner', 'تحديث الملف الشخصي');
      return json(res, 200, { ok: true, profile: p });
    }
    if (url === '/api/profile/photo' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await bigBody(req, 1600000);
      const d = String(b.dataUrl || '');
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 1500000) return json(res, 400, { error: 'bad-image' });
      await kvSet('photo', { d, at: new Date().toISOString() });
      logEv('owner', 'تحديث صورة الملف الشخصي');
      return json(res, 200, { ok: true });
    }
    if (url === '/api/profile/photo' && req.method === 'GET') {
      const p = await kvGet('photo');
      const m = p && p.d && p.d.match(/^data:(image\/[a-z]+);base64,(.+)$/);
      if (!m) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('none'); }
      res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'private, max-age=120' });
      return res.end(Buffer.from(m[2], 'base64'));
    }
    if (url === '/api/admin/teachers') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const mp = (await kvGet('menu_perms')) || {};
      const list = [{ id: 'owner', name: 'أ. سيد جعفر', email: OWNER_USER || 'owner', kind: 'school', menus: mp.owner || {} }]
        .concat(Object.keys(DEMO).map(k => ({ id: k, name: DEMO[k].name, email: k, kind: 'demo', menus: mp[k] || {} })));
      return json(res, 200, { teachers: list });
    }
    if (url === '/api/admin/menus' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req); const id = String(b.id || '').slice(0, 80);
      if (!id) return json(res, 400, { error: 'missing' });
      const mp = (await kvGet('menu_perms')) || {};
      mp[id] = (b.menus && typeof b.menus === 'object') ? b.menus : {};
      await kvSet('menu_perms', mp); logEv('owner', 'تعديل صلاحيات: ' + id);
      return json(res, 200, { ok: true });
    }
    if (url === '/api/academy') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      if (req.method === 'GET') { const d = (await kvGet('academy')) || {}; return json(res, 200, { data: d }); }
      if (req.method === 'POST') {
        const b = await bigBody(req, 900000);
        const d = (await kvGet('academy')) || {};
        ['name', 'phone', 'email', 'address', 'note'].forEach(function (k) { if (typeof b[k] === 'string') d[k] = b[k].slice(0, 300); });
        if (typeof b.logo === 'string') {
          if (b.logo && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.logo)) return json(res, 400, { error: 'bad-image' });
          if (b.logo.length > 700000) return json(res, 400, { error: 'big-image' });
          d.logo = b.logo;
        }
        d.at = new Date().toISOString();
        await kvSet('academy', d);
        logEv('owner', 'تحديث بيانات الأكاديمية');
        return json(res, 200, { ok: true, data: d });
      }
    }
    // ---------- Finance: subscriptions, payments, dues, per-field permissions ----------
    const finWho = function (rq) {
      const a = authSess(rq);
      if (a && a.s && a.s.o === 1) return { owner: true, key: 'owner' };
      const d = dec(cookie(rq, 'dm'));
      if (d && d.demo) { const k = String(d.u || '').trim().toLowerCase(); if (k) return { owner: false, key: k }; }
      return null;
    };
    const finGrant = async function (who) {
      if (!who) return null;
      if (who.owner) return { amounts: true, paid: true, dues: true, record: true };
      const p = ((await kvGet('fin_perms')) || {})[who.key] || {};
      return { amounts: !!p.amounts, paid: !!p.paid, dues: !!p.dues, record: !!p.record };
    };
    const finNum = function (x) { const n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
    const finSubs = async function () {
      const raw = (await kvGet('adm_subs')) || [];
      return raw.map(function (x, i) {
        const amount = finNum(x.amount), paid = finNum(x.paid);
        const st = (x.status === 'paid' || (amount > 0 && paid >= amount)) ? 'paid' : 'unpaid';
        return { id: String(x.id || ('s' + (i + 1))), who: String(x.who || ''), type: String(x.type || ''), amount: amount, paid: paid, remaining: Math.max(0, amount - paid), status: st, due: String(x.due || '').slice(0, 10), paidAt: String(x.paidAt || '').slice(0, 10) };
      });
    };
    const finLog = async function (kind, rec, by) {
      const tx = (await kvGet('fin_tx')) || [];
      tx.unshift({ t: new Date().toISOString(), kind: String(kind || ''), who: String((rec && (rec.who || rec.label)) || ''), amount: finNum(rec && rec.amount), paid: finNum(rec && rec.paid), status: String((rec && rec.status) || ''), by: String(by || '') });
      await kvSet('fin_tx', tx.slice(0, 1000));
    };
    if (url === '/api/finance/summary' || url === '/api/finance/dues') {
      const fw = finWho(req); const g = await finGrant(fw);
      if (!fw || !g || !(g.amounts || g.paid || g.dues)) return json(res, 401, { error: 'auth' });
      const all = await finSubs();
      const today = new Date().toISOString().slice(0, 10);
      const dues = all.filter(function (x) { return x.remaining > 0; }).sort(function (a, b) { return String(a.due || '9999').localeCompare(String(b.due || '9999')); });
      if (url === '/api/finance/dues') {
        if (!(g.dues || g.paid)) return json(res, 403, { error: 'forbidden' });
        return json(res, 200, { count: dues.length, items: dues.map(function (x) { const o = { id: x.id, who: x.who, type: x.type, status: x.status, due: x.due, overdue: !!(x.due && x.due < today) }; if (g.amounts) o.amount = x.amount; if (g.paid) { o.paid = x.paid; o.remaining = x.remaining; } return o; }) });
      }
      const view = all.map(function (x) {
        const o = { id: x.id, who: x.who, type: x.type, status: x.status, due: x.due };
        if (g.amounts) o.amount = x.amount;
        if (g.paid) { o.paid = x.paid; o.remaining = x.remaining; o.paidAt = x.paidAt; }
        return o;
      });
      const totals = { subsCount: all.length, paidCount: all.filter(function (x) { return x.status === 'paid'; }).length, unpaidCount: all.filter(function (x) { return x.status !== 'paid'; }).length, pastDueCount: all.filter(function (x) { return x.status !== 'paid' && x.due && x.due < today; }).length };
      let expenses = [];
      if (g.amounts) {
        const expRaw = (await kvGet('adm_expenses')) || [];
        expenses = expRaw.map(function (x) { return { id: String(x.id || ''), label: String(x.label || ''), amount: finNum(x.amount) }; });
        totals.subsTotal = all.reduce(function (s, x) { return s + x.amount; }, 0);
        totals.expCount = expenses.length;
        totals.expTotal = expenses.reduce(function (s, x) { return s + x.amount; }, 0);
        totals.net = totals.subsTotal - totals.expTotal;
      }
      if (g.paid) { totals.paidTotal = all.reduce(function (s, x) { return s + x.paid; }, 0); totals.remainingTotal = all.reduce(function (s, x) { return s + x.remaining; }, 0); }
      return json(res, 200, { subs: view, expenses: expenses, dues: dues.map(function (x) { return { id: x.id, who: x.who, due: x.due, status: x.status, overdue: !!(x.due && x.due < today) }; }), totals: totals, can: g });
    }
    if (url === '/api/finance/tx' || url === '/api/finance/export') {
      const fw = finWho(req); const g = await finGrant(fw);
      if (!fw || !g || !(g.amounts || g.paid)) return json(res, 401, { error: 'auth' });
      const uq = new URL(req.url, 'http://x');
      const from = String(uq.searchParams.get('from') || '').slice(0, 10);
      const to = String(uq.searchParams.get('to') || '').slice(0, 10);
      const kind = String(uq.searchParams.get('kind') || '');
      const all = (await kvGet('fin_tx')) || [];
      const items = all.filter(function (x) {
        const d = String(x.t || '').slice(0, 10);
        if (from && d < from) return false;
        if (to && d > to) return false;
        if (kind && x.kind !== kind) return false;
        return true;
      });
      const sums = { paid: 0, exp: 0 };
      items.forEach(function (x) { if (x.kind === 'sub_pay') sums.paid += finNum(x.paid); if (x.kind === 'exp_add') sums.exp += finNum(x.amount); });
      if (url === '/api/finance/tx') return json(res, 200, { count: items.length, items: items, sums: sums, range: { from: from, to: to } });
      const subs = await finSubs();
      const rows = [['النوع', 'الاسم', 'المبلغ', 'المدفوع', 'المتبقي', 'الحالة', 'التاريخ', 'بواسطة']];
      subs.forEach(function (x) { rows.push(['اشتراك', x.who, x.amount, x.paid, x.remaining, (x.status === 'paid' ? 'مدفوع' : 'غير مدفوع'), (x.paidAt || x.due || ''), '']); });
      items.forEach(function (x) { rows.push(['معاملة: ' + x.kind, x.who, x.amount, x.paid, '', x.status, String(x.t || '').slice(0, 10), x.by]); });
      const csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="finance-report.csv"', 'Cache-Control': 'no-store' });
      return res.end('\ufeff' + csv);
    }
    if (url === '/api/finance/sub' && req.method === 'POST') {
      const fw = finWho(req); const g = await finGrant(fw);
      if (!fw || !g || !g.record) return json(res, 401, { error: 'auth' });
      const b = await body(req);
      const subs = (await kvGet('adm_subs')) || [];
      const id = String(b.id || '').trim();
      const idx = id ? subs.findIndex(function (x) { return String(x.id) === id; }) : -1;
      if (id && idx < 0) return json(res, 404, { error: 'missing' });
      const base = idx >= 0 ? (subs[idx] || {}) : {};
      const pick = function (k) { return b[k] !== undefined ? b[k] : base[k]; };
      const rec = {
        who: String(pick('who') || '').slice(0, 80),
        type: String(pick('type') || '').slice(0, 60),
        amount: Math.max(0, finNum(pick('amount'))),
        paid: Math.max(0, finNum(pick('paid'))),
        due: String(pick('due') || '').slice(0, 10),
        paidAt: String(pick('paidAt') || '').slice(0, 10)
      };
      if (!rec.who) return json(res, 400, { error: 'who' });
      const stRaw = b.status !== undefined ? String(b.status) : String(base.status || '');
      rec.status = (stRaw === 'paid' || (rec.amount > 0 && rec.paid >= rec.amount)) ? 'paid' : 'unpaid';
      if (rec.status === 'paid' && rec.paid <= 0) rec.paid = rec.amount;
      if (rec.status === 'paid' && !rec.paidAt) rec.paidAt = new Date().toISOString().slice(0, 10);
      if (idx >= 0) { subs[idx] = Object.assign({}, base, rec, { id: id }); }
      else { rec.id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); subs.push(rec); }
      await kvSet('adm_subs', subs);
      await finLog(idx >= 0 ? (rec.status === 'paid' ? 'sub_pay' : 'sub_edit') : 'sub_add', rec, fw.key);
      logEv(fw.key, (idx >= 0 ? 'تعديل اشتراك: ' : 'إضافة اشتراك: ') + rec.who + ' — ' + (rec.status === 'paid' ? 'مدفوع' : 'غير مدفوع') + (rec.paid ? ' · ' + rec.paid : ''));
      return json(res, 200, { ok: true, id: idx >= 0 ? id : rec.id });
    }
    if (url === '/api/finance/sub/delete' && req.method === 'POST') {
      const fw = finWho(req); const g = await finGrant(fw);
      if (!fw || !g || !g.record) return json(res, 401, { error: 'auth' });
      const b = await body(req); const id = String(b.id || '').trim();
      const subs = (await kvGet('adm_subs')) || [];
      const gone = subs.find(function (x) { return String(x.id) === id; }) || {};
      const next = subs.filter(function (x) { return String(x.id) !== id; });
      if (next.length === subs.length) return json(res, 404, { error: 'missing' });
      await kvSet('adm_subs', next);
      await finLog('sub_del', gone, fw.key);
      logEv(fw.key, 'حذف سجل اشتراك');
      return json(res, 200, { ok: true });
    }
    if (url === '/api/finance/expense' && req.method === 'POST') {
      const fw = finWho(req); const g = await finGrant(fw);
      if (!fw || !g || !g.record) return json(res, 401, { error: 'auth' });
      const b = await body(req); const label = String(b.label || '').slice(0, 80);
      if (!label) return json(res, 400, { error: 'label' });
      const exp = (await kvGet('adm_expenses')) || [];
      exp.push({ id: 'e' + Date.now().toString(36), label: label, amount: Math.max(0, finNum(b.amount)) });
      await kvSet('adm_expenses', exp);
      await finLog('exp_add', { label: label, amount: Math.max(0, finNum(b.amount)) }, fw.key);
      logEv(fw.key, 'إضافة مصروف: ' + label);
      return json(res, 200, { ok: true });
    }
    if (url === '/api/finance/expense/delete' && req.method === 'POST') {
      const fw = finWho(req); const g = await finGrant(fw);
      if (!fw || !g || !g.record) return json(res, 401, { error: 'auth' });
      const b = await body(req); const id = String(b.id || '').trim();
      const exp = (await kvGet('adm_expenses')) || [];
      const gone2 = exp.find(function (x) { return String(x.id) === id; }) || {};
      const next = exp.filter(function (x) { return String(x.id) !== id; });
      await kvSet('adm_expenses', next);
      await finLog('exp_del', gone2, fw.key);
      logEv(fw.key, 'حذف مصروف');
      return json(res, 200, { ok: true });
    }
    if (url === '/api/finance/perms') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      if (req.method === 'POST') {
        const b = await body(req);
        const key = String(b.user || '').trim().toLowerCase().slice(0, 80);
        if (!key) return json(res, 400, { error: 'user' });
        const mp = (await kvGet('fin_perms')) || {};
        mp[key] = { amounts: !!b.amounts, paid: !!b.paid, dues: !!b.dues, record: !!b.record };
        await kvSet('fin_perms', mp);
        logEv('owner', 'تحديث صلاحيات مالية: ' + key);
        return json(res, 200, { ok: true, perms: mp[key] });
      }
      const mp = (await kvGet('fin_perms')) || {};
      return json(res, 200, { perms: mp });
    }
    // ---------- Org: branches, groups, teachers, classes, timetable ----------
    const ORG_COLS = { branches: 'adm_branches', groups: 'adm_groups', teachers: 'adm_teachers', classes: 'adm_classes', timetable: 'adm_timetable' };
    const ORG_FIELDS = {
      branches: ['name', 'city', 'address', 'phone', 'active'],
      groups: ['name', 'stage', 'note'],
      teachers: ['name', 'email', 'phone', 'subject', 'branch', 'active'],
      classes: ['name', 'grade', 'group', 'teacher', 'branch', 'room'],
      timetable: ['class', 'day', 'from', 'to', 'room']
    };
    // ---------- Class students (linking; roster stays read-only) ----------
    if (url === '/api/org/class/students') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      if (req.method === 'GET') {
        const qs = new URLSearchParams(req.url.split('?')[1] || '');
        const cid = String(qs.get('classId') || '').trim();
        const classes = (await kvGet('adm_classes')) || [];
        const c = classes.find(function (x) { return String(x.id) === cid; });
        if (!c) return json(res, 404, { error: 'class' });
        const map0 = (await kvGet('class_students')) || {};
        const st = Array.isArray(map0[cid]) ? map0[cid] : [];
        return json(res, 200, { class: { id: c.id, name: c.name || '', grade: c.grade || '', teacher: c.teacher || '', group: c.group || '' }, count: st.length, students: st });
      }
      const b = await body(req);
      const cid = String(b.classId || '').trim();
      if (!cid) return json(res, 400, { error: 'classId' });
      const classes = (await kvGet('adm_classes')) || [];
      const idx = classes.findIndex(function (x) { return String(x.id) === cid; });
      if (idx < 0) return json(res, 404, { error: 'class' });
      const map = (await kvGet('class_students')) || {};
      let cur = Array.isArray(map[cid]) ? map[cid].slice() : [];
      const op = String(b.op || 'add');
      if (op === 'add') {
        const s = b.student && typeof b.student === 'object' ? b.student : null;
        if (!s) return json(res, 400, { error: 'student' });
        const name = String(s.name || '').slice(0, 80).trim();
        if (!name) return json(res, 400, { error: 'name' });
        const id = String(s.id || s.sid || '').trim() || ('st' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5));
        if (cur.some(function (x) { return String(x.id) === id; })) return json(res, 200, { ok: true, dup: true, students: cur });
        cur.push({ id: id, name: name, sid: String(s.sid || '').slice(0, 40), at: new Date().toISOString() });
      } else if (op === 'remove') {
        const sid = String(b.studentId || '').trim();
        cur = cur.filter(function (x) { return String(x.id) !== sid; });
      } else if (op === 'clear') {
        cur = [];
      } else return json(res, 400, { error: 'op' });
      map[cid] = cur;
      await kvSet('class_students', map);
      logEv('owner', (op === 'add' ? 'إضافة طالب إلى فصل (' + cur.length + ')' : op === 'remove' ? 'إزالة طالب من فصل' : 'تفريغ طلاب فصل'));
      return json(res, 200, { ok: true, students: cur, count: cur.length });
    }
    // ---------- Banan work screens: weekly plan drafts (owner-only, no Banan writes) ----------
    if (url === '/api/bplan') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      if (req.method === 'GET') {
        const d = (await kvGet('bplan_drafts')) || [];
        return json(res, 200, { count: d.length, drafts: d.slice(0, 50) });
      }
      const b = await body(req);
      const op = String(b.op || 'save');
      let d = (await kvGet('bplan_drafts')) || [];
      if (op === 'save') {
        const rec = {
          id: String(b.id || '').trim() || ('wp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
          week: String(b.week || '').slice(0, 60),
          title: String(b.title || 'الخطة الأسبوعية').slice(0, 80),
          body: String(b.body || '').slice(0, 20000),
          status: 'draft',
          at: new Date().toISOString()
        };
        if (!rec.body.trim()) return json(res, 400, { error: 'body' });
        const i = d.findIndex(function (x) { return String(x.id) === rec.id; });
        if (i >= 0) d[i] = Object.assign({}, d[i], rec);
        else d.unshift(rec);
        await kvSet('bplan_drafts', d.slice(0, 100));
        logEv('owner', 'حفظ مسودة خطة أسبوعية: ' + rec.week);
        return json(res, 200, { ok: true, id: rec.id });
      }
      if (op === 'approve') {
        const id = String(b.id || '').trim();
        const i = d.findIndex(function (x) { return String(x.id) === id; });
        if (i < 0) return json(res, 404, { error: 'missing' });
        d[i].status = 'approved';
        d[i].approvedAt = new Date().toISOString();
        await kvSet('bplan_drafts', d);
        logEv('owner', 'اعتماد خطة أسبوعية (لم تُرفع لبنان)');
        return json(res, 200, { ok: true, draft: d[i] });
      }
      if (op === 'delete') {
        const id = String(b.id || '').trim();
        const next = d.filter(function (x) { return String(x.id) !== id; });
        await kvSet('bplan_drafts', next);
        logEv('owner', 'حذف مسودة خطة أسبوعية');
        return json(res, 200, { ok: true });
      }
      return json(res, 400, { error: 'op' });
    }
    // ---------- إعدادات عامة ----------
    if (req.url.split('?')[0] === '/' + DEMO_PAGE_TOKEN) {
      const host = String(req.headers.host || 'xroller-teacher-app.onrender.com');
      res.writeHead(200, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Cache-Control': 'no-store' }, SEC_HEADERS));
      return res.end(demoPageHtml(host));
    }
    if (url === '/api/settings') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      if (req.method === 'GET') return json(res, 200, (await kvGet('settings')) || { late: 5, absent: 15 });
      if (req.method === 'POST') {
        const b = await body(req, 20000);
        const cur0 = (await kvGet('settings')) || { late: 5, absent: 15 };
        if (b.late !== undefined) cur0.late = Math.max(0, Math.min(120, Number(b.late) || 0));
        if (b.absent !== undefined) cur0.absent = Math.max(0, Math.min(240, Number(b.absent) || 0));
        await kvSet('settings', cur0);
        logEv('owner', 'حفظ الإعدادات: تأخير ' + cur0.late + ' د، غياب ' + cur0.absent + ' د');
        return json(res, 200, { ok: true, settings: cur0 });
      }
    }
    // ---------- الإحالات ----------
    if (url === '/api/referrals') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const list = (await kvGet('referrals')) || [];
      if (req.method === 'GET') return json(res, 200, { count: list.length, items: list });
      if (req.method === 'POST') {
        const b = await body(req, 20000);
        const student = String(b.student || '').trim().slice(0, 80);
        const reason = String(b.reason || '').trim().slice(0, 400);
        if (!student || !reason) return json(res, 400, { error: 'missing' });
        list.unshift({ id: crypto.randomBytes(6).toString('hex'), student: student, reason: reason, at: new Date().toISOString(), delivered: false });
        await kvSet('referrals', list.slice(0, 300));
        logEv('owner', 'إحالة إلى الوكيل: ' + student);
        return json(res, 200, { ok: true, count: list.length, delivered: false });
      }
    }
    // ---------- قائمة الاستثناءات ----------
    if (url === '/api/exceptions') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const list = (await kvGet('exceptions')) || [];
      if (req.method === 'GET') return json(res, 200, { count: list.length, items: list });
      if (req.method === 'POST') {
        const b = await body(req, 20000);
        const op = String(b.op || 'add');
        if (op === 'add') {
          const name = String(b.name || '').trim().slice(0, 60);
          if (!name) return json(res, 400, { error: 'name' });
          const cls = String(b.className || '').trim().slice(0, 40);
          const reason = String(b.reason || '').trim().slice(0, 200);
          if (list.some(function (x) { return x.name === name && (x.className || '') === cls; })) return json(res, 200, { ok: true, duplicate: true, count: list.length });
          list.push({ id: crypto.randomBytes(6).toString('hex'), name: name, className: cls, reason: reason, at: new Date().toISOString() });
          await kvSet('exceptions', list);
          logEv('owner', 'إضافة لقائمة الاستثناءات: ' + name + (cls ? ' — ' + cls : ''));
          return json(res, 200, { ok: true, count: list.length });
        }
        if (op === 'delete') {
          const id = String(b.id || '');
          const kept = list.filter(function (x) { return x.id !== id; });
          await kvSet('exceptions', kept);
          if (kept.length !== list.length) logEv('owner', 'حذف من قائمة الاستثناءات');
          return json(res, 200, { ok: true, count: kept.length });
        }
        return json(res, 400, { error: 'op' });
      }
    }
    // ---------- Banan weekly plan executor (approval -> one submit -> read back) ----------
    if (url === '/api/doctor/checks') {
      const items = [];
      let bc = dec(cookie(req, 'bn')); if (!bc) { const raw = await kvGet('banan_cred'); bc = raw ? dec(raw) : null; }
      if (!bc) items.push({ id: 'banan', name: 'منصة بنان', ok: false, detail: 'حساب بنان مش متسجل — اربطه من «ربط بنان»', fix: null });
      else {
        let d = null; try { d = await data(bc.u, bc.p); } catch (e) {}
        items.push(d ? { id: 'banan', name: 'منصة بنان', ok: true, detail: 'القراءة شغالة · ' + String(d.name || '') + ' · ' + ((d.today || []).length) + ' حصة النهاردة', fix: 'banan-session' }
                      : { id: 'banan', name: 'منصة بنان', ok: false, detail: 'الدخول على بنان رجع فاضي — الجلسة بايظة', fix: 'banan-session' });
      }
      const gk = !!process.env.GEMINI_API_KEY, rk = !!process.env.GROQ_API_KEY;
      items.push({ id: 'ai', name: 'مفتاح الذكاء الاصطناعي', ok: gk || rk, detail: (gk ? 'مضبوط · gemini · ' + (process.env.GEMINI_MODEL || 'gemini-2.5-flash') : rk ? 'مضبوط · groq' : 'مش متظبط على السيرفر — لازم يتضاف على Render'), fix: null });
      items.push({ id: 'db', name: 'قاعدة البيانات', ok: !!(tdbState.on && tdbState.ok), detail: tdbState.on ? ('متصلة · كتابات: ' + tdbState.writes) : 'تخزين مؤقت في الذاكرة (بيضيع مع إعادة التشغيل)', fix: null });
      let rc = 0; try { const R = (await kvGet('roster')) || null; rc = R && Array.isArray(R.students) ? R.students.length : 0; } catch (e) {}
      items.push({ id: 'roster', name: 'كشف الطلاب', ok: rc > 0, detail: rc ? (rc + ' طالب في الكشف') : 'الكشف مش متحمّل على السيرفر', fix: null });
      let sessCount = 0; try { sessCount = SESS.size; } catch (e) {}
      items.push({ id: 'sessions', name: 'جلسات الدخول', ok: sessCount > 0, detail: sessCount + ' جلسة نشطة دلوقتي', fix: null });
      items.push({ id: 'uptime', name: 'تشغيل الخادم', ok: true, detail: Math.round((Date.now() - (global.__xrT0 || Date.now())) / 60000) + ' دقيقة من آخر تشغيل', fix: null });
      let gRows = []; try { gRows = await gamesAuditAll(); } catch (e) {}
      const gBad = gRows.filter(function (x) { return x.issues.length; });
      items.push({ id: 'games', name: 'مكتبة الألعاب', ok: gBad.length === 0, detail: gRows.length ? (gRows.length + ' لعبة · ' + (gBad.length ? gBad.length + ' لعبة فيها مفتاح إجابة غلط' : 'كل مفاتيح الإجابات صح')) : 'مفيش ألعاب محفوظة', fix: gBad.length ? 'games-keys' : null });
      return json(res, 200, { at: new Date().toISOString(), items: items });
    }
    if (url === '/api/doctor/fix' && req.method === 'POST') {
      const fb = await body(req, 20000); const item = String(fb.item || '');
      if (item === 'banan-session') {
        let bc = dec(cookie(req, 'bn')); if (!bc) { const raw = await kvGet('banan_cred'); bc = raw ? dec(raw) : null; }
        if (!bc) return json(res, 200, { ok: false, detail: 'مفيش بيانات بنان متسجلة — اربط الحساب من «ربط بنان»' });
        try { sessions.delete(bc.u); } catch (e) {}
        let d = null; try { d = await data(bc.u, bc.p); } catch (e) {}
        if (d) { logEv('owner', 'إصلاح جلسة بنان من الطبيب الذكي'); return json(res, 200, { ok: true, detail: 'اتجدّدت جلسة بنان والقراءة شغالة · ' + ((d.today || []).length) + ' حصة النهاردة' }); }
        return json(res, 200, { ok: false, detail: 'إعادة الدخول على بنان فشلت — راجع بيانات الدخول في «ربط بنان»' });
      }
      if (item === 'games-keys') {
        let fixed = []; try { fixed = await gamesFixAll(); } catch (e) {}
        logEv('owner', 'تصحيح مفاتيح إجابات الألعاب');
        return json(res, 200, { ok: fixed.length > 0, detail: fixed.length ? ('اتصلّحت ' + fixed.length + ' لعبة: ' + fixed.join('، ')) : 'مفيش ألعاب فيها مفاتيح غلط' });
      }
      return json(res, 200, { ok: false, detail: 'الحالة دي مالهاش إصلاح تلقائي — محتاجة خطوة منك' });
    }
    if (url === '/api/banan/messages') {
      let c = dec(cookie(req, 'bn')); if (!c) { const raw = await kvGet('banan_cred'); c = raw ? dec(raw) : null; }
      if (!c) return json(res, 200, { linked: false, reason: 'no-credentials', groups: [] });
      let s = null; try { s = await sess(c.u, c.p); } catch (e) {}
      if (!s) return json(res, 200, { linked: false, reason: 'login-failed', groups: [] });
      let html = '';
      try { html = await (await follow(BASE + 'Services/CommunicationForums/CommunicationForumTeacher.php', s.jar)).text(); }
      catch (e) { return json(res, 200, { linked: true, reason: 'read-failed', groups: [] }); }
      const clean = String(html).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
      const text = clean.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
      const groups = [];
      try {
        const g = new Set([...text.matchAll(/قسم البنين \(([^)]*)\)/g)].map(function (m) { return m[1].trim(); }));
        g.forEach(function (n) { groups.push({ name: n, last: '', unread: 0 }); });
      } catch (e) {}
      return json(res, 200, { linked: true, count: groups.length, groups: groups, empty: /لا توجد رسائل بعد/.test(text), sample: text.slice(0, 3500), htmlSample: clean.slice(0, 2500) });
    }
    if (url === '/api/banan/wplan') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const credRaw = await kvGet('banan_cred'); const cd = credRaw ? dec(credRaw) : null;
      if (!cd || !cd.u || !cd.p) return json(res, 409, { error: 'no-cred' });
      const s = await sess(cd.u, cd.p);
      if (!s) { logEv('owner', 'فشل الدخول إلى بنان قبل تنفيذ الخطة'); return json(res, 502, { error: 'banan-login' }); }
      if (req.method === 'GET') {
        const qs = new URLSearchParams(req.url.split('?')[1] || '');
        const term = String(qs.get('term') || '1'), subject = String(qs.get('subject') || ''), week = String(qs.get('week') || '');
        if (!subject || !week) return json(res, 400, { error: 'params' });
        const r0 = await follow(BASE + 'Services/Plans/WeeklyPlan.php', s.jar);
        const h0 = await r0.text();
        const c0 = (h0.match(/name="csrf_token"[^>]*value="([^"]+)"/) || [])[1] || '';
        const r1 = await follow(BASE + 'Services/Plans/WeeklyPlan.php', s.jar, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrf_token: c0, TermId: term, SubjectCode: subject, WeekId: week }).toString() });
        const html = await r1.text();
        const fields = wpFormFields(html);
        if (!fields) return json(res, 502, { error: 'no-form', hint: 'صفحة الخطة لم ترجع استمارة الحفظ' });
        const rows = wpRowsHtml(html);
        const snapId = crypto.randomBytes(9).toString('hex');
        const snaps = (await kvGet('wplan_snaps')) || {};
        const now = Date.now();
        Object.keys(snaps).forEach(function (k) { if (!(snaps[k] && snaps[k].t > now)) delete snaps[k]; });
        snaps[snapId] = { t: now + 30 * 60000, fields: fields, rows: rows, term: term, subject: subject, week: week };
        await kvSet('wplan_snaps', snaps);
        return json(res, 200, { ok: true, snapshot: snapId, count: rows.length, rows: rows, fields: fields.length });
      }
      if (req.method === 'POST') {
        const b = await body(req, 300000);
        const snaps = (await kvGet('wplan_snaps')) || {};
        const snap = snaps[String(b.snapshot || '')];
        if (!snap || !(snap.t > Date.now())) return json(res, 409, { error: 'stale', hint: 'افتح الصفحة من بنان من جديد' });
        if (b.confirm !== true) return json(res, 400, { error: 'no-confirm' });
        const edits = b.rows || {};
        const by = {}; snap.fields.forEach(function (f) { by[f.n] = f.v; });
        let touched = 0;
        Object.keys(edits).forEach(function (k) {
          if (!/^\d+_\d+$/.test(k)) return;
          ['ClassWork', 'HomeWork', 'Notes'].forEach(function (p) {
            const nm = p + '_' + k;
            if (by[nm] === undefined) return;
            const v = edits[k][p.charAt(0).toLowerCase() + p.slice(1)];
            if (typeof v === 'string' && v !== by[nm]) { by[nm] = v.slice(0, 500); touched++; }
          });
        });
        if (!touched) return json(res, 400, { error: 'nothing-to-write' });
        const body1 = new URLSearchParams();
        snap.fields.forEach(function (f) { body1.append(f.n, by[f.n] === undefined ? f.v : by[f.n]); });
        let sent = false, status = 0;
        try {
          const r2 = await follow(BASE + 'Services/Plans/WeeklyPlanAction.php', s.jar, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body1.toString() });
          status = r2.status; sent = true;
        } catch (e) {
          logEv('owner', 'فشل إرسال الخطة الأسبوعية إلى بنان: ' + String(e && e.message || e).slice(0, 120));
          return json(res, 502, { error: 'send-failed', retried: false });
        }
        let verified = false, seen = 0;
        try {
          const r3 = await follow(BASE + 'Services/Plans/WeeklyPlan.php', s.jar);
          const h3 = await r3.text();
          const c3 = (h3.match(/name="csrf_token"[^>]*value="([^"]+)"/) || [])[1] || '';
          const r4 = await follow(BASE + 'Services/Plans/WeeklyPlan.php', s.jar, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrf_token: c3, TermId: snap.term, SubjectCode: snap.subject, WeekId: snap.week }).toString() });
          const h4 = await r4.text();
          const rows4 = wpRowsHtml(h4);
          rows4.forEach(function (r) { if (r.classWork && r.classWork.trim()) seen++; });
          verified = seen > 0;
        } catch (e) { verified = false; }
        logEv('owner', 'إرسال خطة أسبوعية إلى بنان (أسبوع ' + snap.week + '): ' + (verified ? 'تم وظهرت في بنان' : 'أُرسل بدون تأكيد القراءة'));
        return json(res, 200, { ok: true, sent: sent, status: status, verified: verified, rowsWithText: seen, retried: false });
      }
    }
    // ---------- Banan account link (encrypted storage only; no Banan writes here) ----------
    if (url === '/api/banan/cred') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const fp = crypto.createHash('sha256').update(KEY).digest('hex').slice(0, 16);
      let storedFp = await kvGet('enc_fp');
      if (!storedFp) { await kvSet('enc_fp', fp); storedFp = fp; }
      const keyStable = storedFp === fp;
      if (req.method === 'GET') {
        const raw = await kvGet('banan_cred');
        const d = raw ? dec(raw) : null;
        const u = d && d.u ? String(d.u) : '';
        const masked = u ? u.replace(/^(.)(.*)(@.*)$/, function (m, a1, b1, c1) { return a1 + '***' + c1; }) : '';
        return json(res, 200, { connected: !!(d && d.u && d.p), user: masked, at: (d && d.at) || null, keyStable: keyStable, encKeyFromEnv: !!process.env.ENC_KEY });
      }
      if (req.method === 'POST') {
        const b = await body(req, 20000);
        const op = String(b.op || '');
        if (op === 'clear') { await kvSet('banan_cred', null); logEv('owner', 'حذف بيانات دخول بنان'); return json(res, 200, { ok: true, connected: false }); }
        if (!keyStable) return json(res, 409, { error: 'key-changed', message: 'ENC_KEY غير ثابت — لازم يتظبط قبل تخزين أي بيانات' });
        const u = String(b.user || '').trim();
        const p = String(b.pass || '');
        if (!u || p.length < 4) return json(res, 400, { error: 'bad' });
        await kvSet('banan_cred', enc({ u: u, p: p, at: new Date().toISOString() }));
        logEv('owner', 'حفظ بيانات دخول بنان (مشفّرة، بدون أي كتابة على بنان)');
        return json(res, 200, { ok: true, connected: true, keyStable: true });
      }
    }
    // ---------- School brand logos (BLS) ----------
    if (url === '/api/brand/token' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const tk = crypto.randomBytes(16).toString('hex');
      const m = (await kvGet('brand_tokens')) || {};
      const now = Date.now();
      Object.keys(m).forEach(function (k) { if (!(m[k] > now)) delete m[k]; });
      m[tk] = now + 10 * 60000;
      await kvSet('brand_tokens', m);
      return json(res, 200, { token: tk, expiresInMin: 10 });
    }
    if (url === '/api/brand/import' && req.method === 'POST') {
      const qs = new URLSearchParams(req.url.split('?')[1] || '');
      const tk = String(qs.get('token') || '');
      const m = (await kvGet('brand_tokens')) || {};
      if (!tk || !(m[tk] > Date.now())) return json(res, 401, { error: 'token' });
      const b = await body(req, 3000000);
      const name = String(b.name || 'logo').slice(0, 80);
      const d = String(b.dataUrl || '');
      if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 2000000) return json(res, 400, { error: 'bad-image' });
      const list = (await kvGet('brand_logos')) || [];
      const h = crypto.createHash('sha256').update(d).digest('hex');
      if (list.some(function (x) { return x.h === h || x.d === d; })) {
        return json(res, 200, { ok: true, duplicate: true, count: list.length });
      }
      list.push({ name: name, d: d, h: h, at: new Date().toISOString() });
      await kvSet('brand_logos', list.slice(-6));
      logEv('owner', 'إضافة لوجو مدرسة: ' + name);
      return json(res, 200, { ok: true, count: list.length });
    }
    if (url === '/api/brand' && req.method === 'POST') {
      const a0 = authSess(req); if (!(a0 && a0.s && a0.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b0 = await body(req);
      if (String(b0.op || '') === 'delete') {
        const nm = String(b0.name || '');
        const raw0 = (await kvGet('brand_logos')) || [];
        const kept0 = raw0.filter(function (x) { return String(x.name || '') !== nm; });
        await kvSet('brand_logos', kept0);
        if (kept0.length !== raw0.length) logEv('owner', 'حذف لوجو: ' + nm);
        return json(res, 200, { ok: true, before: raw0.length, after: kept0.length });
      }
      if (String(b0.op || '') === 'dedupe') {
        const raw = (await kvGet('brand_logos')) || [];
        const seen = {}; const kept = [];
        raw.forEach(function (x) {
          const hh = x.h || crypto.createHash('sha256').update(String(x.d || '')).digest('hex');
          if (seen[hh]) return;
          seen[hh] = 1; kept.push({ name: x.name, d: x.d, h: hh, at: x.at });
        });
        await kvSet('brand_logos', kept);
        if (kept.length !== raw.length) logEv('owner', 'حذف لوجو مكرر: ' + (raw.length - kept.length));
        return json(res, 200, { ok: true, before: raw.length, after: kept.length });
      }
      return json(res, 400, { error: 'op' });
    }
    if (url === '/api/brand') {
      const list = (await kvGet('brand_logos')) || [];
      const a = authSess(req);
      if (a && a.s && a.s.o === 1) return json(res, 200, { count: list.length, logos: list.map(function (x) { return { name: x.name, dataUrl: x.d, at: x.at }; }) });
      return json(res, 200, { count: list.length, logos: list.map(function (x) { return { name: x.name, dataUrl: x.d }; }) });
    }
    if (url === '/api/org') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const out = {};
      for (const k in ORG_COLS) out[k] = (await kvGet(ORG_COLS[k])) || [];
      const cs0 = (await kvGet('class_students')) || {};
      out.counts = {};
      Object.keys(cs0).forEach(function (k) { out.counts[k] = (cs0[k] || []).length; });
      return json(res, 200, out);
    }
    if (url === '/api/org/save' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req);
      const col = String(b.col || '').trim();
      if (!ORG_COLS[col]) return json(res, 400, { error: 'col' });
      const src = b.item && typeof b.item === 'object' ? b.item : null;
      if (!src) return json(res, 400, { error: 'item' });
      const rec = {};
      ORG_FIELDS[col].forEach(function (f) { if (src[f] !== undefined) rec[f] = String(src[f]).slice(0, 120).trim(); });
      if (!rec.name && !rec.class) return json(res, 400, { error: 'name' });
      const items = (await kvGet(ORG_COLS[col])) || [];
      const id = String(src.id || '').trim();
      const idx = id ? items.findIndex(function (x) { return String(x.id) === id; }) : -1;
      if (idx >= 0) items[idx] = Object.assign({}, items[idx], rec, { id: id });
      else { rec.id = col.slice(0, 3) + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); items.push(rec); }
      await kvSet(ORG_COLS[col], items);
      logEv('owner', (idx >= 0 ? 'تعديل ' : 'إضافة ') + col + ': ' + (rec.name || rec.class));
      return json(res, 200, { ok: true, id: idx >= 0 ? id : rec.id, items: items });
    }
    if (url === '/api/org/delete' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req);
      const col = String(b.col || '').trim(); const id = String(b.id || '').trim();
      if (!ORG_COLS[col]) return json(res, 400, { error: 'col' });
      const items = (await kvGet(ORG_COLS[col])) || [];
      const next = items.filter(function (x) { return String(x.id) !== id; });
      if (next.length === items.length) return json(res, 404, { error: 'missing' });
      await kvSet(ORG_COLS[col], next);
      logEv('owner', 'حذف ' + col);
      return json(res, 200, { ok: true, items: next });
    }
    if (url === '/api/admin/closed') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const cm = (await kvGet('closed_users')) || {}, now = Date.now();
      const items = Object.keys(cm).map(function (id) {
        const c = cm[id] || {};
        return { id: id, at: c.at || null, until: c.until || null, daysLeft: c.until ? Math.max(0, Math.ceil((c.until - now) / 86400000)) : 0 };
      });
      return json(res, 200, { items: items });
    }
    if (url === '/api/admin/close' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req); const id = String(b.id || '').trim().toLowerCase().slice(0, 80);
      if (!id) return json(res, 400, { error: 'missing' });
      if (id === 'owner' || id === String(OWNER_USER || 'owner').toLowerCase()) return json(res, 400, { error: 'owner' });
      let days = parseInt(b.days, 10); if (!(days > 0)) days = 30; if (days > 365) days = 365;
      const cm = (await kvGet('closed_users')) || {};
      cm[id] = { at: new Date().toISOString(), until: Date.now() + days * 86400000 };
      await kvSet('closed_users', cm);
      logEv('owner', 'إغلاق حساب ' + id + ' (مهلة ' + days + ' يوم)');
      return json(res, 200, { ok: true, days: days });
    }
    if (url === '/api/admin/reopen' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req); const id = String(b.id || '').trim().toLowerCase().slice(0, 80);
      if (!id) return json(res, 400, { error: 'missing' });
      const cm = (await kvGet('closed_users')) || {};
      if (cm[id]) { delete cm[id]; await kvSet('closed_users', cm); logEv('owner', 'إلغاء إغلاق حساب ' + id); }
      return json(res, 200, { ok: true });
    }
    const ADMIN_COLS = { teachers: 1, subs: 1, expenses: 1, classes: 1, timetable: 1, groups: 1, branches: 1 };
    const am = url.match(/^\/api\/admin\/([a-z]+)$/);
    if (am && ADMIN_COLS[am[1]]) {
      const aO = authSess(req); if (!(aO && aO.s && aO.s.o === 1)) return json(res, 401, { error: 'auth' });
      const col = 'adm_' + am[1];
      if (req.method === 'GET') { const list = (await kvGet(col)) || []; return json(res, 200, { items: list }); }
      if (req.method === 'POST') {
        const b = await bigBody(req, 300000);
        const list = (await kvGet(col)) || [];
        const op = String(b.op || 'add');
        if (op === 'add') { const it = (b.item && typeof b.item === 'object') ? b.item : {}; it.id = it.id || crypto.randomBytes(6).toString('hex'); it.at = new Date().toISOString(); list.unshift(it); }
        else if (op === 'delete') { const i = list.findIndex(x => x.id === b.id); if (i >= 0) list.splice(i, 1); }
        else if (op === 'update') { const i = list.findIndex(x => x.id === b.id); if (i >= 0 && b.item) list[i] = Object.assign({}, list[i], b.item); }
        const cut = list.slice(0, 500);
        await kvSet(col, cut);
        logEv('owner', 'إدارة ' + am[1] + ' (' + op + ')');
        return json(res, 200, { ok: true, items: cut });
      }
    }
    if (url === '/api/games/patch' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await body(req, 500000);
      const gid = String(b.id || '').replace(/[^a-z0-9]/g, '');
      const find = String(b.find || ''), rep = String(b.replace || '');
      if (!gid || !find) return json(res, 400, { error: 'missing' });
      const g = await kvGet('game_' + gid);
      if (!g || !g.html) return json(res, 404, { error: 'not-found' });
      const cnt = g.html.split(find).length - 1;
      if (cnt !== 1) return json(res, 400, { error: 'find-count', count: cnt });
      const html = g.html.replace(find, rep);
      await kvSet('game_' + gid, { title: g.title, html: html, at: g.at, patched: new Date().toISOString() });
      logEv('owner', 'تصحيح لعبة ' + gid);
      return json(res, 200, { ok: true, id: gid, issues: gameKeyIssues(html) });
    }
    if (url === '/api/games/audit' && req.method === 'GET') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const qs = new URLSearchParams(req.url.split('?')[1] || '');
      const gid = String(qs.get('id') || '').replace(/[^a-z0-9]/g, '');
      if (!gid) return json(res, 400, { error: 'missing' });
      const g = await kvGet('game_' + gid);
      if (!g || !g.html) return json(res, 404, { error: 'not-found' });
      return json(res, 200, { id: gid, issues: gameKeyIssues(g.html) });
    }
    if (url === '/api/games' && req.method === 'POST') {
      const a = authSess(req); if (!(a && a.s && a.s.o === 1)) return json(res, 401, { error: 'auth' });
      const b = await bigBody(req, 500000);
      const html = String(b.html || '');
      if (html.length < 200 || html.length > 400000) return json(res, 400, { error: 'bad-html' });
      const keyIssues = gameKeyIssues(html);
      if (keyIssues.length) return json(res, 400, { error: 'bad-answer-key', items: keyIssues });
      const gid = crypto.randomBytes(5).toString('hex');
      await kvSet('game_' + gid, { title: String(b.title || '').slice(0, 80), html: html, at: new Date().toISOString() });
      try { const gi = (await kvGet('games_index')) || []; gi.unshift({ id: gid, title: String(b.title || '').slice(0, 80), at: new Date().toISOString() }); await kvSet('games_index', gi.slice(0, 500)); } catch (e) {}
      logEv('owner', 'إنشاء لعبة قابلة للمشاركة');
      return json(res, 200, { ok: true, id: gid, url: '/g/' + gid });
    }
    if (url.indexOf('/g/') === 0 && req.method === 'GET') {
      const gid = url.slice(3).replace(/[^a-z0-9]/g, '');
      const g = await kvGet('game_' + gid);
      if (!g || !g.html) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif;padding:40px">اللعبة غير موجودة أو حُذفت.</p>'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      return res.end(g.html);
    }

    /* ---- Student roster (owner-only, server-side).
       Holds minors' national IDs and parents' phone numbers. Rules enforced here:
       every route below needs an authenticated OWNER session (SESS rows carry o:1 and are
       created only by /api/auth/login); the data lives in the site database only, never in
       the repo, never in index.html or any static file, never in an anonymous or demo response.
       Responses carry no-store + noindex, and only counts are written to the activity log. */
    if (url === '/robots.txt') {
      const aiBots = ['ClaudeBot', 'GPTBot', 'PerplexityBot', 'ChatGPT-User', 'Google-Extended', 'CCBot', 'Claude-Web', 'anthropic-ai'];
      let rb = '';
      aiBots.forEach(function (b) { rb += 'User-agent: ' + b + '\nAllow: /\nDisallow: /api/\n\n'; });
      rb += 'User-agent: Googlebot\nDisallow: /\n\nUser-agent: Bingbot\nDisallow: /\n\nUser-agent: *\nDisallow: /\n';
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=600' });
      return res.end(rb);
    }
    const RNO = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private', 'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet', 'Vary': 'Cookie' };
    const ownerOnly = (req, res) => {
      if (!OWNER_USER || !OWNER_HASH.includes(':')) { json(res, 403, { error: 'owner-only' }, RNO); return null; }
      const a = authSess(req);
      if (!a || !a.s || a.s.o !== 1) { json(res, 401, { error: 'auth' }, RNO); return null; }
      return a;
    };
    if (url === '/api/roster/stats') {
      if (!ownerOnly(req, res)) return;
      const R = (await kvGet('roster')) || null;
      if (!R || !Array.isArray(R.students) || !R.students.length) return json(res, 200, { imported: false, count: 0, grades: [], classes: [], flagged: 0 }, RNO);
      const byGrade = {}, byClass = {};
      for (const s of R.students) { byGrade[s.grade] = (byGrade[s.grade] || 0) + 1; const k = s.grade + '||' + s.cls; byClass[k] = (byClass[k] || 0) + 1; }
      const classes = Object.keys(byClass).map(k => { const p = k.split('||'); return { grade: p[0], cls: p[1], count: byClass[k] }; })
        .sort((x, y) => String(x.grade).localeCompare(String(y.grade), 'ar') || String(x.cls).localeCompare(String(y.cls), 'ar'));
      const flagged = R.students.filter(s => (s.flags || []).length).length;
      return json(res, 200, { imported: true, at: R.at || null, source: R.source || '', count: R.students.length, flagged, grades: Object.keys(byGrade).map(g => ({ grade: g, count: byGrade[g] })), classes }, RNO);
    }
    if (url === '/api/roster') {
      if (!ownerOnly(req, res)) return;
      const R = (await kvGet('roster')) || null;
      if (!R || !Array.isArray(R.students)) return json(res, 200, { imported: false, total: 0, page: 1, pages: 0, rows: [] }, RNO);
      const qs = new URLSearchParams(req.url.split('?')[1] || '');
      const q = String(qs.get('q') || '').trim().toLowerCase().slice(0, 60);
      const g = String(qs.get('grade') || '').trim(), c = String(qs.get('cls') || '').trim(), fl = String(qs.get('flag') || '').trim();
      let list = R.students;
      if (g) list = list.filter(s => s.grade === g);
      if (c) list = list.filter(s => s.cls === c);
      if (fl === 'flagged') list = list.filter(s => (s.flags || []).length);
      if (q) list = list.filter(s => String(s.name || '').toLowerCase().includes(q) || String(s.sid || '').includes(q) || String(s.fid || '').includes(q) || String(s.p1 || '').includes(q) || String(s.p2 || '').includes(q) || String(s.pm || '').includes(q));
      const size = Math.min(50, Math.max(10, parseInt(qs.get('size') || '25', 10) || 25));
      const pages = Math.max(1, Math.ceil(list.length / size));
      const page = Math.min(pages, Math.max(1, parseInt(qs.get('page') || '1', 10) || 1));
      return json(res, 200, { imported: true, total: list.length, page, pages, size, rows: list.slice((page - 1) * size, page * size) }, RNO);
    }
    if (url === '/api/roster/import' && req.method === 'POST') {
      if (!ownerOnly(req, res)) return;
      const b = await bigBody(req, 6000000);
      const arr = Array.isArray(b.students) ? b.students : null;
      if (!arr || !arr.length) return json(res, 400, { error: 'empty' }, RNO);
      if (arr.length > 5000) return json(res, 400, { error: 'too-many' }, RNO);
      const t = v => String(v == null ? '' : v).slice(0, 120);
      const clean = [];
      for (const s of arr) {
        if (!s || typeof s !== 'object') continue;
        const rec = { id: t(s.id), grade: t(s.grade), cls: t(s.cls), name: t(s.name), sid: t(s.sid), fid: t(s.fid), nat: t(s.nat), p1: t(s.p1), p2: t(s.p2), pm: t(s.pm), status: t(s.status), notes: t(s.notes).slice(0, 200), flags: Array.isArray(s.flags) ? s.flags.slice(0, 6).map(x => t(x).slice(0, 20)) : [] };
        if (rec.name) clean.push(rec);
      }
      if (!clean.length) return json(res, 400, { error: 'empty' }, RNO);
      const prev = (await kvGet('roster')) || {};
      const students = (b.mode === 'append' && Array.isArray(prev.students)) ? prev.students.concat(clean) : clean;
      await kvSet('roster', { at: new Date().toISOString(), source: t(b.source).slice(0, 80), students });
      try {
        const cls = {}; for (const s of students) { const k = s.grade + '||' + s.cls; cls[k] = (cls[k] || 0) + 1; }
        const keep = ((await kvGet('adm_classes')) || []).filter(x => x && x.src !== 'roster');
        const seeded = Object.keys(cls).map(k => { const p = k.split('||'); return { id: 'rc_' + crypto.createHash('sha1').update(k).digest('hex').slice(0, 8), grade: p[0], name: p[1], students: String(cls[k]) + ' طالب', src: 'roster' }; });
        await kvSet('adm_classes', keep.concat(seeded).slice(0, 500));
      } catch (e) {}
      logEv('owner', 'استيراد كشف الطلاب (' + students.length + ' طالب)');
      return json(res, 200, { ok: true, count: students.length }, RNO);
    }
    if (url === '/api/roster/clear' && req.method === 'POST') {
      if (!ownerOnly(req, res)) return;
      await kvSet('roster', { at: new Date().toISOString(), source: '', students: [] });
      logEv('owner', 'حذف كشف الطلاب');
      return json(res, 200, { ok: true }, RNO);
    }
    if (url === '/api/log') {
      let c = dec(cookie(req, 'bn')); if (!c) { const rawL = await kvGet('banan_cred'); c = rawL ? dec(rawL) : null; } if (!c) return json(res, 200, { linked: false });
      return json(res, 200, { linked: true, log: actlog.slice(0, 100) });
    }
    if (url === '/api/banan/report/meta' && req.method === 'POST') {
      let c = dec(cookie(req, 'bn')); if (!c) { const rawM = await kvGet('banan_cred'); c = rawM ? dec(rawM) : null; } if (!c) return json(res, 200, { linked: false });
      const d = await reportMeta(c.u, c.p); if (!d) return json(res, 200, { linked: false, expired: true });
      return json(res, 200, { linked: true, ...d });
    }
    if (url === '/api/banan/report/session' && req.method === 'POST') {
      let c = dec(cookie(req, 'bn')); if (!c) { const rawS = await kvGet('banan_cred'); c = rawS ? dec(rawS) : null; } if (!c) return json(res, 200, { linked: false });
      const b = await body(req); if (!b.term || !b.subject || !b.cls) return json(res, 400, { error: 'missing' });
      const d = await reportSession(c.u, c.p, b.term, b.subject, b.cls); if (!d) return json(res, 502, { error: 'banan' });
      logEv(c.u, 'عرض تقرير إدارة الحصص من بنان');
      return json(res, 200, { linked: true, ...d });
    }
    if (url === '/api/banan/unlink' && req.method === 'POST') { const c = dec(cookie(req, 'bn')); if (c) { sessions.delete(c.u); logEv(c.u, 'فصل حساب بنان'); } return json(res, 200, { ok: true }, { 'Set-Cookie': `bn=; Max-Age=0; ${CK}` }); }
  } catch (e) { return json(res, 502, { error: 'banan' }); }
  const f = path.join(__dirname, url === '/' ? 'index.html' : path.normalize(url).replace(/^(\.\.[\/\\])+/, ''));
  if (/server\.js|package\.json/.test(f)) { res.statusCode = 404; res.end('not found'); return; }
  const serveIndexFallback = (u) => {
    fs.readFile(path.join(__dirname, 'index.html'), (e2, d2) => {
      if (e2) { res.statusCode = 404; res.end('not found'); return; }
      const inject = '<script src="/roster-ui.js"></script><script src="/security-ui.js"></script><script src="/org-ui.js"></script><script src="/banan-ui.js"></script>';
      const seg = String(u || '').replace(/^\/+|\/+$/g, '');
      const redirect = (seg && seg.indexOf('/') < 0) ? '<script>if(location.pathname!=="/"&&!location.hash){location.replace("/#/"+location.pathname.split("/").filter(Boolean).join("/"))}</script>' : '';
      const out = Buffer.from(String(d2).replace('</body>', inject + redirect + '</body>'));
      res.setHeader('Cache-Control', 'no-store');
      if (/googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex/i.test(String(req.headers['user-agent'] || ''))) res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return sendBuf(req, res, out, 'text/html; charset=utf-8');
    });
  };
  fs.readFile(f, (e, d) => { if (e) {
    const isAsset = /\.(js|css|png|jpg|jpeg|svg|ico|webp|json|txt|map|woff2?|ttf)$/i.test(url);
    if (isAsset || url.indexOf('/api/') === 0 || url.indexOf('/g/') === 0) { res.statusCode = 404; res.end('not found'); return; }
    serveIndexFallback(url);
    return;
  }
    let out = d;
    if (/[\\/]index\.html$/.test(f)) { out = Buffer.from(String(d).replace('</body>', '<script src="/roster-ui.js"></script><script src="/security-ui.js"></script><script src="/org-ui.js"></script><script src="/banan-ui.js"></script></body>')); if (/googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex/i.test(String(req.headers['user-agent'] || ''))) res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive'); }
    res.setHeader('Cache-Control', 'no-store'); sendBuf(req, res, out, types[path.extname(f)] || 'text/plain'); });
}).listen(PORT, () => { console.log('listening', PORT); tdbInit(); });
