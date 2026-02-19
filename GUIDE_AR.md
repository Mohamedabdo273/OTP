# خدمة OTP عبر WhatsApp - دليل شامل

## 📋 ملخص المشروع
خدمة Node.js متكاملة لإرسال والتحقق من رموز التحقق (OTP) عبر WhatsApp باستخدام:
- **Express.js** - الإطار الرئيسي
- **WhatsApp Web.js** - للاتصال بـ WhatsApp
- **Redis** - لتخزين OTP
- **Helmet** - للأمان
- **Rate Limiting** - لحماية من الإساءات

## 🚀 البدء السريع

### 1️⃣ المتطلبات
```bash
# نسخة Node.js
node --version  # يجب أن تكون 14+

# تثبيت Redis
docker run -p 6379:6379 -d redis:7
```

### 2️⃣ التثبيت
```bash
cd C:\Node
npm install
```

### 3️⃣ التشغيل
```bash
npm start
```

### 4️⃣ ربط WhatsApp
```
1. افتح: http://localhost:3001/qr
2. امسح QR code بجهازك
3. انتظر: "WhatsApp session READY"
```

## 📡 الـ Endpoints الثلاث

### 1. GET /qr
**الهدف:** الحصول على QR code أو حالة الاتصال

**الرد (متصل):**
```json
{
  "connected": true,
  "timestamp": "2024-02-18T12:00:00.000Z"
}
```

**الرد (غير متصل):**
```json
{
  "connected": false,
  "qr": "data:image/png;base64,..."
}
```

---

### 2. POST /sendotp
**الهدف:** توليد وإرسال OTP عبر WhatsApp

**الطلب:**
```bash
curl -X POST http://localhost:3001/sendotp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+201234567890"}'
```

**الرد (نجح):**
```json
{
  "success": true,
  "message": "OTP sent successfully"
}
```

**الرد (خطأ):**
```json
{
  "success": false,
  "message": "Invalid phone format. Use +20XXXXXXXXXX format"
}
```

**ملاحظات:**
- صيغة الهاتف: `+20XXXXXXXXXX`
- OTP ساري لمدة 3 دقائق
- الحد الأقصى: 5 طلبات في الدقيقة

---

### 3. POST /verifyotp
**الهدف:** التحقق من OTP

**الطلب:**
```bash
curl -X POST http://localhost:3001/verifyotp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+201234567890","otp":"1234"}'
```

**الرد (نجح):**
```json
{
  "success": true,
  "message": "Verified successfully"
}
```

**الرد (خطأ - رقم خاطئ):**
```json
{
  "success": false,
  "message": "Invalid OTP. Attempts: 1/5"
}
```

**الرد (خطأ - انتهى):**
```json
{
  "success": false,
  "message": "OTP not found or expired"
}
```

**ملاحظات:**
- الحد الأقصى للمحاولات: 5
- بعد 5 محاولات خاطئة: OTP ينتهي الصلاحية

---

### 4. GET /health (إضافي)
**الهدف:** التحقق من حالة الخدمة

**الرد:**
```json
{
  "status": "ok",
  "timestamp": "2024-02-18T12:00:00.000Z",
  "whatsapp": "connected",
  "redis": "connected"
}
```

## ⚙️ الإعدادات والمتغيرات

### .env (متغيرات البيئة)
```
PORT=3001                              # منفذ التشغيل
REDIS_URL=redis://localhost:6379      # عنوان Redis
NODE_ENV=development                   # بيئة التطوير
LOG_LEVEL=info                         # مستوى التسجيل
```

### معايير الأمان
```
- TTL (صلاحية OTP): 180 ثانية (3 دقائق)
- محاولات التحقق: 5 محاولات كحد أقصى
- Rate Limit: 5 طلبات sendotp في الدقيقة
- حماية عامة: 120 طلب في الدقيقة
```

## 📁 بنية المشروع

```
C:\Node/
├── server.js                  # السيرفر الرئيسي
├── package.json              # إعدادات المشروع
├── .env                       # متغيرات البيئة
├── .env.example              # قالب متغيرات البيئة
├── .gitignore               # ملفات التجاهل
├── README.md                # التوثيق الأساسي
├── DEPLOYMENT.md            # دليل النشر
├── API-DOCS.json            # توثيق API
├── test-api.bat             # اختبار API (Windows)
├── test-api.sh              # اختبار API (Linux/Mac)
├── node_modules/            # الحزم المثبتة
├── .wwebjs_auth/            # جلسة WhatsApp
└── .wwebjs_cache/           # ذاكرة WhatsApp
```

## 🔧 استكشاف الأخطاء

### ❌ "QR not ready yet"
```bash
# احذف جلسة الجهاز القديمة
rm -rf .wwebjs_auth/ .wwebjs_cache/

# أعد التشغيل
npm start
```

### ❌ "Redis not connected"
```bash
# تحقق من Redis
redis-cli ping

# أو أعد تشغيل Redis
docker restart <container_id>
```

### ❌ "WhatsApp not connected"
```bash
# تأكد من فتح /qr والربط بنجاح
# انتظر رسالة: "WhatsApp session READY"
```

### ❌ الرسائل لا تُرسل
- تأكد من صيغة الهاتف: `+20XXXXXXXXXX`
- تأكد من ربط الجهاز بنجاح
- تحقق من الإنترنت والبيانات

## 📊 الأداء والحدود

| المقياس | القيمة |
|--------|--------|
| معدل النقل الأقصى | 100 OTP/دقيقة |
| زمن الاستجابة | <500 مللي ثانية |
| صلاحية OTP | 3 دقائق |
| محاولات التحقق | 5 محاولات |
| استهلاك الذاكرة | ~50 MB |

## 🔐 الأمان والممارسات الأفضل

1. **استخدم HTTPS في الإنتاج**
2. **لا تُعرّض `.env` في Git**
3. **استخدم كلمات مرور قوية لـ Redis**
4. **فعّل Firewall حول المنفذ**
5. **راقب السجلات باستمرار**

## 🐳 النشر باستخدام Docker

```bash
# بناء الصورة
docker build -t whatsapp-otp:1.0 .

# تشغيل الحاوية
docker run -p 3001:3001 \
  -e REDIS_URL=redis://host:6379 \
  whatsapp-otp:1.0
```

## 📚 ملفات مفيدة

- [DEPLOYMENT.md](DEPLOYMENT.md) - دليل النشر المفصل
- [API-DOCS.json](API-DOCS.json) - توثيق API الكامل
- [test-api.bat](test-api.bat) - اختبار سريع (Windows)
- [test-api.sh](test-api.sh) - اختبار سريع (Linux/Mac)

## ✅ قائمة التحقق

- [ ] Node.js و npm مثبتة
- [ ] Redis يعمل بنجاح
- [ ] `npm install` اكتمل
- [ ] `.env` مُعدّة بشكل صحيح
- [ ] السيرفر يعمل على المنفذ 3001
- [ ] WhatsApp مرتبط عبر QR code
- [ ] GET /health يعيد "ok"
- [ ] POST /sendotp يرسل الرسالة
- [ ] POST /verifyotp يتحقق من OTP

## 📞 الدعم والمشاهم

للمزيد من الدعم والمشاكل:
1. تحقق من السجلات في الـ console
2. قراءة [DEPLOYMENT.md](DEPLOYMENT.md) للمشاكل المتقدمة
3. أعد تشغيل الخدمة

---

**آخر تحديث:** 18 فبراير 2024
**الإصدار:** 1.0.0
**الحالة:** جاهز للإنتاج ✅
