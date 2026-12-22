/* X Roller — «التحكم في بنان»: أيقونة لكل خدمة من خدمات بنان كما هي في حساب المعلم.
   قراءة فقط: كل رابط يفتح شاشة بنان الحقيقية، ولا يوجد أي إرسال أو تعديل من هنا. */
(function () {
  var B = 'https://banan-bls.com/ControlPanel/';
  var GROUPS = [
    { t: 'الإدارة الصفية', i: '🏫', links: [
      ['جدول الحصص', 'Services/TimeTable/TeacherTimeTable.php'],
      ['إدارة الحصة', 'Services/SessionManagement/SessionManage.php'],
      ['تقرير إدارة الحصص', 'Services/SessionManagement/SessionManageRep.php'],
      ['أعذار الحصص', 'Services/SessionManagement/SessionExcuses.php']
    ] },
    { t: 'الفصول الافتراضية', i: '🎥', links: [
      ['عرض الفصول', 'Services/VirtualClasses/VirtualClassesEdit.php'],
      ['إنشاء فصل', 'Services/VirtualClasses/VirtualClassesInsert.php'],
      ['إدارة الفصول', 'Services/VirtualClasses/VirtualClassesManage.php'],
      ['تقرير الحضور', 'Services/VirtualClasses/VirtualClassesReport1.php']
    ] },
    { t: 'تحضير الدروس', i: '📝', links: [
      ['تحضير درس جديد', 'Services/PrepareLessons/AddLessonPrepare.php'],
      ['عرض/تعديل التحضير', 'Services/PrepareLessons/LessonPrepareShow.php']
    ] },
    { t: 'الواجبات والإختبارات الإلكترونية', i: '🧪', links: [
      ['إنشاء واجب أو اختبار', 'Services/EHomeworks/AddEhomeworks.php'],
      ['إضافة بنك الأسئلة', 'Services/EHomeworks/AddQuestions.php'],
      ['استيراد بنك الأسئلة', 'Services/EHomeworks/ImportQuestionsBank.php']
    ] },
    { t: 'الواجبات اليومية', i: '📚', links: [
      ['إضافة الواجبات اليومية', 'Services/HomeWorksTable/AddHomeWorkTable.php'],
      ['عرض/تعديل الواجبات اليومية', 'Services/HomeWorksTable/ShowHomeWorkTable.php']
    ] },
    { t: 'المكتبة الرقمية', i: '🗂️', links: [
      ['إضافة / تعديل المكتبة', 'Services/Library/TeacherLibraryInsert.php']
    ] },
    { t: 'مجموعات التواصل', i: '💬', links: [
      ['مجموعات التواصل للمعلم', 'Services/CommunicationForums/CommunicationForumTeacher.php']
    ] },
    { t: 'المساءلات', i: '⚖️', links: [
      ['مساءلات المعلم', 'Services/Accountabilities/AccountabilityShowStep2.php']
    ] },
    { t: 'تقييم الأداء', i: '📊', links: [
      ['نماذج تقييم الأداء', 'Services/Forms/UserForms.php']
    ] },
    { t: 'الدورات التدريبية', i: '🎓', links: [
      ['قوائم الدورات', 'Services/TrainingCourses/CoursesShow.php'],
      ['إدارة الدورات المباشرة', 'Services/TrainingCourses/CoursesManage.php']
    ] },
    { t: 'المقرأة الإلكترونية', i: '📖', links: [
      ['عرض وإدارة الجلسات', 'Services/MaqraaModule/MaqraaAcceptTeacher.php'],
      ['رصد درجات الاختبار', 'Services/MaqraaModule/MaqraaExamGrading.php']
    ] },
    { t: 'الاستبيانات', i: '🗳️', links: [
      ['الاستبيانات', 'Services/Surveys/SurveysShow.php']
    ] },
    { t: 'الخدمات الإدارية', i: '🗃️', links: [
      ['خدمات الإفادة', 'Services/Statements/StatementShowStep2.php'],
      ['التعاميم والقرارات', 'Services/Circulars/CircularShow.php'],
      ['اجتماعات الطاقم المدرسي', 'Services/StaffMeeting/StaffMeetingShow.php'],
      ['اجتماعات المجموعات المهنية', 'Services/ScheduledStaffMeeting/ShStaffMeetingShow.php'],
      ['استمارات تحويل الطلاب', 'Services/StudentForms/StudentNewForm.php'],
      ['تذكرة دعم فني', 'Services/TicketSupport/AddTicket.php']
    ] },
    { t: 'الخطة التشغيلية', i: '🧭', links: [
      ['✳️ شاشة الخطة الأسبوعية داخل الموقع', '#/bplan'],
      ['عرض البرامج التابعة', 'Services/OperationalPlan/MonitoredPrograms.php'],
      ['الخطة العامة', 'Services/Plans/GeneralPlan.php'],
      ['الخطة الأسبوعية', 'Services/Plans/WeeklyPlan.php']
    ] },
    { t: 'اختبر نفسك', i: '✅', links: [
      ['تقرير الاختبارات الذاتية', 'Services/SelfExams/StSelfEExamsReport1.php']
    ] },
    { t: 'ملف الإنجاز', i: '🏅', links: [
      ['ملف الانجاز', 'EmployeeData/AchievementFile/AchievementFileData.php']
    ] },
    { t: 'Microsoft Teams', i: '👥', links: [
      ['حسابك في Teams', 'Services/MicrosoftTeams/ShowAccountInfo.php']
    ] }
  ];

  function url(p) { return B + p; }

  // ---- weekly plan work screen ----
  window.bplanGen = function () {
    var week = (document.getElementById('bpWeek') || {}).value || '';
    var notes = (document.getElementById('bpNotes') || {}).value || '';
    var link = (document.getElementById('bpLink') || {}).value || '';
    if (!String(notes).trim() && !String(link).trim()) { toast('اكتب ملاحظات الأسبوع أو الصق لينك'); return; }
    S.bpBusy = true; S.bpOut = ''; go();
    var ask = 'اكتب خطة أسبوعية لمعلم ساينس (Science) في مدرسة عالمية. الأسبوع: ' + week + '\n'
      + (link ? 'رابط مرجعي من المعلم: ' + link + '\n' : '')
      + 'ملاحظات المعلم: ' + notes + '\n'
      + 'المطلوب: خطة أسبوعية عملية بصياغة عربية واضحة، لكل حصة: الصف/الفصل، الموضوع، الأهداف، الأنشطة، الواجب، والتقييم. اكتب نصاً عادياً بدون رموز تنسيق (لا ### ولا ** ولا جداول)، بأقسام مرقمة وأسطر قصيرة.';
    fetch('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: ask }] }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { S.bpBusy = false; S.bpOut = (j && j.text) || ''; if (!S.bpOut) toast('تعذّر التوليد — جرّب تاني'); go(); })
      .catch(function () { S.bpBusy = false; toast('تعذّر التوليد'); go(); });
  };
  window.bplanSave = function () {
    var body = (document.getElementById('bpOut') || {}).value || S.bpOut || '';
    if (!String(body).trim()) { toast('لا يوجد نص لحفظه'); return; }
    post('/api/bplan', { op: 'save', week: (document.getElementById('bpWeek') || {}).value || '', body: body })
      .then(function (r) { if (r.ok) { toast('حُفظت المسودة'); loadBplan(); } else toast('تعذّر الحفظ'); });
  };
  window.bplanApprove = function (id) {
    post('/api/bplan', { op: 'approve', id: id }).then(function (r) {
      if (r.ok) { toast('اعتُمدت المسودة (لم تُرفع لبنان)'); loadBplan(); } else toast('تعذّر الاعتماد');
    });
  };
  window.bplanDel = function (id) {
    post('/api/bplan', { op: 'delete', id: id }).then(function (r) { if (r.ok) { toast('حُذفت'); loadBplan(); } });
  };
  window.loadBplan = function () {
    return fetch('/api/bplan', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { S.bp = j || { drafts: [] }; if (typeof go === 'function') go(); return S.bp; })
      .catch(function () { S.bp = { drafts: [] }; });
  };
  V.bplan = function () {
    if (!S.auth) return shell(head('الخطة الأسبوعية', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    if (S.bp === undefined) { loadBplan(); }
    var out = S.bpOut || '';
    var drafts = (S.bp && S.bp.drafts) || [];
    var list = drafts.length ? drafts.map(function (d) {
      return '<div class="row"><div class="grow"><b>' + esc(d.week || 'بدون أسبوع') + '</b><div class="sub">' + (d.status === 'approved' ? 'معتمدة — لم تُرفع لبنان' : 'مسودة') + ' · ' + esc(String(d.at || '').slice(0, 10)) + '</div></div>'
        + (d.status === 'approved' ? '' : '<button class="btn sm" onclick="bplanApprove(\'' + esc(d.id) + '\')">اعتماد</button>')
        + '<button class="btn sm ghost" onclick="bplanDel(\'' + esc(d.id) + '\')">حذف</button></div>';
    }).join('') : '<div class="sub">لا مسودات بعد</div>';
    return shell(head('الخطة الأسبوعية', 'إدخال ← توليد بالمساعد ← معاينة وتعديل ← اعتماد. الرفع إلى بنان يحتاج موافقتك لكل عملية ولم يُبنَ بعد.') +
      '<div class="card"><h2>المدخلات</h2>'
      + '<div class="grid g2" style="margin-top:10px"><div><label>الأسبوع</label><input id="bpWeek" placeholder="مثال: الأسبوع ٦ — ٢١ إلى ٢٥ ديسمبر"></div>'
      + '<div><label>لينك مرجعي (اختياري)</label><input id="bpLink" dir="ltr" placeholder="https://..."></div></div>'
      + '<div style="margin-top:10px"><label>ملاحظاتك أو الدروس المطلوبة</label><textarea id="bpNotes" rows="4" placeholder="اكتب الدروس، الصفوف، أي ملاحظات"></textarea></div>'
      + '<button class="btn" style="margin-top:12px" onclick="bplanGen()">' + (S.bpBusy ? 'جارٍ التوليد…' : 'ولّد الخطة') + '</button></div>'
      + (out || S.bpBusy ? '<div class="card"><h2>المعاينة (قابلة للتعديل)</h2><textarea id="bpOut" rows="16" style="margin-top:10px">' + esc(out) + '</textarea>'
        + '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" onclick="bplanSave()">حفظ كمسودة</button></div></div>' : '')
      + '<div class="card"><h2>المسودات</h2>' + list + '</div>'
      + '<div class="card"><h2>الرفع إلى بنان</h2><div class="sub">غير مبني بعد: الموقع لا يكتب في بنان إلا بعد موافقتك الصريحة على كل عملية، وسيُبنى بعد تأكيدك على طريقة الرفع.</div></div>');
  };
  V.bananhub = function () {
    if (!S.auth) return shell(head('التحكم في بنان', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    var cards = GROUPS.map(function (g) {
      var links = g.links.map(function (l) {
        return '<a class="btn sm ghost" style="text-decoration:none;margin:4px 4px 0 0;display:inline-flex" href="' + url(l[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[0]) + '</a>';
      }).join('');
      return '<div class="card"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:26px;line-height:1">' + g.i + '</span><h2 style="margin:0">' + esc(g.t) + '</h2></div>'
        + '<div style="margin-top:10px">' + links + '</div></div>';
    }).join('');
    return shell(head('التحكم في بنان', 'كل خدمة من خدمات بنان كما هي في حسابك — الضغط يفتح شاشة بنان الحقيقية في تاب جديد · قراءة فقط') +
      '<div class="note">هذه الشاشة لا ترسل ولا تعدّل أي شيء في بنان. كل زر يفتح بنان نفسه بحسابك.</div>' +
      '<div class="grid g2" style="gap:14px">' + cards + '</div>');
  };

  try {
    var has = false;
    for (var i = 0; i < nav.length; i++) if (nav[i][0] === 'bananhub') has = true;
    if (!has) {
      var at = -1;
      for (var k = 0; k < nav.length; k++) if (nav[k][0] === 'banan') at = k;
      if (at >= 0) nav.splice(at + 1, 0, ['bananhub', 'التحكم في بنان', 'ref']);
      else nav.push(['bananhub', 'التحكم في بنان', 'ref']);
    }
  } catch (e) {}
})();

/* ---- Banan account link card (write path needs this) ---- */
window.loadBananCred = function () {
  S.bcredAt = Date.now();
  return fetch('/api/banan/cred', { credentials: 'same-origin' }).then(function (r) {
    if (!r.ok) { S.bcred = { connected: false, bcredErr: r.status }; return S.bcred; }
    return r.json().then(function (j) { S.bcred = j || { connected: false }; return S.bcred; });
  }).then(function (b) { if (typeof go === 'function') go(); return b; })
    .catch(function () { S.bcred = { connected: false, bcredErr: 'net' }; });
};
window.saveBananCred = function () {
  var u = (document.getElementById('bcu') || {}).value || '';
  var p = (document.getElementById('bcp') || {}).value || '';
  if (!u || !p) { toast('اكتب الإيميل والباسورد'); return; }
  fetch('/api/banan/cred', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: u, pass: p }) })
    .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
    .then(function (x) {
      var pu = document.getElementById('bcp'); if (pu) pu.value = '';
      if (x.ok) { toast('تم ربط حساب بنان'); loadBananCred(); }
      else toast(x.j && x.j.error === 'key-changed' ? 'مفتاح التشفير غير ثابت — بلّغني' : 'تعذّر الحفظ');
    }).catch(function () { toast('تعذّر الحفظ'); });
};
window.clearBananCred = function () {
  if (!confirm('فصل حساب بنان؟ مش هيتحذف أي شيء من بنان.')) return;
  fetch('/api/banan/cred', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'clear' }) })
    .then(function () { loadBananCred(); toast('تم فصل الحساب'); });
};
window.bananCredCard = function () {
  if (S.bcred === undefined || !S.bcredAt || Date.now() - S.bcredAt > 15000) { loadBananCred(); }
  if (S.bcred === undefined) { return '<div class="card"><h2>حساب بنان</h2><div class="sub">جارٍ التحميل...</div></div>'; }
  var c = S.bcred || {};
  var head = '<div class="card"><h2>حساب بنان (للتنفيذ بعد موافقتك)</h2>';
  if (c.bcredErr) { return head + '<div class="sub" style="color:#b45309">مش قادر أقرأ حالة الربط دلوقتي (كود ' + esc(String(c.bcredErr)) + '). جرّب تحديث الصفحة — مش معنى ده إن الحساب اتفصل.</div><div style="margin-top:10px"><button class="btn ghost" onclick="loadBananCred()">إعادة المحاولة</button></div></div>'; }
  if (c.connected) {
    return head + '<div class="sub">متصل: ' + esc(c.user || '') + ' — الباسورد مشفّر على السيرفر ومش بيظهر في أي شاشة.</div>'
      + '<div class="note" style="margin-top:8px">التنفيذ على بنان بيحصل بس لما تدوس «اعتماد وتنفيذ» على عملية واحدة. مفيش كتابة تلقائية.</div>'
      + '<div style="margin-top:10px"><button class="btn" onclick="clearBananCred()">فصل الحساب</button></div></div>';
  }
  return head + '<div class="sub">مش متصل. اكتب بيانات دخول بنان مرة واحدة، هتتخزن مشفّرة على السيرفر.</div>'
    + '<div class="grid g2" style="gap:10px;margin-top:10px">'
    + '<div><label>إيميل/يوزر بنان</label><input id="bcu" autocomplete="username"></div>'
    + '<div><label>الباسورد</label><input id="bcp" type="password" autocomplete="current-password"></div>'
    + '</div><div style="margin-top:10px"><button class="btn" onclick="saveBananCred()">ربط الحساب</button></div>'
    + (c.keyStable === false ? '<div class="note" style="margin-top:8px">تحذير: مفتاح التشفير اتغير على السيرفر، لازم يتظبط قبل التخزين.</div>' : '')
    + '</div>';
};
(function () {
  var _h = V.bananhub;
  if (typeof _h === 'function') {
    V.bananhub = function () {
      var out = _h.apply(this, arguments);
      try { return String(out).replace('</main>', bananCredCard() + '</main>'); } catch (e) { return out; }
    };
  }
})();


