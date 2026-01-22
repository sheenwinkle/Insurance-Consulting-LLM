#!/bin/bash

# Set color output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}           Australian Health Insurance AI Recommendation System - Starting...${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}[ERROR] Node.js not detected!${NC}"
    echo "Please install Node.js 18+ first: https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}[CHECK] Node.js version:${NC}"
node --version
echo ""

# Create data directory
mkdir -p backend/data

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 1/4] Installing backend dependencies...${NC}"
echo -e "${BLUE}================================================================${NC}"
cd backend
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies, please wait..."
    npm install --silent
    if [ $? -ne 0 ]; then
        echo -e "${RED}[ERROR] Backend dependency installation failed!${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ Backend dependencies installed successfully${NC}"
else
    echo -e "${GREEN}✓ Backend dependencies already exist, skipping installation${NC}"
fi
echo ""

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 2/4] Initializing database...${NC}"
echo -e "${BLUE}================================================================${NC}"
if [ ! -f "data/insurance.db" ]; then
    echo "Seeding database with sample data..."
    npm run seed
    if [ $? -ne 0 ]; then
        echo -e "${YELLOW}[WARNING] Database initialization failed, but continuing startup...${NC}"
    else
        echo -e "${GREEN}✓ Database initialized successfully${NC}"
    fi
else
    echo -e "${GREEN}✓ Database already exists, skipping initialization${NC}"
fi
echo ""

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 3/4] Starting backend service...${NC}"
echo -e "${BLUE}================================================================${NC}"
npm start &
BACKEND_PID=$!
echo -e "${GREEN}✓ Backend service started (PID: $BACKEND_PID, http://localhost:3000)${NC}"
cd ..
sleep 3

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[Step 4/4] Starting frontend service...${NC}"
echo -e "${BLUE}================================================================${NC}"
cd frontend
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies, please wait..."
    npm install --silent
    if [ $? -ne 0 ]; then
        echo -e "${RED}[ERROR] Frontend dependency installation failed!${NC}"
        kill $BACKEND_PID
        exit 1
    fi
    echo -e "${GREEN}✓ Frontend dependencies installed successfully${NC}"
else
    echo -e "${GREEN}✓ Frontend dependencies already exist, skipping installation${NC}"
fi
echo ""

npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}✓ Frontend service started (PID: $FRONTEND_PID, http://localhost:5173)${NC}"
cd ..

sleep 3

echo ""
echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}                   ✓ System started successfully!${NC}"
echo -e "${GREEN}================================================================${NC}"
echo ""
echo "  Frontend URL: http://localhost:5173"
echo "  Backend URL: http://localhost:3000"
echo ""
echo "  Test Account:"
echo "  Username: demo"
echo "  Password: 123456"
echo ""
echo -e "${GREEN}================================================================${NC}"
echo ""

# Automatically open browser on Mac
if [[ "$OSTYPE" == "darwin"* ]]; then
    sleep 2
    open http://localhost:5173
# Try to open browser on Linux
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    sleep 2
    if command -v xdg-open &> /dev/null; then
        xdg-open http://localhost:5173
    fi
fi

echo "Press Ctrl+C to stop all services..."
echo ""

# Wait for user interrupt
trap "echo ''; echo 'Stopping services...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Services stopped'; exit 0" INT

# Keep the script running
wait
