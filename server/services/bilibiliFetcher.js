/**
 * Bilibili 直播弹幕抓取 - 管理 Python 子进程
 */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const processes = new Map();
const fetcherPath = path.join(__dirname, '../bilibili/fetcher.py');

function isAvailable() {
  const exists = fs.existsSync(fetcherPath);
  console.log(`[bilibili] fetcher.py 存在: ${exists}, 路径: ${fetcherPath}`);
  return exists;
}

function getPythonCommand() {
  const bilibiliDir = path.join(__dirname, '../bilibili');
  
  if (process.platform === 'win32') {
    const venvPythonWin = path.join(bilibiliDir, 'venv/Scripts/python.exe');
    if (fs.existsSync(venvPythonWin)) {
      console.log(`[bilibili] 使用虚拟环境 Python: ${venvPythonWin}`);
      return venvPythonWin;
    }
    console.log(`[bilibili] 使用系统 Python: python`);
    return 'python';
  } else {
    const venvPythonUnix = path.join(bilibiliDir, 'venv/bin/python');
    if (fs.existsSync(venvPythonUnix)) {
      console.log(`[bilibili] 使用虚拟环境 Python: ${venvPythonUnix}`);
      return venvPythonUnix;
    }
    console.log(`[bilibili] 使用系统 Python: python3`);
    return 'python3';
  }
}

function startFetcher(roomId, onBullet) {
  console.log(`[bilibili] startFetcher 被调用, roomId: ${roomId}`);
  
  if (!isAvailable()) {
    console.warn('[bilibili] Bilibili弹幕抓取不可用 - fetcher.py 不存在');
    return null;
  }

  const key = `bilibili_${roomId}`;
  if (processes.has(key)) {
    console.log(`[bilibili] 复用现有进程, key: ${key}`);
    const p = processes.get(key);
    p.refCount += 1;
    return { stop: () => decrementRef(key) };
  }

  const bilibiliDir = path.join(__dirname, '../bilibili');
  const pyCmd = getPythonCommand();
  
  console.log(`[bilibili] 启动 Python 进程: ${pyCmd} ${fetcherPath} ${roomId}`);
  console.log(`[bilibili] 工作目录: ${bilibiliDir}`);
  
  const py = spawn(pyCmd, [fetcherPath, roomId], {
    cwd: bilibiliDir,
    env: { ...process.env, PYTHONUNBUFFERED: '1' },
  });

  py.on('spawn', () => {
    console.log(`[bilibili] Python 进程已启动, PID: ${py.pid}`);
  });

  let buffer = '';
  py.stdout.setEncoding('utf8');
  py.stdout.on('data', (chunk) => {
    const chunkStr = chunk.toString();
    console.log(`[bilibili] stdout: ${chunkStr.slice(0, 300)}`);
    buffer += chunkStr;
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const data = JSON.parse(line);
        console.log(`[bilibili] 解析成功: ${JSON.stringify(data).slice(0, 200)}`);
        if (data.type === 'chat' && data.content !== undefined) {
          console.log(`[bilibili] 调用 onBullet 回调: ${data.sender} (uid: ${data.uid}): ${data.content.slice(0, 30)}`);
          onBullet(data);
        }
      } catch (e) {
        console.log(`[bilibili] JSON 解析失败: ${line.trim().slice(0, 100)}`);
      }
    }
  });

  let stderrBuffer = '';
  py.stderr.setEncoding('utf8');
  py.stderr.on('data', (data) => {
    stderrBuffer += data.toString();
    const lines = stderrBuffer.split('\n');
    stderrBuffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);
        if (parsed.debug) {
          console.log(`[bilibili][debug] ${parsed.debug}`);
        } else if (parsed.error) {
          console.error(`[bilibili][error] ${parsed.error}`);
        } else {
          console.log(`[bilibili][stderr] ${JSON.stringify(parsed)}`);
        }
      } catch (e) {
        console.error(`[bilibili][stderr] ${line.trim()}`);
      }
    }
  });

  py.on('error', (err) => {
    console.error(`[bilibili] 进程错误: ${err}`);
    processes.delete(key);
  });

  py.on('exit', (code, signal) => {
    console.log(`[bilibili] 进程退出, code: ${code}, signal: ${signal}`);
    processes.delete(key);
  });

  processes.set(key, { process: py, refCount: 1 });
  return { stop: () => decrementRef(key) };
}

function decrementRef(key) {
  const p = processes.get(key);
  if (!p) return;
  p.refCount -= 1;
  if (p.refCount <= 0) {
    console.log(`[bilibili] 终止进程, key: ${key}`);
    p.process.kill('SIGTERM');
    processes.delete(key);
  }
}

module.exports = {
  isAvailable,
  startFetcher,
};
