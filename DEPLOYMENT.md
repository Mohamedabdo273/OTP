# WhatsApp OTP Service - Deployment Guide

## شروط التشغيل
- Node.js 14+ مثبت
- Redis مثبت أو Docker متاح
- Chrome/Chromium (يستخدمه WhatsApp Web)

## الخطوات السريعة

### 1. تثبيت المتطلبات البيئية

**Redis (Docker)**
```bash
docker run -p 6379:6379 -d redis:7
```

**أو Redis محلي (Windows)**
```bash
choco install redis
redis-server
```

**أو Redis محلي (Linux/Mac)**
```bash
brew install redis
redis-server
```

### 2. تحضير الخدمة

```bash
cd C:\Node
npm install
```

### 3. إعدادات البيئة

انسخ `.env.example` إلى `.env`:
```bash
cp .env.example .env
```

**تحرير .env:**
```env
PORT=3001
REDIS_URL=redis://localhost:6379
NODE_ENV=development
LOG_LEVEL=info
```

### 4. تشغيل الخدمة

```bash
npm start
```

### 5. ربط WhatsApp

1. افتح متصفحك: `http://localhost:3001/qr`
2. امسح QR code بجهازك
3. انتظر "WhatsApp session READY"

## اختبار الخدمة

**Windows:**
```bash
./test-api.bat
```

**Linux/Mac:**
```bash
bash test-api.sh
```

**أو منفردًا:**
```bash
# 1. تحقق من الصحة
curl http://localhost:3001/health

# 2. افحص QR
curl http://localhost:3001/qr

# 3. أرسل OTP
curl -X POST http://localhost:3001/sendotp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+201234567890"}'

# 4. تحقق من OTP
curl -X POST http://localhost:3001/verifyotp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+201234567890","otp":"1234"}'
```

## الإعدادات المتقدمة

### استخدام PM2 (للإنتاج)

```bash
npm install -g pm2

pm2 start server.js --name "whatsapp-otp"
pm2 save
pm2 startup
```

### Docker

**Dockerfile:**
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3001

CMD ["npm", "start"]
```

**Build & Run:**
```bash
docker build -t whatsapp-otp-service .
docker run -p 3001:3001 --env-file .env whatsapp-otp-service
```

### Docker Compose

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  api:
    build: .
    ports:
      - "3001:3001"
    environment:
      - REDIS_URL=redis://redis:6379
      - NODE_ENV=production
    depends_on:
      - redis

volumes:
  redis_data:
```

**تشغيل:**
```bash
docker-compose up -d
```

## استكشاف الأخطاء

### WhatsApp متعطل
```bash
# احذف ملفات الجلسة
rm -rf .wwebjs_auth/
rm -rf .wwebjs_cache/

# أعد التشغيل
npm start
```

### Redis لا يعمل
```bash
# تحقق من الاتصال
redis-cli ping

# أو أعد الجهاز
docker restart <container_id>
```

### مشاكل الرسائل
- تأكد من صيغة الهاتف: `+20XXXXXXXXXX`
- تأكد من ربط الجهاز بنجاح
- تحقق من الأصوات والإشعارات في WhatsApp

## الأمان

1. **استخدم HTTPS في الإنتاج**
   ```env
   NODE_ENV=production
   ```

2. **حماية الرموز السرية**
   - لا تضع `.env` في Git
   - استخدم متغيرات البيئة الآمنة

3. **حد المحاولات**
   - 5 محاولات لكل OTP
   - 5 طلبات sendotp في الدقيقة

4. **تدخل الشبكة**
   - استخدم helmet للأمان الإضافي
   - فعّل CORS إذا لزم الأمر

## المراقبة

### السجلات
تفعّل التسجيل في `.env`:
```env
LOG_LEVEL=debug
```

### الحالة الصحية
```bash
curl http://localhost:3001/health
```

## متطلبات الإنتاج

- Node.js 16+ (LTS)
- Redis 6+
- 512 MB RAM أدنى
- 1 GB مساحة تخزين
- اتصال إنترنت مستقر

## الأداء

- معدل النقل: ~100 OTP/دقيقة
- الكمون: <500 مللي ثانية
- قابلية التوسع: يعتمد على Redis

## الدعم

للمشاكل والأسئلة:
- تحقق من السجلات: `console logs`
- أعد الخدمة: `npm start`
- امسح الجلسة واعد الربط: `rm -rf .wwebjs_*`
