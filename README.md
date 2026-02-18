# 弹幕侦探

本仓库包含前端（`frontend/`）与后端 API。

## 后端 API

基于 Node.js 的后端服务，提供 REST API 与 WebSocket（Socket.IO）接口，对接 [api.md](./api.md) 中的接口规范。

## 技术栈

- **Node.js** + **Express**：REST API
- **MongoDB** + **Mongoose**：数据存储
- **Socket.IO**：实时弹幕推送

## 环境要求

- Node.js 18+
- MongoDB（连接串见下方配置）

## 配置

可通过环境变量覆盖默认配置：

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `MONGO_URI` | MongoDB 连接串 | 见 [server/config.js](server/config.js) |
| `PORT` | 服务监听端口 | `3000` |

复制并编辑示例配置（可选）：

```bash
cp .env.example .env
```

## 安装与运行

```bash
# 安装依赖
npm install

# 写入种子数据（可选，便于联调）
npm run seed

# 启动服务
npm start
```

开发时使用监听文件变化自动重启：

```bash
npm run dev
```

**抖音直播弹幕抓取（可选）**：需额外安装 Python 环境与 DouyinLiveWebFetcher，详见 [server/douyin/README.md](server/douyin/README.md)。

服务默认地址：`http://localhost:3000`  
健康检查：`GET /health`  
REST 接口前缀：`/api`

## 接口一览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/analyze` | 提交直播间地址，发起弹幕分析 |
| GET | `/api/stream/:liveId` | 获取直播流/直播间信息 |
| GET | `/api/bullets/:liveId` | 获取弹幕列表（支持 `?limit=20`） |
| GET | `/api/export?analysisId=xxx` | 导出分析报告（CSV） |
| POST | `/api/feedback` | 提交用户反馈 |

WebSocket（Socket.IO）与页面同源连接，客户端发送 `subscribe`（载荷 `{ liveUrl }`），服务端通过 `bullet` 事件推送单条弹幕。详见 [api.md](./api.md)。

## 项目结构

```
server/
├── config.js           # 配置（端口、Mongo 连接、API 前缀）
├── index.js            # 入口：Express + Socket.IO 挂载与启动
├── db/
│   └── connection.js   # MongoDB 连接
├── models/             # Mongoose 模型（Analysis, Stream, Bullet, Feedback）
├── routes/             # REST 路由（analyze, stream, bullets, export, feedback）
├── services/
│   └── analyzeService.js  # 分析逻辑（解析 liveUrl、执行分析、落库）
├── socket/
│   └── bulletHandler.js  # Socket.IO：subscribe、bullet 推送
└── seed.js             # 种子脚本（npm run seed）
```

## 文档

接口请求/响应格式、错误码、WebSocket 约定等以 [api.md](./api.md) 为准。