/* ---- بوابة الدخول: حماية الشاشات + رسائل خطأ واضحة + دخول الحسابات التجريبية ---- */
(function () {
  if (window.__authGuard) return;
  window.__authGuard = true;

  window.__loginErr = function (msg) {
    try {
      var el = document.getElementById('loginErr');
      if (!el) {
        var box = document.querySelector('.form');
        if (box) {
          el = document.createElement('div');
          el.id = 'loginErr';
          el.style.cssText = 'margin-top:12px;background:#fef2f2;border:1px solid #ef4444;color:#991b1b;border-radius:12px;padding:10px 12px;font-size:13px';
          box.appendChild(el);
        }
      }
      if (el) { el.textContent = msg; el.style.display = 'block'; }
    } catch (e) {}
    try { toast(msg); } catch (e) {}
  };

  window.__loginClear = function () {
    try { var el = document.getElementById('loginErr'); if (el) el.style.display = 'none'; } catch (e) {}
  };

  window.realLogin = async function () {
    __loginClear();
    var du = document.getElementById('du'), dp = document.getElementById('dp');
    var e = ((du || {}).value || '').trim(), p = (dp || {}).value || '';
    if (!e || !p) { __loginErr('اكتب الإيميل وكلمة المرور الأول'); return; }
    try {
      var r = await fetch('/api/auth/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) });
      if (r.status === 401) { if (dp) dp.value = ''; __loginErr('الاسم أو الباسورد غلط'); return; }
      if (r.status === 429) { __loginErr('محاولات كثيرة — استنى دقيقة وجرب تاني'); return; }
      if (r.status === 503) { __loginErr('تسجيل الدخول مش مفعّل على السيرفر'); return; }
      if (!r.ok) { __loginErr('تعذر الاتصال بالسيرفر — جرب تاني'); return; }
      var d = await r.json().catch(function () { return null; });
      if (d && d.demo) {
        S.demo = { name: d.name || 'حساب تجريبي', role: d.role || 'teacher' };
        if (typeof applyRole === 'function') applyRole(S.demo.role);
        location.hash = S.demo.role === 'student' ? '#/shome' : S.demo.role === 'parent' ? '#/phome' : S.demo.role === 'admin' ? '#/admin' : '#/today';
        go();
        toast('تم الدخول — دور: ' + ((window.__ROLE_AR || {})[S.demo.role] || S.demo.role));
        return;
      }
      S.auth = { user: 'owner' };
      if (typeof loadAutoState === 'function') { try { await loadAutoState(); } catch (e2) {} }
      location.hash = '#/today';
      go();
      toast('تم الدخول');
    } catch (x) { __loginErr('تعذر الاتصال بالسيرفر — جرب تاني'); }
  };

  window.demoLogin = async function () {
    var du = document.getElementById('du'), dp = document.getElementById('dp');
    var e = ((du || {}).value || '').trim(), p = (dp || {}).value || '';
    if (!e || !p) { __loginErr('اكتب إيميل الحساب التجريبي وكلمة المرور'); return; }
    return window.realLogin();
  };

  var _go = go;
  go = function () {
    try {
      var k = location.hash.slice(2) || 'login';
      if (k !== 'login' && !S.auth && !S.demo) {
        document.getElementById('root').innerHTML = (V.login || function () { return ''; })();
        if (typeof applyLang === 'function') applyLang();
        setTimeout(function () { __loginErr('سجّل الدخول الأول عشان تفتح الشاشات'); }, 50);
        return;
      }
    } catch (e) {}
    return _go.apply(null, arguments);
  };

  setTimeout(function () {
    fetch('/api/auth/status', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.auth && !S.auth) {
        S.auth = { user: 'owner' };
        if (typeof loadAutoState === 'function') { try { loadAutoState(); } catch (e) {} }
        go();
      }
    }).catch(function () {});
  }, 900);
})();

/* ---- إصلاح: رجّع القوائم لأصلها قبل الدخول (كانت بتفضل قوائم آخر دور) ---- */
(function () {
  window.__MOB0 = null;
  var _nr = window.__navReset;
  window.__navReset = function () {
    try {
      if (!window.__MOB0) window.__MOB0 = mob.slice();
      _nr.apply(null, arguments);
      mob.length = 0;
      window.__MOB0.forEach(function (k) { mob.push(k); });
    } catch (e) { try { _nr.apply(null, arguments); } catch (e2) {} }
  };
  var _rl = window.realLogin;
  window.realLogin = async function () {
    try { window.__navReset(); } catch (e) {}
    return _rl.apply(null, arguments);
  };
})();

/* ---- الرسائل: من بنان مباشرة (قراءة فقط) ---- */
(function () {
  window.loadBananMsgs = function (force) {
    if (!force && S.bananMsgs && S.bananMsgsAt && Date.now() - S.bananMsgsAt < 60000) return;
    S.bananMsgs = 'loading'; S.bananMsgsAt = Date.now(); go();
    fetch('/api/banan/messages', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { S.bananMsgs = j || { linked: false, reason: 'net' }; S.bananMsgsAt = Date.now(); go(); })
      .catch(function () { S.bananMsgs = { linked: false, reason: 'net' }; S.bananMsgsAt = Date.now(); go(); });
  };
  V.msgs = function () {
    var d = S.bananMsgs;
    if (d === undefined) { loadBananMsgs(); d = 'loading'; }
    if (d === 'loading') return shell(head('الرسائل', 'بنقرأ من بنان…') + '<div class="card"><div class="sub">⏳ جاري تحميل رسائل بنان — ثواني.</div></div>');
    if (!d || d.linked === false) {
      var why = (d && d.reason === 'no-credentials') ? 'حساب بنان مش مربوط.' : (d && d.reason === 'login-failed') ? 'الدخول على بنان فشل — أعد الربط من «ربط بنان».' : (d && d.reason === 'read-failed') ? 'تعذر قراءة صفحة الرسائل من بنان.' : 'تعذر الاتصال ببنان.';
      return shell(head('الرسائل', 'رسائل بنان') + '<div class="card"><div class="sub">مش متاح — ' + why + '</div><div style="margin-top:12px"><button class="btn" onclick="loadBananMsgs(1)">حاول تاني</button></div></div>');
    }
    var gs = d.groups || [];
    if (!gs.length) return shell(head('الرسائل', 'رسائل بنان') + '<div class="card"><div class="sub">مفيش مجموعات على بنان.</div><div style="margin-top:12px"><button class="btn ghost" onclick="loadBananMsgs(1)">تحديث</button></div></div>');
    return shell(head('الرسائل', 'رسائل بنان الحقيقية · ' + gs.length + ' مجموعة')
      + '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b>مجموعات التواصل</b><button class="btn sm ghost" onclick="loadBananMsgs(1)">تحديث</button></div>'
      + gs.map(function (g) { return '<div class="row"><div class="grow"><b>' + esc(g.name) + '</b><div class="sub">' + (d.empty ? 'لا توجد رسائل بعد' : (g.last || '—')) + '</div></div></div>'; }).join('')
      + (d.empty ? '<p class="sub" style="margin-top:10px">بنان نفسه بيقول «لا توجد رسائل بعد» في كل المجموعات — الشاشة بتعرض حالته الحقيقية، وأول ما تيجي رسالة على بنان هتظهر هنا.</p>' : '')
      + '</div>');
  };
})();

/* ---- شاشة الدخول: أيقونة عين + رسالة خطأ أوضح + الإيميل كبديل لاسم المستخدم ---- */
(function () {
  var _login = V.login;
  V.login = function () {
    var h = _login.apply(null, arguments);
    if (h.indexOf('xrEye') >= 0) return h;
    var oldInp = '<input id="dp" type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" dir="ltr" autocomplete="current-password">';
    var newInp = '<span style="position:relative;display:block"><input id="dp" type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" dir="ltr" autocomplete="current-password" style="width:100%;padding-left:44px"><button type="button" id="xrEye" onclick="togglePw()" aria-label="إظهار كلمة المرور" title="إظهار/إخفاء كلمة المرور" style="position:absolute;left:8px;top:50%;transform:translateY(-50%);background:none;border:0;cursor:pointer;font-size:17px;line-height:1;color:#6b7691;padding:4px">👁</button></span>';
    if (h.indexOf(oldInp) >= 0) h = h.replace(oldInp, newInp);
    return h;
  };
  window.togglePw = function () {
    var d = document.getElementById('dp'), b = document.getElementById('xrEye');
    if (!d) return;
    var show = d.type === 'password';
    d.type = show ? 'text' : 'password';
    if (b) { b.textContent = show ? '🙈' : '👁'; b.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'); }
  };
})();

/* ---- اليوم: النسخة التجريبية تبان تجريبية، والجلسة المنتهية تبان جلسة منتهية ---- */
(function () {
  var _t = V.today;
  V.today = function () {
    if (S.demo) {
      var td = [["7:00 - 7:40", "الخامس /1ت"], ["9:00 - 9:35", "الرابع /2"], ["9:45 - 10:20", "الخامس /2ع"]];
      return shell(head("صباح الخير", "الثلاثاء · 3 حصص · نسخة تجريبية")
        + __demoNote()
        + '<div class="grid g4" style="margin-bottom:16px">' + [["3", "حصص اليوم"], ["86", "طالب"], ["94%", "نسبة الحضور"], ["3", "رسائل جديدة"]].map(function (k) { return '<div class="card kpi"><div><b>' + k[0] + "</b><span>" + k[1] + "</span></div></div>"; }).join("") + "</div>"
        + '<div class="grid g2"><div class="card"><h2>جدول اليوم</h2>' + td.map(function (x) { return '<div class="row"><div class="time">' + x[0] + '</div><div class="grow"><b>' + x[1] + '</b><div class="sub">الساينس (Science)</div></div></div>'; }).join("") + "</div>"
        + '<div class="card"><h2>تحتاج انتباهك</h2><div class="row"><div class="grow"><b>3 رسائل بانتظار ردك</b><div class="sub">ردود مقترحة جاهزة</div></div><a class="btn sm ghost" href="#/msgs" style="text-decoration:none">فتح</a></div></div></div>');
    }
    var d = S.bd;
    if (d && d.error === 'auth') {
      return shell(head("صباح الخير", "الجلسة انتهت")
        + '<div class="card"><div class="sub">الجلسة انتهت — سجّل الدخول تاني عشان تشوف أرقامك من بنان.</div><div style="margin-top:12px"><a class="btn" href="#/login" style="text-decoration:none">تسجيل الدخول</a></div></div>');
    }
    return _t.apply(null, arguments);
  };
})();

/* ---- الدخول التلقائي: الحالة تتحدث وتتحفظ فعلاً، والفشل بيقول فشل ---- */
(function () {
  window.loadAutoState = async function () {
    try {
      const r = await fetch('/api/auto/state', { credentials: 'same-origin' });
      if (r.ok) { const j = await r.json(); S.autoJoin = { on: !!j.autoJoin, updated: j.updated }; }
    } catch (e) {}
  };
  window.toggleAuto = async function (v) {
    try {
      const r = await fetch('/api/auto/join', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on: !!v }) });
      if (!r.ok) { toast('تعذر التنفيذ — الحالة لم تتغير'); return; }
      const j = await r.json();
      S.autoJoin = { on: !!j.autoJoin, updated: j.updated };
      go();
      toast(j.autoJoin ? 'تم تشغيل الدخول التلقائي' : 'تم إيقاف الدخول التلقائي');
    } catch (e) { toast('تعذر الاتصال — الحالة لم تتغير'); }
  };
  setTimeout(function () { try { loadAutoState(); } catch (e) {} }, 1200);
})();

/* ---- أدوات AI: توليد داخلي بالموديل بدل ما يفتح مواقع ---- */
(function () {
  var _at = V.aitools;
  V.aitools = function () {
    var h = _at.apply(null, arguments);
    if (h.indexOf('xrAIBox') >= 0) return h;
    var box = '<div class="card" id="xrAIBox" style="margin-bottom:16px"><b>اكتب اللي محتاجه والموقع يكتبه بالموديل</b>'
      + '<div class="sub" style="margin:6px 0 10px">مثال: «اعمل ٥ أسئلة على دورة الماء للصف الخامس» أو «اكتب رسالة لولي أمر عن تأخر الطالب».</div>'
      + '<textarea id="xrAIIn" rows="3" placeholder="اكتب طلبك هنا…" style="width:100%"></textarea>'
      + '<div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn" onclick="xrAIRun()">✨ نفّذ بالموديل</button><span class="sub" id="xrAISt"></span></div>'
      + '<div id="xrAIOut" class="sub" style="margin-top:12px;white-space:pre-wrap"></div></div>';
    if (h.indexOf('<div class="note">') >= 0) return h.replace('<div class="note">', box + '<div class="note">');
    return h.replace('<main>', '<main>' + box);
  };
  window.xrAIRun = async function () {
    var t = document.getElementById('xrAIIn'), o = document.getElementById('xrAIOut'), st = document.getElementById('xrAISt');
    if (!t || !o) return;
    var q = (t.value || '').trim();
    if (!q) { o.textContent = 'اكتب طلبك الأول'; return; }
    if (st) st.textContent = '⏳ الموديل بيكتب…';
    o.textContent = '';
    try {
      var r = await fetch('/api/ai/chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: q }], context: { screen: 'أدوات AI' } }) });
      var j = await r.json().catch(function () { return null; });
      if (st) st.textContent = '';
      if (r.status === 429) { o.textContent = 'الخدمة مشغولة دلوقتي — استنى دقيقة وجرب تاني.'; return; }
      if (r.status === 503 || (j && j.error === 'nokey')) { o.textContent = 'مفتاح الموديل مش متظبط على السيرفر.'; return; }
      if (!r.ok || !j || !j.text) { o.textContent = 'تعذر التوليد — جرب تاني.'; return; }
      o.textContent = j.text;
    } catch (e) { if (st) st.textContent = ''; o.textContent = 'تعذر الاتصال بالسيرفر.'; }
  };
})();

/* ---- الطبيب الذكي: تشخيص حقيقي + إصلاح بضغطة ---- */
(function () {
  window.docFixLoad = function (force) {
    if (!force && S.docFix && S.docFixAt && Date.now() - S.docFixAt < 30000) return;
    S.docFix = 'loading'; go();
    fetch('/api/doctor/checks', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { S.docFix = j || { items: [] }; S.docFixAt = Date.now(); go(); })
      .catch(function () { S.docFix = { items: [] }; S.docFixAt = Date.now(); go(); });
  };
  window.docFixRun = async function (item) {
    if (!item) return;
    S.docFixBusy = item; go();
    try {
      const r = await fetch('/api/doctor/fix', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: item }) });
      const j = await r.json().catch(function () { return null; });
      S.docFixMsg = j && j.detail ? (j.ok ? '✅ ' : '⚠️ ') + j.detail : 'تعذر التنفيذ';
    } catch (e) { S.docFixMsg = '⚠️ تعذر الاتصال بالسيرفر'; }
    S.docFixBusy = null;
    docFixLoad(true);
  };
  window.docFixExplain = async function () {
    const d = S.docFix; const bad = (d && d.items ? d.items : []).filter(function (x) { return !x.ok; });
    if (!bad.length) { S.docFixAI = 'مفيش مشاكل دلوقتي — كل الفحوصات سليمة ✓'; go(); return; }
    S.docFixAI = 'جاري التحليل…'; go();
    const q = 'نتائج فحص النظام:\n' + bad.map(function (x) { return '- ' + x.name + ': ' + x.detail; }).join('\n') + '\nاشرح للمعلم بالعربي البسيط إيه المشكلة وسببها، وإيه اللي يعمله، من غير كود.';
    try {
      const r = await fetch('/api/ai/chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: q }], context: { screen: 'الطبيب الذكي' } }) });
      const j = await r.json().catch(function () { return null; });
      S.docFixAI = (j && j.text) ? j.text : 'تعذر التحليل دلوقتي';
    } catch (e) { S.docFixAI = 'تعذر التحليل دلوقتي'; }
    go();
  };
  var _doc = V.doctor;
  V.doctor = function () {
    var h = _doc.apply(null, arguments);
    var d = S.docFix;
    if (d === undefined) { docFixLoad(); d = 'loading'; }
    var rows = '';
    if (d === 'loading') rows = '<div class="sub">⏳ بفحص النظام…</div>';
    else {
      var items = (d && d.items) || [];
      rows = items.map(function (x) {
        var dot = x.ok ? '🟢' : '🔴';
        var btn = x.fix ? '<button class="btn sm" onclick="docFixRun(\'' + x.fix + '\')" ' + (S.docFixBusy ? 'disabled' : '') + '>' + (S.docFixBusy === x.fix ? '⏳ بيصلّح…' : 'صلّح') + '</button>' : '';
        return '<div class="row"><div class="grow"><b>' + dot + ' ' + esc(x.name) + '</b><div class="sub">' + esc(x.detail) + '</div></div>' + btn + '</div>';
      }).join('') || '<div class="sub">مفيش نتائج</div>';
    }
    var box = '<div class="card" id="xrDocFix" style="margin-bottom:16px;border:2px solid #4f46e5">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>🩺 تشخيص وإصلاح</b><span><button class="btn sm ghost" onclick="docFixLoad(1)">فحص تاني</button> <button class="btn sm" onclick="docFixExplain()">🤖 اشرح لي بالعربي</button></span></div>'
      + (S.docFixMsg ? '<div class="sub" style="margin:8px 0">' + esc(S.docFixMsg) + '</div>' : '')
      + '<div style="margin-top:8px">' + rows + '</div>'
      + (S.docFixAI ? '<div class="sub" style="margin-top:10px;white-space:pre-wrap;background:#f5f7fb;border-radius:12px;padding:10px">' + esc(S.docFixAI) + '</div>' : '')
      + '</div>';
    if (h.indexOf('<div class="docd">') >= 0) return h.replace('<div class="docd">', box + '<div class="docd">');
    return h;
  };
})();

