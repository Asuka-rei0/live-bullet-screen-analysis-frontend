const { v4: uuidv4 } = require('uuid');
const Bullet = require('../models/Bullet');
const analyzeService = require('../services/analyzeService');
const douyinFetcher = require('../services/douyinFetcher');
const bilibiliFetcher = require('../services/bilibiliFetcher');
const kuaishouFetcher = require('../services/kuaishouFetcher');
const taobaoFetcher = require('../services/taobaoFetcher');
const suspiciousDetector = require('../services/suspiciousDetector');

const subscriptionsByLiveId = new Map();

const analysisUpdateTimers = new Map();
const ANALYSIS_UPDATE_INTERVAL = 2000;

function getLiveIdFromUrl(liveUrl) {
  return analyzeService.parseLiveId(liveUrl);
}

function getPlatformFromUrl(liveUrl) {
  const parsed = analyzeService.parseLiveUrl(liveUrl);
  return parsed ? parsed.platform : null;
}

function broadcastAnalysisUpdate(io, liveId) {
  const analysis = suspiciousDetector.getRealtimeAnalysis(liveId);
  console.log(`[Socket] 推送 analysisUpdate 到 live:${liveId}`, analysis);
  io.to(`live:${liveId}`).emit('analysisUpdate', {
    type: 'realtimeAnalysis',
    data: analysis,
  });
}

function throttledBroadcastAnalysisUpdate(io, liveId) {
  if (analysisUpdateTimers.has(liveId)) {
    console.log(`[Socket] 节流: live:${liveId} 已有待执行的更新`);
    return;
  }

  console.log(`[Socket] 计划 ${ANALYSIS_UPDATE_INTERVAL}ms 后推送分析更新到 live:${liveId}`);
  const timer = setTimeout(() => {
    broadcastAnalysisUpdate(io, liveId);
    analysisUpdateTimers.delete(liveId);
  }, ANALYSIS_UPDATE_INTERVAL);

  analysisUpdateTimers.set(liveId, timer);
}

function startPlatformFetcher(platform, liveId, onBullet) {
  switch (platform) {
    case 'douyin':
      return douyinFetcher.startFetcher(liveId, onBullet);
    case 'bilibili':
      return bilibiliFetcher.startFetcher(liveId, onBullet);
    case 'kuaishou':
      return kuaishouFetcher.startFetcher(liveId, onBullet);
    case 'taobao':
      return taobaoFetcher.startFetcher(liveId, onBullet);
    default:
      console.warn(`[Socket] 不支持的平台: ${platform}`);
      return null;
  }
}

function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('subscribe', async (payload) => {
      const liveUrl = payload && payload.liveUrl;
      const parsed = analyzeService.parseLiveUrl(liveUrl);

      if (!parsed) {
        socket.emit('error', { message: '无效的直播间地址，支持：抖音、Bilibili、快手、淘宝' });
        return;
      }

      const { platform, liveId } = parsed;

      await socket.join(`live:${liveId}`);
      if (!subscriptionsByLiveId.has(liveId)) {
        subscriptionsByLiveId.set(liveId, new Set());
      }
      subscriptionsByLiveId.get(liveId).add(socket.id);
      socket._subscribedLiveId = liveId;
      socket._platform = platform;

      const initialAnalysis = suspiciousDetector.getRealtimeAnalysis(liveId);
      console.log(`[Socket] 新订阅 live:${liveId} (${platform}), 推送初始分析状态:`, initialAnalysis);
      socket.emit('analysisUpdate', {
        type: 'realtimeAnalysis',
        data: initialAnalysis,
      });

      const controller = startPlatformFetcher(platform, liveId, async (data) => {
          if (data.type === 'chat' && data.content) {
            try {
              await createAndBroadcastBullet(io, liveId, {
                content: data.content,
                sender: data.sender || '匿名',
                uid: data.uid || null,
                province: data.province || '',
                city: data.city || '',
              });
            } catch (err) {
              console.error(`[${platform}] createAndBroadcastBullet error:`, err);
            }
          }
        });
      if (controller) {
        socket._fetcherStop = controller.stop;
      }
    });

    socket.on('disconnect', () => {
      const liveId = socket._subscribedLiveId;
      if (socket._fetcherStop) {
        socket._fetcherStop();
      }
      if (liveId && subscriptionsByLiveId.has(liveId)) {
        subscriptionsByLiveId.get(liveId).delete(socket.id);
        if (subscriptionsByLiveId.get(liveId).size === 0) {
          subscriptionsByLiveId.delete(liveId);
          suspiciousDetector.clearCache(liveId);
          if (analysisUpdateTimers.has(liveId)) {
            clearTimeout(analysisUpdateTimers.get(liveId));
            analysisUpdateTimers.delete(liveId);
          }
        }
      }
    });
  });
}

function broadcastBullet(io, liveId, bulletDoc, detectionResult = null) {
  const payload = {
    id: bulletDoc.bulletId,
    content: bulletDoc.content,
    sender: bulletDoc.sender,
    uid: bulletDoc.uid,
    province: bulletDoc.province || '',
    city: bulletDoc.city || '',
    timestamp: bulletDoc.timestamp instanceof Date
      ? bulletDoc.timestamp.toISOString()
      : bulletDoc.timestamp,
    isSuspicious: !!bulletDoc.isSuspicious,
    detectionDetails: detectionResult ? {
      score: detectionResult.score,
      reasons: detectionResult.reasons,
    } : null,
  };
  io.to(`live:${liveId}`).emit('bullet', payload);
}

async function createAndBroadcastBullet(io, liveId, { content, sender, uid = null, province = '', city = '' }) {
  console.log(`[Socket] 收到弹幕 from ${sender} (uid: ${uid}): ${content.slice(0, 30)}...`);

  const bulletData = { content, sender, timestamp: new Date() };
  const detectionResult = suspiciousDetector.detectSuspiciousBullet(liveId, bulletData);
  console.log(`[Socket] 检测结果:`, detectionResult);

  const bulletId = uuidv4();
  const doc = {
    bulletId,
    liveId,
    content: String(content || '').slice(0, 500),
    sender: String(sender || '匿名').slice(0, 100),
    uid: uid,
    province: String(province || '').slice(0, 50),
    city: String(city || '').slice(0, 50),
    timestamp: new Date(),
    isSuspicious: detectionResult.isSuspicious,
    detectionScore: detectionResult.score,
    detectionReasons: detectionResult.reasons,
  };

  await Bullet.create(doc);
  broadcastBullet(io, liveId, doc, detectionResult);

  throttledBroadcastAnalysisUpdate(io, liveId);

  return doc;
}

module.exports = {
  registerSocketHandlers,
  broadcastBullet,
  createAndBroadcastBullet,
};
