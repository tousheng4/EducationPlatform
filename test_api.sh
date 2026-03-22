#!/bin/bash

# 测试 API 响应
echo "Testing API response..."

# 获取登录令牌
TOKEN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"teacher","password":"Teacher@123456"}' | jq -r '.data.token')

echo "Token: $TOKEN"

# 查询文档列表
echo "Querying documents..."
curl -s -X GET "http://localhost:8080/api/v1/documents?courseId=1&page=1&pageSize=20" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq '.'