/* ---- القوالب: التوليد يلتزم بالموضوع المدخل ويملا خانة الدرس ---- */
(function () {
  window.tplGenBody = async function () {
    var F = S.tplF = S.tplF || {};
    var topic = String(F.sub || F.title || '').trim();
    if (!topic) { toast('اكتب «الدرس / الموضوع» الأول — المحتوى بيتكتب عليه'); return; }
    S.tplBusy = true; go();
    try {
      var p = 'اكتب محتوى ورقة عمل للطلاب عن «' + topic + '» فقط. ممنوع تتكلم عن أي موضوع تاني أو أي درس مختلف.\n'
        + 'ابدأ السطر الأول بالضبط بالشكل: الدرس: ' + topic + '\n'
        + 'بعد كده أسئلة مرقمة على نفس الموضوع، سطور قصيرة، ومصطلحات الساينس بالإنجليزية بين قوسين، بدون أي رموز تنسيق أو جداول.';
      var r = await fetch('/api/ai/chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: p }], context: { screen: 'القوالب', topic: topic } }) });
      var j = await r.json().catch(function () { return null; });
      if (r.status === 429) { toast('الخدمة مشغولة دلوقتي — جرب بعد دقيقة'); }
      else if (!j || !j.text) { toast('تعذّر التوليد دلوقتي'); }
      else {
        var body = String(j.text).trim();
        body = body.replace(/الدرس\s*:\s*[_—\-]{2,}/g, 'الدرس: ' + topic);
        if (body.indexOf('الدرس:') < 0) body = 'الدرس: ' + topic + '\n' + body;
        F.body = body;
        F.sub = topic;
        if (!String(F.title || '').trim()) F.title = topic;
        toast('اتكتب المحتوى عن: ' + topic);
      }
    } catch (e) { toast('تعذّر التوليد دلوقتي'); }
    S.tplBusy = false; go();
  };
})();

/* ---- القوالب: التوليد يلتزم بالموضوع (يُطبَّق بعد سكربت الصفحة) ---- */
setTimeout(function () {
  window.tplGenBody = async function () {
    var F = S.tplF = S.tplF || {};
    var topic = String(F.sub || F.title || '').trim();
    if (!topic) { toast('اكتب «الدرس / الموضوع» الأول — المحتوى بيتكتب عليه'); return; }
    S.tplBusy = true; go();
    try {
      var p = 'اكتب محتوى ورقة عمل للطلاب عن «' + topic + '» فقط. ممنوع تتكلم عن أي موضوع تاني أو أي درس مختلف.\n'
        + 'ابدأ السطر الأول بالضبط بالشكل: الدرس: ' + topic + '\n'
        + 'بعد كده أسئلة مرقمة على نفس الموضوع، سطور قصيرة، ومصطلحات الساينس بالإنجليزية بين قوسين، بدون أي رموز تنسيق أو جداول.';
      var r = await fetch('/api/ai/chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: p }], context: { screen: 'القوالب', topic: topic } }) });
      var j = await r.json().catch(function () { return null; });
      if (r.status === 429) { toast('الخدمة مشغولة دلوقتي — جرب بعد دقيقة'); }
      else if (!j || !j.text) { toast('تعذّر التوليد دلوقتي'); }
      else {
        var body = String(j.text).trim();
        body = body.replace(/الدرس\s*:\s*[_\u2014\-]{2,}/g, 'الدرس: ' + topic);
        if (body.indexOf('الدرس:') < 0) body = 'الدرس: ' + topic + '\n' + body;
        F.body = body;
        F.sub = topic;
        if (!String(F.title || '').trim()) F.title = topic;
        toast('اتكتب المحتوى عن: ' + topic);
      }
    } catch (e) { toast('تعذّر التوليد دلوقتي'); }
    S.tplBusy = false; go();
  };
}, 0);

/* ---- الشهادات: توقيعات المعلم + الوكيل + المدير (يُطبَّق بعد سكربت الصفحة) ---- */
setTimeout(function () {
  var _cert = window.certCard;
  if (typeof _cert !== 'function') return;
  window.certCard = function (di, name, note, lg, date, xp) {
    var h = _cert.apply(null, arguments);
    var en = (lg === 'en');
    var t1 = en ? 'Mr. Sayed Jaafar' : 'أ. سيد جعفر';
    var r1 = en ? 'Science Teacher' : 'معلم الساينس (Science)';
    var t2 = en ? 'Deputy Principal' : 'وكيل المدرسة';
    var r2 = en ? 'Academic Affairs' : 'وكيل الشؤون التعليمية';
    var t3 = en ? 'Principal' : 'مدير المدرسة';
    var r3 = en ? 'School Principal' : 'مدير المدرسة';
    var sig = '<div class="csg" style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.4cqw;align-items:end">'
      + '<span><b>' + t1 + '</b>' + r1 + '</span>'
      + '<span><b>' + t2 + '</b>' + r2 + '</span>'
      + '<span><b>' + t3 + '</b>' + r3 + '</span></div>'
      + (date ? '<div class="cds" style="margin-top:.5cqw;font-size:1.9cqw;opacity:.9">' + date + '</div>' : '');
    var out = h.replace(/<div class="csg">[\s\S]*?<\/div>/, sig);
    return out === h ? h : out;
  };
}, 0);

/* ---- حالة بنان: مفيش شاشة تقول «مش مربوط» وهو بيقرأ من بنان ---- */
setTimeout(function () {
  window.bananOn = function () {
    return !!((S.bcred && S.bcred.connected) || (S.bd && S.bd.linked));
  };
  window.demoNote = function () {
    if (bananOn()) return '';
    return '<div class="note">' + I.info + '<div>لم يتم ربط حساب بنان بعد. لا يُرسل أي شيء من هذه الشاشة.</div></div>';
  };
  window.todayNote = function () {
    if (bananOn()) return '<div class="note">حساب بنان متصل — الأرقام في الشاشة دي بتتقرأ منه مباشرة.</div>';
    return '<div class="note">' + I.info + '<div>لم يتم ربط حساب بنان بعد. لا يُرسل أي شيء من هذه الشاشة.</div></div>';
  };
}, 0);

/* ---- حالة بنان: ما نقولش «مش مربوط» إلا لو متأكدين ---- */
setTimeout(function () {
  window.bananOn = function () {
    if (S.bcred && S.bcred.connected) return true;
    if (S.bd && typeof S.bd.linked !== 'undefined') return !!S.bd.linked;
    return true;
  };
  window.demoNote = function () {
    if (bananOn()) return '';
    return '<div class="note">' + I.info + '<div>لم يتم ربط حساب بنان بعد. لا يُرسل أي شيء من هذه الشاشة.</div></div>';
  };
  window.todayNote = function () {
    if (bananOn()) return '<div class="note">حساب بنان متصل — الأرقام بتتقرأ منه مباشرة.</div>';
    return '<div class="note">' + I.info + '<div>لم يتم ربط حساب بنان بعد. لا يُرسل أي شيء من هذه الشاشة.</div></div>';
  };
  if (S.bd === undefined) {
    fetch('/api/banan/data', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && !j.error) { S.bd = j; if (typeof go === 'function') go(); } }).catch(function () {});
  }
}, 0);

/* ---- XR-06: English coverage — dictionary + re-apply after async renders ---- */
(function () {
  var D = {
    'شات الرسائل': 'Messages',
    'التحكم في بنان': 'Banan control',
    'قائمة الاستثناءات': 'Exceptions list',
    'ربط Teams': 'Teams link',
    'المالية': 'Finance',
    'بيانات الأكاديمية': 'Academy details',
    'تذكير بالدفع': 'Payment reminder',
    'أ. سيد جعفر': 'Mr. Sayed Jaafar',
    'معلم الساينس': 'Science teacher',
    'دخول المالك': 'Owner login',
    'إنهاء الجلسات الأخرى': 'End other sessions',
    'تسجيل خروج': 'Sign out',
    'يعمل': 'On',
    'متوقف': 'Off',
    'إيقاف الدخول التلقائي': 'Stop auto-join',
    'ابدأ الحصة المباشرة': 'Start live lesson',
    'ابدأ الحصة 🎥': 'Start lesson 🎥',
    'ورقة تحضير 📝': 'Lesson plan 📝',
    'اختبار سريع 🧪': 'Quick quiz 🧪',
    'قوالب وشهادات 🖨': 'Templates & certificates 🖨',
    'لعبة للصف 🎮': 'Class game 🎮',
    'رسائل أولياء الأمور 💬': 'Parent messages 💬',
    '☀️ ملخص الصباح الذكي': '☀️ Smart morning brief',
    '✨ لخّص صباحي': '✨ Summarise my morning',
    '📌 أولويات اليوم': "📌 Today's priorities",
    'مراجعة تحضير حصة اليوم': "Review today's lesson plan",
    'الرد على رسائل أولياء الأمور': 'Reply to parent messages',
    'اعتماد تقارير الأسبوع': 'Approve weekly reports',
    'لا إشعارات جديدة على بنان': 'No new Banan notifications',
    'لا رسائل بانتظارك': 'No messages waiting',
    'الحصة': 'Lesson',
    'الطلاب': 'Students',
    'المدرسون': 'Teachers',
    'الفصول': 'Classes',
    'المجموعات': 'Groups',
    'الفروع': 'Branches',
    'الجدول': 'Timetable',
    'الأمان': 'Security',
    'الصلاحيات': 'Permissions',
    'الألعاب': 'Games',
    'الطبيب الذكي': 'Smart doctor',
    'أدوات AI': 'AI tools',
    'تحديث': 'Refresh',
    'حفظ': 'Save',
    'حذف': 'Delete',
    'إضافة': 'Add',
    'تعديل': 'Edit',
    'رجوع': 'Back',
    'التالي': 'Next',
    'إغلاق': 'Close',
    'الشهادات': 'Certificates',
    'القوالب': 'Templates',
    'التقارير': 'Reports',
    'الحضور': 'Attendance',
    'الدرجات': 'Grades',
    'الواجبات': 'Homework',
    'الاختبارات': 'Quizzes',
    'الرسائل': 'Messages',
    'الإعدادات': 'Settings',
    'لوحة التحكم': 'Dashboard',
    'اليوم': 'Today',
    'الأسبوع': 'Week',
    'الشهر': 'Month',
    'الاسم': 'Name',
    'الصف': 'Grade',
    'المادة': 'Subject',
    'التاريخ': 'Date',
    'الحالة': 'Status',
    'المبلغ': 'Amount',
    'المدفوع': 'Paid',
    'المتبقي': 'Remaining',
    'ملاحظات': 'Notes',
    'حسناً': 'OK',
    'نعم': 'Yes',
    'لا': 'No'
  };
  var PH = {
    'أضف أولوية ثم Enter': 'Add a priority, then Enter',
    'اكتب هنا…': 'Type here…',
    'ابحث…': 'Search…'
  };
  var WD = { 'السبت': 'Saturday', 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday' };
  var RE = [
    [/^(السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة) · (d+) حصص اليوم$/, function (m) { return WD[m[1]] + ' · ' + m[2] + ' lessons today'; }],
    [/^جدول اليوم · (السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة)$/, function (m) { return "Today's timetable · " + WD[m[1]]; }]
  ];
  function extend() {
    if (!window.TRN) return;
    for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k];
    for (var p in PH) if (TRN[p] === undefined) TRN[p] = PH[p];
  }
  function isEn() { return typeof langNow === 'function' && langNow() === 'en'; }
  function reapply() {
    extend();
    if (!isEn()) return;
    if (typeof applyLang === 'function') applyLang();
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        for (var i = 0; i < RE.length; i++) {
          var m = RE[i][0].exec(k);
          if (m) { n.nodeValue = raw.replace(k, RE[i][1](m)); break; }
        }
      }
    } catch (e) {}
  }
  extend();
  setTimeout(extend, 0);
  setTimeout(reapply, 120);
  setTimeout(reapply, 1200);
  var t = null;
  try {
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(reapply, 250); }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();

