(function() {
  'use strict';

  console.log('[淘宝弹幕] 脚本已加载');

  let ws = null;
  let reconnectTimer = null;
  let isConnected = false;
  const seenMessages = new Set();

  function connectWebSocket() {
    if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
      return;
    }

    const wsUrl = window.location.hostname + ':8765';
    const wsUrlFinal = (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + wsUrl;
    
    console.log('[淘宝弹幕] 连接到: ' + wsUrlFinal);

    try {
      ws = new WebSocket(wsUrlFinal);

      ws.onopen = function() {
        console.log('[淘宝弹幕] WebSocket 已连接');
        isConnected = true;
        sendMessage({ type: 'status', message: 'connected' });
      };

      ws.onmessage = function(event) {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'ping') {
            ws.send(JSON.stringify({ type: 'pong' }));
          }
        } catch (e) {}
      };

      ws.onerror = function(error) {
        console.error('[淘宝弹幕] WebSocket 错误:', error);
        isConnected = false;
      };

      ws.onclose = function() {
        console.log('[淘宝弹幕] WebSocket 已关闭');
        isConnected = false;
        scheduleReconnect();
      };
    } catch (e) {
      console.error('[淘宝弹幕] 创建WebSocket失败:', e);
      scheduleReconnect();
    }
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWebSocket();
    }, 3000);
  }

  function sendMessage(data) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(data));
      } catch (e) {
        console.error('[淘宝弹幕] 发送消息失败:', e);
      }
    }
  }

  function getRoomId() {
    const url = window.location.href;
    const match = url.match(/liveId=(\d+)/) || url.match(/roomId=(\d+)/) || url.match(/\/live\/(\d+)/);
    return match ? match[1] : null;
  }

  function handleWebSocketMessage(data) {
    if (!data || !data.type) return;

    try {
      if (data.type === 'notification') {
        const content = data.content || {};
        const body = content.body || {};

        if (body.type === 'COMMENT') {
          const comment = body.comment || {};
          const msgId = comment.id;

          if (seenMessages.has(msgId)) return;
          seenMessages.add(msgId);

          const userInfo = comment.user || {};
          const sender = userInfo.nick || userInfo.displayName || '匿名';
          const content = comment.content || '';

          if (content) {
            console.log('[淘宝弹幕] 收到弹幕:', sender, content);
            sendMessage({
              type: 'chat',
              sender: sender,
              content: content,
              uid: userInfo.userId || '',
              timestamp: Date.now()
            });
          }
        }
        else if (body.type === 'LIKE') {
          const userInfo = body.user || {};
          const sender = userInfo.nick || userInfo.displayName || '点赞用户';

          console.log('[淘宝弹幕] 收到点赞:', sender);
          sendMessage({
            type: 'like',
            sender: sender,
            content: '点赞',
            uid: userInfo.userId || '',
            timestamp: Date.now()
          });
        }
        else if (body.type === 'GIFT') {
          const userInfo = body.user || {};
          const giftInfo = body.gift || {};
          const sender = userInfo.nick || userInfo.displayName || '送礼用户';
          const giftName = giftInfo.name || '礼物';

          console.log('[淘宝弹幕] 收到礼物:', sender, giftName);
          sendMessage({
            type: 'gift',
            sender: sender,
            content: `送${giftName}`,
            uid: userInfo.userId || '',
            timestamp: Date.now()
          });
        }
      }
    } catch (e) {
      console.error('[淘宝弹幕] 处理消息失败:', e);
    }
  }

  function hookWebSocket() {
    const originalWebSocket = window.WebSocket;

    window.WebSocket = function(url, protocols) {
      console.log('[淘宝弹幕] WebSocket 创建:', url);

      let wsInstance;
      if (protocols) {
        wsInstance = new originalWebSocket(url, protocols);
      } else {
        wsInstance = new originalWebSocket(url);
      }

      wsInstance._originalSend = wsInstance.send.bind(wsInstance);
      wsInstance.send = function(data) {
        try {
          const msg = typeof data === 'string' ? JSON.parse(data) : data;
          console.log('[淘宝弹幕] 发送消息:', msg.type);

          if (msg.type === 'join' || msg.roomId) {
            const roomId = msg.roomId || getRoomId();
            sendMessage({
              type: 'join',
              roomId: roomId,
              url: window.location.href
            });
          }
        } catch (e) {}

        return wsInstance._originalSend(data);
      };

      const originalAddEventListener = wsInstance.addEventListener;
      wsInstance.addEventListener = function(type, listener, options) {
        if (type === 'message') {
          const wrappedListener = function(event) {
            try {
              const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
              handleWebSocketMessage(data);
            } catch (e) {}

            if (listener) listener(event);
          };
          return originalAddEventListener.call(wsInstance, type, wrappedListener, options);
        }
        return originalAddEventListener.call(wsInstance, type, listener, options);
      };

      return wsInstance;
    };

    window.WebSocket.prototype = originalWebSocket.prototype;
    window.WebSocket.CONNECTING = originalWebSocket.CONNECTING;
    window.WebSocket.OPEN = originalWebSocket.OPEN;
    window.WebSocket.CLOSING = originalWebSocket.CLOSING;
    window.WebSocket.CLOSED = originalWebSocket.CLOSED;
  }

  function init() {
    console.log('[淘宝弹幕] 初始化...');

    const roomId = getRoomId();
    console.log('[淘宝弹幕] 房间ID:', roomId);

    connectWebSocket();
    hookWebSocket();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.addEventListener('beforeunload', function() {
    if (ws) {
      ws.close();
    }
  });
})();
