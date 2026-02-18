# 抖音直播弹幕抓取

本模块依赖 [DouyinLiveWebFetcher](https://github.com/saermart/DouyinLiveWebFetcher) 实现抖音直播间真实弹幕抓取。

## 环境要求

- Python 3.8+
- Debian/Ubuntu 需安装 `python3-venv`：`sudo apt install python3.11-venv`

## 安装

```bash
# 一键安装（创建 venv + 安装依赖 + 克隆 DouyinLiveWebFetcher）
cd server/douyin
./setup.sh
```

或手动安装：

```bash
cd server/douyin
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
git clone --depth 1 https://github.com/saermart/DouyinLiveWebFetcher.git lib
cd lib && pip install -r requirements.txt
```

## 使用

```bash
# 手动测试（需激活 venv）
source venv/bin/activate
python fetcher.py <live_id>
# 例如: python fetcher.py 510200350291
```

> 注意：直播间必须在线才能获取弹幕

## 输出格式

每行一个 JSON 对象：

```json
{"type":"chat","sender":"用户昵称","content":"弹幕内容"}
{"type":"member","sender":"用户昵称"}
{"type":"gift","sender":"用户昵称","content":"送出 礼物名x数量"}
```

Node.js 后端会自动调用此抓取器，无需手动操作。
