/**
 * 数据库种子脚本：插入示例分析、直播流、弹幕等数据，便于联调与测试。
 * 执行: npm run seed 或 node server/seed.js
 */
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const config = require('./config');
const Analysis = require('./models/Analysis');
const Stream = require('./models/Stream');
const Bullet = require('./models/Bullet');
const Feedback = require('./models/Feedback');

const SEED_LIVE_ID = '510200350291';
const SEED_LIVE_URL = 'https://live.douyin.com/510200350291';
const SEED_ANALYSIS_ID = 'seed-analysis-001';

async function seed() {
  await mongoose.connect(config.mongoUri);
  console.log('MongoDB 已连接，开始写入种子数据...');

  // 1. 分析记录
  await Analysis.findOneAndUpdate(
    { analysisId: SEED_ANALYSIS_ID },
    {
      analysisId: SEED_ANALYSIS_ID,
      liveId: SEED_LIVE_ID,
      liveUrl: SEED_LIVE_URL,
      conclusion: '未发现明显虚假弹幕风险',
      clusters: ['话题聚类：互动问候类', '话题聚类：内容讨论类'],
      suspiciousAccounts: ['用户A'],
      ipDistribution: { 北京: 120, 上海: 80, 广东: 95, 浙江: 50, 江苏: 45 },
      createdAt: new Date(),
    },
    { upsert: true, new: true }
  );
  console.log('  - Analysis 已写入 (analysisId: %s)', SEED_ANALYSIS_ID);

  // 2. 直播流信息
  await Stream.findOneAndUpdate(
    { liveId: SEED_LIVE_ID },
    {
      liveId: SEED_LIVE_ID,
      title: '【种子数据】示例直播间',
      embedUrl: `https://live.douyin.com/${SEED_LIVE_ID}`,
      viewers: 10000,
      updatedAt: new Date(),
    },
    { upsert: true, new: true }
  );
  console.log('  - Stream 已写入 (liveId: %s)', SEED_LIVE_ID);

  // 3. 弹幕列表（按时间倒序展示，这里插入若干条）
  const bulletContents = [
    { content: '主播好！', sender: '路人甲', isSuspicious: false },
    { content: '666', sender: '观众乙', isSuspicious: false },
    { content: '说的太对了', sender: '用户A', isSuspicious: true },
    { content: '什么时候开播呀', sender: '路人丙', isSuspicious: false },
    { content: '刷屏了刷屏了', sender: '用户B', isSuspicious: true },
    { content: '哈哈哈', sender: '吃瓜群众', isSuspicious: false },
    { content: '支持主播', sender: '粉丝一号', isSuspicious: false },
    { content: '同上+1', sender: '用户A', isSuspicious: true },
  ];
  const now = Date.now();
  for (let i = 0; i < bulletContents.length; i++) {
    const { content, sender, isSuspicious } = bulletContents[i];
    const bulletId = `seed-bullet-${SEED_LIVE_ID}-${i + 1}`;
    const timestamp = new Date(now - (bulletContents.length - i) * 60000);
    await Bullet.findOneAndUpdate(
      { bulletId },
      {
        bulletId,
        liveId: SEED_LIVE_ID,
        content,
        sender,
        timestamp,
        isSuspicious,
      },
      { upsert: true, new: true }
    );
  }
  console.log('  - Bullets 已写入 %d 条 (liveId: %s)', bulletContents.length, SEED_LIVE_ID);

  // 4. 可选：一条反馈
  await Feedback.findOneAndUpdate(
    { analysisId: SEED_ANALYSIS_ID },
    {
      analysisId: SEED_ANALYSIS_ID,
      feedback: '种子数据：测试反馈内容',
      tags: ['分析准确', '非常有用'],
      createdAt: new Date(),
    },
    { upsert: true, new: true }
  );
  console.log('  - Feedback 已写入 1 条');

  console.log('种子数据写入完成。');
  console.log('  - 分析ID: %s', SEED_ANALYSIS_ID);
  console.log('  - 直播ID: %s (GET /api/stream/%s, GET /api/bullets/%s)', SEED_LIVE_ID, SEED_LIVE_ID, SEED_LIVE_ID);
  console.log('  - 导出: GET /api/export?analysisId=%s', SEED_ANALYSIS_ID);
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('种子脚本执行失败:', err);
  process.exit(1);
});
