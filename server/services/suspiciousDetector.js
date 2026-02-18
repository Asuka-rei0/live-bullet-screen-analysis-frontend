/**
 * 虚假弹幕检测服务
 * 基于规则的启发式检测 + 文本相似度聚类
 */

// 滑动窗口大小（最近N条弹幕用于分析）
const WINDOW_SIZE = 100;

// 各直播间的弹幕缓存
const bulletCaches = new Map();

// 可疑关键词库
const SUSPICIOUS_KEYWORDS = [
  '刷单', '关注.*回粉', '加群', '微信', 'QQ', '返利', '赚钱', '兼职',
  '代购', '优惠券', '扫码', '二维码', '点击链接', '下载.*赚钱',
  '免费.*送', '送.*福利', '抽奖.*加', '私信.*领'
];

// 模板化内容正则
const TEMPLATE_PATTERNS = [
  /^[\d\s]+$/, // 纯数字
  /^[👍👏❤️🌹💪🔥⭐💎🎁\s]+$/, // 纯表情
  /^(.+)\1{2,}$/, // 重复内容（如"哈哈哈"）
  /^.{1,2}$/, // 超短内容
];

/**
 * 获取或创建弹幕缓存
 */
function getBulletCache(liveId) {
  if (!bulletCaches.has(liveId)) {
    bulletCaches.set(liveId, {
      bullets: [],
      senderStats: new Map(),
      contentClusters: new Map(),
      suspiciousAccounts: new Set(),
      clusterPatterns: new Map(),
    });
  }
  return bulletCaches.get(liveId);
}

/**
 * 清理过期缓存
 */
function cleanupCache(liveId) {
  const cache = bulletCaches.get(liveId);
  if (!cache) return;
  
  // 只保留最近 WINDOW_SIZE 条
  if (cache.bullets.length > WINDOW_SIZE) {
    cache.bullets = cache.bullets.slice(-WINDOW_SIZE);
  }
}

/**
 * 计算文本相似度（简化版Jaccard）
 */
function calculateSimilarity(text1, text2) {
  const set1 = new Set(text1.split(''));
  const set2 = new Set(text2.split(''));
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return intersection.size / union.size;
}

/**
 * 查找相似弹幕（用于聚类）
 */
function findSimilarBullets(cache, newBullet, threshold = 0.75) {
  return cache.bullets.filter(b => 
    calculateSimilarity(b.content, newBullet.content) >= threshold
  );
}

/**
 * 更新内容聚类
 */
function updateContentClusters(cache, bullet) {
  const { content } = bullet;
  let foundCluster = false;
  
  // 查找相似的已有聚类
  for (const [pattern, cluster] of cache.clusterPatterns) {
    if (calculateSimilarity(pattern, content) >= 0.7) {
      cluster.count++;
      cluster.examples.push(content);
      if (cluster.examples.length > 5) cluster.examples.shift();
      cluster.senders.add(bullet.sender);
      foundCluster = true;
      break;
    }
  }
  
  // 创建新聚类
  if (!foundCluster) {
    cache.clusterPatterns.set(content, {
      pattern: content,
      count: 1,
      examples: [content],
      senders: new Set([bullet.sender]),
      createdAt: Date.now(),
    });
  }
  
  // 清理旧聚类
  const now = Date.now();
  for (const [pattern, cluster] of cache.clusterPatterns) {
    if (now - cluster.createdAt > 300000) { // 5分钟过期
      cache.clusterPatterns.delete(pattern);
    }
  }
}

/**
 * 更新发送者统计
 */
function updateSenderStats(cache, bullet, detectionResult) {
  const { sender } = bullet;
  if (!cache.senderStats.has(sender)) {
    cache.senderStats.set(sender, {
      count: 0,
      firstSeen: Date.now(),
      contents: [],
      suspiciousScore: 0,
      suspiciousReasons: new Set(), // 记录可疑原因
    });
  }

  const stats = cache.senderStats.get(sender);
  stats.count++;
  stats.contents.push({
    content: bullet.content,
    timestamp: bullet.timestamp || Date.now(),
    isSuspicious: bullet.isSuspicious || false,
    reasons: bullet.reasons || [],
  });
  if (stats.contents.length > 20) stats.contents.shift();

  // 重新计算可疑度评分（基于最近行为）
  recalculateSuspiciousScore(stats, detectionResult);
}

/**
 * 重新计算发送者可疑度评分
 */
