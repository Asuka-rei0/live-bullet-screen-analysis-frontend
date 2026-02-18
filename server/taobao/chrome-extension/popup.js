let isCapturing = false;

const statusEl = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const logEl = document.getElementById('log');

function log(msg) {
  const div = document.createElement('div');
  div.className = 'log-item';
  div.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  logEl.insertBefore(div, logEl.firstChild);
}

function updateStatus(connected) {
  if (connected) {
    statusEl.textContent = '已连接';
    statusEl.className = 'status connected';
  } else {
    statusEl.textContent = '未连接';
    statusEl.className = 'status disconnected';
  }
}

startBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab.url.includes('taobao.com') && !tab.url.includes('tbcdn.cn')) {
    alert('请在淘宝直播页面使用此扩展');
    return;
  }

  log('开始注入脚本...');

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js']
    });

    isCapturing = true;
    startBtn.style.display = 'none';
    stopBtn.style.display = 'block';
    log('脚本已注入');
  } catch (e) {
    log('注入失败: ' + e.message);
  }
});

stopBtn.addEventListener('click', () => {
  isCapturing = false;
  startBtn.style.display = 'block';
  stopBtn.style.display = 'none';
  log('已停止');
});

chrome.runtime.sendMessage({ type: 'checkStatus' }, (response) => {
  if (response && response.connected) {
    updateStatus(true);
  }
});
