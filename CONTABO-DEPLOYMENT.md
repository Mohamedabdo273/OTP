# 🚀 دليل رفع المشروع على Contabo VPS

## المتطلبات
- حساب Contabo VPS (Ubuntu 20.04+ أو 22.04)
- SSH Access لـ VPS الخاص بك
- FileZilla أو WinSCP (لرفع الملفات)

---

## الطريقة 1: الرفع باستخدام Git (موصى بها) ⭐

### على جهازك المحلي:

#### 1. تهيئة Git Repository
```bash
cd C:\Node
git init
git add .
git commit -m "Initial commit"
```

#### 2. رفع على GitHub (خاص)
```bash
# أنشئ Repository خاص على GitHub أولاً
git remote add origin https://github.com/your-username/whatsapp-otp.git
git branch -M main
git push -u origin main
```

### على Contabo VPS:

#### 1. اتصل بالسيرفر
```bash
ssh root@your-server-ip
```

#### 2. تثبيت المتطلبات الأساسية
```bash
# تحديث النظام
apt update && apt upgrade -y

# تثبيت Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# تثبيت Redis
apt install -y redis-server
systemctl enable redis-server
systemctl start redis-server

# تثبيت المتطلبات لـ Puppeteer/Chrome
apt install -y chromium-browser \
  ca-certificates \
  fonts-liberation \
  libappindicator3-1 \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libc6 \
  libcairo2 \
  libcups2 \
  libdbus-1-3 \
  libexpat1 \
  libfontconfig1 \
  libgbm1 \
  libgcc1 \
  libglib2.0-0 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libpango-1.0-0 \
  libpangocairo-1.0-0 \
  libstdc++6 \
  libx11-6 \
  libx11-xcb1 \
  libxcb1 \
  libxcomposite1 \
  libxcursor1 \
  libxdamage1 \
  libxext6 \
  libxfixes3 \
  libxi6 \
  libxrandr2 \
  libxrender1 \
  libxss1 \
  libxtst6 \
  lsb-release \
  wget \
  xdg-utils

# تثبيت PM2
npm install -g pm2
```

#### 3. استنساخ المشروع
```bash
cd /var/www
git clone https://github.com/your-username/whatsapp-otp.git
cd whatsapp-otp
```

#### 4. تثبيت Dependencies
```bash
npm install
npm run setup-chrome
```

#### 5. إعداد ملف .env
```bash
nano .env
```

أضف:
```env
PORT=3001
REDIS_URL=redis://localhost:6379
NODE_ENV=production
LOG_LEVEL=info
```

احفظ بـ `Ctrl+X` ثم `Y` ثم `Enter`

#### 6. تشغيل الخدمة بـ PM2
```bash
pm2 start server.js --name whatsapp-otp
pm2 save
pm2 startup
```

#### 7. فتح Firewall
```bash
ufw allow 3001
ufw allow 22
ufw enable
```

#### 8. ربط WhatsApp
افتح متصفحك: `http://your-server-ip:3001/qr`
وامسح QR code

---

## الطريقة 2: الرفع باستخدام FileZilla/SCP

### 1. تحضير الملفات للرفع

**على جهازك المحلي:**
احذف المجلدات غير الضرورية:
```bash
# في PowerShell
cd C:\Node
Remove-Item node_modules -Recurse -Force
Remove-Item .wwebjs_auth -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item .wwebjs_cache -Recurse -Force -ErrorAction SilentlyContinue
```

### 2. رفع الملفات

افتح **WinSCP** أو **FileZilla**:
- Host: `your-server-ip`
- User: `root`
- Password: `your-password`
- Port: `22`

ارفع المجلد `C:\Node` كامل إلى `/var/www/whatsapp-otp`

### 3. على السيرفر

```bash
ssh root@your-server-ip
cd /var/www/whatsapp-otp

# تثبيت المتطلبات (نفس الخطوات من الطريقة 1)
apt update && apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs redis-server
apt install -y chromium-browser [... باقي المكتبات]

# تثبيت Dependencies
npm install
npm run setup-chrome

# إنشاء .env
nano .env
# [أضف الإعدادات]

# تشغيل الخدمة
npm install -g pm2
pm2 start server.js --name whatsapp-otp
pm2 save
pm2 startup
```

---

## الطريقة 3: استخدام systemd Service (بدلاً من PM2)

### 1. إنشاء Service File
```bash
nano /etc/systemd/system/whatsapp-otp.service
```

أضف:
```ini
[Unit]
Description=WhatsApp OTP Service
After=network.target redis.service

[Service]
Type=simple
User=root
WorkingDirectory=/var/www/whatsapp-otp
Environment=NODE_ENV=production
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=whatsapp-otp

[Install]
WantedBy=multi-user.target
```

### 2. تفعيل وتشغيل الخدمة
```bash
systemctl daemon-reload
systemctl enable whatsapp-otp
systemctl start whatsapp-otp
systemctl status whatsapp-otp
```

### 3. إدارة الخدمة
```bash
# إيقاف
systemctl stop whatsapp-otp

# إعادة تشغيل
systemctl restart whatsapp-otp

# عرض Logs
journalctl -u whatsapp-otp -f
```

