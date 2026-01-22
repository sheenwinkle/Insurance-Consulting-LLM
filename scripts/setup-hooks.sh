#!/bin/bash

# Git Hooks 安装脚本
# 将 pre-commit hook 复制到 .git/hooks/ 目录

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  安装 Git Hooks...${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 检查是否在项目根目录
if [ ! -d ".git" ]; then
    echo -e "${YELLOW}错误: 请在项目根目录运行此脚本${NC}"
    exit 1
fi

# 复制 pre-commit hook
echo -e "${YELLOW}[1/2] 安装 pre-commit hook...${NC}"
cp scripts/hooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
echo -e "${GREEN}✓ Pre-commit hook 已安装${NC}"
echo ""

# 验证安装
echo -e "${YELLOW}[2/2] 验证安装...${NC}"
if [ -x ".git/hooks/pre-commit" ]; then
    echo -e "${GREEN}✓ Hook 文件存在且可执行${NC}"
else
    echo -e "${YELLOW}⚠ Hook 文件不可执行，尝试修复...${NC}"
    chmod +x .git/hooks/pre-commit
fi
echo ""

echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✓ Git Hooks 安装完成！${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${YELLOW}说明:${NC}"
echo "  - Pre-commit hook 会在每次提交前自动检查代码"
echo "  - 检查内容: ESLint + 单元测试"
echo "  - 详细文档: PRE_COMMIT_HOOK.md"
echo ""
echo -e "${YELLOW}测试:${NC}"
echo "  运行以下命令测试 hook 是否生效："
echo "  $ git commit --dry-run"
echo ""

