/**
 * 抖音直播弹幕抓取 - 管理 Python 子进程
 * 需先安装 DouyinLiveWebFetcher 到 server/douyin/lib
 */
const { spawn } = require('child_process');
const path = require('path');

const processes = new Map(); // liveId -> { process, refCount }
const fetcherPath = path.join(__dirname, '../douyin/fetcher.py');

/**
 * 检查抖音弹幕抓取是否可用
 */
function isAvailable() {
  const fs = require('fs');
  const libPath = path.join(__dirname, '../douyin/lib');
  return fs.existsSync(fetcherPath) && fs.existsSync(libPath);
}

/**
 * 启动抖音弹幕抓取，每收到一条弹幕调用 onBullet
 * @param {string} liveId 直播间 ID
 * @param {(data: { type: string, sender: string, content?: string }) => void} onBullet 弹幕回调
 * @returns {{ stop: () => void } | null} 返回控制器，若不可用则 null
 */
function startFetcher(liveId, onBullet) {
  if (!isAvailable()) {
    console.warn('[douyin] 抖音弹幕抓取不可用，请先安装 DouyinLiveWebFetcher 到 server/douyin/lib');
    return null;
  }

  if (processes.has(liveId)) {
    const p = processes.get(liveId);
    p.refCount += 1;
    return { stop: () => decrementRef(liveId) };
  }

  // 优先使用 venv 中的 Python
  const douyinDir = path.join(__dirname, '../douyin');
  const venvPython = path.join(douyinDir, 'venv/bin/python');
  const fs = require('fs');
  const pyCmd = fs.existsSync(venvPython) ? venvPython : (process.platform === 'win32' ? 'python' : 'python3');
  const py = spawn(pyCmd, [fetcherPath, liveId], {
    cwd: douyinDir,
    env: { ...process.env, PYTHONUNBUFFERED: '1' },
  });

  let buffer = '';
  py.stdout.setEncoding('utf8');
  py.stdout.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const data = JSON.parse(line);
        if (data.type && data.sender !== undefined) {
          onBullet(data);
        }
      } catch {
        // 忽略解析错误
      }
    }
  });

  py.stderr.on('data', (data) => {
    console.error('[douyin] fetcher stderr:', data.toString().trim());
  });

  py.on('error', (err) => {
    console.error('[douyin] fetcher error:', err);
    processes.delete(liveId);
  });

  py.on('exit', (code) => {
    processes.delete(liveId);
    if (code !== 0 && code !== null) {
      console.warn('[douyin] fetcher exited with code', code);
    }
  });

  processes.set(liveId, { process: py, refCount: 1 });
  return { stop: () => decrementRef(liveId) };
}

function decrementRef(liveId) {
  const p = processes.get(liveId);
  if (!p) return;
  p.refCount -= 1;
  if (p.refCount <= 0) {
    p.process.kill('SIGTERM');
    processes.delete(liveId);
  }
}

module.exports = {
  isAvailable,
  startFetcher,
};
