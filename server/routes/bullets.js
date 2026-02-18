const express = require('express');
const router = express.Router();
const Bullet = require('../models/Bullet');
const { v4: uuidv4 } = require('uuid');
const suspiciousDetector = require('../services/suspiciousDetector');

/**
 * GET /api/bullets/:liveId
 * 获取指定直播间的弹幕列表（分页，按时间倒序）
 */
router.get('/:liveId', async (req, res) => {
  try {
    const { liveId } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    const [bullets, total, suspiciousTotal] = await Promise.all([
      Bullet.find({ liveId }).sort({ timestamp: -1 }).limit(limit).lean(),
      Bullet.countDocuments({ liveId }),
      Bullet.countDocuments({ liveId, isSuspicious: true }),
    ]);

    const list = bullets.map((b) => ({
      id: b.bulletId,
      content: b.content,
      sender: b.sender,
      province: b.province || '',
      city: b.city || '',
      timestamp: b.timestamp instanceof Date ? b.timestamp.toISOString() : b.timestamp,
      isSuspicious: !!b.isSuspicious,
      detectionDetails: b.isSuspicious ? {
        score: b.detectionScore || 0,
        reasons: b.detectionReasons || [],
      } : null,
    }));

    return res.status(200).json({
      bullets: list,
      total,
      suspiciousTotal,
    });
  } catch (err) {
    console.error('GET /api/bullets/:liveId error:', err);
    return res.status(500).json({
      error: 'server_error',
      message: '获取弹幕列表失败',
    });
  }
});

/**
 * POST /api/bullets/realtime
 * 接收实时弹幕（由 Chrome 扩展或 ws_server 调用）
 */
router.post('/realtime', async (req, res) => {
  try {
    const { type, sender, content, uid, timestamp, roomId } = req.body;

    if (!roomId) {
      return res.status(400).json({ error: '缺少 roomId' });
    }

    if (type === 'chat' && content) {
      const bulletData = { content, sender, timestamp: new Date() };
      const detectionResult = suspiciousDetector.detectSuspiciousBullet(roomId, bulletData);

      const bulletId = uuidv4();
      const doc = {
        bulletId,
        liveId: roomId,
        content: String(content || '').slice(0, 500),
        sender: String(sender || '匿名').slice(0, 100),
        uid: uid || null,
        province: '',
        city: '',
        timestamp: timestamp ? new Date(timestamp) : new Date(),
        isSuspicious: detectionResult.isSuspicious,
        detectionScore: detectionResult.score,
        detectionReasons: detectionResult.reasons,
      };

      await Bullet.create(doc);

      console.log(`[API] 收到淘宝弹幕 from ${sender}: ${content.slice(0, 30)}...`);

      if (global.io) {
        const payload = {
          id: doc.bulletId,
          content: doc.content,
          sender: doc.sender,
          uid: doc.uid,
          province: '',
          city: '',
          timestamp: doc.timestamp instanceof Date ? doc.timestamp.toISOString() : doc.timestamp,
          isSuspicious: doc.isSuspicious,
          detectionDetails: doc.isSuspicious ? {
            score: doc.detectionScore,
            reasons: doc.detectionReasons,
          } : null,
        };
        global.io.to(`live:${roomId}`).emit('bullet', payload);
      }

      return res.status(200).json({ success: true, bulletId });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('POST /api/bullets/realtime error:', err);
    return res.status(500).json({
      error: 'server_error',
      message: '接收弹幕失败',
    });
  }
});

module.exports = router;
