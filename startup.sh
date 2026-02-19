#!/bin/bash

# Azure App Service Startup Script for WhatsApp OTP Service
# This ensures Chrome/Chromium is properly configured and installed

echo "🚀 WhatsApp OTP Service Startup"
echo "================================"
echo ""

# Set environment variables for Puppeteer
export PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=false
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium || /usr/bin/chromium-browser || ""
export NODE_ENV=production

echo "📦 Installing system dependencies for Chrome..."
apt-get update -y
apt-get install -y \
	libglib2.0-0 \
	libnss3 \
	libatk1.0-0 \
	libatk-bridge2.0-0 \
	libcups2 \
	libdrm2 \
	libxkbcommon0 \
	libxcomposite1 \
	libxdamage1 \
	libxrandr2 \
	libgbm1 \
	libpango-1.0-0 \
	libasound2 \
	libxshmfence1 \
	libx11-6 \
	libx11-xcb1 \
	libxcb1 \
	libxext6 \
	libxfixes3 \
	libxi6 \
	libxtst6 \
	fonts-liberation \
	ca-certificates

echo "📦 Installing dependencies and Chrome..."
npm ci --only=production
npm run setup-chrome 2>&1 || echo "⚠️  npm run setup-chrome had issues, but continuing..."

echo ""
echo "🟢 Starting Node.js server..."
exec npm start