---

## إعداد Nginx (اختياري - للدومين)

### 1. تثبيت Nginx
```bash
apt install -y nginx
```

### 2. إنشاء Configuration
```bash
nano /etc/nginx/sites-available/whatsapp-otp
```

أضف:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### 3. تفعيل الموقع
```bash
ln -s /etc/nginx/sites-available/whatsapp-otp /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
ufw allow 'Nginx Full'
```

### 4. تثبيت SSL (Certbot)
```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d your-domain.com
```

---

## أوامر مفيدة

### مراقبة الخدمة (PM2)
```bash
pm2 status          # عرض الحالة
pm2 logs            # عرض Logs
pm2 restart all     # إعادة تشغيل
pm2 stop all        # إيقاف
pm2 delete all      # حذف
```

### مراقبة الخدمة (systemd)
```bash
systemctl status whatsapp-otp
journalctl -u whatsapp-otp -f
journalctl -u whatsapp-otp --since "1 hour ago"
```

### فحص Redis
```bash
redis-cli ping      # يجب أن يرد PONG
redis-cli info      # معلومات النظام
redis-cli flushall  # مسح كل البيانات (احذر!)
```

### مراقبة الموارد
```bash
htop                # استهلاك CPU/RAM
df -h               # المساحة المتاحة
free -m             # الذاكرة
```

---

## استكشاف الأخطاء

### المشكلة: Chrome لا يعمل
```bash
# تثبيت dependencies إضافية
apt install -y gconf-service libxss1 libappindicator1 fonts-liberation
```

### المشكلة: WhatsApp لا يتصل
- تأكد أن QR code صالح
- تأكد أن المنافذ مفتوحة
- تحقق من logs: `pm2 logs` أو `journalctl -u whatsapp-otp -f`

### المشكلة: Redis Connection Error
```bash
systemctl status redis-server
redis-cli ping
```

### المشكلة: الخدمة تتوقف بعد فترة
- استخدم PM2 أو systemd (ليس `node server.js` مباشرة)
- راجع الـ logs للأخطاء

---

## تحديث المشروع

### باستخدام Git:
```bash
cd /var/www/whatsapp-otp
git pull
npm install
pm2 restart whatsapp-otp
```

### رفع ملفات جديدة:
```bash
# ارفع الملفات المحدثة عبر FileZilla
cd /var/www/whatsapp-otp
npm install
pm2 restart whatsapp-otp
```

---

## الأمان (مهم جداً!) 🔒

### 1. تغيير SSH Port
```bash
nano /etc/ssh/sshd_config
# غير Port 22 إلى Port 2222 مثلاً
systemctl restart sshd
ufw allow 2222
```

### 2. تعطيل Root Login
```bash
nano /etc/ssh/sshd_config
# غير PermitRootLogin yes إلى no
# أنشئ مستخدم عادي أولاً!
```

### 3. تفعيل Firewall
```bash
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 3001/tcp
ufw enable
```

### 4. تشفير .env
لا ترفع `.env` على Git عام!
استخدم متغيرات البيئة أو أدوات مثل vault.

---

## خطة Backup

### نسخ احتياطي تلقائي
```bash
# إنشاء سكريبت backup
nano /usr/local/bin/backup-whatsapp.sh
```

أضف:
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/root/backups"
mkdir -p $BACKUP_DIR

# Backup المشروع
tar -czf $BACKUP_DIR/whatsapp-otp-$DATE.tar.gz /var/www/whatsapp-otp

# Backup Redis
redis-cli save
cp /var/lib/redis/dump.rdb $BACKUP_DIR/redis-$DATE.rdb

# حذف النسخ القديمة (أكثر من 7 أيام)
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
find $BACKUP_DIR -name "*.rdb" -mtime +7 -delete
```

```bash
chmod +x /usr/local/bin/backup-whatsapp.sh

# جدولة يومياً الساعة 3 صباحاً
crontab -e
# أضف:
0 3 * * * /usr/local/bin/backup-whatsapp.sh
```

---

## ملخص سريع 📋

```bash
# على Contabo VPS
ssh root@your-ip
apt update && apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs redis-server chromium-browser
npm install -g pm2

# رفع الكود (Git أو FileZilla)
cd /var/www/whatsapp-otp
npm install
npm run setup-chrome

# إنشاء .env
nano .env
# [أضف PORT=3001, REDIS_URL=redis://localhost:6379]

# تشغيل
pm2 start server.js --name whatsapp-otp
pm2 save
pm2 startup

# فتح المنافذ
ufw allow 3001
ufw enable

# ربط WhatsApp
# زر: http://your-ip:3001/qr
```

---

## روابط مفيدة

- **Contabo Panel**: https://my.contabo.com
- **NodeSource**: https://github.com/nodesource/distributions
- **PM2 Docs**: https://pm2.keymetrics.io/docs/usage/quick-start/
- **Nginx Docs**: https://nginx.org/en/docs/

---

🎉 **تم! الخدمة شغالة على Contabo**
