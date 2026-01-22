#!/bin/bash

# Local CI Test Script
# Runs all code quality checks and tests

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}           Starting local CI checks...${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Record failed tests
FAILED_TESTS=()

# ==================== Backend Checks ====================
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[1/6] Backend - Code Style Check (ESLint)${NC}"
echo -e "${BLUE}================================================================${NC}"
cd backend
if npm run lint; then
    echo -e "${GREEN}✓ Backend ESLint check passed${NC}"
else
    echo -e "${RED}✗ Backend ESLint check failed${NC}"
    FAILED_TESTS+=("Backend ESLint")
fi
echo ""

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[2/6] Backend - Unit Tests (Jest)${NC}"
echo -e "${BLUE}================================================================${NC}"
if npm test -- --passWithNoTests; then
    echo -e "${GREEN}✓ Backend unit tests passed${NC}"
else
    echo -e "${RED}✗ Backend unit tests failed${NC}"
    FAILED_TESTS+=("Backend Tests")
fi
echo ""

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[3/6] Backend - Security Scan (npm audit)${NC}"
echo -e "${BLUE}================================================================${NC}"
if npm audit --audit-level=high; then
    echo -e "${GREEN}✓ No high-severity vulnerabilities in backend${NC}"
else
    echo -e "${YELLOW}⚠ Security vulnerabilities found in backend (may not affect usage)${NC}"
fi
echo ""

# ==================== Frontend Checks ====================
cd ../frontend

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[4/6] Frontend - Code Style Check (ESLint)${NC}"
echo -e "${BLUE}================================================================${NC}"
if npm run lint; then
    echo -e "${GREEN}✓ Frontend ESLint check passed${NC}"
else
    echo -e "${RED}✗ Frontend ESLint check failed${NC}"
    FAILED_TESTS+=("Frontend ESLint")
fi
echo ""

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[5/6] Frontend - Unit Tests (Vitest)${NC}"
echo -e "${BLUE}================================================================${NC}"
if npm test -- --run; then
    echo -e "${GREEN}✓ Frontend unit tests passed${NC}"
else
    echo -e "${RED}✗ Frontend unit tests failed${NC}"
    FAILED_TESTS+=("Frontend Tests")
fi
echo ""

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}[6/6] Frontend - Production Build Check${NC}"
echo -e "${BLUE}================================================================${NC}"
if npm run build; then
    echo -e "${GREEN}✓ Frontend build successful${NC}"
else
    echo -e "${RED}✗ Frontend build failed${NC}"
    FAILED_TESTS+=("Frontend Build")
fi
echo ""

# ==================== Summary ====================
cd ..
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}                    CI Checks Complete${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

if [ ${#FAILED_TESTS[@]} -eq 0 ]; then
    echo -e "${GREEN}✓✓✓ All checks passed! Ready to commit. ✓✓✓${NC}"
    echo ""
    exit 0
else
    echo -e "${RED}✗✗✗ The following checks failed:${NC}"
    for test in "${FAILED_TESTS[@]}"; do
        echo -e "${RED}  - $test${NC}"
    done
    echo ""
    echo -e "${YELLOW}Please fix the issues above before committing.${NC}"
    echo ""
    exit 1
fi

