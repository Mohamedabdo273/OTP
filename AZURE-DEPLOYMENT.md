# 🔵 دليل رفع المشروع على Azure App Service

## ⚙️ الإعدادات المطلوبة

### 1️⃣ في Azure Portal

#### أ) إنشاء App Service
1. افتح [portal.azure.com](https://portal.azure.com)
2. **Create a resource** → **App Service**
3. ملأ التفاصيل:
   - **Name:** `whatsapp-otp-service`
   - **Runtime stack:** `Node 20 LTS`
   - **Operating System:** `Linux`
4. اضغط **Review + create** → **Create**

#### ب) إعدادات التطبيق (Application Settings)

اذهب إلى **Settings** → **Configuration** وأضف:

```
WEBSITE_NODE_DEFAULT_VERSION = 20.12.0
NODE_ENV = production
REDIS_URL = redis://your-redis-connection-string
PUPPETEER_SKIP_CHROMIUM_DOWNLOAD = false
DISABLE_CACHE = true
```

#### ج) إضافة Startup Command

اذهب إلى **Settings** → **Configuration** → **General settings**

في **Startup Command:**
```
npm start
```

---

### 2️⃣ نشر الكود

#### الطريقة الأولى: Git Deployment (موصى بها)

```bash
# 1. تهيئة محلي
cd C:\Node
git init
git add .
git commit -m "WhatsApp OTP Service ready for Azure"

# 2. اتصل بـ Azure
az login
az webapp deployment source config-zip \
  --resource-group your-resource-group \
  --name whatsapp-otp-service \
  --src deployment.zip
```

#### الطريقة الثانية: GitHub Actions

1. اضغط **Deployment** → **GitHub** في Azure Portal
2. اختر repository الخاص بك
3. Azure سيعمل automatic deploy عند كل push

#### الطريقة الثالثة: Zip Deploy

```bash
# 1. اضغط في المشروع
Compress-Archive -Path C:\Node\* -DestinationPath C:\deployment.zip

# 2. انشر على Azure
az webapp deployment source config-zip \
  --resource-group your-resource-group \
  --name whatsapp-otp-service \
  --src C:\deployment.zip
```

---

### 3️⃣ المتطلبات الإضافية

#### إضافة Redis (اختياري لكن موصى به)

```bash
az cosmosdb create \
  --resource-group your-resource-group \
  --name whatsapp-otp-cache \
  --kind MongoDB
```

أو استخدم **Azure Cache for Redis:**
1. اذهب إلى Azure Portal
2. **Create a resource** → **Azure Cache for Redis**
3. انسخ **Primary connection string**
4. أضفها في Application Settings

---

### 4️⃣ التحقق من Deployment

#### فحص الـ Logs

```bash
# في PowerShell
az webapp log tail \
  --resource-group your-resource-group \
  --name whatsapp-otp-service
```

**أو من Azure Portal:**
1. **Deployment** → **Logs**
2. تفقد آخر deployment

#### فحص QR Code

افتح المتصفح على:
```
https://whatsapp-otp-service.azurewebsites.net/qr-api
```

**النتيجة الصحيحة:**
```json
{
  "connected": false,
  "qr": "data:image/png;base64,..."
}
```

---

## 🐛 حل المشاكل الشائعة

### ❌ "Chrome not found"

**السبب:** Chrome لم يتم تثبيته أثناء `npm install`

**الحل:**

```bash
# في Azure Portal → SSH console
ssh your-user@whatsapp-otp-service.scm.azurewebsites.net

# شغّل
npm run setup-chrome

# أعد تشغيل الخدمة
az webapp restart --resource-group your-resource-group --name whatsapp-otp-service
```

### ❌ "Redis Connection Refused"

**الحل:**

1. تأكد من REDIS_URL في **Configuration**
2. أعد قيمة الـ connection string من Azure Cache for Redis
3. تأكد من أن Redis service مفتوح للـ outbound connections

### ❌ "Application error"

**الحل:**

```bash
# شاهد الـ logs
az webapp log tail --resource-group your-resource-group --name whatsapp-otp-service

# ابحث عن الأخطاء من stdout
```

### ❌ "Service Unavailable (503)"

**الحل:**

1. ستنتظر Azure بضع دقائق لتثبيت Chrome
2. حاول الدخول مرة أخرى بعد 2-3 دقائق

---

## 📊 مراقبة الخدمة

### عرض استهلاك الموارد

```bash
az monitor metrics list \
  --resource /subscriptions/YOUR_SUBSCRIPTION/resourceGroups/YOUR_GROUP/providers/Microsoft.Web/sites/whatsapp-otp-service
```

### عرض الـ Logs

```bash
az webapp log download \
  --resource-group your-resource-group \
  --name whatsapp-otp-service \
  --log-file whatsapp-logs.zip
```

---

## 🔒 الأمان

### نصائح مهمة:

1. **لا تضع secrets في الكود**
   - استخدم **Configuration** في Azure Portal
   - أو استخدم **Key Vault**

2. **تفعيل HTTPS فقط**
   - اذهب إلى **TLS/SSL settings**
   - اسمح بـ HTTPS فقط

3. **تحديد Allowed IPs (اختياري)**
   - في **Networking**

---

## 💰 التكلفة

### App Service - Free Tier (كافية جداً)
- ✅ 60 دقيقة/يوم (كافية للاختبار)
- ✅ 1 GB RAM
- ✅ 250 MB storage

### App Service - Basic Tier (~$11.60/شهر)
- ✅ تشغيل 24/7 دون حد
- ✅ 1.75 GB RAM
- ✅ 10 GB storage

---

## 🔄 التحديثات

### رفع تحديثات جديدة

```bash
# محلي
git add .
git commit -m "Update feature X"
git push

# إذا استخدمت GitHub Actions، سيتم الـ deployment تلقائياً
# أو شغّل يدويّاً:
az webapp deployment source config-zip ...
```

---

## ✅ Checklist

- [ ] Azure Account تم إنشاؤه
- [ ] App Service تم إنشاؤه (Node 20)
- [ ] Startup Command تم ضبطه
- [ ] `package.json` يحتوي على `postinstall` script
- [ ] `web.config` موجود
- [ ] Code تم رفعه
- [ ] Deployment نجح
- [ ] QR Code يعمل
- [ ] WhatsApp متصل

---

**🎉 مشروعك الآن على Azure App Service!**
