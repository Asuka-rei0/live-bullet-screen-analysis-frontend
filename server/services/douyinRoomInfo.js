/**
 * 抖音直播间信息拉取（best-effort）
 * 说明：抖音页面结构可能变化，解析失败时返回 null。
 */

const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';

async function fetchViewerCount(liveId) {
  if (!liveId) return null;
  const url = `https://live.douyin.com/${encodeURIComponent(liveId)}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'user-agent': UA,
        'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();

    // best-effort：在页面中搜索常见字段
    const patterns = [
      /"user_count"\s*:\s*(\d+)/,
      /"room_user_count"\s*:\s*(\d+)/,
      /"online_user_count"\s*:\s*(\d+)/,
      /"userCount"\s*:\s*(\d+)/,
      /"roomUserCount"\s*:\s*(\d+)/,
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m && m[1]) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n)) return n;
      }
    }
    return null;
  } catch {
    return null;
  }
}

module.exports = {
  fetchViewerCount,
};

