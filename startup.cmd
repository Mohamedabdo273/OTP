@echo off

REM Azure App Service Startup Script for WhatsApp OTP Service
REM This ensures Chrome/Chromium is properly configured and installed

echo.
echo 🚀 WhatsApp OTP Service Startup
echo ================================
echo.

REM Set environment variables for Puppeteer
set PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=false
set NODE_ENV=production

echo 📦 Installing dependencies and Chrome...
call npm ci --only=production
call npm run setup-chrome 2>&1 || echo ⚠️  npm run setup-chrome had issues, but continuing...

echo.
echo 🟢 Starting Node.js server...
call npm start
