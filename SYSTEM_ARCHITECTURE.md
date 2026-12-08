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

## البيانات (T017 — توثيق Schema)
لا قاعدة بيانات حالياً؛ المخازن الفعلية:
- `sessions` (Map، ذاكرة): مفتاح=البريد، قيمة={jar كوكيز بنان، name، t طابع زمني، meta} — صلاحية 10 دقائق.
- `actlog` (مصفوفة، ذاكرة): [{t توقيت الرياض، who بريد مقنّع، what حدث}] — بحد أقصى 200 حدث.
- `aiHits`/`hits` (Map، ذاكرة): طوابع حدود المعدل لكل IP (AI: 30/ساعة، دخول: 5/دقيقة).
- `aiStats` (كائن، ذاكرة): عدّادات استخدام AI منذ الإقلاع (calls/ok/err/truncated/latency).
- كوكيز مشفرة AES-256-GCM httpOnly: `bn` (بنان {u,p}، 30 يوماً)، `tm` (Teams {u,p}، 30 يوماً) — لا تُعاد ولا تُسجَّل أبداً.
- localStorage المتصفح: `xr_bot_hist` (آخر 30 رسالة)، `xr_bot_draft` (مسودة).

## إدارة الإعدادات (T010 — Configurations)
- `PORT`: يحقنه Render تلقائياً.
- `GROQ_API_KEY`: مفتاح Groq — متغير بيئة في Render فقط، لا يظهر في الكود أو الواجهة.
- `AI_MODEL`: افتراضي openai/gpt-oss-120b.
- `ENC_KEY`: اختياري؛ عند غيابه يُشتق مفتاح عشوائي كل إقلاع فتُبطل الكوكيز القديمة عند إعادة التشغيل (مقبول في الخطة المجانية).
- لا ملفات config أخرى؛ كل الإعدادات env-only.
