/**
 * Bilibili 直播间信息拉取
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function fetchViewerCount(roomId) {
  if (!roomId) return null;
  
  try {
    const url = `https://api.live.bilibili.com/room/v1/Room/get_info?room_id=${encodeURIComponent(roomId)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'user-agent': UA,
        'accept': 'application/json',
        'referer': `https://live.bilibili.com/${roomId}`,
      },
    });
    
    if (!res.ok) return null;
    const data = await res.json();
    
    if (data.code === 0 && data.data) {
      return {
        viewers: data.data.online || data.data.live_status === 1 ? data.data.online : 0,
        title: data.data.title || '',
        liveStatus: data.data.live_status,
        uname: data.data.uname || '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchRoomInfo(roomId) {
  if (!roomId) return null;
  
  try {
    const url = `https://api.live.bilibili.com/room/v1/Room/get_info?room_id=${encodeURIComponent(roomId)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'user-agent': UA,
        'accept': 'application/json',
        'referer': `https://live.bilibili.com/${roomId}`,
      },
    });
    
    if (!res.ok) return null;
    const data = await res.json();
    
    if (data.code === 0 && data.data) {
      return {
        roomId: data.data.room_id,
        title: data.data.title,
        viewers: data.data.online,
        liveStatus: data.data.live_status,
        cover: data.data.user_cover,
        startTime: data.data.live_time,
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
