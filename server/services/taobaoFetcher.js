/**
 * 淘宝直播弹幕抓取 - 管理 Python 子进程
 */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const processes = new Map();
const fetcherPath = path.join(__dirname, '../taobao/fetcher.py');

function isAvailable() {
  const exists = fs.existsSync(fetcherPath);
  console.log(`[taobao] fetcher.py 存在: ${exists}, 路径: ${fetcherPath}`);
  return exists;
}

function getPythonCommand() {
  const taobaoDir = path.join(__dirname, '../taobao');
  
  if (process.platform === 'win32') {
    const venvPythonWin = path.join(taobaoDir, 'venv/Scripts/python.exe');
    if (fs.existsSync(venvPythonWin)) {
      console.log(`[taobao] 使用虚拟环境 Python: ${venvPythonWin}`);
      return venvPythonWin;
    }
    console.log(`[taobao] 使用系统 Python: python`);
    return 'python';
  } else {
    const venvPythonUnix = path.join(taobaoDir, 'venv/bin/python');
    if (fs.existsSync(venvPythonUnix)) {
      console.log(`[taobao] 使用虚拟环境 Python: ${venvPythonUnix}`);
      return venvPythonUnix;
    }
    console.log(`[taobao] 使用系统 Python: python3`);
    return 'python3';
  }
}

function startFetcher(liveId, onBullet) {
  console.log(`[taobao] startFetcher 被调用, liveId: ${liveId}`);
  
  if (!isAvailable()) {
    console.warn('[taobao] 淘宝弹幕抓取不可用 - fetcher.py 不存在');
    return null;
  }

  const key = `taobao_${liveId}`;
  if (processes.has(key)) {
    console.log(`[taobao] 复用现有进程, key: ${key}`);
    const p = processes.get(key);
    p.refCount += 1;
    return { stop: () => decrementRef(key) };
  }

  const taobaoDir = path.join(__dirname, '../taobao');
  const pyCmd = getPythonCommand();
  
  console.log(`[taobao] 启动 Python 进程: ${pyCmd} ${fetcherPath} ${liveId}`);
  console.log(`[taobao] 工作目录: ${taobaoDir}`);
  
  const py = spawn(pyCmd, [fetcherPath, liveId], {
    cwd: taobaoDir,
    env: { ...process.env, PYTHONUNBUFFERED: '1' },
  });

  py.on('spawn', () => {
    console.log(`[taobao] Python 进程已启动, PID: ${py.pid}`);
  });

  let buffer = '';
  py.stdout.setEncoding('utf8');
  py.stdout.on('data', (chunk) => {
    const chunkStr = chunk.toString();
    console.log(`[taobao] stdout: ${chunkStr.slice(0, 300)}`);
    buffer += chunkStr;
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const data = JSON.parse(line);
        console.log(`[taobao] 解析成功: ${JSON.stringify(data).slice(0, 200)}`);
        if (data.type === 'chat' && data.content !== undefined) {
          console.log(`[taobao] 调用 onBullet 回调: ${data.sender} (uid: ${data.uid}): ${data.content.slice(0, 30)}`);
          onBullet(data);
        }
      } catch (e) {
        console.log(`[taobao] JSON 解析失败: ${line.trim().slice(0, 100)}`);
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
          console.log(`[taobao][debug] ${parsed.debug}`);
        } else if (parsed.error) {
          console.error(`[taobao][error] ${parsed.error}`);
        } else {
          console.log(`[taobao][stderr] ${JSON.stringify(parsed)}`);
        }
      } catch (e) {
        console.error(`[taobao][stderr] ${line.trim()}`);
      }
    }
  });

  py.on('error', (err) => {
    console.error(`[taobao] 进程错误: ${err}`);
    processes.delete(key);
  });

  py.on('exit', (code, signal) => {
    console.log(`[taobao] 进程退出, code: ${code}, signal: ${signal}`);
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
    console.log(`[taobao] 终止进程, key: ${key}`);
    p.process.kill('SIGTERM');
    processes.delete(key);
  }
}

module.exports = {
  isAvailable,
  startFetcher,
};
