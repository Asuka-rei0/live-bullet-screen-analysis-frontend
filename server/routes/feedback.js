const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');

const ALLOWED_TAGS = ['分析准确', '分析有误', '改进建议', '非常有用', '需要更多证据'];

/**
 * POST /api/feedback
 * 提交用户反馈
 */
router.post('/', async (req, res) => {
  try {
    const { analysisId, feedback: feedbackText, tags } = req.body || {};
    if (!analysisId || feedbackText === undefined || feedbackText === null) {
      return res.status(400).json({
        error: 'invalid_params',
        message: '缺少 analysisId 或 feedback',
      });
    }
    const safeTags = Array.isArray(tags)
      ? tags.filter((t) => typeof t === 'string' && ALLOWED_TAGS.includes(t))
      : [];
    await Feedback.create({
      analysisId: String(analysisId).trim(),
      feedback: String(feedbackText).trim().slice(0, 500),
      tags: safeTags,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('POST /api/feedback error:', err);
    return res.status(500).json({
      error: 'submit_failed',
      message: '提交失败',
    });
  }
});

module.exports = router;
