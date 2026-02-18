# 弹幕侦探 - 后端接口文档

本文档描述前端项目所需的后端 REST API 与 WebSocket 接口，供后端开发对接使用。
这是一个基于node.js的后端项目，我的数据库连接方式是：mongodb://root:wjh8cgnk@live-bullet-screen-analysis-mongodb.ns-8h6t0mqs.svc:27017
**基础约定**
- 所有 REST 接口建议以 `/api` 为前缀
- 请求/响应除导出接口外均为 JSON，`Content-Type: application/json`
- 错误时建议返回合适 HTTP 状态码（如 400、404、500）及 JSON 错误信息

---

## 一、REST API 列表

| 序号 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 1 | POST | `/api/analyze` | 提交直播间地址，发起弹幕分析 |
| 2 | GET | `/api/stream/:liveId` | 获取直播流/直播间信息 |
| 3 | GET | `/api/bullets/:liveId` | 获取指定直播间的弹幕列表（分页） |
| 4 | GET | `/api/export` | 导出分析报告（CSV） |
| 5 | POST | `/api/feedback` | 提交用户反馈 |

---

## 二、接口详细说明

### 1. 提交分析 - POST /api/analyze

**功能**：用户输入直播间地址后，后端解析并执行弹幕分析，返回分析结果摘要。

**请求**
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "liveUrl": "https://live.bilibili.com/123456"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| liveUrl | string | 是 | 直播间完整 URL，支持 Bilibili、抖音、快手等 |

