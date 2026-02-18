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

    try {
      ws = new WebSocket('ws://127.0.0.1:8765');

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

  function hookWebSocket() {
    const originalWebSocket = window.WebSocket;

    window.WebSocket = function(url, protocols) {
      console.log('[淘宝弹幕] WebSocket 创建:', url);

      if (url.includes('taobao.com') || url.includes('alicdn.com') || url.includes('tbcdn.cn')) {
        const wsInstance = protocols ?
          new originalWebSocket(url, protocols) :
          new originalWebSocket(url);

        const originalSend = wsInstance.send.bind(wsInstance);
        const originalOnMessage = wsInstance.onmessage;

        wsInstance.send = function(data) {
          try {
            const msg = typeof data === 'string' ? JSON.parse(data) : data;
            console.log('[淘宝弹幕] 发送消息:', msg);

            if (msg.type === 'join' || msg.roomId) {
              const roomId = msg.roomId || getRoomId();
              sendMessage({
                type: 'join',
                roomId: roomId,
                url: window.location.href
              });
            }
          } catch (e) {}

          return originalSend(data);
        };

        Object.defineProperty(wsInstance, 'onmessage', {
          set: function(handler) {
            wsInstance._onmessage = handler;
          },
          get: function() {
            return wsInstance._onmessage;
          }
        });

        const originalSetOnMessage = wsInstance.addEventListener;
        wsInstance.addEventListener = function(type, listener, options) {
          if (type === 'message') {
            const wrappedListener = function(event) {
              try {
                const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
                handleWebSocketMessage(data);
              } catch (e) {}

              if (listener) listener(event);
            };
            return originalSetOnMessage.call(wsInstance, type, wrappedListener, options);
          }
          return originalSetOnMessage.call(wsInstance, type, listener, options);
        };

        return wsInstance;
      }

      return protocols ?
        new originalWebSocket(url, protocols) :
        new originalWebSocket(url);
    };

    window.WebSocket.prototype = originalWebSocket.prototype;
    window.WebSocket.CONNECTING = originalWebSocket.CONNECTING;
    window.WebSocket.OPEN = originalWebSocket.OPEN;
    window.WebSocket.CLOSING = originalWebSocket.CLOSING;
    window.WebSocket.CLOSED = originalWebSocket.CLOSED;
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

  function injectScript() {
    const script = document.createElement('script');
    script.textContent = `
      (function() {
        console.log('[淘宝弹幕] 注入脚本已加载');

        window.__taobaoLiveBarrageOriginalWebSocket = window.WebSocket;

        window.WebSocket = function(url, protocols) {
          console.log('[淘宝弹幕] WebSocket 被创建:', url);

          var wsInstance;
          if (protocols) {
            wsInstance = new window.__taobaoLiveBarrageOriginalWebSocket(url, protocols);
          } else {
            wsInstance = new window.__taobaoLiveBarrageOriginalWebSocket(url);
          }

          var messageHandlers = [];

          wsInstance.addEventListener = function(type, handler, options) {
            if (type === 'message') {
              messageHandlers.push(handler);
            }
            return window.__taobaoLiveBarrageOriginalWebSocket.prototype.addEventListener.call(this, type, handler, options);
          };

          var originalOnMessage = Object.getOwnPropertyDescriptor(wsInstance, 'onmessage');
          Object.defineProperty(wsInstance, 'onmessage', {
            set: function(handler) {
              messageHandlers.push(handler);
              if (originalOnMessage) {
                originalOnMessage.set.call(this, handler);
              }
            },
            get: function() {
              return originalOnMessage ? originalOnMessage.get.call(this) : null;
            }
          });

          var originalSend = wsInstance.send.bind(wsInstance);
          wsInstance.send = function(data) {
            try {
              var msg = typeof data === 'string' ? JSON.parse(data) : data;
              console.log('[淘宝弹幕] 发送:', msg);
            } catch(e) {}
            return originalSend(data);
          };

          var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
              if (mutation.addedNodes) {
                mutation.addedNodes.forEach(function(node) {
                  if (node.nodeType === 1 && node.tagName === 'WEBSOCKET') {
                    console.log('[淘宝弹幕] 发现 WebSocket 元素');
                  }
                });
              }
            });
          });

          try {
            observer.observe(document.body, { childList: true, subtree: true });
          } catch(e) {}

          return wsInstance;
        };

        window.WebSocket.prototype = window.__taobaoLiveBarrageOriginalWebSocket.prototype;
      })();
    `;
    (document.head || document.documentElement).appendChild(script);
    script.remove();
  }

  function init() {
    console.log('[淘宝弹幕] 初始化...');

    const roomId = getRoomId();
    console.log('[淘宝弹幕] 房间ID:', roomId);

    connectWebSocket();
    hookWebSocket();
    injectScript();

    setTimeout(() => {
      const iframes = document.querySelectorAll('iframe');
      iframes.forEach(iframe => {
        try {
          if (iframe.contentWindow) {
            console.log('[淘宝弹幕] 发现 iframe，尝试注入');
          }
        } catch(e) {}
      });
    }, 2000);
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
