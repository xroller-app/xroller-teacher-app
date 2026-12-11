/* ================= كشف الطلاب والفصول (خاص بالمالك فقط) =================
   الواجهة هنا لا تحتوي أي بيانات. كل صف يُطلب من /api/roster بعد تسجيل الدخول،
   والخادم يرفض أي طلب من غير جلسة المالك (401). لا يوجد كشف ولا فهرسة. */
(function () {
  var L = {
    'كشف الطلاب': 'Students roster',
    'الطلاب والفصول': 'Students & classes',
    'كشف طلاب المدرسة — يظهر لك وحدك': 'School roster — visible to you only',
    'كل الصفوف': 'All grades',
    'كل الفصول': 'All classes',
    'ابحث بالاسم أو الهوية أو الجوال': 'Search by name, ID or phone',
    'بحث': 'Search',
    'الطالب': 'Student',
    'الفصل': 'Class',
    'الحالة': 'Status',
    'الجوالات': 'Phones',
    'هوية الطالب': 'Student ID',
    'هوية الأب': 'Father ID',
    'نسخ': 'Copy',
    'تم النسخ': 'Copied',
    'السابق': 'Previous',
    'التالي': 'Next',
    'صفحة': 'Page',
    'من': 'of',
    'لا توجد نتائج': 'No results',
    'استيراد الكشف': 'Import roster',
    'استيراد ملف JSON': 'Import JSON file',
    'تأكيد الاستيراد': 'Confirm import',
    'إلغاء': 'Cancel',
    'حذف الكشف': 'Delete roster',
    'ملاحظات تحتاج مراجعة': 'Rows flagged for review',
    'فقط': 'only',
    'بيانات محمية: هذا الكشف يحتوي هويات الطلاب وجوالات أولياء الأمور، ولا يظهر لأي حساب آخر ولا في أي صفحة عامة.':
      'Protected data: this roster holds student IDs and parents phone numbers. No other account and no public page can reach it.',
    'جارٍ التحميل...': 'Loading...',
    'أظهر المراجعة فقط': 'Show flagged only',
    'الكل': 'All',
    'صفوف': 'rows'
  };
  for (var k in L) TRN[k] = L[k];

  var rs = function () { S.rs = S.rs || { st: null, rows: null, total: 0, page: 1, pages: 1, q: '', grade: '', cls: '', flag: '', busy: false }; return S.rs; };

  function fmtPh(p) {
    if (!p) return '';
    if (p.length === 12 && p.indexOf('966') === 0) { var r = p.slice(3); return '0' + r.slice(0, 2) + ' ' + r.slice(2, 5) + ' ' + r.slice(5); }
    return p;
  }
  function phLink(p) { if (!p) return ''; return '<a dir="ltr" href="tel:+' + esc(p) + '" style="text-decoration:none;color:inherit">' + esc(fmtPh(p)) + '</a>'; }

  function rowsHtml() {
    var r = rs();
    if (r.rows === null) return '<div class="card"><div class="sub">' + 'جارٍ التحميل...' + '</div></div>';
    if (!r.rows.length) return '<div class="card"><div class="sub">' + 'لا توجد نتائج' + '</div></div>';
    var h = '<div class="card"><h2>' + r.total + ' ' + 'صفوف' + '</h2>';
    for (var i = 0; i < r.rows.length; i++) {
      var s = r.rows[i];
      var fl = (s.flags && s.flags.length) ? ' <span class="chip" style="background:#fff4e5">⚠ ' + esc(s.flags.join(', ')) + '</span>' : '';
      h += '<div class="row"><div class="grow">'
        + '<b>' + esc(s.name) + '</b> <span class="chip"><bdi>' + esc(s.cls) + '</bdi></span>' + fl
        + '<div class="sub">' + esc(s.status) + (s.nat ? ' · ' + esc(s.nat) : '') + (s.notes ? ' · ' + esc(s.notes) : '') + '</div>'
        + '<div class="sub" dir="ltr">' + 'هوية الطالب' + ': ' + esc(s.sid || '—') + ' · ' + 'هوية الأب' + ': ' + esc(s.fid || '—') + '</div>'
        + '<div class="sub" dir="ltr">' + phLink(s.p1) + (s.p2 ? ' · ' + phLink(s.p2) : '') + (s.pm ? ' · ' + phLink(s.pm) : '') + '</div>'
        + '</div><button class="btn sm ghost" data-st="' + esc(s.id) + '" onclick="rsCopy(this)">' + 'نسخ' + '</button></div>';
    }
    h += '<div style="display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap">'
      + '<button class="btn sm ghost" ' + (r.page <= 1 ? 'disabled' : '') + ' onclick="rsPage(-1)">' + 'السابق' + '</button>'
      + '<span class="sub">' + 'صفحة' + ' ' + r.page + ' ' + 'من' + ' ' + r.pages + '</span>'
      + '<button class="btn sm ghost" ' + (r.page >= r.pages ? 'disabled' : '') + ' onclick="rsPage(1)">' + 'التالي' + '</button>'
      + '</div></div>';
    return h;
  }

  function paint() {
    var box = document.getElementById('rsList'); if (!box) return;
    box.innerHTML = rowsHtml(); applyLang();
  }

  function qs() {
    var r = rs(), p = [];
    if (r.q) p.push('q=' + encodeURIComponent(r.q));
    if (r.grade) p.push('grade=' + encodeURIComponent(r.grade));
    if (r.cls) p.push('cls=' + encodeURIComponent(r.cls));
    if (r.flag) p.push('flag=' + encodeURIComponent(r.flag));
    p.push('page=' + r.page); p.push('size=25');
    return p.join('&');
  }

  window.loadRoster = function () {
    var r = rs(); if (r.busy) return; r.busy = true;
    fetch('/api/roster?' + qs()).then(function (x) { return x.json(); }).then(function (j) {
      r.busy = false;
      if (!j || j.error) { r.rows = []; r.total = 0; r.pages = 1; paint(); return; }
      r.rows = j.rows || []; r.total = j.total || 0; r.page = j.page || 1; r.pages = j.pages || 1;
      paint();
    }).catch(function () { r.busy = false; r.rows = []; paint(); });
  };
  window.loadRosterStats = function () {
    fetch('/api/roster/stats').then(function (x) { return x.json(); }).then(function (j) {
      rs().st = (j && !j.error) ? j : { imported: false, count: 0, grades: [], classes: [], flagged: 0 };
      if (location.hash === '#/students') go();
    }).catch(function () { rs().st = { imported: false, count: 0, grades: [], classes: [], flagged: 0 }; });
  };
  window.rsQ = function (v) {
    var r = rs(); r.q = v; r.page = 1;
    clearTimeout(window.__rsT); window.__rsT = setTimeout(function () { loadRoster(); }, 400);
  };
  window.rsGrade = function (g) { var r = rs(); r.grade = g; r.cls = ''; r.page = 1; r.rows = null; go(); loadRoster(); };
  window.rsClass = function (c) { var r = rs(); r.cls = c; r.page = 1; r.rows = null; go(); loadRoster(); };
  window.rsFlag = function (f) { var r = rs(); r.flag = f; r.page = 1; r.rows = null; go(); loadRoster(); };
  window.rsPage = function (d) { var r = rs(); var n = r.page + d; if (n < 1 || n > r.pages) return; r.page = n; r.rows = null; paint(); loadRoster(); };
  window.rsCopy = function (b) {
    var r = rs(), s = null;
    for (var i = 0; i < (r.rows || []).length; i++) if (r.rows[i].id === b.getAttribute('data-st')) s = r.rows[i];
    if (!s) return;
    var t = s.name + ' — ' + s.cls + '\n' + 'هوية الطالب' + ': ' + (s.sid || '') + '\n' + 'هوية الأب' + ': ' + (s.fid || '')
      + '\n' + 'الجوالات' + ': ' + [s.p1, s.p2, s.pm].filter(Boolean).map(fmtPh).join(' / ');
    try { navigator.clipboard.writeText(t); toast('تم النسخ'); } catch (e) { toast(t); }
  };
  window.rsPick = function (el) {
    var f = el.files && el.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var data = null;
      try { data = JSON.parse(rd.result); } catch (e) { toast('ملف غير صالح'); return; }
      var arr = Array.isArray(data) ? data : (data && data.students);
      if (!Array.isArray(arr) || !arr.length) { toast('لا يوجد طلاب في الملف'); return; }
      window.__rsPending = { arr: arr, name: f.name };
      rs().pend = arr.length + ' — ' + f.name;
      go();
    };
    rd.readAsText(f);
  };
  window.rsConfirm = function () {
    var p = window.__rsPending; if (!p) return;
    rs().busy2 = true; go();
    fetch('/api/roster/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ students: p.arr, mode: 'replace', source: p.name }) })
      .then(function (x) { return x.json(); }).then(function (j) {
        rs().busy2 = false;
        if (j && j.ok) { toast('تم الاستيراد: ' + j.count); window.__rsPending = null; rs().pend = ''; rs().rows = null; rs().st = null; go(); loadRosterStats(); loadRoster(); }
        else { toast('تعذّر الاستيراد'); go(); }
      }).catch(function () { rs().busy2 = false; toast('تعذّر الاستيراد'); go(); });
  };
  window.rsCancel = function () { window.__rsPending = null; rs().pend = ''; go(); };
  window.rsClear = function () {
    if (!confirm('حذف كشف الطلاب بالكامل من الموقع؟')) return;
    fetch('/api/roster/clear', { method: 'POST' }).then(function () { toast('تم الحذف'); rs().rows = null; rs().st = null; go(); loadRosterStats(); });
  };

  function stuWord(n) { var m = n % 100; return (m >= 3 && m <= 10) ? 'طلاب' : 'طالب'; }
  function clsWord(n) { var m = n % 100; return (m >= 3 && m <= 10) ? 'فصول' : 'فصل'; }

  V.students = function () {
    if (!S.auth) return shell(head('كشف الطلاب', '') + '<div class="card"><div class="sub">' + 'هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك' + '</div></div>');
    var r = rs(), st = r.st;
    if (r.rows === null) loadRoster();
    if (st === null) loadRosterStats();
    var note = '<div class="note">' + 'بيانات محمية: هذا الكشف يحتوي هويات الطلاب وجوالات أولياء الأمور، ولا يظهر لأي حساب آخر ولا في أي صفحة عامة.' + '</div>';
    var stats = '';
    if (st && st.imported) {
      stats = '<div class="grid g2" style="margin-bottom:16px"><div class="card"><h2>' + st.count + ' ' + stuWord(st.count) + '</h2><div class="sub">' + st.classes.length + ' ' + clsWord(st.classes.length) + ' · ' + st.grades.map(function (g) { return esc(g.grade) + ': ' + g.count; }).join(' · ') + '</div>'
        + (st.at ? '<div class="sub" dir="ltr">' + esc(String(st.at).slice(0, 16).replace('T', ' ')) + '</div>' : '') + '</div>'
        + '<div class="card"><h2>' + st.flagged + '</h2><div class="sub">' + 'ملاحظات تحتاج مراجعة' + '</div>'
        + '<button class="btn sm ghost" style="margin-top:8px" onclick="rsFlag(\'' + (r.flag ? '' : 'flagged') + '\')">' + (r.flag ? 'الكل' : 'أظهر المراجعة فقط') + '</button></div></div>';
    } else if (st && !st.imported) {
      stats = '<div class="card" style="margin-bottom:16px"><div class="sub">' + 'لا توجد بيانات بعد' + '</div></div>';
    }
    var grades = '';
    if (st && st.grades && st.grades.length) {
      grades = '<div class="tabs"><button class="' + (r.grade === '' ? 'on' : '') + '" onclick="rsGrade(\'\')">' + 'كل الصفوف' + '</button>'
        + st.grades.map(function (g) { return '<button class="' + (r.grade === g.grade ? 'on' : '') + '" onclick="rsGrade(\'' + esc(g.grade) + '\')">' + esc(g.grade) + ' (' + g.count + ')</button>'; }).join('') + '</div>';
    }
    var classes = '';
    if (st && st.classes && st.classes.length) {
      var list = st.classes.filter(function (c) { return !r.grade || c.grade === r.grade; });
      classes = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">'
        + '<button class="btn sm ' + (r.cls === '' ? '' : 'ghost') + '" onclick="rsClass(\'\')">' + 'كل الفصول' + '</button>'
        + list.map(function (c) { return '<button class="btn sm ' + (r.cls === c.cls ? '' : 'ghost') + '" onclick="rsClass(\'' + esc(c.cls) + '\')"><bdi>' + esc(c.cls) + '</bdi> (' + c.count + ')</button>'; }).join('')
        + '</div>';
    }
    var search = '<div class="card" style="margin-bottom:16px"><label>' + 'ابحث بالاسم أو الهوية أو الجوال' + '</label>'
      + '<input id="rsQ" value="' + esc(r.q) + '" oninput="rsQ(this.value)" placeholder="' + 'ابحث بالاسم أو الهوية أو الجوال' + '"></div>';
    var imp = '<div class="card" style="margin-top:16px"><h2>' + 'استيراد الكشف' + '</h2>'
      + '<div class="sub">' + 'استيراد ملف JSON' + ' — ' + 'students.json' + '</div>'
      + (r.pend
        ? '<div class="note" style="margin-top:10px">' + esc(r.pend) + '</div><div style="display:flex;gap:10px;margin-top:10px"><button class="btn" ' + (r.busy2 ? 'disabled' : '') + ' onclick="rsConfirm()">' + 'تأكيد الاستيراد' + '</button><button class="btn ghost" onclick="rsCancel()">' + 'إلغاء' + '</button></div>'
        : '<div style="margin-top:10px"><input type="file" accept=".json,application/json" onchange="rsPick(this)"></div>')
      + '<button class="btn sm ghost" style="margin-top:12px" onclick="rsClear()">' + 'حذف الكشف' + '</button></div>';
    return shell(head('الطلاب والفصول', 'كشف طلاب المدرسة — يظهر لك وحدك') + note + stats + grades + classes + search
      + '<div id="rsList">' + rowsHtml() + '</div>' + imp);
  };

  var _go = window.go;
  window.go = function () {
    try {
      var i = nav.findIndex(function (n) { return n[0] === 'students'; });
      if (i >= 0) nav.splice(i, 1);
      if (typeof S !== 'undefined' && S.auth) nav.push(['students', 'الطلاب والفصول', 'users']);
    } catch (e) {}
    return _go.apply(this, arguments);
  };
  setTimeout(function () { if (typeof S !== 'undefined' && S.auth) go(); }, 1200);
})();