**成功响应**（HTTP 200）
```json
{
  "analysisId": "uuid 或唯一字符串",
  "liveId": "直播间 ID，如 123456",
  "liveUrl": "https://live.bilibili.com/123456",
  "conclusion": "总体结论文本，如：未发现明显虚假弹幕风险 / 存在一定虚假弹幕风险",
  "clusters": ["聚类1描述", "聚类2描述"],
  "suspiciousAccounts": ["账号A", "账号B"],
  "ipDistribution": {
    "北京": 120,
    "上海": 80,
    "广东": 95
  }
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| analysisId | string | 本次分析唯一 ID，后续导出、反馈会用到 |
| liveId | string | 直播间 ID，用于拉流、弹幕等接口 |
| liveUrl | string | 原始直播间 URL |
| conclusion | string | 分析结论文案，前端会据此判断是否“可疑”（含“风险”“虚假”等关键词会高亮） |
| clusters | string[] | 文本聚类/主题摘要，可为空数组 |
| suspiciousAccounts | string[] | 可疑账号列表，可为空数组 |
| ipDistribution | object | IP 地域分布，key 为地区名，value 为数量，用于饼图 |

**错误响应**
- `400`: 请求参数错误（如 liveUrl 无效）
- `500`: 服务端分析失败

前端会根据 `response.ok` 判断成功与否，失败时提示“分析请求失败”。

---

### 2. 获取直播流信息 - GET /api/stream/:liveId

**功能**：根据直播 ID 获取直播间信息，用于结果页展示直播画面与在线人数。

**请求**
- **Method**: `GET`
- **路径参数**: `liveId` — 直播间 ID（与 `/api/analyze` 返回的 `liveId` 一致）

**示例**: `GET /api/stream/123456`

**成功响应**（HTTP 200）
```json
{
  "title": "直播间标题",
  "embedUrl": "https://xxx/embed/123456",
  "viewers": 10000
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 直播间标题，无 embed 时作占位文案 |
| embedUrl | string | 否 | 可嵌入 iframe 的直播地址；无则前端不播流，只显示标题 |
| viewers | number | 否 | 当前在线人数，用于展示“X 人在线” |

**说明**：前端仅在 `response.ok` 时解析 JSON 并展示；失败或不返回则不显示直播卡片。

---

### 3. 获取弹幕列表 - GET /api/bullets/:liveId

**功能**：获取指定直播间的弹幕列表，用于结果页“实时弹幕流”初始数据（后续由 WebSocket 推送增量）。

**请求**
- **Method**: `GET`
- **路径参数**: `liveId` — 直播间 ID
- **Query**:
  - `limit`（可选，默认 20）：返回条数

**示例**: `GET /api/bullets/123456?limit=20`

**成功响应**（HTTP 200）
```json
{
  "bullets": [
    {
      "id": "弹幕唯一ID",
      "content": "弹幕内容",
      "sender": "发送者昵称",
      "timestamp": "2025-01-30T12:00:00.000Z",
      "isSuspicious": false
    }
  ]
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| bullets | array | 弹幕列表，按时间倒序（最新在前）更符合前端展示 |
| bullets[].id | string | 单条弹幕唯一标识 |
| bullets[].content | string | 弹幕正文 |
| bullets[].sender | string | 发送者昵称/ID |
| bullets[].timestamp | string | ISO 8601 时间，前端用 `new Date(bullet.timestamp).toLocaleTimeString('zh-CN')` 展示 |
| bullets[].isSuspicious | boolean | 是否标记为可疑/虚假弹幕，前端会高亮 |

若无数据，返回 `{ "bullets": [] }` 即可。

---

### 4. 导出分析报告 - GET /api/export

**功能**：根据分析 ID 导出 CSV 格式报告，供用户下载。

**请求**
- **Method**: `GET`
- **Query**:
  - `analysisId`（必填）：分析任务 ID，来自 `/api/analyze` 的 `analysisId`

**示例**: `GET /api/export?analysisId=xxx-xxx-xxx`

**成功响应**（HTTP 200）
- **Content-Type**: `text/csv` 或 `application/octet-stream`
- **Body**: 二进制 CSV 文件内容（前端用 `response.blob()` 接收并触发下载）
- 前端下载文件名：`analysis_${analysisId}.csv`

**错误响应**
- `404`: 无该 analysisId 对应报告
- `500`: 导出失败

前端通过 `response.ok` 判断，失败时提示“导出失败”。

---

### 5. 提交反馈 - POST /api/feedback

**功能**：用户对某次分析结果提交文字反馈与标签。

**请求**
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Body**:
```json
{
  "analysisId": "对应分析的 ID",
  "feedback": "用户输入的反馈正文",
  "tags": ["分析准确", "非常有用"]
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| analysisId | string | 是 | 分析 ID |
| feedback | string | 是 | 反馈内容，前端限制约 500 字 |
| tags | string[] | 是 | 标签列表，可选值见下方 |

**前端可选标签**：`分析准确`、`分析有误`、`改进建议`、`非常有用`、`需要更多证据`。  
其中“分析准确”与“分析有误”在前端互斥，仅会选其一。

**成功响应**（HTTP 200）
- Body 可为空或简单 JSON，如 `{ "ok": true }`。前端只判断 `response.ok`。

**错误响应**
- `400`: 参数错误（如缺少 analysisId、feedback）
- `500`: 提交失败

---

## 三、WebSocket（Socket.IO）

前端使用 **Socket.IO 客户端**，与页面同源（`window.location.origin`）连接。

**连接**
- URL: 与前端同源（例如 `wss://your-domain.com`）
- Transports: `['websocket', 'polling']`

**客户端 → 服务端**
- 事件名：`subscribe`
- 载荷：
```json
{
  "liveUrl": "https://live.bilibili.com/123456"
}
```
- 说明：用户进入结果页并带有 `liveUrl` 时，连接成功后发送一次，表示订阅该直播间的实时弹幕。

**服务端 → 客户端**
- 事件名：`bullet`
- 载荷：单条弹幕对象，与 REST 中 `bullets[]` 元素结构一致：
```json
{
  "id": "弹幕唯一ID",
  "content": "弹幕内容",
  "sender": "发送者昵称",
  "timestamp": "2025-01-30T12:00:00.000Z",
  "isSuspicious": false
}
```
- 说明：每推送一条弹幕就发一次 `bullet`，前端会插入到列表头部并最多保留 50 条。

**其它**
- 前端会监听 `error`、`disconnect`，仅做日志；无额外业务逻辑要求。

---

## 四、数据流小结

1. 用户输入 **liveUrl** → 调用 **POST /api/analyze** → 得到 **analysisId、liveId、结论、聚类、可疑账号、IP 分布**。
2. 结果页用 **liveId** 请求 **GET /api/stream/:liveId**（直播信息）、**GET /api/bullets/:liveId?limit=20**（弹幕列表）。
3. 同一结果页建立 **Socket.IO**，发送 **subscribe { liveUrl }**，接收 **bullet** 实时弹幕。
4. 用户点击导出 → **GET /api/export?analysisId=xxx** → 返回 CSV 文件。
5. 用户提交反馈 → **POST /api/feedback**（analysisId、feedback、tags）。

---

## 五、附录：前端使用的字段速查

**分析结果（/api/analyze 响应）**
- `analysisId`、`liveId`、`liveUrl`、`conclusion`、`clusters[]`、`suspiciousAccounts[]`、`ipDistribution{}`

**直播流（/api/stream/:liveId 响应）**
- `title`、`embedUrl`、`viewers`

**单条弹幕（/api/bullets 与 WebSocket bullet）**
- `id`、`content`、`sender`、`timestamp`（ISO 8601）、`isSuspicious`

文档版本：1.0  
最后更新：2025-01-30
