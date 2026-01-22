#!/bin/bash

# Security Check Script - Run this script before committing to check for sensitive information leaks

echo "========================================"
echo "  Pre-commit Security Check"
echo "========================================"
echo ""

# Color definitions
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

errors=0
warnings=0

# Check 1: Search for possible API Keys
echo "[Check 1] Searching for possible API Keys..."
if grep -r "sk-proj-" --exclude-dir=node_modules --exclude-dir=.git --exclude="*.sh" --exclude="*.md" . | grep -v "YOUR_OPENAI_API_KEY_HERE" | grep -v "你的" | grep -v "your" > /dev/null; then
    echo -e "${RED}✗ Possible real API Key found!${NC}"
    echo "Location:"
    grep -rn "sk-proj-" --exclude-dir=node_modules --exclude-dir=.git --exclude="*.sh" --exclude="*.md" . | grep -v "YOUR_OPENAI_API_KEY_HERE" | grep -v "你的" | grep -v "your"
    errors=$((errors+1))
else
    echo -e "${GREEN}✓ No real API Key found${NC}"
fi
echo ""

# Check 2: Check if .env file exists
echo "[Check 2] Checking .env file..."
if [ -f "backend/.env" ]; then
    echo -e "${YELLOW}⚠ Found backend/.env file (NOTE: This is expected for the demo setup).${NC}"
    warnings=$((warnings+1))
else
    echo -e "${GREEN}✓ backend/.env file does not exist.${NC}"
fi
echo ""

# Check 3: Check default values in config.js
echo "[Check 3] Checking config.js default values..."
if grep -q "YOUR_OPENAI_API_KEY_HERE" backend/src/config.js; then
    echo -e "${GREEN}✓ config.js uses a placeholder${NC}"
elif grep -q "sk-proj-" backend/src/config.js | grep -v "你的" | grep -v "your"; then
    echo -e "${RED}✗ config.js may contain a real API Key!${NC}"
    errors=$((errors+1))
else
    echo -e "${YELLOW}⚠ config.js configuration unknown, please check manually${NC}"
    warnings=$((warnings+1))
fi
echo ""

# Check 5: Search for sensitive words like 'password'
echo "[Check 5] Searching for other sensitive information..."
sensitive_found=0
if grep -r "password.*=.*['\"][^'\"]*['\"]" --exclude-dir=node_modules --exclude-dir=.git --exclude="*.sh" --exclude="*.md" . | grep -v "password.*123456" | grep -v "password.*demo" | grep -v "inputPassword" | grep -v "hashedPassword" | grep -v "process.env" > /dev/null; then
    echo -e "${YELLOW}⚠ Possible hardcoded password found${NC}"
    sensitive_found=1
    warnings=$((warnings+1))
fi

if grep -r "JWT_SECRET.*=.*['\"][^'\"]*['\"]" --exclude-dir=node_modules --exclude-dir=.git --exclude="*.sh" --exclude="*.md" . | grep -v "demo-jwt-secret" | grep -v "your-jwt-secret" | grep -v "process.env" > /dev/null; then
    echo -e "${YELLOW}⚠ Possible hardcoded JWT secret found${NC}"
    sensitive_found=1
    warnings=$((warnings+1))
fi

if [ $sensitive_found -eq 0 ]; then
    echo -e "${GREEN}✓ No other sensitive information found${NC}"
fi
echo ""

# Check 6: Check database file
echo "[Check 6] Checking database file..."
if [ -f "backend/data/insurance.db" ]; then
    if grep -q "\.db" .gitignore; then
        echo -e "${GREEN}✓ Database file exists and is in .gitignore${NC}"
    else
        echo -e "${YELLOW}⚠ Database file exists but is not in .gitignore${NC}"
        warnings=$((warnings+1))
    fi
else
    echo -e "${GREEN}✓ Database file does not exist (or is ignored)${NC}"
fi
echo ""

# Summary
echo "========================================"
echo "  Check Complete"
echo "========================================"
echo -e "Errors: ${RED}${errors}${NC}"
echo -e "Warnings: ${YELLOW}${warnings}${NC}"
echo ""

if [ $errors -gt 0 ]; then
    echo -e "${RED}❌ Found ${errors} errors, please fix them before committing!${NC}"
    exit 1
elif [ $warnings -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Found ${warnings} warnings, please check${NC}"
    echo ""
    echo "Continue with commit? (y/n)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        echo "Cancelled"
        exit 1
    fi
fi

echo -e "${GREEN}✅ Security check passed!${NC}"
echo ""
echo "Tips:"
echo "1. Double-check backend/src/config.js before committing"
echo "2. Confirm the .env file is not included in the zip archive"
echo "3. You can unzip the archive after creation to verify"