/* ---- XR-06b: English coverage fix — TRN fill + re-apply (locale from storage) ---- */
(function () {
  var P = 'شات الرسائل=Messages|التحكم في بنان=Banan control|قائمة الاستثناءات=Exceptions list|ربط Teams=Teams link|المالية=Finance|بيانات الأكاديمية=Academy details|تذكير بالدفع=Payment reminder|أ. سيد جعفر=Mr. Sayed Jaafar|معلم الساينس=Science teacher|دخول المالك=Owner login|إنهاء الجلسات الأخرى=End other sessions|تسجيل خروج=Sign out|يعمل=On|متوقف=Off|إيقاف الدخول التلقائي=Stop auto-join|ابدأ الحصة المباشرة=Start live lesson|ابدأ الحصة 🎥=Start lesson 🎥|ورقة تحضير 📝=Lesson plan 📝|اختبار سريع 🧪=Quick quiz 🧪|قوالب وشهادات 🖨=Templates & certificates 🖨|لعبة للصف 🎮=Class game 🎮|رسائل أولياء الأمور 💬=Parent messages 💬|☀️ ملخص الصباح الذكي=☀️ Smart morning brief|✨ لخّص صباحي=✨ Summarise my morning|📌 أولويات اليوم=📌 Today priorities|مراجعة تحضير حصة اليوم=Review today lesson plan|الرد على رسائل أولياء الأمور=Reply to parent messages|اعتماد تقارير الأسبوع=Approve weekly reports|لا إشعارات جديدة على بنان=No new Banan notifications|لا رسائل بانتظارك=No messages waiting|الحصة=Lesson|الطلاب=Students|المدرسون=Teachers|الفصول=Classes|المجموعات=Groups|الفروع=Branches|الجدول=Timetable|الأمان=Security|الصلاحيات=Permissions|الألعاب=Games|الطبيب الذكي=Smart doctor|أدوات AI=AI tools|تحديث=Refresh|حفظ=Save|حذف=Delete|إضافة=Add|تعديل=Edit|رجوع=Back|التالي=Next|إغلاق=Close|الشهادات=Certificates|القوالب=Templates|التقارير=Reports|الحضور=Attendance|الدرجات=Grades|الواجبات=Homework|الاختبارات=Quizzes|الرسائل=Messages|الإعدادات=Settings|لوحة التحكم=Dashboard|اليوم=Today|الأسبوع=Week|الشهر=Month|الاسم=Name|الصف=Grade|المادة=Subject|التاريخ=Date|الحالة=Status|المبلغ=Amount|المدفوع=Paid|المتبقي=Remaining|ملاحظات=Notes|حسناً=OK|نعم=Yes|لا=No|أضف أولوية ثم Enter=Add a priority, then Enter|اكتب هنا…=Type here…|ابحث…=Search…';
  var D = {};
  P.split('|').forEach(function (p) { var i = p.indexOf('='); if (i > 0) D[p.slice(0, i)] = p.slice(i + 1); });
  var WD = { 'السبت': 'Saturday', 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday' };
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function fill() {
    if (!window.TRN) return false;
    for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k];
    return true;
  }
  function run() {
    if (!en()) return;
    fill();
    if (typeof window.applyLang === 'function') { try { window.applyLang(); } catch (e) {} }
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        if (D[k] !== undefined) { n.nodeValue = raw.replace(k, D[k]); continue; }
        var m1 = k.match(/^(السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة) · (d+) حصص اليوم$/);
        if (m1) { n.nodeValue = WD[m1[1]] + ' · ' + m1[2] + ' lessons today'; continue; }
        var m2 = k.match(/^جدول اليوم · (السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة)$/);
        if (m2) { n.nodeValue = 'Today timetable · ' + WD[m2[1]]; continue; }
      }
      root.querySelectorAll('[placeholder]').forEach(function (el) {
        var v = D[(el.getAttribute('placeholder') || '').trim()];
        if (v) el.setAttribute('placeholder', v);
      });
    } catch (e) {}
  }
  window.xrEnRun = run;
  run();
  [60, 300, 1000, 2500, 5000].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 300); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-06d: remaining English strings (session bar, today cards, avatar) ---- */
(function () {
  var D = {
    'س': 'S',
    '— الجلسة تنتهي تلقائياً بعد 8 ساعات': '— Session ends automatically after 8 hours',
    '🤖 الدخول التلقائي لحصص Teams:': '🤖 Auto-join Teams lessons:',
    'مفتاح إيقاف فوري. عند الإيقاف لا يدخل المساعد أي حصة. الحالة الافتراضية متوقف.': 'Instant kill switch. When off, the assistant joins no lesson. Default: off.',
    'يكتبه المساعد من بيانات يومك — مسودة للمراجعة فقط.': 'Written by the assistant from your day. Draft only.',
    'قائمة شخصية لهذا اليوم — تُحفظ على جهازك وتتجدد كل يوم.': 'Personal list for today, saved on your device and refreshed daily.'
  };
  var WD = { 'السبت': 'Saturday', 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday' };
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function run() {
    if (!en()) return;
    if (window.TRN) { for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k]; }
    if (typeof window.applyLang === 'function') { try { window.applyLang(); } catch (e) {} }
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        if (D[k] !== undefined) { n.nodeValue = raw.replace(k, D[k]); continue; }
        var m = k.match(/^(السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة)s*·s*([0-9٠-٩]+)s*حصص اليوم$/);
        if (m) { n.nodeValue = WD[m[1]] + ' · ' + m[2] + ' lessons today'; }
      }
    } catch (e) {}
  }
  window.xrEnRun2 = run;
  run();
  [60, 400, 1200, 2600].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 350); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-06e: today header line (weekday · N lessons) ---- */
(function () {
  var WD = { 'السبت': 'Saturday', 'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday' };
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function fix(k) {
    if (k.indexOf('حصص اليوم') < 0) return null;
    var parts = k.split('·');
    if (parts.length < 2) return null;
    var day = parts[0].trim(), rest = parts.slice(1).join('·').trim();
    if (!WD[day]) return null;
    var num = rest.replace(/[^0-9٠-٩]/g, '');
    if (!num) return null;
    return WD[day] + ' · ' + num + ' lessons today';
  }
  function run() {
    if (!en()) return;
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var v = fix(raw.trim());
        if (v) n.nodeValue = raw.replace(raw.trim(), v);
      }
    } catch (e) {}
  }
  run();
  [60, 400, 1200, 2600].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 350); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-06f: full English dictionary for admin, finance, settings, security, prep, reports, certificates, templates, messages, banan, org, classes ---- */
(function () {
  var D = {"أرقام حقيقية من كشف بنان — وأي رقم مش مقروء يظهر «مش متاح»":"Real numbers from Benan report — unread numbers show \"Not available\"","حتى نحو 3000 معلم":"Up to ~3000 teachers","طالب في الكشف":"Student in report","فصل":"Class","طالب عليه ملاحظات":"Student with notes","مش متاح":"Not available","معلم نشط":"Active teacher","31 فصل":"31 classes","1/5ت":"1/5t","الصف الخامس":"5th grade","1/5ع":"1/5a","2/5 ت":"2/5t","2/5 ع":"2/5a","3/5 ت":"3/5t","3/5 ع":"3/5a","4/5 ع":"4/5a","5/5 ع":"5/5a","6/5 ع":"6/5a","1/4ت":"1/4t","الصف الرابع":"4th grade","1/4ع":"1/4a","2/4ت":"2/4t","2/4ع":"2/4a","3/4ت":"3/4t","3/4ع":"3/4a","4/4ت":"4/4t","4/4ع":"4/4a","5/4ت":"5/4t","5/4ع":"5/4a","6/4ع":"6/4a","7/4ع":"7/4a","1/6ت":"1/6t","الصف السادس":"6th grade","1/6ع":"1/6a","2/6 ت":"2/6t","2/6 ع":"2/6a","3/6 ع":"3/6a","4/6 ع":"4/6a","5/6 ع":"5/6a","6/6 ع":"6/6a","7/6 ع":"7/6a","8/6 ع":"8/6a","قائمة المعلمين وأرقام المدرسة الكاملة تحتاج صلاحية إدارية على بنان — مش متاحة من حساب المعلم.":"Teacher list and full school numbers require admin permission on Benan — not available for teacher accounts.","حالة الدفع والمبلغ المدفوع وتاريخ الدفع لكل اشتراك · والمستحقات = الإجمالي − المدفوع":"Payment status, amount paid and payment date for each subscription · dues = total − paid","إجمالي الاشتراكات · 0 سجل":"Total subscriptions · 0 records","المصروفات · 0 بند":"Expenses · 0 items","الصافي (اشتراكات − مصروفات)":"Net (subscriptions − expenses)","المدفوع · 0 سجل":"Paid · 0 records","المتبقي (مستحقات) · 0 غير مدفوع":"Remaining (dues) · 0 unpaid","اشتراكات غير مدفوعة تجاوزت تاريخ الاستحقاق":"Unpaid subscriptions past due date","الاشتراكات":"Subscriptions","لا توجد اشتراكات مسجلة بعد":"No subscriptions recorded yet","تسجيل دفعة":"Record payment","الحالة والمبلغ المدفوع وتاريخ الدفع. المتبقي = المبلغ − المدفوع.":"Status, amount paid and payment date. Remaining = amount − paid.","الاشتراك":"Subscription","— اختر الاشتراك —":"— Select subscription —","المبلغ المدفوع":"Amount paid","تاريخ الدفع":"Payment date","مدفوع":"Paid","غير مدفوع":"Unpaid","حفظ الدفعة":"Save payment","إضافة اشتراك":"Add subscription","الطالب / ولي الأمر":"Student / Parent","تاريخ الاستحقاق":"Due date","حفظ الاشتراك":"Save subscription","المستحقات":"Dues","كل اشتراك باقي عليه مبلغ، الأقدم استحقاقاً أولاً":"Each subscription has an outstanding amount, oldest due first","لا توجد مستحقات — كل الاشتراكات المسجلة مدفوعة":"No dues — all recorded subscriptions are paid","المصروفات":"Expenses","لا توجد مصروفات مسجلة بعد":"No expenses recorded yet","البند":"Item","حفظ المصروف":"Save expense","المعاملات المالية":"Financial transactions","كل عملية مالية مسجلة بالتاريخ ومن قام بها · مدفوعات الفترة: 250 · مصروفات الفترة: 50":"All financial operations recorded with date and actor · Period payments: 250 · Period expenses: 50","من تاريخ":"From date","إلى تاريخ":"To date","تطبيق الفترة":"Apply period","تصدير CSV":"Export CSV","حذف اشتراك":"Delete subscription","QA صفر · owner":"QA zero · owner","QA اختبار · owner":"QA test · owner","اختبار QA صفر · owner":"Test QA zero · owner","حذف مصروف":"Delete expense","اختبار مصروف · owner":"Test expense · owner","اختبار المعاملات · owner":"Test transactions · owner","إضافة مصروف":"Add expense","تحكم في قواعد الحضور":"Control attendance rules","التأخير بعد (دقائق)":"Late after (minutes)","الغياب بعد (دقائق)":"Absent after (minutes)","حفظ الإعدادات":"Save settings","طريقة الدخول":"Login method","إيميل بنان + كلمة المرور":"Benan email + password","قفل الموقع بكلمة مرور":"Lock site with password","الموقع يحمل بيانات حساسة (بنان وTeams). القفل يطلب كلمة مرور قبل فتح أي شاشة. تكتبها أنت هنا ولا تُرسل في أي محادثة.":"Site contains sensitive data (Benan & Teams). Lock requires a password before opening any screen. You enter it here and it is not sent in any conversation.","كلمة مرو":"Maro password","كلمة مرور القفل":"Lock password","تفعيل القفل":"Enable lock","ملاحظة تقنية: قفل كل الأجهزة معاً يحتاج تخزيناً صغيراً دائماً (قاعدة مجانية مثل Upstash) - القفل على جهازك يعمل بدونها.":"Tech note: locking all devices needs a small persistent store (e.g., free Upstash). Your device lock works without it.","أكواد الاسترجاع وكلمة المرور — كل شيء داخل الموقع، بدون رسائل SMS ولا خدمات مدفوعة":"Recovery codes & password – all in‑site, no SMS or paid services","9 باقي من 10":"9 of 10 left","ورقة تحضير وأسئلة للحصة القادمة من كتاب نورس · قراءة فقط":"Preparation sheet & questions for next lesson (Nours book) – read‑only","بيانات الدرس":"Lesson data","الكتاب / المصدر (اختياري)":"Book / source (optional)","الدرس":"Lesson","القوالب مختلفة لكل مادة: الساينس غير العربي غير الرياضيات.":"Templates differ per subject: Science, non‑Arabic, non‑Math","هيكل عرض تقديمي":"Presentation layout","ورقة عمل":"Worksheet","تعليم متمايز":"Differentiated instruction","خطة مراجعة":"Review plan","استراتيجيات تدريس":"Teaching strategies","يكتب المساعد ورقة التحضير والأسئلة كمسودة تراجعها وتعدلها — لا يُرسل ولا يُحفظ أي شيء تلقائياً. ربط نورس (قراءة فقط) سيُغذّيها بمحتوى الكتاب لاحقاً.":"Assistant drafts preparation sheet & questions for your review – not sent or saved automatically. Read‑only Nours link will later populate book content.","نموذج شكل ورقة التحضير":"Preparation sheet template","تُجهَّز تلقائياً بعد كل حصة وتُراجعها قبل الإرسال":"Auto‑generated after each lesson; review before sending","تقرير ولي الأمر":"Parent report","تقرير المعلم":"Teacher report","تقرير الوكيل":"Agent report","تقرير الموجه الطلابي":"Student counselor report","تفصيلي لكل طالب: الحضور، التفاعل، نقاط الضعف وطرق العلاج.":"Detailed per student: attendance, interaction, weak points & remediation","التأخير":"Late","الغياب":"Absent","المشاركة":"Participation","مش متاح — محتاج تقرير بنان":"Not available – needs Banan report","نقاط الضعف بتتبني من تقرير إدارة الحصص على بنان، ولحد ما يتقرا مفيش أرقام هنا.":"Weak points adopted from Banan session‑management report; no numbers yet.","الرابط الذي فتحته لا يطابق أي شاشة":"Link does not match any screen","404 — شاشة غير معروفة":"404 – Unknown screen","تأكد من الرابط، أو اختر شاشة من القائمة الجانبية.":"Check the link or select a screen from the sidebar.","العودة للرئيسية":"Back to home","بيانات حقيقية من حسابك على بنان (قراءة فقط)":"Live data from your Banan account (read‑only)","سيد أحمد":"Mr. Ahmed","حصص اليوم الثلاثاء":"Today's classes – Tuesday","science - الخامس الابتدائي/5":"Science – Grade 5 / 5","science - الرابع الابتدائي/7":"Science – Grade 4 / 7","science - الخامس الابتدائي/6":"Science – Grade 5 / 6","الأحد":"Sunday","الخامس الابتدائي/2":"Grade 5 / 2","الخامس الابتدائي/3 ت":"Grade 5 / 3 T","الثاني الابتدائي/1 عام":"Grade 2 / 1 General","الإثنين":"Monday","الخامس الابتدائي/2 ت":"Grade 5 / 2 T","الرابع الابتدائي/6":"Grade 4 / 6","الثلاثاء":"Tuesday","الخامس الابتدائي/5":"Grade 5 / 5","الرابع الابتدائي/7":"Grade 4 / 7","الخامس الابتدائي/6":"Grade 5 / 6","الأربعاء":"Wednesday","الخميس":"Thursday"};
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function run() {
    if (!en()) return;
    if (window.TRN) { for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k]; }
    if (typeof window.applyLang === 'function') { try { window.applyLang(); } catch (e) {} }
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        if (D[k] !== undefined) { n.nodeValue = raw.replace(k, D[k]); continue; }
      }
      root.querySelectorAll('[placeholder]').forEach(function (el) {
        var v = D[(el.getAttribute('placeholder') || '').trim()];
        if (v) el.setAttribute('placeholder', v);
      });
      root.querySelectorAll('[title]').forEach(function (el) {
        var v = D[(el.getAttribute('title') || '').trim()];
        if (v) el.setAttribute('title', v);
      });
    } catch (e) {}
  }
  window.xrEnRun3 = run;
  run();
  [60, 400, 1200, 2600].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 350); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-06g: English dictionary batch 2 (games, bank, msgs, certs, templates, log, referrals, banan hub, notify, exceptions, teams, profile, manage, gshare, perms, remind, wabox, bmirror, aitools, live, doctor) ---- */
