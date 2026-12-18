/* X Roller — management screen: groups, teachers, classes, timetable, branches.
   Loaded after index.html; overrides V.manage. Owner-only on the server. */
(function () {
  var COLS = [
    ['branches', 'الفروع', [['name', 'اسم الفرع'], ['city', 'المدينة'], ['address', 'العنوان'], ['phone', 'الهاتف'], ['active', 'نشط (نعم/لا)']]],
    ['groups', 'المجموعات', [['name', 'اسم المجموعة'], ['stage', 'المرحلة'], ['note', 'ملاحظة']]],
    ['teachers', 'المدرسون', [['name', 'الاسم'], ['email', 'الإيميل'], ['phone', 'الجوال'], ['subject', 'المادة'], ['branch', 'الفرع', 'branches'], ['active', 'نشط (نعم/لا)']]],
    ['classes', 'الفصول', [['name', 'اسم الفصل'], ['grade', 'الصف'], ['group', 'المجموعة', 'groups'], ['teacher', 'المدرس', 'teachers'], ['branch', 'الفرع', 'branches'], ['room', 'القاعة']]],
    ['timetable', 'الجدول', [['class', 'الفصل', 'classes'], ['day', 'اليوم'], ['from', 'من'], ['to', 'إلى'], ['room', 'القاعة']]]
  ];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function colDef(key) {
    for (var i = 0; i < COLS.length; i++) if (COLS[i][0] === key) return COLS[i];
    return COLS[0];
  }
  function listOf(key) {
    var o = (typeof S !== 'undefined' && S.org) ? S.org : {};
    return o[key] || [];
  }
  function namesOf(key) { return listOf(key).map(function (x) { return String(x.name || ''); }).filter(Boolean); }

  window.loadOrg = function () {
    return fetch('/api/org', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      S.org = j || {};
      if (typeof go === 'function') go();
      return S.org;
    }).catch(function () { S.org = {}; });
  };
  window.orgSave = function () {
    var tab = colDef(S.mtab || 'branches');
    var col = tab[0];
    var item = {};
    var editing = S.orgEdit && S.orgEdit.col === col ? S.orgEdit.id : '';
    if (editing) item.id = editing;
    var missing = '';
    tab[2].forEach(function (f) {
      var el = document.querySelector('[data-k="' + f[0] + '"]');
      var v = el ? String(el.value || '').trim() : '';
      if (v) item[f[0]] = v;
      if (f[0] === 'name' && !v && !missing) missing = f[1];
    });
    if (missing) { toast('اكتب ' + missing); return; }
    if (!Object.keys(item).length) { toast('اكتب بيانات أولاً'); return; }
    fetch('/api/org/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ col: col, item: item }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok) {
          S.org = S.org || {};
          S.org[col] = res.j.items || S.org[col];
          S.orgEdit = null;
          toast(editing ? 'تم التعديل' : 'تمت الإضافة');
          go();
        } else { toast('تعذّر الحفظ'); }
      }).catch(function () { toast('تعذّر الحفظ'); });
  };
  window.orgEdit = function (col, id) { S.orgEdit = { col: col, id: id }; S.mtab = col; go(); };
  window.orgCancelEdit = function () { S.orgEdit = null; go(); };
  window.orgDel = function (col, id) {
    var ask = window.xrConfirm ? window.xrConfirm({ title: 'حذف السجل', desc: 'سيُحذف هذا السجل من ' + colDef(col)[1] + '. هل تريد المتابعة؟', confirm: 'حذف', onYes: function () { doDel(col, id); } }) : doDel(col, id);
    return ask;
  };
  function doDel(col, id) {
    fetch('/api/org/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ col: col, id: id }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok) { S.org = S.org || {}; S.org[col] = res.j.items || []; toast('تم الحذف'); go(); }
        else { toast('تعذّر الحذف'); }
      }).catch(function () { toast('تعذّر الحذف'); });
  }

  function fieldHtml(f, cur) {
    var key = f[0], label = f[1], rel = f[2];
    var val = cur && cur[key] !== undefined ? String(cur[key]) : '';
    if (rel) {
      var opts = namesOf(rel);
      return '<div><label>' + esc(label) + '</label><select data-k="' + key + '"><option value="">— بدون —</option>'
        + opts.map(function (n) { return '<option value="' + esc(n) + '"' + (n === val ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('')
        + '</select></div>';
    }
    if (key === 'day') {
      return '<div><label>' + esc(label) + '</label><select data-k="day"><option value="">— بدون —</option>'
        + DAYS.map(function (d) { return '<option value="' + esc(d) + '"' + (d === val ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</select></div>';
    }
    return '<div><label>' + esc(label) + '</label><input data-k="' + key + '" value="' + esc(val) + '"></div>';
  }

  // ---- class students ----
  function clsLoad(id) {
    return fetch('/api/org/class/students?classId=' + encodeURIComponent(id), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { S.clsData = j || { class: {}, students: [] }; if (typeof go === 'function') go(); return S.clsData; })
      .catch(function () { S.clsData = { class: {}, students: [] }; });
  }
  window.orgStudents = function (id) { S.clsOpen = id; S.clsData = undefined; S.clsQ = ''; S.clsRes = null; go(); };
  window.orgCloseStudents = function () { S.clsOpen = null; S.clsData = undefined; go(); };
  window.clsAdd = function (student) {
    fetch('/api/org/class/students', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId: S.clsOpen, op: 'add', student: student }) })
      .then(function (r) { return r.ok; }).then(function (ok) {
        if (ok) { toast('أُضيف الطالب'); S.clsData = undefined; clsLoad(S.clsOpen); } else toast('تعذّر الإضافة');
      }).catch(function () { toast('تعذّر الإضافة'); });
  };
  window.clsAddManual = function () {
    var n = (document.getElementById('clsNewName') || {}).value || '';
    var sid = (document.getElementById('clsNewSid') || {}).value || '';
    if (!String(n).trim()) { toast('اكتب اسم الطالب'); return; }
    clsAdd({ name: String(n).trim(), sid: String(sid).trim() });
  };
  window.clsSearch = function () {
    var q = (document.getElementById('clsQ') || {}).value || '';
    S.clsQ = q;
    fetch('/api/roster?q=' + encodeURIComponent(q) + '&size=8', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { S.clsRes = (j && j.rows) || []; go(); })
      .catch(function () { S.clsRes = []; go(); });
  };
  window.clsRemove = function (sid) {
    fetch('/api/org/class/students', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId: S.clsOpen, op: 'remove', studentId: sid }) })
      .then(function (r) { return r.ok; }).then(function (ok) { if (ok) { S.clsData = undefined; clsLoad(S.clsOpen); } else toast('تعذّر الحذف'); });
  };
  window.clsClear = function () {
    var run = function () {
      fetch('/api/org/class/students', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId: S.clsOpen, op: 'clear' }) })
        .then(function (r) { return r.ok; }).then(function (ok) { if (ok) { toast('تم تفريغ الفصل'); S.clsData = undefined; clsLoad(S.clsOpen); } });
    };
    if (window.xrConfirm) window.xrConfirm({ title: 'تفريغ طلاب الفصل', desc: 'سيُزال كل الطلاب من هذا الفصل. كشف الطلاب نفسه لا يتأثر.', confirm: 'تفريغ', onYes: run });
    else run();
  };
  function clsStudentsView() {
    var id = S.clsOpen;
    if (S.clsData === undefined) { clsLoad(id); return shell(head('طلاب الفصل', 'جارٍ التحميل...') + '<div class="card"><div class="sub">جارٍ التحميل...</div></div>'); }
    var d = S.clsData || { class: {}, students: [] };
    var c = d.class || {}, st = d.students || [];
    var res = (S.clsRes === undefined) ? null : S.clsRes;
    var resHtml = res === null ? '<div class="sub">اكتب حرفين من الاسم أو رقم الطالب ثم «بحث في الكشف»</div>'
      : (res.length ? res.map(function (r) {
        var sid = String(r.sid || r.id || r.name || '');
        return '<div class="row"><div class="grow"><b>' + esc(r.name || '') + '</b><div class="sub">' + esc(String(r.sid || '')) + (r.cls ? ' · ' + esc(String(r.cls)) : '') + '</div></div>'
          + '<button class="btn sm" onclick="clsAdd(' + JSON.stringify({ id: sid, name: r.name || '', sid: r.sid || '' }).replace(/"/g, '&quot;') + ')">إضافة</button></div>';
      }).join('') : '<div class="sub">لا نتائج في الكشف</div>');
    var list = st.length ? st.map(function (s) {
      return '<div class="row"><div class="grow"><b>' + esc(s.name || '') + '</b><div class="sub" dir="ltr">' + esc(String(s.id || '')) + (s.sid ? ' · ' + esc(String(s.sid)) : '') + '</div></div>'
        + '<button class="btn sm ghost" onclick="clsRemove(\'' + esc(String(s.id || '')) + '\')">إزالة</button></div>';
    }).join('') : '<div class="sub">لا يوجد طلاب في هذا الفصل بعد</div>';
    return shell(head('طلاب الفصل · ' + esc(c.name || ''), 'المعرّف الثابت للفصل: ' + esc(String(id || '')) + ' · ' + st.length + ' طالب') +
      '<div class="card"><div style="display:flex;gap:8px;align-items:center"><button class="btn sm ghost" onclick="orgCloseStudents()">رجوع للفصول</button>'
      + '<button class="btn sm ghost" onclick="clsClear()">تفريغ الفصل</button></div></div>' +
      '<div class="card"><h2>إضافة من كشف الطلاب</h2><div class="sub">بحث للقراءة فقط — كشف الطلاب نفسه لا يتغيّر</div>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><input id="clsQ" placeholder="اسم أو رقم الطالب" value="' + esc(S.clsQ || '') + '"><button class="btn sm" onclick="clsSearch()">بحث في الكشف</button></div>'
      + '<div style="margin-top:10px">' + resHtml + '</div></div>' +
      '<div class="card"><h2>إضافة يدوية</h2><div class="sub">لبيانات تجريبية أو طالب غير موجود في الكشف</div>'
      + '<div class="grid g2" style="margin-top:10px"><div><label>اسم الطالب</label><input id="clsNewName" placeholder="الاسم"></div><div><label>رقم الطالب (اختياري)</label><input id="clsNewSid" dir="ltr" placeholder="SID"></div></div>'
      + '<button class="btn" style="margin-top:12px" onclick="clsAddManual()">إضافة للفصل</button></div>' +
      '<div class="card"><h2>طلاب الفصل</h2>' + list + '</div>');
  }
  V.manage = function () {
    if (!S.auth) return shell(head('الإدارة', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    if (S.clsOpen) return clsStudentsView();
    if (S.org === undefined) { loadOrg(); return shell(head('الإدارة', 'جارٍ التحميل...') + '<div class="card"><div class="sub">جارٍ التحميل...</div></div>'); }
    var key = S.mtab || 'branches';
    var tab = colDef(key);
    var editingId = S.orgEdit && S.orgEdit.col === key ? S.orgEdit.id : '';
    var editingItem = null;
    if (editingId) {
      var found = listOf(key).filter(function (x) { return String(x.id) === String(editingId); });
      editingItem = found.length ? found[0] : null;
    }
    var tabs = COLS.map(function (t) {
      var n = listOf(t[0]).length;
      return '<button class="' + (t[0] === key ? 'on' : '') + '" onclick="S.mtab=\'' + t[0] + '\';S.orgEdit=null;go()">' + esc(t[1]) + ' · ' + n + '</button>';
    }).join('');
    var form = '<div class="card"><h2>' + (editingItem ? 'تعديل · ' : 'إضافة · ') + esc(tab[1]) + '</h2>'
      + '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px">'
      + tab[2].map(function (f) { return fieldHtml(f, editingItem); }).join('')
      + '</div><div style="display:flex;gap:8px;margin-top:12px">'
      + '<button class="btn" onclick="orgSave()">' + (editingItem ? 'حفظ التعديل' : 'إضافة') + '</button>'
      + (editingItem ? '<button class="btn ghost" onclick="orgCancelEdit()">إلغاء</button>' : '')
      + '</div></div>';
    var items = listOf(key);
    var rows = items.length ? items.map(function (x) {
      var meta = tab[2].filter(function (f) { return f[0] !== 'name' && x[f[0]]; }).map(function (f) { return f[1] + ': ' + x[f[0]]; }).join(' · ');
      return '<div class="row"><div class="grow"><b>' + esc(String(x.name || x.class || '—')) + '</b><div class="sub">' + esc(meta) + '</div></div>'
        + '<div style="display:flex;gap:6px">' + (key === 'classes' ? '<button class="btn sm ghost" onclick="orgStudents(\'' + esc(String(x.id || '')) + '\')">الطلاب (' + (((S.org && S.org.counts && S.org.counts[x.id]) || 0)) + ')</button>' : '') + '<button class="btn sm ghost" onclick="orgEdit(\'' + esc(key) + '\',\'' + esc(String(x.id || '')) + '\')">تعديل</button>'
        + '<button class="btn sm ghost" onclick="orgDel(\'' + esc(key) + '\',\'' + esc(String(x.id || '')) + '\')">حذف</button></div></div>';
    }).join('') : '<div class="sub">لا توجد بيانات بعد — ابدأ من ' + (key === 'classes' ? 'الفروع ثم المجموعات ثم المدرسين' : key === 'timetable' ? 'الفصول أولاً' : 'إضافة أول سجل') + '</div>';
    var counts = COLS.map(function (t) { return esc(t[1]) + ': ' + listOf(t[0]).length; }).join(' · ');
    return shell(head('الإدارة', 'الفروع والمجموعات والمدرسون والفصول والجدول · ' + counts) +
      '<div class="tabs">' + tabs + '</div>' + form +
      '<div class="card"><h2>' + esc(tab[1]) + '</h2>' + rows + '</div>' +
      '<button class="btn sm ghost" style="margin-top:12px" onclick="S.org=undefined;go()">تحديث</button>');
  };
})();
