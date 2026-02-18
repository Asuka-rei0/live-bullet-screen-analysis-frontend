#!/bin/bash
# 用法: ./scripts/push-to-github.sh https://github.com/用户名/仓库名.git
# 在项目根目录执行

set -e

REPO_URL="${1:-}"

if [ -z "$REPO_URL" ]; then
  echo "用法: $0 <GitHub 仓库地址>"
  echo "示例: $0 https://github.com/your-username/danmu-detective.git"
  exit 1
fi

# 提交前需配置 Git 用户信息（仅首次或未配置时）
need_config=0
if ! git config --get user.email &>/dev/null; then need_config=1; fi
if ! git config --get user.name &>/dev/null; then need_config=1; fi
if [ "$need_config" -eq 1 ]; then
  echo "请先配置 Git 用户信息（用于提交记录）："
  echo ""
  echo "  git config --global user.email \"你的邮箱@example.com\""
  echo "  git config --global user.name \"你的名字或 GitHub 用户名\""
  echo ""
  echo "仅在本仓库生效可去掉 --global。配置完成后请重新执行本脚本。"
  exit 1
fi

if [ ! -d ".git" ]; then
  echo "初始化 Git 仓库..."
  git init
  git add .
  git commit -m "chore: 弹幕侦探项目初始化，含前端与后端"
  git branch -M main
else
  git add .
  if git diff --staged --quiet 2>/dev/null && git diff --quiet 2>/dev/null; then
    echo "工作区无新变更，仅执行推送。"
  else
    git commit -m "${2:-chore: 更新项目}" || true
  fi
  git branch -M main 2>/dev/null || true
fi

if ! git remote get-url origin 2>/dev/null; then
  git remote add origin "$REPO_URL"
  echo "已添加远程 origin: $REPO_URL"
else
  echo "远程 origin 已存在: $(git remote get-url origin)"
  read -p "是否改为 $REPO_URL ? [y/N] " -n 1 -r
  echo
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    git remote set-url origin "$REPO_URL"
  fi
fi

# 若远程已有提交（如创建仓库时勾选了 README），先拉取再推送
if git ls-remote --exit-code origin main &>/dev/null; then
  echo "拉取远程 main 并变基..."
  git pull origin main --rebase
fi

echo "推送到 origin main..."
git push -u origin main

echo "完成。请在 GitHub 仓库 Settings → Secrets 中配置 ACR 等密钥后，在 Actions 中运行前端部署 workflow。"