(function () {
  var D = {"ألعاب ساينس سريعة للصف — تعمل من بنك أسئلتك · بلا حسابات ولا إرسال":"Quick Science games for class – from your question bank, no accounts needed","0 سؤال بالبنك":"0 questions in bank","🃏 بطاقات تعليمية (Flashcards)":"🃏 Flashcards","سؤال عشوائي من بنكك — اعرضه على الصف ثم اكشف الإجابة.":"Random question from your bank – show to class, then reveal answer","أضف أسئلة إلى البنك أولاً":"Add questions to the bank first","🏆 لعبة الاختبار السريع":"🏆 Quick Quiz","أسئلة عشوائية من بنكك. يسأل المعلم، يجيب الطالب، وتسجَّل النقاط هنا (١٠ نقاط للإجابة الصحيحة).":"Random questions from your bank. Teacher asks, student answers, points recorded here (10 points per correct answer)","🧩 لغز الساينس":"🧩 Science Puzzle","لغز علمي يولّده المساعد — اعرضه على الصف ثم اكشف الجواب.":"Assistant‑generated science puzzle – show to class, then reveal answer","أسئلتك مرتبة حسب الدرس والصعوبة — أنشئ منها اختباراً بضغطة · يُحفظ على جهازك":"Your questions sorted by lesson & difficulty – create a test in one click, saved locally","0 سؤال":"0 questions","اختيار من متعدد":"Multiple Choice","صح / خطأ":"True / False","أكمل":"Fill‑in","اشرح لماذا":"Explain Why","قارن":"Compare","مسألة علمية":"Scientific Problem","مقالي قصير":"Short Essay","عام":"General","سهل":"Easy","صعب":"Hard","الصف الأول المتوسط":"Grade 7","الصف الثاني المتوسط":"Grade 8","الصف الثالث المتوسط":"Grade 9","🧪 أنشئ اختباراً من البنك":"🧪 Build Test from Bank","يختار أسئلة عشوائياً حسب الفلاتر ويجهزها في شاشة القوالب لتراجعها وتصدّرها PNG أو PDF.":"Selects random questions by filters, prepares them in template view for review and export as PNG or PDF","📊 إحصاءات البنك":"📊 Bank Statistics","الإجمالي: 0":"Total: 0","سهل: 0":"Easy: 0","متوسط: 0":"Medium: 0","صعب: 0":"Hard: 0","⬇ تصدير JSON":"⬇ Export JSON","⬆ استيراد JSON":"⬆ Import JSON","يُحفظ البنك على هذا الجهاز (متصفحك) — صدّر نسخة JSON للاحتفاظ أو النقل. الحفظ السحابي بعد اعتماد خطة قاعدة البيانات.":"Bank stored locally in this browser – export JSON copy for backup or transfer. Cloud sync available with database plan.","لا أسئلة مطابقة. أضف سؤالاً يدوياً أو ولّد بالمساعد.":"No matching questions. Add manually or generate with assistant.","بنقرأ من بنان…":"Loading from Banān…","⏳ جاري تحميل رسائل بنان — ثواني.":"⏳ Loading Banān messages… seconds remaining.","اكتب ملاحظاتك، والمساعد يكتب الرسالة بقواعدك — ولا يرسل شيئاً":"Write your notes, assistant drafts the message – does not send","المستلم":"Recipient","ولي أمر":"Parent","مجموعة أولياء أمور":"Parent Group","الاسم (اختياري)":"Name (optional)","ملاحظاتك":"Your notes","اكتب الرسالة":"Compose message","بعد كل حصة: اختر تصميم اليوم والرسالة، وراجع قبل الإرسال":"After each class: pick today’s design & message, review before sending","1. توهج المعمل":"1. Lab Glow","2. الجائزة الزجاجية":"2. Glass Award","3. الملك الذهبي":"3. Golden King","4. الذرة":"4. Atom","5. الحمض النووي":"5. DNA","6. المجرة":"6. Galaxy","7. الكأس الذهبية":"7. Golden Cup","8. الميدالية":"8. Medal","9. الصاروخ":"9. Rocket","10. المجهر":"10. Microscope","11. الفكرة المضيئة":"11. Bright Idea","12. نجمة التفوق":"12. Excellence Star","13. أكريليك فيروزي":"13. Turquoise Acrylic","14. الملكية السوداء":"14. Black Royalty","15. زجاج الزمرد":"15. Emerald Glass","16. الفجر العلمي":"16. Scientific Dawn","17. الياقوت الملكي":"17. Royal Sapphire","18. النيون الوردي":"18. Pink Neon","19. الفضاء العميق":"19. Deep Space","20. اللجنة الذهبية":"20. Golden Committee","21. المخترع الصغير":"21. Young Inventor","22. روح المختبر":"22. Lab Spirit","23. بطل الكيمياء":"23. Chemistry Hero","24. قائد المستقبل":"24. Future Leader","شهادة تقدير":"Certificate of Appreciation","سارة خالد":"Sara Khalid","تقديراً لتميزه في المشاركة والتفاع":"In appreciation of outstanding participation and engagement","الدرس / الموضوع":"Lesson / Topic","اسم الطالب (اختياري)":"Student Name (optional)","اسم المعلم":"Teacher Name","المحتوى (كل سطر يظهر كما هو)":"Content (line as is)","✨ توليد المحتوى":"✨ Generate Content","تعديل النص":"Edit Text","⬇ تصدير PNG":"⬇ Export PNG","املأ بالمساعد 🤖":"Fill with Assistant 🤖","صف ما تريد — يملأ الحاسب الحقول كمسودة تراجعها أنت ولا تُرسل لأحد":"Describe what you want – assistant fills fields as draft for you, not sent","✨ املأ الحقول":"✨ Fill Fields","التاريخ: ....../....../......":"Date: dd/mm/yyyy","الاسم: ........................":"Name: .................","الفصل: ........":"Class: .........","المعلم: أ / سيد جعفر":"Teacher: Mr. Saeed Jafar","كل ما فعله الموقع أو أُرسل، بالترتيب · قراءة فقط":"All actions logged – read‑only","السجل محفوظ في قاعدة البيانات (Turso) ويبقى بعد إعادة التشغيل والنشر، وآخر 200 حركة تظهر هنا.":"Log stored in Turso DB, persists across restarts; latest 200 entries shown","تصدير السجل كامل (JSON)":"Export Full Log (JSON)","بدء تشغيل الخادم (قاعدة Turso متصلة)":"Start Server (Turso DB connected)","دخول تجريبي (وضع وهمي)":"Demo Login (Mock mode)","خروج المالك":"Owner Logout","حذف سجل اشتراك":"Delete Subscription Log","إضافة اشتراك: QA صفر — غير مدفوع":"Add Subscription: QA Zero – Free","حذف branches":"Delete Branches","إضافة branches: QA حذف تجربة":"Add Branches: QA Delete Test","إضافة اشتراك: اختبار QA صفر — غير مدفوع":"Add Subscription: QA Test Zero – Free","إضافة branches: فرع اختبار":"Add Branches: Test Branch","تعديل صلاحيات: owner":"Edit Permissions: Owner","إضافة اشتراك: QA اختبار — غير مدفوع":"Add Subscription: QA Test – Free","تعديل branches: فرع اختبار QA - معدل":"Edit Branches: QA Test Branch – Modified","إضافة branches: فرع اختبار QA":"Add Branches: QA Test Branch","حذف من قائمة الاستثناءات":"Remove from Exclusions","إضافة لقائمة الاستثناءات: اختبار التحديث الفوري":"Add to Exclusions: Instant Update Test","محاولة دخول فاشلة":"Failed Login Attempt","تصحيح لعبة dcf3ff8b75":"Fix Game dcf3ff8b75","إصلاح جلسة بنان من الطبيب الذكي":"Repair Banan Session via Smart Doctor","تشغيل الدخول التلقائي للحصص":"Enable Auto‑Check‑In for Sessions","إيقاف الدخول التلقائي للحصص":"Disable Auto‑Check‑In for Sessions","حفظ الإعدادات: تأخير 12 د، غياب 20 د":"Save Settings: Late 12 min, Absent 20 min","حفظ الإعدادات: تأخير 5 د، غياب 15 د":"Save Settings: Late 5 min, Absent 15 min","إنشاء لعبة قابلة للمشاركة":"Create Shareable Game","إضافة لقائمة الاستثناءات: اختبار QA":"Add to Exclusions: QA Test","عرض تقرير إدارة الحصص من بنان":"View Session Management Report (Banana)","إضافة لقائمة الاستثناءات: عبدالله الباهلي":"Add to Exclusions: Abdullah Al‑Bahli","إحالة إلى الوكيل: حمد خالد حمد العبدالكريم — 1/4ت":"Refer to Agent: Hamad Khalid – 1/4 term","حفظ بيانات دخول بنان (مشفّرة، بدون أي كتابة على بنان)":"Save Encrypted Banan Login Data","حذف بيانات دخول بنان":"Delete Banan Login Data","تحديث بيانات الأكاديمية":"Update Academy Data","السجل الحالي يحتفظ بالنشاط حتى إعادة تشغيل الخادم. الحفظ الدائم يحتاج قاعدة بيانات صغيرة مجانية (مثل Upstash) - بانتظار موافقتك.":"Current log persists until server restart. Permanent storage needs a free tiny DB (e.g., Upstash) – awaiting approval.","إحالة طالب إلى الوكيل مع السبب":"Refer Student to Agent with Reason","حمد خالد حمد العبدالكريم — 1/4ت":"Hamad Khalid – 1/4 term","خالد وليد سعود الرشود — 1/4ت":"Khalid Waleed Saud – 1/4 term","سارية انس احمد الرتا — 1/4ت":"Saria Anas Ahmed – 1/4 term","سعود تركي عبدالله الملوحي — 1/4ت":"Saud Turki Abdullah – 1/4 term","سلمان سعود عبدالله":"Salman Saud Abdullah","الإحالة بتتسجل في الموقع وتظهر في سجل النشاط. التوصيل الفعلي للوكيل على بنان محتاج مسار كتابة وموافقتك — مش مبني لسه.":"Referral is recorded on the site and appears in activity log. Actual agent connection on Banan requires a written path and your approval – not built yet.","كل خدمة من خدمات بنان كما هي في حسابك — الضغط يفتح شاشة بنان الحقيقية في تاب جديد · قراءة فقط":"Each Banan service as is in your account – tap opens the real Banan screen in a new tab (read‑only).","هذه الشاشة لا ترسل ولا تعدّل أي شيء في بنان. كل زر يفتح بنان نفسه بحسابك.":"This screen does not send or modify anything in Banan. Every button opens Banan with your account.","الإدارة الصفية":"Classroom Management","جدول الحصص":"Timetable","إدارة الحصة":"Lesson Management","تقرير إدارة الحصص":"Lesson Management Report","أعذار الحصص":"Lesson Absences","الفصول الافتراضية":"Virtual Classes","عرض الفصول":"View Classes","إنشاء فصل":"Create Class","إدارة الفصول":"Class Management","تقرير الحضور":"Attendance Report","تحضير درس جديد":"Prepare New Lesson","عرض/تعديل التحضير":"View/Edit Preparation","الواجبات والإختبارات الإلكترونية":"Assignments & e‑Tests","إنشاء واجب أو اختبار":"Create Assignment/Test","إضافة بنك الأسئلة":"Add Question Bank","استيراد بنك الأسئلة":"Import Question Bank","الواجبات اليومية":"Daily Assignments","إضافة الواجبات اليومية":"Add Daily Assignment","عرض/تعديل الواجبات اليومية":"View/Edit Daily Assignments","المكتبة الرقمية":"Digital Library","إضافة / تعديل المكتبة":"Add/Edit Library","مجموعات التواصل":"Communication Groups","مجموعات التواصل للمعلم":"Teacher Communication Groups","المساءلات":"Inquiries","مساءلات المعلم":"Teacher Inquiries","تقييم الأداء":"Performance Evaluation","نماذج تقييم الأداء":"Performance Evaluation Forms","الدورات التدريبية":"Training Courses","قوائم الدورات":"Course Lists","إدارة الدورات المباشرة":"Live Course Management","المقرأة الإلكترونية":"e‑Reading Room","عرض وإدارة الجلسات":"View & Manage Sessions","رصد درجات الاختبار":"Track Test Scores","الاستبيانات":"Surveys","الخدمات الإدارية":"Administrative Services","خدمات الإفادة":"Information Services","التعاميم والقرارات":"Circulars & Decisions","اجتماعات الطاقم المدرسي":"Staff Meetings","اجتماعات المجموعات المهنية":"Professional Group Meetings","استمارات تحويل الطلاب":"Student Transfer Forms","تذكرة دعم فني":"Technical Support Ticket","الخطة التشغيلية":"Operational Plan","✳️ شاشة الخطة الأسبوعية داخل الموقع":"Weekly Plan Screen (in‑site)","عرض البرامج التابعة":"View Sub‑Programs","الخطة العامة":"General Plan","الخطة الأسبوعية":"Weekly Plan","اختبر نفسك":"Self‑Test","تقرير الاختبارات الذاتية":"Self‑Test Report","ملف الإنجاز":"Achievement File","ملف الانجاز":"Achievement File","حسابك في Teams":"Your Teams Account","حساب بنان (للتنفيذ بعد موافقتك)":"Banan Account (to activate after approval)","متصل: s***@gamil.com — الباسورد مشفّر على السيرفر ومش بيظهر في أي شاشة.":"Connected: s***@gamil.com – password encrypted on server, not displayed.","التنفيذ على بنان بيحصل بس لما تدوس «اعتماد وتنفيذ» على عملية واح��ة. مفيش كتابة تلقائية.":"Execution on Banan occurs only after you tap “Approve & Execute” for a process. No automatic writing.","نماذج لتختار منها · لا يُرسل شيء إلا بموافقتك":"Templates to choose from – nothing is sent without your consent.","نماذج رسالة التأخير":"Late Message Templates","لطيف":"Friendly","مع التأثير على الدرس":"With Lesson Impact","رسمي":"Formal","نماذج رسالة الغياب":"Absence Message Templates","استفسار لطيف":"Friendly Inquiry","مع المراجعة":"With Review","• التأخير الحدّي (على الحافة) قرارك أنت في كل مرة.":"• Borderline lateness – your decision each time.","• أي طالب في قائمة الاستثناء لا يُسجَّل ولا يُراسَل هو أو ولي أمره قبل أن نسألك.":"• Any student on the exemption list is not recorded or contacted until we ask you.","• الإرسال لكل":"• Send to all","إيقاف الدخول التلقائي":"Disable Auto‑Login","الفروع والمجموعات والمدرسون والفصول والجدول · الفروع: 0 · المجموعات: 0 · المدرسون: 0 · الفصول: 31 · الجدول: 0":"Branches, Groups, Teachers, Classes, Schedule · Branches: 0 · Groups: 0 · Teachers: 0 · Classes: 31 · Schedule: 0","الفروع · 0":"Branches · 0","المجموعات · 0":"Groups · 0","المدرسون · 0":"Teachers · 0","الفصول · 31":"Classes · 31","الجدول · 0":"Schedule · 0","إضافة · الفروع":"Add Branch","اسم الفرع":"Branch Name","المدينة":"City","نشط (نعم/لا)":"Active (Yes/No)","الفروع":"Branches","لا توجد بيانات بعد — ابدأ من إضافة أول سجل":"No data yet – start by adding a record","تحديث":"Refresh","الحصة":"Lesson","لعبة كاملة في صفحة واحدة، تُنشأ من موضوع الدرس، ولها رابط خاص ترسله للطلاب":"Full‑screen game created from lesson topic with a shareable link","موضوع الدرس":"Lesson Topic","اللعبة تُحفظ داخل الموقع فقط. لا حسابات ولا خدمات خارجية ولا تكلفة.":"Game saved locally – no external accounts, services, or cost","ألعاب جاهزة":"Ready‑Made Games","الألعاب السريعة من بنك الأسئلة موجودة في شاشة الألعاب. هذه الشاشة للعبة كاملة برابط.":"Quick games from Question Bank are on the Games screen; this screen is for full games with links","لكل مستخدم: النوع، وكل قائمة بمفتاح تشغيل/إيقاف — كل القوائم مفتوحة افتراضياً":"Per user: type and toggle list – all lists open by default","أ. سيد جعفر · مدرسة":"A. S. Jaafar · School","حساب تجريبي ١ · تجريبي":"Demo Account 1 · Demo","حساب تجريبي ٢ · تجريبي":"Demo Account 2 · Demo","حساب QA التجريبي · تجريبي":"Demo QA Account · Demo","أ. سيد جعفر · owner":"A. S. Jaafar · Owner","حساب المدرسة":"School Account","نصوص جاهزة تنسخها وترسلها بنفسك — لا يُرسل شيء من الموقع":"Copy‑ready texts you send yourself – site sends nothing","الموقع لا يرسل أي رسالة بنفسه. انسخ النص، استبدل {الاسم} و{المبلغ} و{التاريخ} و{الشهر} و{المعلم}، ثم أرسله من واتساب أو بنان.":"Site does not send messages. Copy text, replace {name}, {amount}, {date}, {month}, {teacher}, then send via WhatsApp or Banan.","ودّي":"Regards","نسخ النص":"Copy Text","مختصر":"Brief","تذكير: اشتراك {الشهر} للطالب/ة {الاسم} بمبلغ {المبلغ} ريال، مستحق {التاريخ}.\nشكراً — {المعلم}":"Reminder: {month} subscription for {name} – {amount} SAR, due {date}.\nThank you — {teacher}","اكتب فكرتك بأي لغة · الذكاء الاصطناعي يصيغها · تفتح في واتساب وترسلها بضغطة":"Enter idea in any language – AI drafts it – open WhatsApp to send with one tap","لا يُرسل أي شيء تلقائياً: الزر يفتح واتساب بالرسالة جاهزة، وأنت تضغط إرسال بنفسك.":"No auto‑send: button opens WhatsApp with prepared message, you tap Send","قراءة فقط من حسابك":"Read‑Only from Your Account","اربط حساب بنان أولاً من صفحة":"Link Banan account first from the page","تفتح في تبويب جديد · تسجيل الدخول بحسابك أنت على كل موقع":"Opens in new tab – login once for all sites","اكتب اللي محتاجه والموقع يكتبه بالموديل":"Type request, site generates with the model","مثال: «اعمل ٥ أسئلة على دورة الماء للصف الخامس» أو «اكتب رسالة لولي أمر عن تأخر الطالب».":"Example: “Create 5 water‑cycle questions for 5th grade” or “Write a parent note about student’s lateness”.","✨ نفّذ بالموديل":"✨ Run with Model","مساعدو الذكاء الاصطناعي":"AI Assistants","مساعد جوجل الذكي":"Google Smart Assistant","مساعد OpenAI":"OpenAI Assistant","مساعد Anthropic":"Anthropic Assistant","ملخصات وملاحظات من ملفاتك":"Summaries & Notes from Your Files","تجربة نماذج Gemini":"Try Gemini Models","بيئة تطوير جوجل الذكية":"Google Smart Development Environment","بحث ذكي بمصادر":"Smart Source Search","مساعد مايكروسوفت":"Microsoft Assistant","مساعد مجاني مفتوح":"Free Open Assistant","أدوات احترافية للمعلم":"Professional Teacher Tools","تصاميم وعروض وشهادات":"Designs, Presentations & Certificates"};
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function run() {
    if (!en()) return;
    if (window.TRN) { for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k]; }
    if (typeof window.applyLang === 'function') { try { window.applyLang(); } catch (e) {} }
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        if (D[k] !== undefined) { n.nodeValue = raw.replace(k, D[k]); }
      }
      root.querySelectorAll('[placeholder]').forEach(function (el) {
        var v = D[(el.getAttribute('placeholder') || '').trim()];
        if (v) el.setAttribute('placeholder', v);
      });
      root.querySelectorAll('[title]').forEach(function (el) {
        var v = D[(el.getAttribute('title') || '').trim()];
        if (v) el.setAttribute('title', v);
      });
    } catch (e) {}
  }
  window.xrEnRun4 = run;
  run();
  [60, 400, 1200, 2600].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 350); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-06h: English dictionary batch 3 (certificates, templates, referrals, exceptions, live, doctor, banan hub, ai tools) ---- */
