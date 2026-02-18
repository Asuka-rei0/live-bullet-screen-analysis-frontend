chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[后台] 收到消息:', message);

  if (message.type === 'barrage') {
    console.log('[后台] 弹幕数据:', message.data);
  }

  return true;
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('[后台] 扩展已安装');
});
