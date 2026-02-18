const express = require('express');
const router = express.Router();
const Stream = require('../models/Stream');
const douyinRoomInfo = require('../services/douyinRoomInfo');
const bilibiliRoomInfo = require('../services/bilibiliRoomInfo');

const VIEWER_CACHE_TTL = 15_000;

function getRoomInfoService(platform) {
  switch (platform) {
    case 'douyin':
      return douyinRoomInfo;
    case 'bilibili':
      return bilibiliRoomInfo;
    default:
      return null;
  }
}

router.get('/:liveId', async (req, res) => {
  try {
    const { liveId } = req.params;
    const stream = await Stream.findOne({ liveId });
    if (!stream) {
      return res.status(404).json({
        error: 'not_found',
        message: '未找到该直播间信息',
      });
    }

    const platform = stream.platform || 'douyin';
    let viewers = stream.viewers ?? null;
    const updatedAt = stream.updatedAt instanceof Date ? stream.updatedAt.getTime() : 0;
    const tooOld = !updatedAt || (Date.now() - updatedAt > VIEWER_CACHE_TTL);
    
    if (tooOld) {
      const roomInfoService = getRoomInfoService(platform);
      
      if (roomInfoService) {
        try {
          const fetched = await roomInfoService.fetchViewerCount(liveId);
          if (fetched !== null) {
            if (typeof fetched === 'object' && fetched.viewers !== undefined) {
              viewers = fetched.viewers;
              if (fetched.title && !stream.title) {
                stream.title = fetched.title;
              }
            } else if (typeof fetched === 'number') {
              viewers = fetched;
            }
            stream.viewers = viewers;
            stream.updatedAt = new Date();
            await stream.save();
          } else {
            viewers = null;
            stream.viewers = null;
            stream.updatedAt = new Date();
            await stream.save();
          }
        } catch (err) {
          console.error(`[${platform}] fetchViewerCount error:`, err);
          viewers = null;
        }
      } else {
        viewers = null;
        stream.viewers = null;
        stream.updatedAt = new Date();
        await stream.save();
      }
    }

    return res.status(200).json({
      title: stream.title,
      embedUrl: stream.embedUrl,
      platform: platform,
      viewers,
    });
  } catch (err) {
    console.error('GET /api/stream/:liveId error:', err);
    return res.status(500).json({
      error: 'server_error',
      message: '获取直播流信息失败',
    });
  }
});

router.get('/:liveId/info', async (req, res) => {
  try {
    const { liveId } = req.params;
    const stream = await Stream.findOne({ liveId });
    if (!stream) {
      return res.status(404).json({
        error: 'not_found',
        message: '未找到该直播间信息',
      });
    }

    const platform = stream.platform || 'douyin';
    const roomInfoService = getRoomInfoService(platform);
    
    let roomInfo = null;
    if (roomInfoService) {
      try {
        roomInfo = await roomInfoService.fetchRoomInfo(liveId);
      } catch (err) {
        console.error(`[${platform}] fetchRoomInfo error:`, err);
      }
    }

    return res.status(200).json({
      liveId: stream.liveId,
      platform: platform,
      title: roomInfo?.title || stream.title,
      embedUrl: stream.embedUrl,
      viewers: roomInfo?.viewers ?? stream.viewers ?? null,
      liveStatus: roomInfo?.liveStatus ?? null,
      cover: roomInfo?.cover || null,
    });
  } catch (err) {
    console.error('GET /api/stream/:liveId/info error:', err);
    return res.status(500).json({
      error: 'server_error',
      message: '获取直播间详细信息失败',
    });
  }
});

module.exports = router;
