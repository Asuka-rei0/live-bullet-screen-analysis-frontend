const express = require('express');
const router = express.Router();
const Analysis = require('../models/Analysis');
const Bullet = require('../models/Bullet');

/**
 * GET /api/export?analysisId=xxx
 * 导出分析报告为 CSV
 */
router.get('/', async (req, res) => {
  try {
    const { analysisId } = req.query;
    if (!analysisId) {
      return res.status(400).json({
        error: 'missing_analysis_id',
        message: '缺少 analysisId 参数',
      });
    }

    const analysis = await Analysis.findOne({ analysisId }).lean();
    if (!analysis) {
      return res.status(404).json({
        error: 'not_found',
        message: '无该 analysisId 对应报告',
      });
    }

    const bullets = await Bullet.find({ liveId: analysis.liveId })
      .sort({ timestamp: -1 })
      .lean();

    const BOM = '\uFEFF';
    const header = '弹幕ID,内容,发送者,时间,是否可疑\n';
    const rows = bullets.map((b) => {
      const content = (b.content || '').replace(/"/g, '""');
      const sender = (b.sender || '').replace(/"/g, '""');
      const time = b.timestamp instanceof Date ? b.timestamp.toISOString() : String(b.timestamp);
      return `"${b.bulletId}","${content}","${sender}","${time}",${b.isSuspicious ? '是' : '否'}`;
    });
    const csv = BOM + header + rows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="analysis_${analysisId}.csv"`);
    return res.status(200).send(csv);
  } catch (err) {
    console.error('GET /api/export error:', err);
    return res.status(500).json({
      error: 'export_failed',
      message: '导出失败',
    });
  }
});

module.exports = router;
