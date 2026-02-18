#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV_DIR="$SCRIPT_DIR/venv"

if [ -d "$VENV_DIR" ]; then
    echo "虚拟环境已存在: $VENV_DIR"
else
    echo "创建虚拟环境..."
    python3 -m venv "$VENV_DIR"
fi

echo "激活虚拟环境并安装依赖..."
source "$VENV_DIR/bin/activate"
pip install --upgrade pip

# 安装基础依赖
pip install aiohttp>=3.9.0 brotli>=1.1.0 pure-protobuf>=3.1.2

# 从 GitHub 安装 blivedm
echo "从 GitHub 安装 blivedm..."
pip install git+https://github.com/xfgryujk/blivedm.git

echo ""
echo "安装完成！"
echo "使用方法："
echo "  source $VENV_DIR/bin/activate  # 激活虚拟环境"
echo "  python fetcher.py <room_id>    # 运行弹幕抓取"
