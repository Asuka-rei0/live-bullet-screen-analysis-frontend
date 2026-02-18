const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  analysisId: { type: String, required: true, index: true },
  feedback: { type: String, required: true },
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Feedback', feedbackSchema);
