const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
  analysisId: { type: String, required: true, unique: true },
  liveId: { type: String, required: true, index: true },
  liveUrl: { type: String, required: true },
  conclusion: { type: String, default: '' },
  clusters: [{ type: String }],
  suspiciousAccounts: [{ type: String }],
  ipDistribution: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Analysis', analysisSchema);
