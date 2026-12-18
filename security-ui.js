/* ================= الأمان: أكواد الاسترجاع وتغيير كلمة المرور =================
   استرجاع الحساب من غير أي خدمة مدفوعة: 10 أكواد تُعرض مرة واحدة، تُحفظ على
   السيرفر كـ hashes فقط، وكل كود يُستخدم مرة واحدة. */
(function () {
  var L = {
    'الأمان': 'Security',
    'الصلاحيات': 'Permissions',
    'مفتوحة': 'On',
    'مغلقة': 'Off',
    'فتح الكل': 'All on',
    'إغلاق الكل': 'All off',
    'أكواد الاسترجاع': 'Recovery codes',
    'تغيير كلمة المرور': 'Change password',
    'إنشاء أكواد جديدة': 'Generate new codes',
    'استرجاع الحساب بكود': 'Recover with a code',
    'كلمة المرور الحالية': 'Current password',
    'كلمة المرور الجديدة': 'New password',
    'تأكيد كلمة المرور': 'Confirm password',
    'حفظ': 'Save',
    'الكود': 'Code',
    'استرجاع': 'Recover',
    'الأكواد تُعرض مرة واحدة فقط. احفظها في مكان آمن — كل كود يُستخدم مرة واحدة، ولو ضاع الكود وكلمة المرور ما فيش استرجاع من الموقع.':
      'Codes are shown once. Keep them safe — each works once, and if you lose both the codes and the password the site cannot recover the account.',
    'باقي': 'remaining',
    'من': 'of',
    'تم إنشاء 10 أكواد جديدة': 'Generated 10 new codes',
    'تم تغيير كلمة المرور': 'Password changed',
    'كلمة المرور الحالية غير صحيحة': 'Current password is not correct',
    'كلمة المرور قصيرة (8 حروف على الأقل)': 'Password too short (8 characters minimum)',
    'الكود غير صحيح أو مستخدم': 'Code is wrong or already used',
    'الكلمتان غير متطابقتين': 'Passwords do not match',
    'تم الاسترجاع. ادخل بكلمة المرور الجديدة.': 'Recovered. Sign in with the new password.',
    'لا توجد أكواد بعد': 'No codes yet',
    'نسيت كلمة المرور؟ استرجاع بكود': 'Forgot the password? Recover with a code',
    'نسخ الأكواد': 'Copy codes',
    'تم النسخ': 'Copied'
  };
  for (var k in L) TRN[k] = L[k];

  function sec() { S.sec = S.sec || { st: null, codes: null, err: '', msg: '', busy: false }; return S.sec; }
  function post(u, b) {
    return fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); });
  }

  window.loadSec = function () {
    fetch('/api/auth/recovery/status').then(function (r) { return r.json(); }).then(function (j) {
      sec().st = (j && !j.error) ? j : { generated: false, remaining: 0, total: 0 };
      if (location.hash === '#/security') go();
    }).catch(function () { sec().st = { generated: false, remaining: 0, total: 0 }; });
  };
  window.genCodes = function () {
    var s = sec(); if (s.busy) return; s.busy = true; s.err = ''; s.msg = '';
    post('/api/auth/recovery/setup', {}).then(function (r) {
      s.busy = false;
      if (r.ok && r.j && r.j.codes) { s.codes = r.j.codes; s.msg = 'تم إنشاء 10 أكواد جديدة'; loadSec(); go(); }
      else { s.err = 'تعذّر إنشاء الأكواد'; go(); }
    }).catch(function () { s.busy = false; s.err = 'تعذّر إنشاء الأكواد'; go(); });
  };
  window.copyCodes = function () {
    var s = sec(); if (!s.codes) return;
    try { navigator.clipboard.writeText(s.codes.join('\n')); toast('تم النسخ'); } catch (e) { toast(s.codes.join(' ')); }
  };
  window.changePw = function () {
    var s = sec(); s.err = ''; s.msg = '';
    var g = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
    var cur = g('pwC'), n1 = g('pwN'), n2 = g('pwN2');
    if (n1.length < 8) { s.err = 'كلمة المرور قصيرة (8 حروف على الأقل)'; go(); return; }
    if (n1 !== n2) { s.err = 'الكلمتان غير متطابقتين'; go(); return; }
    post('/api/auth/password', { current: cur, next: n1 }).then(function (r) {
      if (r.ok) { s.msg = 'تم تغيير كلمة المرور'; go(); }
      else { s.err = (r.j && r.j.error === 'weak') ? 'كلمة المرور قصيرة (8 حروف على الأقل)' : 'كلمة المرور الحالية غير صحيحة'; go(); }
    }).catch(function () { s.err = 'تعذّر الحفظ'; go(); });
  };
  window.doRecover = function () {
    var s = sec(); s.err = ''; s.msg = '';
    var g = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
    var c = g('rcCode').trim(), n1 = g('rcN'), n2 = g('rcN2');
    if (!c) { s.err = 'الكود غير صحيح أو مستخدم'; go(); return; }
    if (n1.length < 8) { s.err = 'كلمة المرور قصيرة (8 حروف على الأقل)'; go(); return; }
    if (n1 !== n2) { s.err = 'الكلمتان غير متطابقتين'; go(); return; }
    post('/api/auth/recovery/use', { code: c, password: n1 }).then(function (r) {
      if (r.ok) { S.auth = false; location.hash = '#/login'; toast('تم الاسترجاع. ادخل بكلمة المرور الجديدة.'); }
      else { s.err = (r.j && r.j.error === 'many') ? 'محاولات كثيرة — انتظر دقيقة' : 'الكود غير صحيح أو مستخدم'; go(); }
    }).catch(function () { s.err = 'تعذّر الاتصال'; go(); });
  };

  V.security = function () {
    if (!S.auth) return shell(head('الأمان', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    var s = sec();
    if (s.st === null) { loadSec(); return shell(head('الأمان', 'الحساب والاسترجاع') + '<div class="card"><div class="sub">جارٍ التحميل...</div></div>'); }
    var st = s.st || {};
    var codesHtml = s.codes
      ? '<div class="note" style="font-family:monospace;direction:ltr;line-height:2;font-size:15px">' + s.codes.map(function (c) { return esc(c); }).join('<br>') + '</div>'
        + '<div style="margin-top:10px"><button class="btn sm" onclick="copyCodes()">نسخ الأكواد</button></div>'
      : '';
    return shell(head('الأمان', 'أكواد الاسترجاع وكلمة المرور — كل شيء داخل الموقع، بدون رسائل SMS ولا خدمات مدفوعة') +
      (s.err ? '<div class="note" style="background:#fde8e8">' + esc(s.err) + '</div>' : '') +
      (s.msg ? '<div class="note">' + esc(s.msg) + '</div>' : '') +
      '<div class="grid g2"><div class="card"><h2>أكواد الاسترجاع</h2>' +
      '<div class="sub">' + (st.generated ? (st.remaining + ' ' + 'باقي' + ' ' + 'من' + ' ' + st.total) : 'لا توجد أكواد بعد') + '</div>' +
      '<div class="sub" style="margin-top:8px">الأكواد تُعرض مرة واحدة فقط. احفظها في مكان آمن — كل كود يُستخدم مرة واحدة، ولو ضاع الكود وكلمة المرور ما فيش استرجاع من الموقع.</div>' +
      '<button class="btn" style="margin-top:12px" ' + (s.busy ? 'disabled' : '') + ' onclick="genCodes()">إنشاء أكواد جديدة</button>' +
      codesHtml + '</div>' +
      '<div class="card"><h2>تغيير كلمة المرور</h2>' +
      '<label>كلمة المرور الحالية</label><input id="pwC" type="password" autocomplete="current-password">' +
      '<label>كلمة المرور الجديدة</label><input id="pwN" type="password" autocomplete="new-password">' +
      '<label>تأكيد كلمة المرور</label><input id="pwN2" type="password" autocomplete="new-password">' +
      '<button class="btn" style="margin-top:12px" onclick="changePw()">حفظ</button></div></div>');
  };

  V.recover = function () {
    var s = sec();
    return shell(head('استرجاع الحساب بكود', 'استخدم أحد أكواد الاسترجاع التي حفظتها، وحدّد كلمة مرور جديدة') +
      (s.err ? '<div class="note" style="background:#fde8e8">' + esc(s.err) + '</div>' : '') +
      '<div class="card" style="max-width:520px"><label>الكود</label><input id="rcCode" dir="ltr" placeholder="XXXXX-XXXXX" autocomplete="off">' +
      '<label>كلمة المرور الجديدة</label><input id="rcN" type="password" autocomplete="new-password">' +
      '<label>تأكيد كلمة المرور</label><input id="rcN2" type="password" autocomplete="new-password">' +
      '<button class="btn" style="margin-top:12px" onclick="doRecover()">استرجاع</button>' +
      '<div style="margin-top:10px"><a href="#/login" style="color:#4f46e5;font-size:14px">رجوع لتسجيل الدخول</a></div></div>');
  };

  /* ---- الصلاحيات: لكل مستخدم، لكل قائمة مفتاح تشغيل/إيقاف (كل القوائم مفتوحة افتراضياً) ---- */
  window.permSet = function (id, key, on) {
    var t = (S.tc || []).filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    t.menus = t.menus || {}; t.menus[key] = !!on;
    if (id === 'owner') S.mym = t.menus;
    post('/api/admin/menus', { id: id, menus: t.menus }).then(function (r) {
      if (r.ok) { toast('تم الحفظ'); go(); } else { toast('تعذّر الحفظ'); go(); }
    }).catch(function () { toast('تعذّر الحفظ'); });
  };
  window.permAll = function (id, on) {
    var t = (S.tc || []).filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    var m = {}; nav.forEach(function (n) { if (n[0] !== 'login') m[n[0]] = !!on; });
    t.menus = m; if (id === 'owner') S.mym = m;
    post('/api/admin/menus', { id: id, menus: m }).then(function () { toast('تم الحفظ'); go(); }).catch(function () { toast('تعذّر الحفظ'); });
  };
  var REMIND = [
    { k: 'ودّي', t: 'السلام عليكم أستاذ/ة {الاسم}،\nمعك {المعلم} معلم الساينس.\nتذكير بسيط بخصوص اشتراك {الشهر}: المبلغ {المبلغ} ريال، والاستحقاق {التاريخ}.\nلو فيه أي ظرف، كلّمني ونرتّبها سوا. شكراً لتعاونك.' },
    { k: 'مختصر', t: 'تذكير: اشتراك {الشهر} للطالب/ة {الاسم} بمبلغ {المبلغ} ريال، مستحق {التاريخ}.\nشكراً — {المعلم}' },
    { k: 'رسمي', t: 'تحية طيبة،\nنودّ تذكيركم بأن اشتراك الطالب/ة {الاسم} لشهر {الشهر} بمبلغ {المبلغ} ريال أصبح مستحقاً بتاريخ {التاريخ}.\nيرجى التكرم بالسداد أو التواصل معنا لأي استفسار.\nمع تحياتي، {المعلم}' }
  ];
  window.remindCopy = function (i) {
    var txt = (REMIND[i] || {}).t || '';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); }
      else {
        var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      }
      toast('تم النسخ');
    } catch (e) { toast('تعذّر النسخ'); }
  };
  V.remind = function () {
    if (!S.auth) return shell(head('تذكير بالدفع', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    var cards = REMIND.map(function (r, i) {
      return '<div class="card"><h2>' + esc(r.k) + '</h2>'
        + '<div class="bubble me" dir="auto" style="white-space:pre-line">' + esc(r.t) + '</div>'
        + '<button class="btn sm ghost" style="margin-top:10px" onclick="remindCopy(' + i + ')">نسخ النص</button></div>';
    }).join('');
    return shell(head('تذكير بالدفع', 'نصوص جاهزة تنسخها وترسلها بنفسك — لا يُرسل شيء من الموقع') +
      '<div class="note">الموقع لا يرسل أي رسالة بنفسه. انسخ النص، استبدل {الاسم} و{المبلغ} و{التاريخ} و{الشهر} و{المعلم}، ثم أرسله من واتساب أو بنان.</div>'
      + cards);
  };

  window.loadAcad = function () {
    return fetch('/api/academy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      S.acad = (j && j.data) ? j.data : {};
      if (location.hash === '#/academy' && typeof go === 'function') go();
      return S.acad;
    }).catch(function () { S.acad = {}; return S.acad; });
  };
  window.saveAcad = function () {
    var g = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
    var b = { name: g('acName'), phone: g('acPhone'), email: g('acEmail'), address: g('acAddr'), note: g('acNote') };
    post('/api/academy', b).then(function (r) {
      if (r.ok) { toast('تم حفظ بيانات الأكاديمية'); loadAcad(); } else { toast('تعذّر الحفظ'); }
    }).catch(function () { toast('تعذّر الحفظ'); });
  };
  window.acadLogo = function (inp) {
    var f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 600000) { toast('الصورة كبيرة — الحد 600 كيلوبايت'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      post('/api/academy', { logo: String(rd.result) }).then(function (r) {
        if (r.ok) { toast('تم حفظ الشعار'); loadAcad(); } else { toast('تعذّر حفظ الشعار'); }
      }).catch(function () { toast('تعذّر حفظ الشعار'); });
    };
    rd.readAsDataURL(f);
  };
  V.academy = function () {
    if (!S.auth) return shell(head('بيانات الأكاديمية', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    if (S.acad === undefined) { loadAcad(); return shell(head('بيانات الأكاديمية', 'جارٍ التحميل...') + '<div class="card"><div class="sub">جارٍ التحميل...</div></div>'); }
    var d = S.acad || {};
    var val = function (x) { return esc(x || ''); };
    return shell(head('بيانات الأكاديمية', 'تظهر في التقارير والشهادات والفواتير') +
      '<div class="card" style="max-width:640px">'
      + '<label>اسم الأكاديمية</label><input id="acName" value="' + val(d.name) + '">'
      + '<label>رقم التواصل</label><input id="acPhone" dir="ltr" value="' + val(d.phone) + '">'
      + '<label>البريد الإلكتروني</label><input id="acEmail" dir="ltr" value="' + val(d.email) + '">'
      + '<label>العنوان</label><input id="acAddr" value="' + val(d.address) + '">'
      + '<label>ملاحظة تظهر أسفل المستندات</label><input id="acNote" value="' + val(d.note) + '">'
      + '<div style="margin-top:12px"><label>الشعار</label>'
      + (d.logo ? '<div style="margin:8px 0"><img src="' + d.logo + '" alt="logo" style="max-height:80px;border-radius:8px"></div>' : '<div class="sub">لا يوجد شعار بعد</div>')
      + '<input type="file" accept="image/png,image/jpeg,image/webp" onchange="acadLogo(this)"></div>'
      + '<button class="btn" style="margin-top:14px" onclick="saveAcad()">حفظ</button>'
      + '</div>');
  };

  window.loadFin = function () {
    return fetch('/api/finance/summary', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      S.fin = j || { subs: [], expenses: [], totals: { subsCount: 0, subsTotal: 0, expCount: 0, expTotal: 0, net: 0, pastDueCount: 0 } };
      return S.fin;
    }).catch(function () { S.fin = null; return null; });
  };
  function fv(id) { var e = document.getElementById(id); return e ? String(e.value || '') : ''; }
window.finReload = function () { S.fin = undefined; loadFin().then(function () { if (typeof go === 'function') go(); }); };
window.finPick = function (id) { S.finSel = id; go(); };
window.finSaveSub = function () {
  var who = String(fv('fWho') || '').trim();
  if (!who) { toast('اكتب اسم الطالب أو ولي الأمر'); return; }
  post('/api/finance/sub', { who: who, type: fv('fType') || '', amount: fv('fAmt') || 0, due: fv('fDue') || '' }).then(function (r) {
    if (r.ok) { toast('حُفظ الاشتراك'); finReload(); } else { toast('تعذّر الحفظ'); }
  }).catch(function () { toast('تعذّر الحفظ'); });
};
window.finPay = function () {
  var id = fv('fPaySub');
  if (!id) { toast('اختر الاشتراك أولاً'); return; }
  var body = { id: id, paid: fv('fPayAmt') || 0, paidAt: fv('fPayDate') || '', status: fv('fPayStatus') || 'unpaid' };
  post('/api/finance/sub', body).then(function (r) {
    if (r.ok) { toast('سُجّلت الدفعة'); finReload(); } else { toast('تعذّر تسجيل الدفعة'); }
  }).catch(function () { toast('تعذّر تسجيل الدفعة'); });
};
window.finDelSub = function (id) {
  post('/api/finance/sub/delete', { id: id }).then(function (r) {
    if (r.ok) { toast('حُذف السجل'); finReload(); } else { toast('تعذّر الحذف'); }
  }).catch(function () { toast('تعذّر الحذف'); });
};
window.finAddExp = function () {
  var label = String(fv('fExpLabel') || '').trim();
  if (!label) { toast('اكتب بند المصروف'); return; }
  post('/api/finance/expense', { label: label, amount: fv('fExpAmt') || 0 }).then(function (r) {
    if (r.ok) { toast('حُفظ المصروف'); finReload(); } else { toast('تعذّر الحفظ'); }
  }).catch(function () { toast('تعذّر الحفظ'); });
};
window.finDelExp = function (id) {
  post('/api/finance/expense/delete', { id: id }).then(function (r) {
    if (r.ok) { finReload(); } else { toast('تعذّر الحذف'); }
  }).catch(function () { toast('تعذّر الحذف'); });
};
window.loadFinPerms = function () {
  return fetch('/api/finance/perms', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    S.finperms = (j && j.perms) || {};
    return S.finperms;
  }).catch(function () { S.finperms = {}; return S.finperms; });
};
window.finPermCard = function (u) {
  if (!u || u.id === 'owner') return '';
  var fp = (S.finperms || {})[u.id] || {};
  var row = function (field, label) {
    var on = !!fp[field];
    return '<div class="row"><div class="grow"><b>' + label + '</b></div>'
      + '<label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="finPermSet(\'' + esc(u.id) + '\',\'' + field + '\',this.checked)"><span class="sub">' + (on ? 'مسموح' : 'ممنوع') + '</span></label></div>';
  };
  return '<div class="card" style="margin-top:16px"><h2>الصلاحيات المالية</h2>'
    + '<div class="sub">أي الحقول المالية يراها هذا المستخدم، وهل يسجّل مدفوعات. المالك يرى كل شيء دائماً.</div>'
    + row('amounts', 'يرى المبالغ (إجمالي الاشتراكات والمصروفات)')
    + row('paid', 'يرى المدفوع والمتبقي وتاريخ الدفع')
    + row('dues', 'يرى قائمة المستحقات')
    + row('record', 'يسجّل المدفوعات ويضيف الاشتراكات والمصروفات')
    + '</div>';
};
window.finPermSet = function (user, field, on) {
  var cur = Object.assign({}, (S.finperms || {})[user] || {});
  cur[field] = !!on;
  post('/api/finance/perms', { user: user, amounts: !!cur.amounts, paid: !!cur.paid, dues: !!cur.dues, record: !!cur.record }).then(function (r) {
    if (r.ok) { toast('حُفظت الصلاحية المالية'); loadFinPerms().then(function () { go(); }); }
    else { toast('تعذّر الحفظ'); }
  }).catch(function () { toast('تعذّر الحفظ'); });
};

window.finApplyTx = function () {
  S.finFrom = (document.getElementById('fTxFrom') || {}).value || '';
  S.finTo = (document.getElementById('fTxTo') || {}).value || '';
  loadFinTx();
};
window.loadFinTx = function () {
  var qs = '?from=' + encodeURIComponent(S.finFrom || '') + '&to=' + encodeURIComponent(S.finTo || '');
  return fetch('/api/finance/tx' + qs, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    S.finTx = j || { count: 0, items: [], sums: { paid: 0, exp: 0 } };
    if (typeof go === 'function') go();
    return S.finTx;
  }).catch(function () { S.finTx = { count: 0, items: [], sums: { paid: 0, exp: 0 } }; });
};
window.finExport = function () {
  var qs = '?from=' + encodeURIComponent(S.finFrom || '') + '&to=' + encodeURIComponent(S.finTo || '');
  location.href = '/api/finance/export' + qs;
};
V.finance = function () {
  if (!S.auth && !S.finCan) return shell(head('المالية', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
  if (S.fin === undefined) { loadFin().then(function () { if (typeof go === 'function') go(); }); return shell(head('المالية', 'جارٍ التحميل...') + '<div class="card"><div class="sub">جارٍ التحميل...</div></div>'); }
  if (S.fin === null) return shell(head('المالية', '') + '<div class="card"><div class="sub">تعذّر تحميل البيانات المالية</div><button class="btn sm ghost" onclick="finReload()">إعادة المحاولة</button></div>');
  if (S.finTx === undefined) { S.finTx = null; loadFinTx(); }
  var f = S.fin, tt = f.totals || {}, can = f.can || {};
  var money = function (n) { return (Math.round((n || 0) * 100) / 100).toLocaleString('en-US'); };
  var chip = function (st) { return st === 'paid' ? '<b class="ok">مدفوع</b>' : '<b class="bad">غير مدفوع</b>'; };
  var subs = f.subs || [], dues = f.dues || [], exps = f.expenses || [];
  var KIND = { sub_add: 'إضافة اشتراك', sub_edit: 'تعديل اشتراك', sub_pay: 'تسجيل دفعة', sub_del: 'حذف اشتراك', exp_add: 'إضافة مصروف', exp_del: 'حذف مصروف' };
  var tx = S.finTx || { count: 0, items: [], sums: { paid: 0, exp: 0 } };
  var txRows = (tx.items || []).length ? tx.items.map(function (x) {
    return '<div class="row"><div class="grow"><b>' + esc(KIND[x.kind] || x.kind) + '</b><div class="sub">' + esc(x.who || '') + (x.by ? ' · ' + esc(x.by) : '') + '</div></div>'
      + '<div class="grow" dir="ltr" style="text-align:right">' + (x.paid ? money(x.paid) : (x.amount ? money(x.amount) : '')) + '</div>'
      + '<div class="sub" dir="ltr">' + esc(String(x.t || '').slice(0, 10)) + '</div></div>';
  }).join('') : '<div class="sub">لا توجد معاملات مسجلة في هذه الفترة</div>';
  var txCard = '<div class="card"><h2>المعاملات المالية</h2>'
    + '<div class="sub">كل عملية مالية مسجلة بالتاريخ ومن قام بها · مدفوعات الفترة: ' + money(tx.sums && tx.sums.paid) + ' · مصروفات الفترة: ' + money(tx.sums && tx.sums.exp) + '</div>'
    + '<div class="grid g2" style="margin:10px 0"><div><label>من تاريخ</label><input id="fTxFrom" type="date" dir="ltr" value="' + esc(S.finFrom || '') + '"></div>'
    + '<div><label>إلى تاريخ</label><input id="fTxTo" type="date" dir="ltr" value="' + esc(S.finTo || '') + '"></div></div>'
    + '<div style="display:flex;gap:8px"><button class="btn sm" onclick="finApplyTx()">تطبيق الفترة</button>'
    + '<button class="btn sm ghost" onclick="finExport()">تصدير CSV</button></div>'
    + txRows + '</div>';

  var rows = subs.length ? subs.map(function (x) {
    var s = '<div class="row"><div class="grow"><b>' + esc(x.who || '—') + '</b><div class="sub">' + esc(x.type || '') + (x.due ? ' · استحقاق ' + esc(x.due) : '') + '</div></div>';
    if (can.amounts) s += '<div class="grow" dir="ltr" style="text-align:right">' + money(x.amount) + '</div>';
    if (can.paid) s += '<div class="grow" dir="ltr" style="text-align:right">' + money(x.paid) + '<div class="sub">متبقي ' + money(x.remaining) + '</div></div>';
    s += '<div>' + chip(x.status) + (x.paidAt ? '<div class="sub" dir="ltr">' + esc(x.paidAt) + '</div>' : '') + '</div>';
    if (can.record) s += '<div style="display:flex;gap:6px"><button class="btn sm ghost" onclick="finPick(\'' + esc(x.id) + '\')">تسجيل دفعة</button><button class="btn sm ghost" onclick="finDelSub(\'' + esc(x.id) + '\')">حذف</button></div>';
    return s + '</div>';
  }).join('') : '<div class="sub">لا توجد اشتراكات مسجلة بعد</div>';
  var dueRows = dues.length ? dues.map(function (x) {
    return '<div class="row"><div class="grow"><b>' + esc(x.who || '—') + '</b><div class="sub">' + (x.overdue ? '<b class="bad">متأخر</b>' : 'قائم') + (x.due ? ' · ' + esc(x.due) : '') + '</div></div>'
      + (can.amounts && x.amount !== undefined ? '<div class="grow" dir="ltr" style="text-align:right">' + money(x.amount) + '</div>' : '')
      + (x.remaining !== undefined ? '<div class="grow" dir="ltr" style="text-align:right"><b>' + money(x.remaining) + '</b><div class="sub">متبقي</div></div>' : '') + '</div>';
  }).join('') : '<div class="sub">لا توجد مستحقات — كل الاشتراكات المسجلة مدفوعة</div>';
  var expRows = exps.length ? exps.map(function (x) {
    return '<div class="row"><div class="grow"><b>' + esc(x.label || '—') + '</b></div><div class="grow" dir="ltr" style="text-align:right">' + money(x.amount) + '</div>'
      + (can.record ? '<div><button class="btn sm ghost" onclick="finDelExp(\'' + esc(x.id) + '\')">حذف</button></div>' : '') + '</div>';
  }).join('') : '<div class="sub">لا توجد مصروفات مسجلة بعد</div>';
  var payOpts = '<option value="">— اختر الاشتراك —</option>' + subs.map(function (x) {
    return '<option value="' + esc(x.id) + '"' + (S.finSel === x.id ? ' selected' : '') + '>' + esc(x.who || x.id) + (can.amounts ? ' · ' + money(x.amount) : '') + (x.status === 'paid' ? ' · مدفوع' : '') + '</option>';
  }).join('');
  var cards = '<div class="grid g2" style="margin-bottom:16px">';
  if (can.amounts) {
    cards += '<div class="card"><h2>' + money(tt.subsTotal) + '</h2><div class="sub">إجمالي الاشتراكات · ' + (tt.subsCount || 0) + ' سجل</div></div>';
    cards += '<div class="card"><h2>' + money(tt.expTotal) + '</h2><div class="sub">المصروفات · ' + (tt.expCount || 0) + ' بند</div></div>';
    cards += '<div class="card"><h2>' + money(tt.net) + '</h2><div class="sub">الصافي (اشتراكات − مصروفات)</div></div>';
  }
  if (can.paid) {
    cards += '<div class="card"><h2>' + money(tt.paidTotal) + '</h2><div class="sub">المدفوع · ' + (tt.paidCount || 0) + ' سجل</div></div>';
    cards += '<div class="card"><h2>' + money(tt.remainingTotal) + '</h2><div class="sub">المتبقي (مستحقات) · ' + (tt.unpaidCount || 0) + ' غير مدفوع</div></div>';
  }
  cards += '<div class="card"><h2>' + (tt.pastDueCount || 0) + '</h2><div class="sub">اشتراكات غير مدفوعة تجاوزت تاريخ الاستحقاق</div></div></div>';
  var addCard = can.record ? '<div class="card"><h2>إضافة اشتراك</h2>'
    + '<div class="grid g2"><div><label>الطالب / ولي الأمر</label><input id="fWho" placeholder="الاسم"></div>'
    + '<div><label>النوع</label><input id="fType" placeholder="شهري / ترم / سنوي"></div>'
    + '<div><label>المبلغ</label><input id="fAmt" dir="ltr" inputmode="decimal" placeholder="0"></div>'
    + '<div><label>تاريخ الاستحقاق</label><input id="fDue" type="date" dir="ltr"></div></div>'
    + '<button class="btn" style="margin-top:12px" onclick="finSaveSub()">حفظ الاشتراك</button></div>' : '';
  var payCard = can.record ? '<div class="card"><h2>تسجيل دفعة</h2>'
    + '<div class="sub">الحالة والمبلغ المدفوع وتاريخ الدفع. المتبقي = المبلغ − المدفوع.</div>'
    + '<div style="margin-top:10px"><label>الاشتراك</label><select id="fPaySub">' + payOpts + '</select></div>'
    + '<div class="grid g2" style="margin-top:10px"><div><label>المبلغ المدفوع</label><input id="fPayAmt" dir="ltr" inputmode="decimal" placeholder="0"></div>'
    + '<div><label>تاريخ الدفع</label><input id="fPayDate" type="date" dir="ltr"></div>'
    + '<div><label>الحالة</label><select id="fPayStatus"><option value="paid">مدفوع</option><option value="unpaid">غير مدفوع</option></select></div></div>'
    + '<button class="btn" style="margin-top:12px" onclick="finPay()">حفظ الدفعة</button></div>' : '';
  var expCard = can.amounts ? '<div class="card"><h2>المصروفات</h2>' + expRows
    + (can.record ? '<div class="grid g2" style="margin-top:12px"><div><label>البند</label><input id="fExpLabel" placeholder="إيجار / كهرباء / طباعة"></div><div><label>المبلغ</label><input id="fExpAmt" dir="ltr" inputmode="decimal" placeholder="0"></div></div><button class="btn" style="margin-top:12px" onclick="finAddExp()">حفظ المصروف</button>' : '') + '</div>' : '';
  return shell(head('المالية', 'حالة الدفع والمبلغ المدفوع وتاريخ الدفع لكل اشتراك · والمستحقات = الإجمالي − المدفوع') +
    cards +
    '<div class="card"><h2>الاشتراكات</h2>' + rows + '</div>' +
    payCard + addCard +
    '<div class="card"><h2>المستحقات</h2><div class="sub">كل اشتراك باقي عليه مبلغ، الأقدم استحقاقاً أولاً</div>' + dueRows + '</div>' +
    expCard + txCard +
    '<button class="btn sm ghost" style="margin-top:12px" onclick="finReload()">تحديث</button>');
};

function loadClosed() {
    return fetch('/api/admin/closed', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      S.closed = {};
      ((j && j.items) || []).forEach(function (x) { S.closed[x.id] = x; });
      return S.closed;
    }).catch(function () { S.closed = {}; return S.closed; });
  }
  window.accClose = function (id) {
    var el = document.getElementById('accDays');
    var days = el ? (parseInt(el.value, 10) || 30) : 30;
    post('/api/admin/close', { id: id, days: days }).then(function (r) {
      if (r.ok) { toast('تم إغلاق الحساب — مهلة ' + days + ' يوم'); loadClosed().then(function () { go(); }); }
      else { toast(r.j && r.j.error === 'owner' ? 'لا يمكن إغلاق حساب المالك' : 'تعذّر إغلاق الحساب'); }
    }).catch(function () { toast('تعذّر إغلاق الحساب'); });
  };
  window.accReopen = function (id) {
    post('/api/admin/reopen', { id: id }).then(function (r) {
      if (r.ok) { toast('تم إلغاء الإغلاق'); loadClosed().then(function () { go(); }); }
      else { toast('تعذّر إلغاء الإغلاق'); }
    }).catch(function () { toast('تعذّر إلغاء الإغلاق'); });
  };
  V.perms = function () {
    if (!S.auth) return shell(head('الصلاحيات', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    if (S.tc === undefined) { loadTeachers(); return shell(head('الصلاحيات', 'القوائم لكل مستخدم') + '<div class="card"><div class="sub">جارٍ التحميل...</div></div>'); }
  if (S.finperms === undefined) { loadFinPerms().then(function () { if (typeof go === 'function') go(); }); }
    var users = S.tc || [];
    if (!users.length) return shell(head('الصلاحيات', '') + '<div class="card"><div class="sub">لا يوجد مستخدمون</div></div>');
    var sel = Math.min(S.psel || 0, users.length - 1), u = users[sel] || {}, m = u.menus || {};
    var closeBox = '';
    if (u.id && u.id !== 'owner') {
      var cc = (S.closed || {})[u.id];
      var left = cc && cc.until ? Math.max(0, Math.ceil((cc.until - Date.now()) / 86400000)) : 0;
      closeBox = '<div class="note" style="margin:10px 0">' + (cc
        ? 'الحساب مغلق: لا يستطيع الدخول الآن. البيانات تُحذف بعد ' + left + ' يوم، ويمكنك إلغاء الإغلاق في أي وقت قبل ذلك.'
        : 'الحساب نشط. الإغلاق يمنع الدخول فوراً ويترك مهلة قبل حذف البيانات، ويمكن التراجع عنه.') + '</div>'
        + '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">'
        + (cc
          ? '<button class="btn sm" onclick="accReopen(\'' + esc(u.id) + '\')">إلغاء الإغلاق</button>'
          : '<select id="accDays" style="max-width:150px"><option value="7">7 أيام</option><option value="30" selected>30 يوم</option><option value="90">90 يوم</option></select>'
            + '<button class="btn sm ghost" onclick="accClose(\'' + esc(u.id) + '\')">إغلاق الحساب</button>')
        + '</div>';
    }

    var tabs = users.map(function (x, i) {
      return '<button class="' + (i === sel ? 'on' : '') + '" onclick="S.psel=' + i + ';go()">' + esc(x.name || x.id) + ' · ' + esc(x.kind === 'demo' ? 'تجريبي' : 'مدرسة') + '</button>';
    }).join('');
    var rows = nav.filter(function (n) { return n[0] !== 'login'; }).map(function (n) {
      var on = m[n[0]] !== false;
      return '<div class="row"><div class="grow"><b>' + esc(n[1]) + '</b><div class="sub" dir="ltr">#/' + esc(n[0]) + '</div></div>'
        + '<label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="permSet(\'' + esc(u.id) + '\',\'' + esc(n[0]) + '\',this.checked)">'
        + '<span class="sub">' + (on ? 'مفتوحة' : 'مغلقة') + '</span></label></div>';
    }).join('');
    return shell(head('الصلاحيات', 'لكل مستخدم: النوع، وكل قائمة بمفتاح تشغيل/إيقاف — كل القوائم مفتوحة افتراضياً') +
      '<div class="tabs">' + tabs + '</div>' +
      '<div class="card"><h2>' + esc(u.name || u.id) + ' · ' + esc(u.email || '') + '</h2>' +
      '<div class="sub">' + esc(u.kind === 'demo' ? 'حساب تجريبي (بيانات وهمية)' : 'حساب المدرسة') + '</div>' +
      '<div style="display:flex;gap:10px;margin:10px 0"><button class="btn sm ghost" onclick="permAll(\'' + esc(u.id) + '\',true)">فتح الكل</button>'
      + '<button class="btn sm ghost" onclick="permAll(\'' + esc(u.id) + '\',false)">إغلاق الكل</button></div>' + closeBox + rows + finPermCard(u) + '</div>');
  };

  var _loadLog = window.loadLog;
  window.loadLog = function () {
    try {
      if (typeof S !== 'undefined' && S.auth) {
        fetch('/api/activity', { credentials: 'same-origin' }).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) {
          if (j && j.events) { S.lg = { linked: true, log: j.events }; if (typeof go === 'function') go(); }
          else if (_loadLog) _loadLog();
        }).catch(function () { if (_loadLog) _loadLog(); });
        return;
      }
    } catch (e) {}
    if (_loadLog) _loadLog();
  };

  var _go = window.go;
  window.go = function () {
    try {
      var i = nav.findIndex(function (n) { return n[0] === 'security'; });
      if (i >= 0) nav.splice(i, 1);
      if (typeof S !== 'undefined' && S.auth) {
        for (var j = nav.length - 1; j >= 0; j--) { if (nav[j][0] === 'perms') nav.splice(j, 1); }
        for (var m2 = nav.length - 1; m2 >= 0; m2--) { if (nav[m2][0] === 'finance') nav.splice(m2, 1); }
        for (var m3 = nav.length - 1; m3 >= 0; m3--) { if (nav[m3][0] === 'academy') nav.splice(m3, 1); }
        for (var m4 = nav.length - 1; m4 >= 0; m4--) { if (nav[m4][0] === 'remind') nav.splice(m4, 1); }
        nav.push(['security', 'الأمان', 'chk']);
        nav.push(['perms', 'الصلاحيات', 'users']);
        nav.push(['finance', 'المالية', 'chk']);
        nav.push(['academy', 'بيانات الأكاديمية', 'chk']);
        nav.push(['remind', 'تذكير بالدفع', 'chk']);
        if (S.tc === undefined && typeof loadTeachers === 'function') loadTeachers();
      }
      if (typeof S !== 'undefined' && !S.auth && S.finCan) { for (var mf = nav.length - 1; mf >= 0; mf--) { if (nav[mf][0] === 'finance') nav.splice(mf, 1); } nav.push(['finance', 'المالية', 'chk']); }
    } catch (e) {}
    var r = _go.apply(this, arguments);
    try {
      var k = (location.hash.slice(2) || 'login');
      if (k === 'perms' && S.auth && S.closed === undefined) { loadClosed().then(function () { if (typeof go === 'function') go(); }); }
      if (k === 'log' && S.auth) {
        var root2 = document.getElementById('root');
        if (root2 && !document.getElementById('xrLogExtra')) {
          var note2 = document.createElement('div');
          note2.id = 'xrLogExtra';
          note2.className = 'note';
          note2.style.cssText = 'margin:10px 0';
          note2.textContent = 'السجل محفوظ في قاعدة البيانات (Turso) ويبقى بعد إعادة التشغيل والنشر، وآخر 200 حركة تظهر هنا.';
          var btn2 = document.createElement('button');
          btn2.className = 'btn sm ghost';
          btn2.textContent = 'تصدير السجل كامل (JSON)';
          btn2.onclick = function () { window.location.href = '/api/activity/export'; };
          var box2 = document.createElement('div');
          box2.style.cssText = 'margin:10px 0';
          box2.appendChild(btn2);
          var cards2 = root2.querySelectorAll('.card');
          var host2 = cards2.length ? cards2[cards2.length - 1] : root2;
          if (host2.parentNode) {
            host2.parentNode.insertBefore(note2, host2);
            host2.parentNode.insertBefore(box2, host2);
          }
        }
      }
      if (k === 'log' && S.auth && !S._actLoaded) {
        S._actLoaded = 1;
        fetch('/api/activity', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (j && j.events) { S.lg = { linked: true, log: j.events }; if (typeof go === 'function') go(); }
        }).catch(function () {});
      }

      if (k === 'login') {
        var root = document.getElementById('root');
        if (root && !document.getElementById('xrForgot')) {
          var d = document.createElement('div');
          d.id = 'xrForgot'; d.style.cssText = 'text-align:center;margin:16px auto 0;max-width:420px';
          d.innerHTML = '<a href="#/recover" style="color:#4f46e5;font-size:14px">نسيت كلمة المرور؟ استرجاع بكود</a>';
          root.appendChild(d);
        }
      }
    } catch (e) {}
    return r;
  };
  setTimeout(function () { try { if ((location.hash.slice(2) || 'login') === 'login') go(); } catch (e) {} }, 700);
})();

