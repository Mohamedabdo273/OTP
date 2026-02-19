#!/bin/bash

# WhatsApp OTP Service - cURL Test Examples

BASE_URL="http://localhost:3001"
PHONE="+201234567890"

echo "=========================================="
echo "WhatsApp OTP Service - API Test"
echo "=========================================="
echo ""

# Test 1: Health Check
echo "1️⃣  Health Check Endpoint"
echo "GET $BASE_URL/health"
curl -s "$BASE_URL/health" | jq '.'
echo ""

# Test 2: Check QR
echo "2️⃣  Get QR Code (if not connected)"
echo "GET $BASE_URL/qr"
curl -s "$BASE_URL/qr" | jq '.'
echo ""

# Test 3: Send OTP
echo "3️⃣  Send OTP"
echo "POST $BASE_URL/sendotp"
echo "Body: {\"phone\":\"$PHONE\"}"
curl -s -X POST "$BASE_URL/sendotp" \
  -H "Content-Type: application/json" \
  -d "{\"phone\":\"$PHONE\"}" | jq '.'
echo ""

# Test 4: Verify OTP
echo "4️⃣  Verify OTP"
echo "POST $BASE_URL/verifyotp"
echo "Body: {\"phone\":\"$PHONE\",\"otp\":\"1234\"}"
curl -s -X POST "$BASE_URL/verifyotp" \
  -H "Content-Type: application/json" \
  -d "{\"phone\":\"$PHONE\",\"otp\":\"1234\"}" | jq '.'
echo ""

echo "=========================================="
echo "Test complete!"
echo "=========================================="
