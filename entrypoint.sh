#!/bin/bash
4set -e

# 环境：development | production，支持 Sealos 等通过 APP_ENV 或首个参数传入
app_env=${1:-${APP_ENV:-production}}

echo "Environment: $app_env"

# 安装依赖
echo "Installing dependencies..."
npm install

# 启动后端服务（弹幕侦探 API：REST + WebSocket）
if [ "$app_env" = "production" ] || [ "$app_env" = "prod" ]; then
    echo "Starting production server..."
    export NODE_ENV=production
    exec node server/index.js
else
    echo "Starting development server..."
    export NODE_ENV=development
    exec node server/index.js
fi