/* ---- School logos card (BLS brand) ---- */
window.loadBrand = function () {
  return fetch('/api/brand', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { S.brand = (j && j.logos) || []; if (typeof go === 'function') go(); return S.brand; })
    .catch(function () { S.brand = []; });
};
window.brandCard = function () {
  if (S.brand === undefined) { loadBrand(); return '<div class="card"><h2>لوجوهات المدرسة</h2><div class="sub">جارٍ التحميل...</div></div>'; }
  var seenLogo = {}; var acadL = (S.acad && S.acad.logo) || '';
  var l = (S.brand || []).filter(function (x) {
    var k = String(x.dataUrl || '');
    if (!k || k === acadL || seenLogo[k]) return false;
    seenLogo[k] = 1; return true;
  });
  var body = l.length ? l.map(function (x) {
    return '<div style="display:inline-flex;flex-direction:column;align-items:center;gap:6px;margin:6px 12px 6px 0">'
      + '<img src="' + x.dataUrl + '" alt="" style="height:64px;max-width:150px;object-fit:contain;background:#fff;border:1px solid var(--line);border-radius:10px;padding:6px">'
      + '<span class="sub" style="font-size:11px">' + esc(x.name || '') + '</span></div>';
  }).join('') : '<div class="sub">لا لوجوهات بعد</div>';
  return '<div class="card"><h2>لوجوهات المدرسة</h2><div class="sub">كل لوجو يظهر مرة واحدة فقط — لا تكرار في الهيدر ولا الفوتر</div><div style="margin-top:10px">' + body + '</div></div>';
};
(function () {
  var _a = V.academy;
  if (typeof _a === 'function') {
    V.academy = function () {
      var h = _a.apply(this, arguments);
      try { return String(h).replace('</main>', brandCard() + '</main>'); } catch (e) { return h; }
    };
  }
})();
