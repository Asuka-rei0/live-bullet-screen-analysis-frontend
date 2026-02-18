const express = require('express');
const router = express.Router();
const Bullet = require('../models/Bullet');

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

module.exports = router;
