const mongoose = require('mongoose');

const streamSchema = new mongoose.Schema({
  liveId: { type: String, required: true, unique: true },
  platform: { type: String, default: 'douyin' },
  title: { type: String, default: '' },
  embedUrl: { type: String, default: '' },
  // 在线人数：尽量从平台拉取；未知时为 null（避免展示假 0）
  viewers: { type: Number, default: null },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Stream', streamSchema);