(function () {
  var D = {"تقديراً لتميزه في المشاركة والتفاعل في حصة الساينس (12 مشاركة)":"Appreciation for outstanding participation in Science class (12 contributions)","معلم الساينس (Science)":"Science Teacher","وكيل المدرسة":"School Deputy","وكيل الشؤون التعليمية":"Educational Affairs Deputy","مدير المدرسة":"School Principal","⬇ تصدير PNG للطباعة":"⬇ Export PNG for printing","⬇ تصدير PDF":"⬇ Export PDF","أحمد محمد":"Ahmed Mohamed","تقديراً لتميزه في المشاركة والتفاعل في حصة الساينس (10 مشاركة)":"Appreciation for outstanding participation in Science class (10 contributions)","يوسف ناصر":"Youssef Nasser","تقديراً لتميزه في المشاركة والتفاعل في حصة الساينس (8 مشاركة)":"Appreciation for outstanding participation in Science class (8 contributions)","اكتب البيانات وحدّث المعاينة ثم صدّر PNG — لا يُرسل أي شيء تلقائياً.":"Enter data, update preview, then export PNG — nothing is sent automatically.","تهنئة قصيرة":"Short congratulation","تشجيع علمي":"Scientific encouragement","شكر للأسرة":"Thank you to the family","الأسماء تؤخذ من تقارير بنان للطلاب المتفاعلين. الإرسال لكل ولي أمر بعد موافقتك فقط.":"Names are taken from Banān reports of engaged students. Send to each parent only after your approval.","قوالب جاهزة للتخصيص — عاين وعدّل وصدّر PNG أو PDF · لا يُرسل أي شيء تلقائياً":"Ready‑to‑customize templates — preview, edit, and export PNG or PDF · nothing is sent automatically","نوع القالب":"Template type","اختبار قصير":"Quiz","واجب منزلي":"Homework","خطاب لولي أمر (مسودة)":"Parent letter (draft)","خطة درس":"Lesson plan","ورقة مراجعة":"Review sheet","بطاقة خروج":"Exit card","متابعة طالب":"Student follow‑up","للشهادات المصممة انتقل إلى شاشة":"Go to screen for designed certificates","— وأضفنا لها طباعة/حفظ PDF أيضاً (عبر نافذة طباعة المتصفح).":"— Added PDF print/save (via browser print dialog).","بيانات القالب":"Template data","العنوان":"Title","صف ما تريد — يملأ الحاسب الحقول كمسودة تراجعها أنت ولا تُرسل لأحد":"Describe what you want — the system fills fields as a draft for you to review; not sent to anyone","سلمان سعود عبدالله مبارك الشريف — 1/4ت":"Salman Saud Abdullah Mubarak Al‑Sharif — 1/4","سيف شرف الدين عبدالرحمن بن نفيسة — 1/4ت":"Saif Sharaf Al‑Din Abdulrahman bin Nafisa — 1/4","عبدالرحمن عبدالله بن سرحان — 1/4ت":"Abdulrahman Abdullah bin Sarhan — 1/4","عبدالرحمن عبدالله عبدالرحمن العمر — 1/4ت":"Abdulrahman Abdullah Abdulrahman Al‑Omr — 1/4","عبدالعزيز محمد عبدالعزيز العمران — 1/4ت":"Abdulaziz Mohamed Abdulaziz Al‑Imran — 1/4","فهد عبدالله صالح ال شيخ — 1/4ت":"Fahd Abdullah Saleh Al‑Sheikh — 1/4","فيصل ناصر الصالح — 1/4ت":"Faisal Nasser Al‑Saleh — 1/4","كنان محمد فواز حريبات — 1/4ت":"Kanan Mohamed Fawaz Haribaat — 1/4","راكان عبدالكريم رياض العبدالكريم — 1/4ت":"Rakan Abdulkarim Riyad Al‑Abdulkarim — 1/4","وليد عبدالله عبدالرحمن السحيباني — 1/4ت":"Waleed Abdullah Abdulrahman Al‑Suhaybani — 1/4","عبدالله فهد عبدالله السويلم — 1/4ت":"Abdullah Fahd Abdullah Al‑Suwailim — 1/4","سليمان محمد سليمان محمد الغنام — 1/4ت":"Sulaiman Mohamed Sulaiman Al‑Ghanam — 1/4","طارق عبدالله سليمان الثنيان — 1/4ت":"Tariq Abdullah Sulaiman Al‑Thunayan — 1/4","ناصر مشعل ناصر المزروع — 1/4ت":"Nasser Mashal Nasser Al‑Mazroua — 1/4","خالد عبدالمجيد عبدالعزيز الهدلق — 1/4ت":"Khaled Abdulmajeed Abdulaziz Al‑Haddad — 1/4","سعود بدر تركي التركي — 1/4ت":"Saud Badr Tarki Al‑Turki — 1/4","عبدالله ابراهيم عبدالله التمامي — 1/4ت":"Abdullah Ibrahim Abdullah Al‑Tamami — 1/4","عبدالعزيز سعد عبدالله الحسين — 1/4ت":"Abdulaziz Saad Abdullah Al‑Hussein — 1/4","عبدالرحمن امين محمد يحي الطالب — 2/4ت":"Abdulrahman Amin Mohamed Yehia Al‑Talib — 2/4","فارس مصعب خالد بابقي — 2/4ت":"Faris Musab Khalid Babqi — 2/4","زياد عادل عبدالله الحميد — 2/4ت":"Ziad Adel Abdullah Al‑Hameed — 2/4","عبد الرحمن عبد المجيد محمد النشوان — 2/4ت":"Abdulrahman Abdulmajeed Mohamed Al‑Nashwan — 2/4","عبدالعزيز حسام عبدالعزيز الشدي — 2/4ت":"Abdulaziz Hossam Abdulaziz Al‑Shadi — 2/4","عبدالعزيز فيصل عبدالعزيز السويلم — 2/4ت":"Abdulaziz Faisal Abdulaziz Al‑Suwailim — 2/4","عبدالملك محمد عبدالع":"Abdulmalik Mohamed Abdul...","أبراهيم أسامة حماد الريس — 3/4ت":"Ibrahim Osama Hamad Al-Rais — 3/4T","ابراهيم حمد ابراهيم المقبل — 3/4ت":"Ibrahim Hamad Ibrahim Al-Muqbil — 3/4T","ابراهيم فهد إبراهيم الدخيل — 3/4ت":"Ibrahim Fahd Ibrahim Al-Dakheel — 3/4T","خالد محمد عبدالله المهنا — 3/4ت":"Khalid Mohamed Abdullah Al-Mahna — 3/4T","عبد العزيز فهد عبد العزيز الحمدان — 3/4ت":"Abdulaziz Fahd Abdulaziz Al-Hamdan — 3/4T","عبد الله على جديع الجديعى — 3/4ت":"Abdullah Ali Jadie Al-Jadiai — 3/4T","إحالة إلى الوكيل":"Refer to Agent","• الإرسال لكل رسالة بعد موافقتك.":"• Send each message after your approval.","موافقة وتجهيز للإرسال":"Approve & Prepare to Send","طالب هنا: ما بيتسجلش غياب/تأخير تلقائي، وأي رسالة ليه بتوقف لحد قرارك":"Student here: No auto absent/late record; messages paused pending your decision","أي طالب في القائمة: الغياب والتأخير مش بيتسجلوا تلقائياً، وأي رسالة ليه أو لولي أمره مش بتتبعت. النظام بيسألك: «فلان في قائمة الاستثناءات — عايز تعمل إيه؟»":"Any listed student: No auto absent/late; messages to them or parents not sent. System asks: \"Student in exceptions list – what to do?\"","الفصل (اختياري)":"Class (optional)","السبب (اختياري)":"Reason (optional)","أضف للقائمة":"Add to List","الطلاب في القائمة (1)":"Students in List (1)","عبدالله الباهلي":"Abdullah Al-Bahli","ولي الأمر طلب عدم تسجيل الغياب والتأخير":"Parent requested no absent/late record","الهاتف":"Phone","مختبرات ساينس افتراضية تفاعلية":"Interactive Virtual Science Labs","فيديو وصور بالذكاء الاصطناعي":"AI‑Generated Video & Images","فيديوهات تعليمية":"Educational Videos","واتساب من المتصفح":"WhatsApp Web","منصة اجتماعية":"Social Platform","الرابع الابتدائي /2":"4th Grade /2","الساينس (Science) · 9:00 - 9:35 · Microsoft Teams":"Science · 9:00‑9:35 · Microsoft Teams","ينضم النظام بنفس الحساب بعد 5 دقائق من بداية الحصة، ويخرج لو المعلم مش موجود في الاجتماع.":"System joins with same account 5 min after class start, leaves if teacher absent.","(في النسخة الحقيقية تأتي البيانات من Teams مباشرة)":"(In real version data comes directly from Teams)","الدقيقة 0":"Minute 0","الدقيقة 3":"Minute 3","الدقيقة 6":"Minute 6","الدقيقة 10":"Minute 10","الدقيقة 16":"Minute 16","محاكاة رفع الأيدي":"Raise‑Hand Simulation","أ":"A","لم يدخل":"Not Joined","ع":"A","عمر علي":"Omar Ali","ل":"L","ليان فهد":"Layan Fahd","ي":"Y","ن":"N","نور سعد":"Nour Saad","م":"M","مها عبدالله":"Maha Abdullah","خ":"K","خالد سعيد":"Khalid Saeed","التأخير بعد 12 د، والغياب بعد 20 د (من الإعدادات).":"Late after 12 min, absent after 20 min (from settings).","مركز التشخيص — كل النتائج من فحوصات حقيقية فقط":"Diagnostic Center — results from real tests only","🩺 تشخيص وإصلاح":"🩺 Diagnose & Fix","فحص تاني":"Retest","🤖 اشرح لي بالعربي":"🤖 Explain in Arabic","🟢 منصة بنان":"🟢 Banan Platform","القراءة شغالة · سيد أحمد · 3 حصة النهاردة":"Reading active · Mr. Ahmed · 3 sessions today","صلّح":"Fix","🟢 مفتاح الذكاء الاصطناعي":"🟢 AI Key","مضبوط · gemini · gemini-2.5-flash":"Configured · Gemini · gemini-2.5-flash","🟢 قاعدة البيانات":"🟢 Database","متصلة · كتابات: 1":"Connected · Entries: 1","🟢 كشف الطلاب":"🟢 Student Roster","761 طالب في الكشف":"761 students in roster","🟢 جلسا�� الدخول":"🟢 Login Sessions","10 جلسة نشطة دلوقتي":"10 active sessions now","🟢 تشغيل الخادم":"🟢 Server Running","1 دقيقة من آخر تشغيل":"1 min since last run","🟢 مكتبة الألعاب":"🟢 Game Library","3 لعبة · كل مفاتيح الإجابات صح":"3 games · All answer keys correct","صحة النظام":"System Health","لم يُجرَ فحص شامل بعد · فحوصات ناجحة: 0 · تحذيرات: 0 · مشاكل: 0":"No full scan yet · Passed: 0 · Warnings: 0 · Issues: 0","🔍 فحص شامل":"🔍 Full Scan","اختبار اتصال AI":"AI Connectivity Test","إعادة فحص الفاشل":"Re‑check Failed","تقرير التشخيص":"Diagnostic Report","نسخ تفاصيل الأخطاء":"Copy Error Details","🤖 اسأل الطبيب الذكي":"🤖 Ask Smart Doctor","خطة استرجاع آمنة":"Safe Recovery Plan","الخادم والذكاء الاصطناعي":"Server & AI","التكاملات":"Integrations","الواجهة والأمان":"UI & Security","لا أخطاء JavaScript مسجلة في هذه الجلسة ✓":"No JS Errors Logged ✓","س":"S","— الجلسة تنتهي تلقائياً بعد 8 ساعات":"— Session auto‑ends after 8 h","🤖 الدخول التلقائي لحصص Teams:":"🤖 Auto‑join Teams Sessions:","مفتاح إيقاف فوري. عند الإيقاف لا يدخل المساعد أي حصة. الحالة الافتراضية متوقف.":"Instant Stop Key – assistant won’t join any session when off (default).","كل خدمة من خدمات بنان كما هي في حسابك — الضغط يفتح شاشة بنان الحقيقية في تاب جديد · قراءة فقط":"All Banan services as in your account – click opens real Banan in new tab (read‑only).","هذه الشاشة لا ترسل ولا تعدّل أي شيء في بنان. كل زر يفتح بنان نفسه بحسابك.":"This screen does not send/modify anything in Banan. Buttons open Banan with your account.","الإدارة الصفية":"Class Management","جدول الحصص":"Schedule","إدارة الحصة":"Session Management","تقرير إدارة الحصص":"Session Management Report","أعذار الحصص":"Session Absences","الفصول الافتراضية":"Virtual Classes","عرض الفصول":"View Classes","إنشاء فصل":"Create Class","إدارة الفصول":"Class Administration","تقرير الحضور":"Attendance Report","تحضير درس جديد":"New Lesson Prep","عرض/تعديل التحضير":"View/Edit Prep","الواجبات والإختبارات الإلكترونية":"Assignments & e‑Tests","إنشاء واجب أو اختبار":"Create Assignment/Test","إضافة بنك الأسئلة":"Add Question Bank","استيراد بنك الأسئلة":"Import Question Bank","الواجبات اليومية":"Daily Assignments","إضافة الواجبات اليومية":"Add Daily Assignment","عرض/تعديل الواجبات اليومية":"View/Edit Daily Assignments","المكتبة الرقمية":"Digital Library","إضافة / تعديل المكتبة":"Add/Edit Library","مجموعات التواصل":"Communication Groups","مجموعات التواصل للمعلم":"Teacher Communication Groups","المساءلات":"Inquiries","مساءلات المعلم":"Teacher Inquiries","تقييم الأداء":"Performance Evaluation","نماذج تقييم الأداء":"Evaluation Forms","الدورات التدريبية":"Training Courses","قوائم الدورات":"Course Lists","إدارة الدورات المباشرة":"Live Course Management","المقرأة الإلكترونية":"e‑Reading Room","عرض وإدارة الجلسات":"View & Manage Sessions","رصد درجات الاختبار":"Track Test Scores","الاستبيانات":"Surveys","الخدمات الإدارية":"Administrative Services","خدمات الإفادة":"Information Services","التعاميم والقرارات":"Circulars & Decisions","اجتماعات الطاقم المدرسي":"Staff Meetings","اجتماعات المجموعات المهنية":"Professional Group Meetings","استمارات تحويل الطلاب":"Student Transfer Forms","تذكرة دعم فني":"Tech Support Ticket","الخطة التشغيلية":"Operational Plan","✳️ شاشة الخطة الأسبوعية داخل الموقع":"✳️ Weekly Plan Screen","عرض البرامج التابعة":"View Sub‑Programs","الخطة العامة":"Master Plan","الخطة الأسبوعية":"Weekly Plan","اختبر نفسك":"Self‑Test","تقرير الاختبارات الذاتية":"Self‑Test Report","ملف الإنجاز":"Achievement File","ملف الانجاز":"Achievement File","حسابك في Teams":"Your Teams Account","حساب بنان (للتنفيذ بعد موافقتك)":"Banan Account (execute after approval)","متصل: s***@gamil.com — الباسورد مشفّر على السيرفر ومش بيظهر في أي شاشة.":"Connected: s***@gamil.com – password encrypted on server, not displayed.","التنفيذ على بنان بيحصل بس لما تدوس «اعتماد وتنفيذ» على عملية واحدة. مفيش كتابة تلقائية.":"Execution on Banan occurs only after you click “Approve & Execute” for a single action – no auto‑write.","صف ما تريد — يملأ المساعد الحقول كمسودة تراجعها أنت ولا تُرسل لأحد":"Describe what you want — the assistant fills fields as a draft for you to review, not sent","فهد عبدالله صالح ال الشيخ — 1/4ت":"Fahad Abdullah Saleh Al Sheikh — 1/4t","عبدالملك محمد عبدالعزيز الدهمش — 2/4ت":"Abdulmalik Mohammed Abdulaziz Al-Dahmesh — 2/4t","علي عبدالله علي الدوسري — 2/4ت":"Ali Abdullah Ali Al-Dosari — 2/4t","فيصل سلطان علي العمري — 2/4ت":"Faisal Sultan Ali Al-Omari — 2/4t","محمد عبدالعزيز مطلق الحنتوش — 2/4ت":"Mohammed Abdulaziz Mutlaq Al-Hantoush — 2/4t","محمد وائل محمد الزامل — 2/4ت":"Mohammed Wael Mohammed Al-Zamil — 2/4t","يوسف محمد حسن الشطرات — 2/4ت":"Yusuf Mohammed Hassan Al-Shatrat — 2/4t","ثامر أحمد صالح ال عبد السلام — 2/4ت":"Thamer Ahmed Saleh Al-Abdul Salam — 2/4t","سلمان ماجد عبدالله الحرقان — 2/4ت":"Salman Majid Abdullah Al-Harqan — 2/4t","خالد وليت عبدالله العقيلي — 2/4ت":"Khalid Waleed Abdullah Al-Aqili — 2/4t","ابراهيم بن عمر إبراهم الخميس — 2/4ت":"Ibrahim bin Omar Ibrahim Al-Khamis — 2/4t","سعد معاذ رشيد الحربي — 2/4ت":"Saad Muadh Rashid Al-Harbi — 2/4t","أحمد محمد أحمد العبدالجبار — 2/4ت":"Ahmed Mohammed Ahmed Al-Abduljabbar — 2/4t","عبدالرحمن إسماعيل إبراهيم الجريوي — 2/4ت":"Abdulrahman Ismail Ibrahim Al-Jariwi — 2/4t","محمد أحمد علي الصبيح — 2/4ت":"Mohammed Ahmed Ali Al-Subaih — 2/4t","عبدالكريم يوسف سليمان العباد — 2/4ت":"Abdulkarim Yusuf Suleiman Al-Abad — 2/4t","بسام فارس عبد الله البسام — 2/4ت":"Bassem Faris Abdullah Al-Bassam — 2/4t","🟢 جلسات الدخول":"🟢 Login Sessions"};
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function run() {
    if (!en()) return;
    if (window.TRN) { for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k]; }
    if (typeof window.applyLang === 'function') { try { window.applyLang(); } catch (e) {} }
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        if (D[k] !== undefined) { n.nodeValue = raw.replace(k, D[k]); }
      }
      root.querySelectorAll('[placeholder]').forEach(function (el) {
        var v = D[(el.getAttribute('placeholder') || '').trim()];
        if (v) el.setAttribute('placeholder', v);
      });
      root.querySelectorAll('[title]').forEach(function (el) {
        var v = D[(el.getAttribute('title') || '').trim()];
        if (v) el.setAttribute('title', v);
      });
    } catch (e) {}
  }
  window.xrEnRun5 = run;
  run();
  [60, 400, 1200, 2600].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 350); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-06i: English dictionary batch 4 (finance, certificates, referrals, lab, doctor) ---- */
