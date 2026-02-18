const mongoose = require('mongoose');
const config = require('../config');

async function connect() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('MongoDB 已连接');
  } catch (err) {
    console.error('MongoDB 连接失败:', err.message);
    throw err;
  }
}

module.exports = { connect };
