# X Roller — CHANGELOG
بترتيب زمني عكسي. كل إدخال مربوط بـ commits و/أو نشر موثق.

## 08-12-2026 — T010 + T017 + T020
- **T017 توثيق Schema ✅**: قسم «البيانات» في SYSTEM_ARCHITECTURE يوثق كل مخازن الحالة الفعلية بصدق (لا DB).
- **T010 إدارة الإعدادات ✅**: توثيق env vars الأربعة وسلوك ENC_KEY عند إعادة الإقلاع.
- **T020 تتبع الدين التقني ✅**: KNOWN_ISSUES.md معتمد كسجل فعّال للدين التقني.

## 08-12-2026 — T016 + T018
- **T016 توثيق المعمارية ✅**: SYSTEM_ARCHITECTURE.md يوثق البنية الفعلية الحالية.
- **T018 تدقيق التبعيات ✅**: npm audit = 0 ثغرات؛ الخادم بلا أي تبعية خارجية (وحدات Node المدمجة فقط) — مسجل في SECURITY_AUDIT.md.

## 08-12-2026 — T140 + T143 (فجراً)
- **T140 AI Usage Monitoring ✅**: عدّادات حقيقية على مسار aiChat (calls/ok/errors/truncated/avg+last latency/since) تُعرض في /api/sys/health.aiUsage وفي فحص «مراقبة استخدام AI» بالطبيب الذكي.
- **T143 Database Health ✅**: قسم db في /api/sys/health (جلسات نشطة، أحداث النشاط، تخزين داخل الذاكرة غير دائم) وفحص «قاعدة البيانات» أصبح فحصاً حقيقياً بدل النص الثابت.
- تحقق مباشر: /api/sys/health يعرض القسمين؛ اختبار AI حقيقي (537ms) رفع العدادات إلى calls:1 ok:1؛ فحص الطبيب على الموقع المباشر: 13/13 يعمل، ai-usage:ok وint-db:ok بتفاصيل حقيقية.

## 2026-12-08 (ليلاً)
### منشور على الموقع المباشر (deploy dep-dcbkocl9fdbs73btkob0)
- System Doctor MVP: شاشة «الطبيب الذكي» + 12 فحصاً حقيقياً + /api/sys/health + /api/ai/test (commit 0c658a8b وشقيقه للواجهة).
- الشهادات Phase 1: 4 تصميمات جديدة (24 إجمالاً)، خاصيتان جديدتان، تاريخ + توقيع، نموذج شهادة مخصصة، محرك تصدير PNG.
- إصلاح زر إرسال الروبوت (B1) — كان يرفض الرسائل بـ 400.
- إصلاح الاقتطاع الصامت (B2): max_tokens=8000 + كشف finish_reason + زر «أكمل الرد».
- إصلاح انهيار certCard (B3: nsize).
- إصلاحات تصدير PNG الثلاثة (B4: توسيط RTL، قياس line-height، موضع العنوان) + margin-top لعنوان .ct2.

### توثيق
- ROADMAP.md: إضافة Module 19 (System Doctor) + حالة الشهادات (29ee13a3).
- FEATURE_INVENTORY.md: جرد 7 فئات + خريطة دمج 25↔19 موديول (d6d46419).
- TASK_TRACKER.md: 500 مهمة T001-T500 بحالات من أدلة حقيقية (409eccc1).
- SYSTEM_ARCHITECTURE / TEST_REPORT / SECURITY_AUDIT / KNOWN_ISSUES / DEPLOYMENT_REPORT (هذه الدفعة).

## 2026-12-07
- البناء الأولي للمنصة: 17 شاشة، خادم Node بجلسات مشفرة، بروكسي Groq، ربط بنان/Teams قراءة فقط، 20 تصميم شهادة، الروبوت العائم مع xrConfirm، النشر اليدوي على Render.
- جولة قبول المساعد (T1-T6) — النتائج والأخطاء في TEST_REPORT.md.
