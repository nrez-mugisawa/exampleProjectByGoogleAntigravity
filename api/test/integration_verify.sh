#!/bin/bash
API_URL="http://localhost:3000"

echo "1. Registering new user..."
REGISTER_RES=$(curl -s -X POST $API_URL/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user3@example.com", "password": "password123"}')
echo $REGISTER_RES | jq .

echo -e "\n2. Logging in..."
LOGIN_RES=$(curl -s -X POST $API_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user3@example.com", "password": "password123"}')
echo $LOGIN_RES | jq .

ACCESS_TOKEN=$(echo $LOGIN_RES | jq -r '.data.accessToken')
REFRESH_TOKEN=$(echo $LOGIN_RES | jq -r '.data.refreshToken')

echo -e "\n3. Verifying access (Protected)..."
curl -s -X GET $API_URL/api/auth/verify \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq .

echo -e "\n4. Testing RBAC (Feature A - Should succeed for USER)..."
curl -s -X GET $API_URL/api/auth/test-feature-a \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq .

echo -e "\n5. Testing RBAC (Feature B - Should fail for USER)..."
curl -s -X GET $API_URL/api/auth/test-feature-b \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq .

echo -e "\n6. Refreshing Token..."
curl -s -X POST $API_URL/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}" | jq .

echo -e "\n7. Logging out..."
curl -s -X POST $API_URL/api/auth/logout \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq .

echo -e "\n8. Trying to refresh again (Should fail after logout)..."
curl -s -X POST $API_URL/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}" | jq .