(function () {
  var D = {"خالد وليد عبدالله العقيلي — 2/4ت":"Khalid Walid Abdullah Al-Aqili — 2/4t","أدوات ذكية للساينس والكيمياء — مسودات تراجعها قبل أي استخدام":"Smart tools for Science & Chemistry – drafts to review before use","الموضوع":"Topic","اكتب الدرس أو المفهوم أو السؤال، ثم اختر الأداة":"Enter lesson, concept or question, then choose tool","شرح مفهوم كيميائي":"Explain chemical concept","محتوى علمي للدرس":"Scientific content for lesson","تعريفات علمية":"Scientific definitions","مصطلحات عربي-إنجليزي":"Arabic‑English terms","المفردات العلمية":"Scientific vocabulary","مخطط تجربة":"Experiment diagram","إرشادات سلامة المختبر":"Lab safety guidelines","اختبار ساينس":"Science quiz","اختبار كيمياء":"Chemistry quiz","بطاقات مراجعة":"Review cards","أنشطة تفاعلية":"Interactive activities","شرح إجابة سؤال":"Explain answer","يكتب المساعد المسودة فقط — لا يُرسل ولا يُحفظ أي شيء تلقائياً.":"Assistant only drafts – no auto‑send or save","محوّل الوحدات":"Unit converter","تحويل فوري داخل المتصفح — طول وكتلة وحجم ودرجة حرارة":"Instant in‑browser conversion – length, mass, volume, temperature","الطول":"Length","الكتلة":"Mass","الحجم":"Volume","الحرارة":"Temperature","القيمة":"Value","ملم":"mm","سم":"cm","متر":"m","كم":"km","إنش (inch)":"inch","إلى":"to","حوّل":"Convert","موازنة المعادلات الكيميائية":"Balance chemical equations","اكتب المعادلة غير الموزونة — مثال: H2 + O2 = H2O أو CH4 + O2 = CO2 + H2O":"Enter unbalanced equation – e.g., H2 + O2 = H2O","وازن":"Balance","حاسبة الكتلة المولية":"Molar mass calculator","اكتب الصيغة الكيميائية — مثل H2O أو Ca(OH)2 أو Fe2(SO4)3 أو CuSO4.5H2O — والكتلة تُحسب من بيانات الجدول الدوري أعلاه":"Enter chemical formula – e.g., H2O, Ca(OH)2, Fe2(SO4)3, CuSO4·5H2O","احسب":"Calculate","الجدول الدوري التفاعلي":"Interactive periodic table","118 عنصراً — اضغط أي عنصر لعرض بطاقته":"118 elements – click for element card","قلوية":"Alkali","قلوية ترابية":"Alkaline earth","انتقالية":"Transition","فلزات بعد انتقالية":"Post‑transition","أشباه فلزات":"Metalloids","لافلزات":"Non‑metals","هالوجينات":"Halogens","غازات نبيلة":"Noble gases","لانثانيدات":"Lanthanides","أكتينيدات":"Actinides","خصائص غير مؤكدة":"Uncertain properties","الرسوم العلمية التوضيحية":"Scientific illustration assets","رسوم جاهزة للشرح داخل الفصل — اختر الرسم، واضغط «إخفاء التسميات» لتحويله إلى ورقة عمل مرقّمة":"Ready‑to‑use classroom illustrations – hide labels for worksheets","الخلية الحيوانية":"Animal cell","الخلية النباتية":"Plant cell","نموذج الذرة":"Atomic model","الدائرة الكهربائية":"Electric circuit","دورة الماء في الطبيعة":"Water cycle","الموجة":"Wave","المجموعة الشمسية":"Solar system","أجزاء الزهرة":"Venus parts","إخفاء التسميات (وضع ورقة العمل)":"Hide labels (worksheet mode)","الغشاء الخلوي (Cell Membrane)":"Cell Membrane","النواة (Nucleus)":"Nucleus","السيتوبلازم (Cytoplasm)":"Cytoplasm","الميتوكوندريا (Mitochondria)":"Mitochondria"};
  function en() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function run() {
    if (!en()) return;
    if (window.TRN) { for (var k in D) if (TRN[k] === undefined) TRN[k] = D[k]; }
    if (typeof window.applyLang === 'function') { try { window.applyLang(); } catch (e) {} }
    var root = document.getElementById('root');
    if (!root) return;
    try {
      var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while (n = tw.nextNode()) {
        var raw = n.nodeValue; if (!raw) continue;
        var k = raw.trim(); if (!k) continue;
        if (D[k] !== undefined) { n.nodeValue = raw.replace(k, D[k]); }
      }
      root.querySelectorAll('[placeholder]').forEach(function (el) {
        var v = D[(el.getAttribute('placeholder') || '').trim()];
        if (v) el.setAttribute('placeholder', v);
      });
    } catch (e) {}
  }
  window.xrEnRun6 = run;
  run();
  [60, 400, 1200, 2600].forEach(function (ms) { setTimeout(run, ms); });
  var t = null;
  try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 350); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(run, 6000);
})();

/* ---- XR-10: role route guard + demo exit before switching roles ---- */
(function () {
  function isEn() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function roleNow() { try { return (S.demo && S.demo.role) || null; } catch (e) { return null; } }
  function isOwner() { try { return !!S.auth; } catch (e) { return false; } }
  function allowed(route, role) {
    var k = (window.__ROLE_KEYS || {})[role];
    if (!k) return true;
    if (route === 'login' || route === 'notfound' || route === '') return true;
    return k.indexOf(route) >= 0;
  }
  function homeFor(role) { return role === 'student' ? 'shome' : role === 'parent' ? 'phome' : role === 'admin' ? 'admin' : 'today'; }
  function blockScreen(role) {
    var en = isEn();
    var who = ((window.__ROLE_AR || {})[role] || role);
    var msg = en ? 'This screen is not available for the ' + role + ' demo account.' : 'الشاشة دي مش متاحة لحساب ' + who;
    var sub = en ? 'Sign out of the demo account, then sign in with the right account.' : 'اخرج من الحساب التجريبي، وبعدين ادخل بالحساب المناسب.';
    var b1 = en ? 'Back to login' : 'رجوع للدخول';
    var b2 = en ? 'Home' : 'الرئيسية';
    return '<div class="app"><main><div class="card" style="max-width:560px;margin:60px auto;text-align:center">'
      + '<h2>' + msg + '</h2>'
      + '<div class="sub" style="margin:8px 0 18px">' + sub + '</div>'
      + '<a class="btn" href="#/login">' + b1 + '</a>'
      + '<a class="btn sm ghost" href="#/' + homeFor(role) + '" style="margin-inline-start:8px">' + b2 + '</a>'
      + '</div></main></div>';
  }
  function install() {
    try {
      if (typeof window.go !== 'function' || window.__xrGuard) return;
      var base = window.go;
      window.__xrGuard = true;
      window.go = function () {
        try {
          var role = roleNow();
          if (role && !isOwner()) {
            var route = ((location.hash || '').slice(2) || 'login').split('?')[0].split('&')[0];
            if (!allowed(route, role)) {
              document.getElementById('root').innerHTML = blockScreen(role);
              if (typeof applyLang === 'function') applyLang();
              return;
            }
          }
        } catch (e) {}
        return base.apply(null, arguments);
      };
    } catch (e) {}
    try {
      if (typeof window.realLogin === 'function' && !window.__xrDemoGate) {
        var rl = window.realLogin;
        window.__xrDemoGate = true;
        window.realLogin = function () {
          if (roleNow()) {
            var en = isEn();
            try { toast(en ? 'Exit the demo account first' : 'اخرج من الوضع التجريبي الأول'); } catch (e) {}
            try { if (typeof __loginErr === 'function') __loginErr(en ? 'Exit the demo account first, then sign in.' : 'اخرج من الوضع التجريبي الأول، وبعدين ادخل بالحساب الجديد.'); } catch (e) {}
            return;
          }
          return rl.apply(null, arguments);
        };
      }
    } catch (e) {}
    try {
      window.exitDemo = function () {
        try { S.demo = null; S.auth = null; } catch (e) {}
        try { location.hash = '#/login'; } catch (e) {}
        try { location.reload(); } catch (e) {}
      };
      if (S.demo && !document.getElementById('xrExitDemo')) {
        var bar = document.createElement('div');
        bar.id = 'xrExitDemo';
        bar.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9000';
        bar.innerHTML = '<button class="btn sm" onclick="exitDemo()">' + (isEn() ? 'Exit demo mode' : 'خروج من الوضع التجريبي') + '</button>';
        document.body.appendChild(bar);
      }
    } catch (e) {}
  }
  setTimeout(install, 0);
  setTimeout(install, 400);
  setTimeout(install, 1500);
})();

