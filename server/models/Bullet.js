const mongoose = require('mongoose');

const bulletSchema = new mongoose.Schema({
  bulletId: { type: String, required: true, unique: true },
  liveId: { type: String, required: true, index: true },
  content: { type: String, required: true },
  sender: { type: String, required: true },
  uid: { type: String, default: null, index: true },
  // best-effort：抖音弹幕用户资料中的地区字段（非 IP，可能为空）
  province: { type: String, default: '', index: true },
  city: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
  isSuspicious: { type: Boolean, default: false },
  // 虚假弹幕检测相关字段
  detectionScore: { type: Number, default: 0 },
  detectionReasons: [{ type: String }],
});

module.exports = mongoose.model('Bullet', bulletSchema);