function recalculateSuspiciousScore(stats, detectionResult) {
  let score = 0;
  const reasons = [];

  // 1. 发送频率检测（最近1分钟）
  const now = Date.now();
  const recentBullets = stats.contents.filter(b => now - b.timestamp < 60000);
  const frequency = recentBullets.length;

  if (frequency >= 10) {
    score += 2;
    reasons.push('发送频率极高（1分钟内' + frequency + '条）');
  } else if (frequency >= 5) {
    score += 1;
    reasons.push('发送频率较高（1分钟内' + frequency + '条）');
  }

  // 2. 内容重复度检测
  const recentContents = stats.contents.slice(-10);
  const uniqueContents = new Set(recentContents.map(c => c.content));
  const repeatRatio = uniqueContents.size / recentContents.length;

  if (recentContents.length >= 5 && repeatRatio < 0.3) {
    score += 2;
    reasons.push('内容重复度极高（' + Math.round((1-repeatRatio)*100) + '%重复）');
  } else if (recentContents.length >= 3 && repeatRatio < 0.5) {
    score += 1;
    reasons.push('内容重复度较高');
  }

  // 3. 可疑弹幕比例
  const suspiciousCount = stats.contents.filter(b => b.isSuspicious).length;
  const suspiciousRatio = suspiciousCount / stats.contents.length;

  if (suspiciousRatio >= 0.5) {
    score += 2;
    reasons.push('可疑弹幕比例高（' + Math.round(suspiciousRatio*100) + '%）');
  } else if (suspiciousRatio >= 0.3) {
    score += 1;
    reasons.push('包含可疑弹幕');
  }

  // 4. 当前弹幕检测结果
  if (detectionResult?.isSuspicious) {
    score += 1;
    if (detectionResult.reasons?.length > 0) {
      detectionResult.reasons.forEach(r => reasons.push(r));
    }
  }

  // 5. 默认用户名检测
  if (/^用户\d+$/.test(stats.sender) || /^\d{6,}$/.test(stats.sender)) {
    score += 1;
    reasons.push('使用默认用户名');
  }

  // 限制最高5分
  stats.suspiciousScore = Math.min(score, 5);
  stats.suspiciousReasons = [...new Set(reasons)].slice(0, 5); // 最多5个原因
}

/**
 * 执行虚假弹幕检测
 * @returns {Object} 检测结果
 */
function detectSuspiciousBullet(liveId, bullet) {
  const cache = getBulletCache(liveId);
  const checks = {
    isRepeated: false,
    isSpamming: false,
    isTemplate: false,
    hasSuspiciousKeywords: false,
    isAnonymous: false,
    isClusterSpam: false,
    similarityScore: 0,
  };
  
  const reasons = [];
  
  // 1. 重复内容检测
  const similarBullets = findSimilarBullets(cache, bullet, 0.8);
  if (similarBullets.length >= 3) {
    checks.isRepeated = true;
    checks.similarityScore = similarBullets.length;
    reasons.push(`重复内容（发现${similarBullets.length}条相似）`);
  }
  
  // 2. 刷屏频率检测
  const recentFromSender = cache.bullets.filter(b => 
    b.sender === bullet.sender && 
    Date.now() - new Date(b.timestamp) < 60000
  );
  if (recentFromSender.length >= 5) {
    checks.isSpamming = true;
    reasons.push('发送频率异常');
  }
  
  // 3. 模板化内容检测
  for (const pattern of TEMPLATE_PATTERNS) {
    if (pattern.test(bullet.content)) {
      checks.isTemplate = true;
      reasons.push('模板化内容');
      break;
    }
  }
  
  // 4. 可疑关键词检测
  for (const keyword of SUSPICIOUS_KEYWORDS) {
    const regex = new RegExp(keyword, 'i');
    if (regex.test(bullet.content)) {
      checks.hasSuspiciousKeywords = true;
      reasons.push('包含可疑关键词');
      break;
    }
  }
  
  // 5. 匿名/默认用户名检测
  if (/^用户\d+$/.test(bullet.sender) || /^\d{6,}$/.test(bullet.sender)) {
    checks.isAnonymous = true;
    reasons.push('默认用户名');
  }
  
  // 6. 聚类刷屏检测
  const cluster = cache.clusterPatterns.get(bullet.content);
  if (cluster && cluster.count >= 5) {
    checks.isClusterSpam = true;
    reasons.push('聚类刷屏');
  }
  
  // 综合评分
  const score = Object.values(checks).filter(Boolean).length;
  const isSuspicious = score >= 2 || checks.hasSuspiciousKeywords;

  // 构建检测结果
  const detectionResult = {
    isSuspicious,
    score,
    checks,
    reasons,
  };

  // 更新缓存
  cache.bullets.push({
    ...bullet,
    isSuspicious,
    timestamp: Date.now(),
  });
  updateSenderStats(cache, bullet, detectionResult);
  updateContentClusters(cache, bullet);
  cleanupCache(liveId);

  return {
    isSuspicious,
    score,
    checks,
    reasons,
    senderStats: cache.senderStats.get(bullet.sender),
  };
}

