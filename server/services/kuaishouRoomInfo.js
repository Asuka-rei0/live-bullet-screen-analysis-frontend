/**
 * 快手直播间信息拉取
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function fetchViewerCount(liveId) {
  if (!liveId) return null;
  
  try {
    const url = `https://live.kuaishou.com/live_graphql`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'user-agent': UA,
        'accept': 'application/json',
        'content-type': 'application/json',
        'referer': `https://live.kuaishou.com/u/${liveId}`,
      },
      body: JSON.stringify({
        operationName: 'liveRoomInfoQuery',
        query: `query liveRoomInfoQuery($liveId: String) {
          liveRoomInfo(liveId: $liveId) {
            watchingCount
            liveStatus
          }
        }`,
        variables: { liveId: String(liveId) }
      }),
    });
    
    if (!res.ok) return null;
    const data = await res.json();
    
    if (data.data && data.data.liveRoomInfo) {
      return {
        viewers: data.data.liveRoomInfo.watchingCount || 0,
        liveStatus: data.data.liveRoomInfo.liveStatus,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchRoomInfo(liveId) {
  if (!liveId) return null;
  
  try {
    const url = `https://live.kuaishou.com/live_graphql`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'user-agent': UA,
        'accept': 'application/json',
        'content-type': 'application/json',
        'referer': `https://live.kuaishou.com/u/${liveId}`,
      },
      body: JSON.stringify({
        operationName: 'liveRoomInfoQuery',
        query: `query liveRoomInfoQuery($liveId: String) {
          liveRoomInfo(liveId: $liveId) {
            liveId
            liveName
            watchingCount
            liveStatus
            coverUrl
            startTime
          }
        }`,
        variables: { liveId: String(liveId) }
      }),
    });
    
    if (!res.ok) return null;
    const data = await res.json();
    
    if (data.data && data.data.liveRoomInfo) {
      const info = data.data.liveRoomInfo;
      return {
        roomId: info.liveId,
        title: info.liveName,
        viewers: info.watchingCount,
        liveStatus: info.liveStatus,
        cover: info.coverUrl,
        startTime: info.startTime,
      };
    }
    return null;
  } catch {
    return null;
  }
}

module.exports = {
  fetchViewerCount,
  fetchRoomInfo,
};
