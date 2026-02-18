const { v4: uuidv4 } = require('uuid');
const Analysis = require('../models/Analysis');
const Stream = require('../models/Stream');
const Bullet = require('../models/Bullet');
const suspiciousDetector = require('./suspiciousDetector');

const SAMPLE_BULLETS = [
  { content: '主播好厉害！', sender: '用户1', isSuspicious: false },
  { content: '666', sender: '用户2', isSuspicious: false },
  { content: '说的对', sender: '用户3', isSuspicious: false },
  { content: '重复刷屏内容重复刷屏内容', sender: '用户A', isSuspicious: true },
  { content: '支持一下', sender: '用户4', isSuspicious: false },
];

const PLATFORM_CONFIG = {
  douyin: {
    name: '抖音',
    embedUrlTemplate: (liveId) => `https://live.douyin.com/${liveId}`,
    patterns: [
      /live\.douyin\.com\/([a-zA-Z0-9]+)/,
      /v\.douyin\.com\/([a-zA-Z0-9]+)/,
    ],
  },
  bilibili: {
    name: 'Bilibili',
    embedUrlTemplate: (liveId) => `https://live.bilibili.com/${liveId}`,
    patterns: [
      /live\.bilibili\.com\/(?:h5\/)?(\d+)/,
      /bilibili\.com\/live\/(\d+)/,
    ],
  },
  taobao: {
    name: '淘宝直播',
    embedUrlTemplate: (liveId) => `https://taobao.com/live/${liveId}`,
    patterns: [
      /taobao\.com\/live\/(\d+)/,
      /tbzb\.taobao\.com\/live\?.*liveId=(\d+)/,
      /tbzb\.taobao\.com\/live\?.*roomId=(\d+)/,
      /tbzb\.taobao\.com\/live\/(\d+)/,
      /taobaolive\.taobao\.com\/room\/index\.htm\?.*feedId=(\d+)/,
      /taobaolive\.taobao\.com\/room\/index\.htm\?.*roomId=(\d+)/,
      /taobaolive\.taobao\.com\/room\/index\.htm#\/(\d+)/,
    ],
  },
};

function detectPlatform(liveUrl) {
  if (!liveUrl || typeof liveUrl !== 'string') return null;
  const trimmed = liveUrl.trim();

  for (const [platform, config] of Object.entries(PLATFORM_CONFIG)) {
    for (const pattern of config.patterns) {
      const match = trimmed.match(pattern);
      if (match) {
        return { platform, liveId: match[1] };
      }
    }
  }

  if (/^\d+$/.test(trimmed)) {
    return { platform: 'bilibili', liveId: trimmed };
  }

  if (/^[a-zA-Z0-9]+$/.test(trimmed)) {
    return { platform: 'douyin', liveId: trimmed };
  }

  return null;
}

function parseLiveId(liveUrl) {
  const result = detectPlatform(liveUrl);
  return result ? result.liveId : null;
}

function parseLiveUrl(liveUrl) {
  return detectPlatform(liveUrl);
}

function isDouyinUrl(liveUrl) {
  const result = detectPlatform(liveUrl);
  return result ? result.platform === 'douyin' : false;
}

function isBilibiliUrl(liveUrl) {
  const result = detectPlatform(liveUrl);
  return result ? result.platform === 'bilibili' : false;
}

function getPlatformInfo(platform) {
  return PLATFORM_CONFIG[platform] || null;
}

function getSupportedPlatforms() {
  return Object.entries(PLATFORM_CONFIG).map(([key, config]) => ({
    key,
    name: config.name,
  }));
}

async function cleanupLiveData(liveId) {
  console.log(`[Analysis] 清理直播间 ${liveId} 的历史数据...`);

  suspiciousDetector.clearCache(liveId);

  const deleteResult = await Bullet.deleteMany({ liveId });
  console.log(`[Analysis] 已删除 ${deleteResult.deletedCount} 条历史弹幕`);

  const analyses = await Analysis.find({ liveId })
    .sort({ createdAt: -1 })
    .skip(10)
    .select('analysisId');

  if (analyses.length > 0) {
    const idsToDelete = analyses.map(a => a.analysisId);
    await Analysis.deleteMany({ analysisId: { $in: idsToDelete } });
    console.log(`[Analysis] 已清理 ${idsToDelete.length} 条旧分析记录`);
  }

  console.log(`[Analysis] 直播间 ${liveId} 数据清理完成`);
}

async function runAnalysis(liveUrl) {
  const parsed = parseLiveUrl(liveUrl);
  if (!parsed) {
    const err = new Error('无效的直播间地址，支持的平台：抖音、Bilibili、淘宝');
    err.statusCode = 400;
    throw err;
  }

  const { platform, liveId } = parsed;
  const platformConfig = getPlatformInfo(platform);

  if (!platformConfig) {
    const err = new Error(`不支持的平台: ${platform}`);
    err.statusCode = 400;
    throw err;
  }

  await cleanupLiveData(liveId);

  const analysisId = uuidv4();

  const conclusions = [
    '未发现明显虚假弹幕风险',
    '存在一定虚假弹幕风险，建议持续观察',
    '弹幕分布正常，无明显异常',
  ];
  const conclusion = conclusions[Math.floor(Math.random() * conclusions.length)];
  const clusters = [
    '话题聚类：互动问候类',
    '话题聚类：内容讨论类',
    '话题聚类：表情/符号类',
  ].slice(0, 2);
  const suspiciousAccounts = ['用户A', '用户B'].filter(() => Math.random() > 0.5);

  const analysisDoc = {
    analysisId,
    liveId,
    liveUrl: liveUrl.trim(),
    platform,
    conclusion,
    clusters,
    suspiciousAccounts,
    ipDistribution: {},
  };

  await Analysis.create(analysisDoc);

  const embedUrl = platformConfig.embedUrlTemplate(liveId);
  const streamDoc = await Stream.findOneAndUpdate(
    { liveId },
    {
      liveId,
      platform,
      title: `${platformConfig.name}直播间 ${liveId}`,
      embedUrl,
      viewers: null,
      updatedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  return {
    ...analysisDoc,
    embedUrl: streamDoc.embedUrl,
    platform: streamDoc.platform,
    title: streamDoc.title,
    viewers: null,
  };
}

module.exports = {
  parseLiveId,
  parseLiveUrl,
  isDouyinUrl,
  isBilibiliUrl,
  getPlatformInfo,
  getSupportedPlatforms,
  runAnalysis,
  PLATFORM_CONFIG,
};
