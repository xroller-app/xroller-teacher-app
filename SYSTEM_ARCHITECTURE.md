# X Roller — SYSTEM ARCHITECTURE
آخر تحديث: 2026-12-08 · يعكس الكود المنشور فعلاً (main @ 409eccc1)

## نظرة عامة
تطبيق ويب لمعلم الساينس «أ/ سيد جعفر» — واجهة عربية RTL، استضافة Render (خطة مجانية)، كود عام على GitHub بلا أسرار ولا بيانات طلاب.

## المكونات
```
المتصفح (العميل)                    الخادم (Render)                 الخدمات الخارجية
┌──────────────────────┐          ┌────────────────────────┐       ┌────────────────┐
│ index.html (ملف واحد) │  HTTPS   │ server.js — Node خالص   │       │ Groq API       │
│ · 17 شاشة (#/hash)   │◄────────►│ · بلا إطار عمل (http)   │──────►│ (openai/gpt-   │
│ · RTL + جوال/سطح مكتب │  JSON    │ · جلسات AES-256-GCM     │       │  oss-120b)     │
│ · روبوت عائم + xrConfirm│        │   في كوكي httpOnly      │       │ Banan (قراءة)  │
│ · تخزين محلي مشفر     │          │ · Rate limiting         │       │ Teams (OAuth)  │
└──────────────────────┘          └────────────────────────┘       └────────────────┘
```

## الواجهة (index.html ~112KB)
- ملف واحد: CSS + HTML + JS، توجيه بالهاش (`#/today`, `#/doctor`, ... عبر `go()`).
- 17 شاشة: اليوم، الطبيب الذكي، الحصة المباشرة، الرسائل، التقارير، تقارير بنان، أدوات AI، واتساب، تحضير الدروس، سجل النشاط، الشهادات، الإحالات، ربط بنان، التأخير والغياب، ربط Teams، الأدمن، الإعدادات.
- الروبوت: لوحة عائمة على كل الشاشات، 6 presets، سياق الشاشة، حفظ محادثات ومسودات محلياً، كشف اقتطاع + «أكمل الرد»، طبقة تأكيد xrConfirm (لا تنفيذ آلي لأي إجراء).
- الشهادات: 24 تصميماً (container queries cqw)، تصدير PNG عبر Canvas 1600px (خطوط Google: Changa/Amiri/Cinzel/Great Vibes/IBM Plex Sans Arabic).

## الخادم (server.js ~17KB، Node 26، بلا تبعيات خارجية)
- خادم http مباشر؛ جلسات مشفرة AES-256-GCM في كوكيز httpOnly (بنان bn، Teams tm)، صلاحية الجلسة 10 دقائق.
- Rate limiting: الدخول (`limited`) وAI (`aiLimited`) لكل IP.
- النقاط الطرفية:
  - `GET /health` — فحص Render
  - `GET /api/sys/health` — uptime/ذاكرة/Node/حالة مفتاح AI (System Doctor)
  - `POST /api/ai/test` — اختبار Groq حقيقي مع قياس latency
  - `GET /api/ai/health` · `POST /api/ai/chat` — بروكسي Groq (timeout 75s + إعادة + كشف finish_reason)
  - `POST /api/banan/link` · `GET /api/banan/data` · `POST /api/banan/unlink` · `POST /api/banan/report/meta` · `POST /api/banan/report/session` — قراءة فقط
  - `POST /api/teams/link` · `GET /api/teams/status` · `POST /api/teams/unlink`
  - `POST /api/log` — سجل النشاط
- المفتاح GROQ_API_KEY في متغيرات Render فقط؛ لا يوجد أي سر في المستودع.

## النشر
- GitHub: xroller-app/xroller-teacher-app (عام — كود فقط).
- Render: srv-dcbgsn6tlv9c73euv900، Manual Deploy فقط (لا auto-deploy). الرجوع (Rollback) متاح من لوحة Render.
- قيد المنصة: الخطة المجانية تنام عند الخمول (إقلاع بارد ~12 ثانية مقاسة).

## البيانات
- لا قاعدة بيانات حالياً. الحالة: جلسات مشفرة قصيرة العمر + تخزين محلي في المتصفح. توثيق Schema عند اعتماد قاعدة بيانات (M01-T017).
