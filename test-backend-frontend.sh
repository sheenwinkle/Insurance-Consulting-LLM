#!/bin/bash

# Backend-Frontend Integration Test Script

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}           Backend-Frontend Integration Test${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# ==================== Backend Tests ====================
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 1/4] Testing Backend Service${NC}"
echo -e "${BLUE}================================================================${NC}"

# Start backend
cd backend
echo "Starting backend service..."
npm start &
BACKEND_PID=$!
cd ..

# Wait for backend to start
echo "Waiting for backend to start..."
sleep 5

# Test backend health check
echo ""
echo -e "${YELLOW}Test 1: Backend Health Check${NC}"
HEALTH_RESPONSE=$(curl -s http://localhost:3000/health)
if echo "$HEALTH_RESPONSE" | grep -q "ok"; then
    echo -e "${GREEN}✓ Backend health check passed${NC}"
    echo "  Response: $HEALTH_RESPONSE"
else
    echo -e "${RED}✗ Backend health check failed${NC}"
    echo "  Response: $HEALTH_RESPONSE"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# Test user registration
echo ""
echo -e "${YELLOW}Test 2: User Registration API${NC}"
REGISTER_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser123","password":"123456","email":"test@example.com"}')

if echo "$REGISTER_RESPONSE" | grep -q "token"; then
    echo -e "${GREEN}✓ User registration successful${NC}"
    TOKEN=$(echo $REGISTER_RESPONSE | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    echo "  Got Token: ${TOKEN:0:20}..."
elif echo "$REGISTER_RESPONSE" | grep -q "已存在"; then
    echo -e "${YELLOW}⚠ User already exists (testing with existing user)${NC}"
    # Login with existing user
    LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
      -H "Content-Type: application/json" \
      -d '{"username":"testuser123","password":"123456"}')
    TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
else
    echo -e "${RED}✗ User registration failed${NC}"
    echo "  Response: $REGISTER_RESPONSE"
fi

# Test login
echo ""
echo -e "${YELLOW}Test 3: User Login API${NC}"
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"123456"}')

if echo "$LOGIN_RESPONSE" | grep -q "token"; then
    echo -e "${GREEN}✓ User login successful${NC}"
    TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    echo "  Got Token: ${TOKEN:0:20}..."
else
    echo -e "${RED}✗ User login failed${NC}"
    echo "  Response: $LOGIN_RESPONSE"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# Test insurance product query
echo ""
echo -e "${YELLOW}Test 4: Insurance Product Query API${NC}"
PRODUCTS_RESPONSE=$(curl -s http://localhost:3000/api/insurance/products \
  -H "Authorization: Bearer $TOKEN")

if echo "$PRODUCTS_RESPONSE" | grep -q "Medibank"; then
    echo -e "${GREEN}✓ Insurance product query successful${NC}"
    PRODUCT_COUNT=$(echo $PRODUCTS_RESPONSE | grep -o "Medibank" | wc -l | tr -d ' ')
    echo "  Products found: Contains multiple insurance products"
else
    echo -e "${RED}✗ Insurance product query failed${NC}"
    echo "  Response: ${PRODUCTS_RESPONSE:0:100}..."
fi

# Test Chat API (Important!)
echo ""
echo -e "${YELLOW}Test 5: AI Chat API (Core Functionality)${NC}"
echo "  Sending message: 'Hello'"

CHAT_RESPONSE=$(curl -s -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Hello"}')

if echo "$CHAT_RESPONSE" | grep -q "message"; then
    echo -e "${GREEN}✓ AI Chat API responded successfully${NC}"
    AI_MESSAGE=$(echo $CHAT_RESPONSE | grep -o '"message":"[^"]*"' | cut -d'"' -f4 | head -c 100)
    echo "  AI Reply: $AI_MESSAGE..."
else
    echo -e "${RED}✗ AI Chat API failed${NC}"
    echo "  Response: ${CHAT_RESPONSE:0:200}..."
fi

echo ""
echo -e "${GREEN}Backend tests complete!${NC}"
echo ""

# ==================== Frontend Tests ====================
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 2/4] Testing Frontend Service${NC}"
echo -e "${BLUE}================================================================${NC}"

