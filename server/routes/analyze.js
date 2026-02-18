const express = require('express');
const router = express.Router();
const analyzeService = require('../services/analyzeService');

/**
 * POST /api/analyze
 * 提交直播间地址，发起弹幕分析
 */
router.post('/', async (req, res) => {
  try {
    const { liveUrl } = req.body || {};
    if (!liveUrl) {
      return res.status(400).json({
        error: '缺少 liveUrl',
        message: '请求参数错误',
      });
    }
    const result = await analyzeService.runAnalysis(liveUrl);
    return res.status(200).json(result);
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({
        error: 'invalid_live_url',
        message: err.message || '直播间地址无效',
      });
    }
    console.error('POST /api/analyze error:', err);
    return res.status(500).json({
      error: 'analysis_failed',
      message: '分析请求失败',
    });
  }
});

module.exports = router;
