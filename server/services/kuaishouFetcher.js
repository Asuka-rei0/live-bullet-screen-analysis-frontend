/**
 * 快手直播弹幕抓取 - 管理 Python 子进程
 */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const processes = new Map();
const fetcherPath = path.join(__dirname, '../kuaishou/fetcher.py');

const KUAISHOU_COOKIE = process.env.KUAISHOU_COOKIE || '';
const KUAISHOU_PROXY = process.env.KUAISHOU_PROXY || '';

function isAvailable() {
  const exists = fs.existsSync(fetcherPath);
  console.log(`[kuaishou] fetcher.py 存在: ${exists}, 路径: ${fetcherPath}`);
  return exists;
}

function getPythonCommand() {
  const kuaishouDir = path.join(__dirname, '../kuaishou');
  
  if (process.platform === 'win32') {
    const venvPythonWin = path.join(kuaishouDir, 'venv/Scripts/python.exe');
    if (fs.existsSync(venvPythonWin)) {
      console.log(`[kuaishou] 使用虚拟环境 Python: ${venvPythonWin}`);
      return venvPythonWin;
    }
    console.log(`[kuaishou] 使用系统 Python: python`);
    return 'python';
  } else {
    const venvPythonUnix = path.join(kuaishouDir, 'venv/bin/python');
    if (fs.existsSync(venvPythonUnix)) {
      console.log(`[kuaishou] 使用虚拟环境 Python: ${venvPythonUnix}`);
      return venvPythonUnix;
    }
    console.log(`[kuaishou] 使用系统 Python: python3`);
    return 'python3';
  }
}

function startFetcher(liveId, onBullet, cookie = null, proxy = null) {
  console.log(`[kuaishou] startFetcher 被调用, liveId: ${liveId}`);
  
  if (!isAvailable()) {
    console.warn('[kuaishou] 快手弹幕抓取不可用 - fetcher.py 不存在');
    return null;
  }

  let effectiveCookie = (cookie || KUAISHOU_COOKIE).replace(/[\n\r]/g, '').trim();
  let effectiveProxy = (proxy || KUAISHOU_PROXY).replace(/[\n\r]/g, '').trim();
  
  console.log(`[kuaishou] effectiveCookie: ${effectiveCookie ? '有 (' + effectiveCookie.length + '字符)' : '无'}`);
  if (effectiveProxy) {
    console.log(`[kuaishou] effectiveProxy: ${effectiveProxy}`);
  }
  
  const key = `kuaishou_${liveId}`;
  
  if (processes.has(key)) {
    console.log(`[kuaishou] 复用现有进程, key: ${key}`);
    const p = processes.get(key);
    p.refCount += 1;
    return { stop: () => decrementRef(key) };
  }

  const kuaishouDir = path.join(__dirname, '../kuaishou');
  const pyCmd = getPythonCommand();
  
  const args = [fetcherPath, liveId];
  if (effectiveCookie) {
    args.push(effectiveCookie);
    console.log(`[kuaishou] 使用自定义 Cookie，长度: ${effectiveCookie.length}`);
  } else {
    console.log(`[kuaishou] 警告: 未设置 Cookie，可能无法获取弹幕!`);
  }
  
  if (effectiveProxy) {
    args.push(effectiveProxy);
    console.log(`[kuaishou] 使用代理: ${effectiveProxy}`);
  }
  
  console.log(`[kuaishou] 启动 Python 进程: ${pyCmd} ${fetcherPath} ${liveId}`);
  console.log(`[kuaishou] 工作目录: ${kuaishouDir}`);
  
  const py = spawn(pyCmd, args, {
    cwd: kuaishouDir,
    env: { 
      ...process.env, 
      PYTHONUNBUFFERED: '1',
      KUAISHOU_COOKIE: effectiveCookie,
      KUAISHOU_PROXY: effectiveProxy
    },
  });

  py.on('spawn', () => {
    console.log(`[kuaishou] Python 进程已启动, PID: ${py.pid}`);
  });

  let buffer = '';
  py.stdout.setEncoding('utf8');
  py.stdout.on('data', (chunk) => {
    const chunkStr = chunk.toString();
    console.log(`[kuaishou] stdout: ${chunkStr.slice(0, 300)}`);
    buffer += chunkStr;
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const data = JSON.parse(line);
        console.log(`[kuaishou] 解析成功: ${JSON.stringify(data).slice(0, 200)}`);
        if (data.type === 'chat' && data.content !== undefined) {
          console.log(`[kuaishou] 调用 onBullet 回调: ${data.sender}: ${data.content.slice(0, 30)}`);
          onBullet(data);
        }
      } catch (e) {
        console.log(`[kuaishou] JSON 解析失败: ${line.trim().slice(0, 100)}`);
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
          console.log(`[kuaishou][debug] ${parsed.debug}`);
        } else if (parsed.error) {
          console.error(`[kuaishou][error] ${parsed.error}`);
        } else {
          console.log(`[kuaishou][stderr] ${JSON.stringify(parsed)}`);
        }
      } catch (e) {
        console.error(`[kuaishou][stderr] ${line.trim()}`);
      }
    }
  });

  py.on('error', (err) => {
    console.error(`[kuaishou] 进程错误: ${err}`);
    processes.delete(key);
  });

  py.on('exit', (code, signal) => {
    console.log(`[kuaishou] 进程退出, code: ${code}, signal: ${signal}`);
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
    console.log(`[kuaishou] 终止进程, key: ${key}`);
    p.process.kill('SIGTERM');
    processes.delete(key);
  }
}

module.exports = {
  isAvailable,
  startFetcher,
};
