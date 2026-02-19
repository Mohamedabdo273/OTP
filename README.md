# WhatsApp OTP Service

## 🚀 البدء السريع

### التشغيل:
```bash
npm start
```

## 📡 الـ Endpoints

### GET /qr
متصل: `{"connected":true}`
غير متصل: `{"connected":false,"qr":"data:image/png;base64,..."}`

### POST /sendotp
```bash
curl -X POST http://localhost:3001/sendotp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+201234567890"}'
```

### POST /verifyotp
```bash
curl -X POST http://localhost:3001/verifyotp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+201234567890","otp":"1234"}'
```

### GET /health
حالة الخدمة والتخزين

## ⚙️ الإعدادات
- صلاحية OTP: 3 دقائق
- محاولات التحقق: 5 محاولات
- Rate Limit /sendotp: 5 طلبات/دقيقة

## 📁 البنية
```
server.js, package.json, .env, DEPLOYMENT.md, GUIDE_AR.md, API-DOCS.json
```

**الخدمة جاهزة للاستخدام! ✨**
