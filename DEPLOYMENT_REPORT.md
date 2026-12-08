# X Roller — DEPLOYMENT REPORT
آخر تحديث: 2026-12-08 03:25 (+03)

## النشر الحالي
| البند | القيمة |
|---|---|
| الرابط المباشر | https://xroller-teacher-app.onrender.com |
| الخدمة | Render srv-dcbgsn6tlv9c73euv900 (خطة مجانية) |
| آخر Deploy | dep-dcbkocl9fdbs73btkob0 (يدوي — Manual Deploy) |
| آخر commit | 409eccc1 (docs: TASK_TRACKER) |
| commits الكود في هذا النشر | System Doctor+الشهادات+إصلاحات المساعد (0c658a8b وشقيقاها) + ROADMAP (29ee13a3) |
| سياسة النشر | يدوي فقط؛ لا auto-deploy؛ الرجوع عبر لوحة Render |

## التحقق بعد النشر (كلها حقيقية، 08-12 ~03:16)
- GET /api/sys/health → 200: uptime 14s بعد الإقلاع، Node v26.14.0، 64MB، aiConfigured=true، النموذج openai/gpt-oss-120b.
- POST /api/ai/test → 200: رد Groq حقيقي خلال 600ms.
- فحص الطبيب المباشر: 100% (8/12 ناجحة، 4 رمادية غير مربوطة بصدق).
- index.html المنشور == ملف main بايت-ببايت (cmp).
- الشاشات المتحققة باللقطات: الطبيب الذكي، الشهادات (شبكة + تصدير PNG لتصميمين).

## سجل النشرات
| التاريخ | Deploy | المحتوى | النتيجة |
|---|---|---|---|
| 08-12 ~03:16 | dep-dcbkocl9fdbs73btkob0 | System Doctor MVP + الشهادات Phase 1 + إصلاحات المساعد | ✅ نجح ومتحقق |
| 08-12 سابقاً | dep-dcbjc47avr4c73dt8dpg | إصلاحا المساعد (B1/B2) | ✅ نجح (Rollback متاح) |

## ملاحظات تشغيلية
- الخطة المجانية تنام عند الخمول (~12.2s إقلاع بارد مقاس).
- لا يُنشر أي تغيير قبل اختباره على stub محلي + التحقق بعد النشر (صحة/مساعد/واجهة).
- عند فشل نشر: Rollback فوري من لوحة Render ثم التحقيق محلياً.
