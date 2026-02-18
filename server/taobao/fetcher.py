import sys
import json
import time
import re
import requests
import websocket
from urllib.parse import urlparse, parse_qs
import threading

def extract_room_id(input_str):
    """从URL或字符串中提取淘宝直播间的roomId或feedId"""
    input_str = input_str.strip()

    if re.match(r'^\d+$', input_str):
        return input_str

    live_id_match = re.search(r'[?&]liveId=(\d+)', input_str)
    if live_id_match:
        return live_id_match.group(1)

    feed_id_match = re.search(r'[?&]feedId=(\d+)', input_str)
    if feed_id_match:
        return feed_id_match.group(1)

    room_id_match = re.search(r'[?&]roomId=(\d+)', input_str)
    if room_id_match:
        return room_id_match.group(1)

    room_id_match = re.search(r'/live/(\d+)', input_str)
    if room_id_match:
        return room_id_match.group(1)

    room_id_match = re.search(r'/room/index\.htm\?.*?(\d+)', input_str)
    if room_id_match:
        return room_id_match.group(1)

    room_id_match = re.search(r'/(\d+)$', input_str)
    if room_id_match:
        return room_id_match.group(1)

    return None


class TaobaoLiveFetcher:
    def __init__(self, room_id):
        self.room_id = extract_room_id(room_id)
        if not self.room_id:
            self.room_id = room_id
        self.ws = None
        self.running = False
        self.seen_messages = set()

    def log(self, msg, msg_type='info'):
        output = json.dumps({msg_type: msg}, ensure_ascii=False)
        print(output, flush=True)

    def connect_to_browser_ws(self):
        """连接到本地 WebSocket 服务器（由 Chrome 扩展建立）"""
        ws_url = "ws://127.0.0.1:8765"
        self.log(f"尝试连接到本地服务器: {ws_url}", 'info')

        try:
            ws = websocket.WebSocketApp(
                ws_url,
                on_message=self.on_browser_message,
                on_error=self.on_error,
                on_close=self.on_close,
                on_open=self.on_browser_open
            )
            return ws
        except Exception as e:
            self.log(f"连接本地服务器失败: {str(e)}", 'error')
            return None

    def on_browser_open(self, ws):
        self.log("已连接到本地浏览器扩展服务器", 'info')
        self.running = True

        ws.send(json.dumps({
            'type': 'join',
            'roomId': self.room_id
        }))

    def on_browser_message(self, ws, message):
        try:
            data = json.loads(message)
            msg_type = data.get('type', '')

            if msg_type == 'chat':
                content = data.get('content', '')
                sender = data.get('sender', '匿名')

                msg_key = f"{data.get('timestamp', '')}_{data.get('uid', '')}_{content}"
                if msg_key in self.seen_messages:
                    return
                self.seen_messages.add(msg_key)

                bullet_data = {
                    'type': 'chat',
                    'sender': sender,
                    'content': content,
                    'uid': data.get('uid', ''),
                    'timestamp': data.get('timestamp', int(time.time() * 1000))
                }
                print(json.dumps(bullet_data, ensure_ascii=False), flush=True)

            elif msg_type == 'like':
                bullet_data = {
                    'type': 'like',
                    'sender': data.get('sender', '点赞用户'),
                    'content': '点赞',
                    'uid': data.get('uid', ''),
                    'timestamp': data.get('timestamp', int(time.time() * 1000))
                }
                print(json.dumps(bullet_data, ensure_ascii=False), flush=True)

            elif msg_type == 'gift':
                bullet_data = {
                    'type': 'gift',
                    'sender': data.get('sender', '送礼用户'),
                    'content': data.get('content', ''),
                    'uid': data.get('uid', ''),
                    'timestamp': data.get('timestamp', int(time.time() * 1000))
                }
                print(json.dumps(bullet_data, ensure_ascii=False), flush=True)

            elif msg_type == 'connected':
                self.log(f"浏览器扩展已连接: {data.get('message', '')}", 'info')

            elif msg_type == 'status':
                self.log(f"状态: {data.get('message', '')}", 'info')

        except json.JSONDecodeError:
            pass
        except Exception as e:
            self.log(f"处理消息失败: {str(e)}", 'error')

    def on_error(self, ws, error):
        self.log(f"WebSocket错误: {str(error)}", 'error')

    def on_close(self, ws, close_status_code, close_msg):
        self.log(f"WebSocket连接关闭: {close_status_code} - {close_msg}", 'info')
        self.running = False

    def start(self):
        self.log(f"开始抓取淘宝直播 {self.room_id} 的弹幕", 'info')
        self.log("=" * 50, 'info')
        self.log("请按以下步骤操作:", 'info')
        self.log("1. 打开 Chrome 浏览器", 'info')
        self.log("2. 访问淘宝直播页面", 'info')
        self.log("3. 在地址栏输入: chrome://extensions/", 'info')
        self.log("4. 开启'开发者模式'", 'info')
        self.log("5. 点击'加载已解压的扩展程序'", 'info')
        self.log(f"6. 选择项目目录: server/taobao/chrome-extension", 'info')
        self.log("7. 打开淘宝直播间，点击扩展图标开始捕获", 'info')
        self.log("=" * 50, 'info')
        self.log("提示: 确保本地 WebSocket 服务器 ws_server.py 已运行", 'info')
        self.log("运行命令: python ws_server.py", 'info')

        ws = self.connect_to_browser_ws()

        if not ws:
            self.log("无法连接到本地服务器", 'error')
            return

        self.ws = ws

        while self.running:
            try:
                ws.run_forever(ping_interval=30, ping_timeout=10)
                if self.running:
                    self.log("连接断开，3秒后重连...", 'info')
                    time.sleep(3)
                    if self.running:
                        ws = self.connect_to_browser_ws()
                        if ws:
                            self.ws = ws
                        else:
                            self.log("重连失败", 'error')
                            break
            except Exception as e:
                self.log(f"WebSocket运行错误: {str(e)}", 'error')
                if self.running:
                    time.sleep(3)

    def stop(self):
        self.running = False
        if self.ws:
            self.ws.close()


def main():
    if len(sys.argv) < 2:
        print(json.dumps({'error': '请提供直播间ID或URL'}), flush=True)
        sys.exit(1)

    room_id = sys.argv[1]

    extracted = extract_room_id(room_id)
    if extracted:
        print(json.dumps({'info': f'从 {room_id[:50]}... 提取到 roomId: {extracted}'}), flush=True)
    else:
        print(json.dumps({'info': f'未能从URL提取roomId，使用原始输入: {room_id}'}), flush=True)

    fetcher = TaobaoLiveFetcher(room_id)

    try:
        fetcher.start()
    except KeyboardInterrupt:
        fetcher.stop()
    except Exception as e:
        print(json.dumps({'error': str(e)}), flush=True)
        sys.exit(1)


if __name__ == '__main__':
    main()
