#!/bin/bash
# 安装抖音弹幕抓取依赖
set -e
cd "$(dirname "$0")"

VENV_DIR="venv"
echo "=== 安装抖音弹幕抓取 ==="

# 创建虚拟环境（如不存在）
if [ ! -d "$VENV_DIR" ]; then
  echo "创建 Python 虚拟环境..."
  python3 -m venv "$VENV_DIR"
fi

# 激活虚拟环境并安装依赖
source "$VENV_DIR/bin/activate"
pip install --upgrade pip
pip install -r requirements.txt

# 克隆 DouyinLiveWebFetcher
if [ ! -d "lib" ]; then
  echo "克隆 DouyinLiveWebFetcher..."
  git clone --depth 1 https://github.com/saermart/DouyinLiveWebFetcher.git lib
  cd lib
  pip install -r requirements.txt
  cd ..
fi

echo "=== 安装完成 ==="
echo "使用时请激活虚拟环境: source $PWD/venv/bin/activate"