/* ---- XR-11: ensure the demo admin sidebar always carries the admin screens ---- */
(function () {
  var ADMIN_NAV = [
    ['students', 'الطلاب والفصول', 'users'],
    ['finance', 'المالية', 'chk'],
    ['security', 'الأمان', 'info'],
    ['perms', 'الصلاحيات', 'adm'],
    ['academy', 'بيانات الأكاديمية', 'set'],
    ['remind', 'تذكير بالدفع', 'clock']
  ];
  function ensure() {
    try {
      if (!(S.demo && S.demo.role === 'admin')) return false;
      if (typeof nav === 'undefined' || !nav) return false;
      var changed = false;
      ADMIN_NAV.forEach(function (row) {
        if (!nav.some(function (n) { return n[0] === row[0]; })) { nav.push(row); changed = true; }
      });
      return changed;
    } catch (e) { return false; }
  }
  window.__xrEnsureAdminNav = ensure;
  function tick() {
    if (ensure() && typeof window.go === 'function') { try { window.go(); } catch (e) {} }
  }
  [0, 300, 900, 2000, 4000].forEach(function (ms) { setTimeout(tick, ms); });
  setInterval(tick, 8000);
})();

/* ---- XR-11b: make sure the demo admin sidebar really shows the admin screens (DOM level) ---- */
(function () {
  var WANT = [
    ['students', 'الطلاب والفصول'],
    ['security', 'الأمان']
  ];
  function isAdminDemo() { try { return !!(S.demo && S.demo.role === 'admin'); } catch (e) { return false; } }
  function inject() {
    if (!isAdminDemo()) return;
    var navEl = document.querySelector('aside .nav');
    if (!navEl) return;
    WANT.forEach(function (row) {
      if (navEl.querySelector('a[href="#/' + row[0] + '"]')) return;
      var a = document.createElement('a');
      a.setAttribute('href', '#/' + row[0]);
      a.setAttribute('data-xr-injected', '1');
      a.textContent = row[1];
      navEl.appendChild(a);
    });
  }
  window.__xrInjectAdminNav = inject;
  try {
    new MutationObserver(function () { setTimeout(inject, 60); }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  [0, 200, 600, 1500, 3000].forEach(function (ms) { setTimeout(inject, ms); });
  setInterval(inject, 3000);
})();

/* ---- P0-1a: public pages render without the app shell ---- */
(function () {
  function strip(html) {
    var s = String(html || '');
    s = s.replace(/<aside[\s\S]*?<\/aside>/, '');
    s = s.replace(/<div[^>]*class="[^"]*\bfab\b[^"]*"[\s\S]*?<\/div>/g, '');
    s = s.replace(/<button[^>]*id="xrBotFab"[\s\S]*?<\/button>/g, '');
    s = s.replace(/<div[^>]*id="xrBotFab"[\s\S]*?<\/div>/g, '');
    return s;
  }
  function wrap() {
    try {
      if (typeof V === 'undefined' || !V) return false;
      ['login', 'recover'].forEach(function (k) {
        var f = V[k];
        if (typeof f !== 'function' || f.__xrPublic) return;
        var g = function () {
          var h = f.apply(null, arguments);
          try { h = strip(h); } catch (e) {}
          return h;
        };
        g.__xrPublic = true;
        V[k] = g;
      });
      return true;
    } catch (e) { return false; }
  }
  [0, 200, 600, 1500, 3000].forEach(function (ms) { setTimeout(wrap, ms); });
})();

/* ---- P0-1c: hide the assistant for visitors who are not signed in ---- */
(function () {
  function signedIn() { try { return !!(S.auth || S.demo); } catch (e) { return false; } }
  function apply() {
    try {
      var el = document.getElementById('xrBotFab');
      if (!el) return;
      el.style.display = signedIn() ? '' : 'none';
    } catch (e) {}
  }
  [0, 300, 900, 2000, 4000].forEach(function (ms) { setTimeout(apply, ms); });
  setInterval(apply, 2500);
  try { window.addEventListener('hashchange', function () { setTimeout(apply, 150); }); } catch (e) {}
})();

/* ---- P0-3: per-user storage namespacing + clean store on logout/switch ---- */
(function () {
  var KEEP = ['xr_lang'];
  function uid() {
    try {
      if (S.auth) return 'owner';
      if (S.demo && S.demo.role) return 'demo_' + String(S.demo.role);
    } catch (e) {}
    return 'anon';
  }
  function checkSwitch() {
    try {
      var cur = uid();
      if (window.__xrLastUid && window.__xrLastUid !== cur) { window.xrResetStore(); }
      window.__xrLastUid = cur;
    } catch (e) {}
  }
  setTimeout(checkSwitch, 1200);
  setTimeout(checkSwitch, 3500);
  function pref(k) {
    k = String(k);
    if (KEEP.indexOf(k) >= 0) return k;
    if (k.indexOf('xr:') === 0) return k;
    return 'xr:' + uid() + ':' + k;
  }
  try {
    var g = Storage.prototype.getItem, s = Storage.prototype.setItem, r = Storage.prototype.removeItem;
    Storage.prototype.getItem = function (k) { try { return g.call(this, pref(k)); } catch (e) { return null; } };
    Storage.prototype.setItem = function (k, v) { try { return s.call(this, pref(k), v); } catch (e) {} };
    Storage.prototype.removeItem = function (k) { try { return r.call(this, pref(k)); } catch (e) {} };
    window.__xrStoreKey = pref;
  } catch (e) {}
  window.xrResetStore = function () {
    try { window.localStorage.clear(); } catch (e) {}
    try { window.sessionStorage.clear(); } catch (e) {}
    try { localStorage.setItem('xr_lang', 'ar'); } catch (e) {}
  };
  function wrapLogout() {
    try {
      if (typeof window.realLogout === 'function' && !window.realLogout.__xrWrapped) {
        var f = window.realLogout;
        window.realLogout = function () {
          try { window.xrResetStore(); } catch (e) {}
          return f.apply(null, arguments);
        };
        window.realLogout.__xrWrapped = true;
      }
      if (typeof window.exitDemo === 'function' && !window.exitDemo.__xrWrapped) {
        var d = window.exitDemo;
        window.exitDemo = function () {
          try { window.xrResetStore(); } catch (e) {}
          return d.apply(null, arguments);
        };
        window.exitDemo.__xrWrapped = true;
      }
    } catch (e) {}
  }
  [0, 300, 900, 2000, 4000].forEach(function (ms) { setTimeout(wrapLogout, ms); });
  setInterval(wrapLogout, 4000);
})();

/* ---- P0-2: one route check for every screen, applied at render time ---- */
(function () {
  function isEn() { try { return (localStorage.getItem('xr_lang') || '') === 'en'; } catch (e) { return false; } }
  function roleNow() { try { return (S.demo && S.demo.role) || null; } catch (e) { return null; } }
  function isOwner() { try { return !!S.auth; } catch (e) { return false; } }
  function allowed(route, role) {
    var k = (window.__ROLE_KEYS || {})[role];
    if (!k) return true;
    return k.indexOf(route) >= 0;
  }
  function homeFor(role) { return role === 'student' ? 'shome' : role === 'parent' ? 'phome' : role === 'admin' ? 'admin' : 'today'; }
  function card(role) {
    var en = isEn();
    var who = ((window.__ROLE_AR || {})[role] || role);
    return '<div class="app"><main><div class="card" style="max-width:560px;margin:60px auto;text-align:center">'
      + '<h2>' + (en ? 'This screen is not available for the ' + role + ' demo account.' : 'الشاشة دي مش متاحة لحساب ' + who) + '</h2>'
      + '<div class="sub" style="margin:8px 0 18px">' + (en ? 'Exit the demo account, then sign in with the right account.' : 'اخرج من الحساب التجريبي، وبعدين ادخل بالحساب المناسب.') + '</div>'
      + '<a class="btn" href="#/login">' + (en ? 'Back to login' : 'رجوع للدخول') + '</a>'
      + '<a class="btn sm ghost" href="#/' + homeFor(role) + '" style="margin-inline-start:8px">' + (en ? 'Home' : 'الرئيسية') + '</a>'
      + '</div></main></div>';
  }
  function wrap() {
    try {
      if (typeof V === 'undefined' || !V) return false;
      Object.keys(V).forEach(function (k) {
        var f = V[k];
        if (typeof f !== 'function' || f.__xrGuarded) return;
        var g = function () {
          var role = roleNow();
          if (role && !isOwner() && !allowed(k, role)) return card(role);
          return f.apply(null, arguments);
        };
        g.__xrGuarded = true;
        V[k] = g;
      });
      return true;
    } catch (e) { return false; }
  }
  [0, 300, 900, 2000, 4000].forEach(function (ms) { setTimeout(wrap, ms); });
  setInterval(wrap, 5000);
})();

/* ---- P1: signature line that follows the signed-in user ---- */
window.signLine = function () {
  try {
    var n = (typeof whoName === 'function') ? whoName() : 'أ / سيد جعفر';
    var r = (typeof whoRole === 'function') ? whoRole() : 'معلم الساينس';
    return 'مع تحياتي، ' + n + '، ' + r;
  } catch (e) { return 'مع تحياتي، أ / سيد جعفر، معلم الساينس'; }
};

/* ---- P1: bilingual signature block that follows the signed-in user ---- */
window.signBlock = function () {
  try {
    var n = (typeof whoName === 'function') ? whoName() : 'أ / سيد جعفر';
    var r = (typeof whoRole === 'function') ? whoRole() : 'معلم الساينس';
    return '\nBest regards,\n' + n + ', ' + r + '\nمع تحياتي\n' + n + '\n' + r;
  } catch (e) {
    return '\nBest regards,\nMr. Sayed Jafary, Science Teacher\nمع تحياتي\nأ / سيد جعفر\nمعلم الساينس';
  }
};

/* ---- P1: mobile drawer so every screen is reachable at 375px ---- */
(function () {
  function navItems() {
    try { return (typeof nav !== 'undefined' && nav) ? nav.slice() : []; } catch (e) { return []; }
  }
  function ensure() {
    try {
      var tb = document.querySelector('nav.tb');
      if (!tb) return;
      if (document.getElementById('xrMore')) return;
      var btn = document.createElement('button');
      btn.id = 'xrMore';
      btn.type = 'button';
      btn.className = 'xr-more';
      btn.textContent = 'المزيد';
      btn.onclick = openDrawer;
      tb.appendChild(btn);
    } catch (e) {}
  }
  function openDrawer() {
    try {
      if (document.getElementById('xrDrawer')) return;
      var d = document.createElement('div');
      d.id = 'xrDrawer';
      d.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(8,12,24,.72);display:flex;flex-direction:column;justify-content:flex-end';
      var panel = document.createElement('div');
      panel.style.cssText = 'background:#111a30;border-radius:18px 18px 0 0;padding:16px 16px 26px;max-height:78vh;overflow:auto';
      var head = document.createElement('div');
      head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px';
      head.innerHTML = '<b style="color:#fff">كل الشاشات</b>';
      var close = document.createElement('button');
      close.textContent = 'إغلاق';
      close.className = 'btn sm ghost';
      close.onclick = function () { d.remove(); };
      head.appendChild(close);
      panel.appendChild(head);
      var grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
      navItems().forEach(function (n) {
        var a = document.createElement('a');
        a.href = '#/' + n[0];
        a.textContent = n[1];
        a.style.cssText = 'display:block;padding:12px 10px;border-radius:12px;background:#18223c;color:#e8eaf2;text-decoration:none;font-size:14px';
        a.onclick = function () { setTimeout(function () { d.remove(); }, 60); };
        grid.appendChild(a);
      });
      panel.appendChild(grid);
      d.appendChild(panel);
      d.onclick = function (ev) { if (ev.target === d) d.remove(); };
      document.body.appendChild(d);
    } catch (e) {}
  }
  try {
    var st = document.createElement('style');
    st.textContent = '.xr-more{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:none;border:0;color:inherit;font:inherit;font-size:11px;padding:6px 2px;cursor:pointer}.xr-more:before{content:"⋯";font-size:18px;line-height:1}';
    document.head.appendChild(st);
  } catch (e) {}
  [0, 400, 1200, 2500].forEach(function (ms) { setTimeout(ensure, ms); });
  setInterval(ensure, 3000);
})();

/* ---- P1: hide teacher-only controls from parent and student roles ---- */
(function () {
  function role() { try { return (S.demo && S.demo.role) || null; } catch (e) { return null; } }
  function route() { return (location.hash || '').slice(2).split('?')[0] || 'today'; }
  var HIDE_PARENT = ['تقرير المعلم', 'تقرير الوكيل', 'تقرير الموجه', 'معاينة وإرسال', 'موافقة وإرسال', 'إرسال للأولياء'];
  function clean() {
    var r = role();
    if (!r || r === 'admin') return;
    var main = document.querySelector('main');
    if (!main) return;
    if (r === 'parent') {
      main.querySelectorAll('button, a.btn').forEach(function (el) {
        var t = (el.innerText || '').trim();
        if (HIDE_PARENT.some(function (h) { return t.indexOf(h) >= 0; })) el.style.display = 'none';
      });
      if (route() === 'certs') {
        main.querySelectorAll('.card').forEach(function (c) { if (c.id !== 'xrParentCerts') c.style.display = 'none'; });
        if (!document.getElementById('xrParentCerts')) {
          var nc = document.createElement('div');
          nc.id = 'xrParentCerts';
          nc.className = 'card';
          nc.innerHTML = '<h2>شهادات ابنك</h2><div class="sub">شهادات ابنك بتظهر في «تقرير ولي الأمر». أدوات إنشاء الشهادات للمعلم فقط.</div>';
          main.insertBefore(nc, main.firstChild);
        }
      }
    }
    if (r === 'student') {
      var teacherTools = ['إضافة سؤال', 'أنشئ اختباراً', 'ولّد أسئلة', 'إحصاءات البنك', 'تحضير الحصة', 'ورقة تحضير', 'الرسوم العلمية'];
      if (route() === 'lab') teacherTools = teacherTools.concat(['الموضوع']);
      main.querySelectorAll('.card').forEach(function (el) {
        var t = (el.innerText || '').replace(/\s+/g, ' ');
        if (teacherTools.some(function (h) { return t.indexOf(h) >= 0; })) el.style.display = 'none';
      });
    }
  }
  [0, 400, 1000, 2200].forEach(function (ms) { setTimeout(clean, ms); });
  try { window.addEventListener('hashchange', function () { setTimeout(clean, 250); }); } catch (e) {}
  setInterval(clean, 2500);
})();

/* ---- Fix: an owner session must not keep a stale demo state ---- */
(function () {
  function tick() {
    try {
      if (S.auth && S.demo) { S.demo = null; if (typeof go === 'function') go(); }
    } catch (e) {}
  }
  [0, 300, 900, 2000, 4000].forEach(function (ms) { setTimeout(tick, ms); });
  setInterval(tick, 5000);
})();

/* ---- P1: bank filters sit in a row instead of stacking ---- */
(function () {
  try {
    var st = document.createElement('style');
    st.id = 'xrFilterRow';
    st.textContent = 'main div[style*="flex-wrap:wrap"] select{width:auto !important;max-width:240px;flex:1 1 170px}main div[style*="flex-wrap:wrap"] input{width:auto;flex:1 1 170px;max-width:260px}';
    document.head.appendChild(st);
  } catch (e) {}
})();