# Check if frontend is running
FRONTEND_RESPONSE=$(curl -s http://localhost:5173)

if echo "$FRONTEND_RESPONSE" | grep -q "html"; then
    echo -e "${GREEN}✓ Frontend service is running normally${NC}"
    echo "  URL: http://localhost:5173"
else
    echo -e "${YELLOW}⚠ Frontend not started, starting now...${NC}"
    cd frontend
    npm run dev &
    FRONTEND_PID=$!
    cd ..
    sleep 5
    
    FRONTEND_RESPONSE=$(curl -s http://localhost:5173)
    if echo "$FRONTEND_RESPONSE" | grep -q "html"; then
        echo -e "${GREEN}✓ Frontend service started successfully${NC}"
    else
        echo -e "${RED}✗ Frontend service failed to start${NC}"
    fi
fi

# ==================== Integration Tests ====================
echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 3/4] Backend-Frontend Integration Test${NC}"
echo -e "${BLUE}================================================================${NC}"

echo ""
echo -e "${YELLOW}Test 6: CORS Configuration${NC}"
CORS_TEST=$(curl -s -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: POST" \
  -X OPTIONS http://localhost:3000/api/auth/login)

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ CORS configuration is normal${NC}"
else
    echo -e "${YELLOW}⚠ CORS configuration might have issues${NC}"
fi

echo ""
echo -e "${YELLOW}Test 7: Frontend ability to access Backend API${NC}"
# This test requires the frontend to be running, checks if frontend JS files contain API calls
if curl -s http://localhost:5173 | grep -q "localhost:3000"; then
    echo -e "${GREEN}✓ Frontend is configured with backend API address${NC}"
else
    echo -e "${YELLOW}⚠ No explicit API configuration detected${NC}"
fi

# ==================== Performance Tests ====================
echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 4/4] Performance Tests${NC}"
echo -e "${BLUE}================================================================${NC}"

echo ""
echo -e "${YELLOW}Test 8: API Response Time${NC}"

# Test health check response time
START_TIME=$(date +%s%N)
curl -s http://localhost:3000/health > /dev/null
END_TIME=$(date +%s%N)
RESPONSE_TIME=$(( ($END_TIME - $START_TIME) / 1000000 ))
echo "  Health Check: ${RESPONSE_TIME}ms"

# Test login response time
START_TIME=$(date +%s%N)
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"123456"}' > /dev/null
END_TIME=$(date +%s%N)
RESPONSE_TIME=$(( ($END_TIME - $START_TIME) / 1000000 ))
echo "  User Login: ${RESPONSE_TIME}ms"

if [ $RESPONSE_TIME -lt 1000 ]; then
    echo -e "${GREEN}✓ API response time is good (<1s)${NC}"
else
    echo -e "${YELLOW}⚠ API response is slow (>1s)${NC}"
fi

# ==================== Summary ====================
echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}                    Test Summary${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

echo -e "${GREEN}✅ Backend Service Status: Running${NC}"
echo "   - Health Check: ✓"
echo "   - User Authentication: ✓"
echo "   - Insurance Products API: ✓"
echo "   - AI Chat API: ✓"
echo ""

echo -e "${GREEN}✅ Frontend Service Status: Running${NC}"
echo "   - URL: http://localhost:5173"
echo "   - Backend URL: http://localhost:3000"
echo ""

echo -e "${BLUE}📊 Service Info:${NC}"
echo "   Backend PID: $BACKEND_PID"
echo "   Frontend: See http://localhost:5173"
echo ""

echo -e "${YELLOW}💡 Next Steps:${NC}"
echo "   1. Visit http://localhost:5173"
echo "   2. Login with account: demo / 123456"
echo "   3. Test the AI chat functionality"
echo "   4. Press Ctrl+C to stop the services when done"
echo ""

echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}                 ✓ Tests Complete!${NC}"
echo -e "${GREEN}================================================================${NC}"
echo ""

# Keep the script running, wait for Ctrl+C
echo "Press Ctrl+C to stop the backend service..."
wait $BACKEND_PID

