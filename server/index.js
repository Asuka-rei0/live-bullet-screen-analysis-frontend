const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const config = require('./config');
const { connect: connectDb } = require('./db/connection');

const analyzeRouter = require('./routes/analyze');
const streamRouter = require('./routes/stream');
const bulletsRouter = require('./routes/bullets');
const exportRouter = require('./routes/export');
const feedbackRouter = require('./routes/feedback');
const { registerSocketHandlers } = require('./socket/bulletHandler');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: true },
  transports: ['websocket', 'polling'],
});

global.io = io;

app.use(cors());
app.use(express.json());
app.use(config.apiPrefix + '/analyze', analyzeRouter);
app.use(config.apiPrefix + '/stream', streamRouter);
app.use(config.apiPrefix + '/bullets', bulletsRouter);
app.use(config.apiPrefix + '/export', exportRouter);
app.use(config.apiPrefix + '/feedback', feedbackRouter);

app.get('/', (req, res) => {
  res.json({
    name: '弹幕侦探 API',
    version: '1.0.0',
    health: '/health',
    api: config.apiPrefix,
  });
});

app.get('/health', (req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

registerSocketHandlers(io);

async function start() {
  await connectDb();
  server.listen(config.port, () => {
    console.log(`服务已启动: http://localhost:${config.port}`);
    console.log(`REST 前缀: ${config.apiPrefix}`);
  });
}

start().catch((err) => {
  console.error('启动失败:', err);
  process.exit(1);
});
