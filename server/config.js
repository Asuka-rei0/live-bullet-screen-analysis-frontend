/**
 * 后端配置
 */
module.exports = {
  // MongoDB 连接（与 api.md 中一致）
  mongoUri: process.env.MONGO_URI || 'mongodb://root:wjh8cgnk@live-bullet-screen-analysis-mongodb.ns-8h6t0mqs.svc:27017',
  port: process.env.PORT || 3000,
  apiPrefix: '/api',
};
