@echo off
REM WhatsApp OTP Service - cURL Test Examples for Windows

setlocal enabledelayedexpansion

set BASE_URL=http://localhost:3001
set PHONE=+201234567890

echo.
echo ==========================================
echo WhatsApp OTP Service - API Test
echo ==========================================
echo.

REM Test 1: Health Check
echo 1. Health Check Endpoint
echo GET %BASE_URL%/health
curl -s %BASE_URL%/health
echo.
echo.

REM Test 2: Check QR
echo 2. Get QR Code
echo GET %BASE_URL%/qr
curl -s %BASE_URL%/qr
echo.
echo.

REM Test 3: Send OTP
echo 3. Send OTP
echo POST %BASE_URL%/sendotp
curl -s -X POST %BASE_URL%/sendotp ^
  -H "Content-Type: application/json" ^
  -d "{\"phone\":\"%PHONE%\"}"
echo.
echo.

REM Test 4: Verify OTP
echo 4. Verify OTP
echo POST %BASE_URL%/verifyotp
curl -s -X POST %BASE_URL%/verifyotp ^
  -H "Content-Type: application/json" ^
  -d "{\"phone\":\"%PHONE%\",\"otp\":\"1234\"}"
echo.
echo.

echo ==========================================
echo Test complete!
echo ==========================================
