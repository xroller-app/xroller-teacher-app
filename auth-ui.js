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
      if (r.status === 401) { if (dp) dp.value = ''; __loginErr('البيانات غلط — راجع الإيميل وكلمة المرور'); return; }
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