/**
 * 获取实时分析数据
 */
function getRealtimeAnalysis(liveId) {
  const cache = getBulletCache(liveId);
  
  // 生成文本聚类（显示所有符合条件的聚类，不再限制5个）
  const clusters = [];
  const sortedClusters = [...cache.clusterPatterns.entries()]
    .sort((a, b) => b[1].count - a[1].count);
  
  for (const [pattern, cluster] of sortedClusters) {
    if (cluster.count >= 2) { // 降低阈值，从3改为2
      const isSuspiciousCluster = cluster.senders.size > cluster.count * 0.7;
      clusters.push({
        pattern: pattern.slice(0, 30),
        count: cluster.count,
        uniqueSenders: cluster.senders.size,
        examples: cluster.examples,
        senders: [...cluster.senders].slice(0, 20), // 包含发送者列表
        isSuspicious: isSuspiciousCluster,
        label: isSuspiciousCluster ? '可疑聚类' : '正常聚类',
      });
    }
  }
  
  // 生成可疑账号列表（包含所有suspiciousScore > 0的账号）
  const suspiciousAccounts = [...cache.senderStats.entries()]
    .filter(([sender, stats]) => stats.suspiciousScore > 0)
    .sort((a, b) => b[1].suspiciousScore - a[1].suspiciousScore)
    .map(([sender]) => sender);
  
  // 计算总体风险评分
  const totalBullets = cache.bullets.length;
  const suspiciousBullets = cache.bullets.filter(b => b.isSuspicious).length;
  const riskRatio = totalBullets > 0 ? suspiciousBullets / totalBullets : 0;
  
  let riskLevel = 'low';
  let conclusion = '未发现明显虚假弹幕风险';
  
  if (riskRatio > 0.3) {
    riskLevel = 'high';
    conclusion = '存在严重虚假弹幕风险，建议立即处理';
  } else if (riskRatio > 0.15) {
    riskLevel = 'medium';
    conclusion = '存在一定虚假弹幕风险，建议持续观察';
  } else if (suspiciousAccounts.length > 5) {
    riskLevel = 'medium';
    conclusion = '发现多个可疑账号，建议关注';
  }
  
  return {
    totalBullets,
    suspiciousBullets,
    riskRatio: Math.round(riskRatio * 100),
    riskLevel,
    conclusion,
    clusters: clusters.map(c => 
      `${c.label}: "${c.pattern}" (${c.count}次, ${c.uniqueSenders}人)`
    ),
    suspiciousAccounts,
    clusterDetails: clusters,
    topSenders: [...cache.senderStats.entries()]
      .filter(([sender, stats]) => stats.suspiciousScore > 0) // 只返回可疑账号
      .sort((a, b) => {
        // 优先按可疑度排序，可疑度相同按弹幕数排序
        const scoreDiff = b[1].suspiciousScore - a[1].suspiciousScore;
        if (scoreDiff !== 0) return scoreDiff;
        return b[1].count - a[1].count;
      })
      .slice(0, 20) // 最多返回20个
      .map(([sender, stats]) => ({
        sender,
        count: stats.count,
        suspiciousScore: stats.suspiciousScore,
        suspiciousReasons: stats.suspiciousReasons || [], // 包含可疑原因
        bullets: stats.contents.slice(-10), // 包含最近10条弹幕
        firstSeen: stats.firstSeen,
      })),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * 清理直播间缓存（直播结束时调用）
 */
function clearCache(liveId) {
  bulletCaches.delete(liveId);
}

module.exports = {
  detectSuspiciousBullet,
  getRealtimeAnalysis,
  clearCache,
  getBulletCache,
};
