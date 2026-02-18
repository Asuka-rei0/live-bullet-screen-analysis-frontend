import sys
import json
import time
import re
import threading
import requests
import websocket
from urllib.parse import urlparse, parse_qs

def extract_room_id(input_str):
    """从URL或字符串中提取淘宝直播间的roomId或feedId"""
    input_str = input_str.strip()

    # 如果是纯数字，直接返回
    if re.match(r'^\d+$', input_str):
        return input_str

    # 尝试从URL中提取liveId (tbzb.taobao.com使用liveId)
    live_id_match = re.search(r'[?&]liveId=(\d+)', input_str)
    if live_id_match:
        return live_id_match.group(1)

    # 尝试从URL中提取feedId (淘宝直播主要使用feedId)
    feed_id_match = re.search(r'[?&]feedId=(\d+)', input_str)
    if feed_id_match:
        return feed_id_match.group(1)

    # 尝试从URL中提取roomId
    room_id_match = re.search(r'[?&]roomId=(\d+)', input_str)
    if room_id_match:
        return room_id_match.group(1)

    # 匹配 /live/数字
    room_id_match = re.search(r'/live/(\d+)', input_str)
    if room_id_match:
        return room_id_match.group(1)

    # 匹配 /room/index.htm 后的数字
    room_id_match = re.search(r'/room/index\.htm\?.*?(\d+)', input_str)
    if room_id_match:
        return room_id_match.group(1)

    # 匹配结尾的数字
    room_id_match = re.search(r'/(\d+)$', input_str)
    if room_id_match:
        return room_id_match.group(1)

    # 如果是 tbzb.taobao.com/live?spm=xxx 这种推广链接，需要访问页面获取真实roomId
    if 'tbzb.taobao.com/live' in input_str and 'spm=' in input_str:
        return 'NEED_FETCH'  # 标记需要通过访问页面获取

    return None


def fetch_room_id_from_url(url):
    """通过访问URL获取真实的直播间ID"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://taobao.com/',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
        resp = requests.get(url, headers=headers, timeout=15, allow_redirects=True)
        final_url = resp.url

        # 从最终URL中提取roomId或feedId
        room_id = extract_room_id(final_url)
        if room_id and room_id != 'NEED_FETCH':
            return room_id

        # 从页面内容中提取
        content = resp.text

        # 尝试从JavaScript中提取 roomId 或 feedId
        patterns = [
            r'["\']roomId["\']\s*:\s*["\']?(\d+)["\']?',
            r'["\']feedId["\']\s*:\s*["\']?(\d+)["\']?',
            r'roomId\s*=\s*["\']?(\d+)["\']?',
            r'feedId\s*=\s*["\']?(\d+)["\']?',
            r'"room_id"\s*:\s*(\d+)',
            r'"feed_id"\s*:\s*(\d+)',
        ]

        for pattern in patterns:
            match = re.search(pattern, content)
            if match:
                return match.group(1)

        return None

    except Exception as e:
        return None


class TaobaoLiveFetcher:
    def __init__(self, room_id):
        # 如果传入的是URL，先提取roomId
        self.room_id = extract_room_id(room_id)
        if not self.room_id:
            self.room_id = room_id
        self.ws = None
        self.running = False
        self.seen_messages = set()

    def log(self, msg, msg_type='info'):
        output = json.dumps({msg_type: msg}, ensure_ascii=False)
        print(output, flush=True)

    def get_live_info(self):
        try:
            url = f"https://api.taobao.com/live/v1/room/info?room_id={self.room_id}"
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://taobao.com/',
            }
            resp = requests.get(url, headers=headers, timeout=10)
            data = resp.json()
            if data.get('success'):
                return data.get('data', {})
            return None
        except Exception as e:
            self.log(f"获取直播间信息失败: {str(e)}", 'error')
            return None

    def get_websocket_url(self):
        try:
            url = "https://h5api.m.taobao.com/h5/mtop.mediaplatform.live.encryption/1.0/"
            params = {
                'jsv': '2.6.1',
                'appKey': '12574478',
                't': int(time.time() * 1000),
                'sign': '',
                'api': 'mtop.mediaplatform.live.encryption',
                'v': '1.0',
                'type': 'originaljson',
                'dataType': 'originaljson',
                'H5Request': 'true',
                'preventAsync': 'true',
                'MRSSID': 'hts_1b0a7e',
                'cookie2': 'tt_webid',
                'data': json.dumps({
                    "roomId": self.room_id,
                    "id": str(int(time.time() * 1000))
                })
            }
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://taobao.com/',
                'Accept': '*/*',
            }
            resp = requests.get(url, params=params, headers=headers, timeout=10)
            data = resp.json()
            if data.get('ret') == ['SUCCESS::调用成功']:
                encrypt_data = data.get('data', {}).get('encryptData', {})
                wss_url = encrypt_data.get('wssUrl', '')
                token = encrypt_data.get('token', '')
                return wss_url, token
            return None, None
        except Exception as e:
            self.log(f"获取WebSocket URL失败: {str(e)}", 'error')
            return None, None

    def on_message(self, ws, message):
        try:
            if isinstance(message, bytes):
                message = message.decode('utf-8')

            data = json.loads(message)
            msg_type = data.get('type', '')

            if msg_type == 'notification':
                content = data.get('content', {})
                body = content.get('body', {})

                if body.get('type') == 'COMMENT':
                    comment = body.get('comment', {})
                    msg_id = comment.get('id', '')
                    if msg_id in self.seen_messages:
                        return
                    self.seen_messages.add(msg_id)

                    user_info = comment.get('user', {})
                    sender = user_info.get('nick', user_info.get('displayName', '匿名'))
                    text = comment.get('content', '')

                    if text:
                        bullet_data = {
                            'type': 'chat',
                            'sender': sender,
                            'content': text,
                            'uid': user_info.get('userId', ''),
                            'timestamp': int(time.time() * 1000)
                        }
                        print(json.dumps(bullet_data, ensure_ascii=False), flush=True)

                elif body.get('type') == 'LIKE':
                    user_info = body.get('user', {})
                    sender = user_info.get('nick', user_info.get('displayName', '点赞用户'))

                    bullet_data = {
                        'type': 'like',
                        'sender': sender,
                        'content': '点赞',
                        'uid': user_info.get('userId', ''),
                        'timestamp': int(time.time() * 1000)
                    }
                    print(json.dumps(bullet_data, ensure_ascii=False), flush=True)

                elif body.get('type') == 'GIFT':
                    gift_info = body.get('gift', {})
                    user_info = body.get('user', {})
                    sender = user_info.get('nick', user_info.get('displayName', '送礼用户'))

                    bullet_data = {
                        'type': 'gift',
                        'sender': sender,
                        'content': f"送{gift_info.get('name', '礼物')}",
                        'uid': user_info.get('userId', ''),
                        'timestamp': int(time.time() * 1000)
                    }
                    print(json.dumps(bullet_data, ensure_ascii=False), flush=True)

        except json.JSONDecodeError:
            pass
        except Exception as e:
            self.log(f"处理消息失败: {str(e)}", 'error')

    def on_error(self, ws, error):
        self.log(f"WebSocket错误: {str(error)}", 'error')

    def on_close(self, ws, close_status_code, close_msg):
        self.log(f"WebSocket连接关闭: {close_status_code} - {close_msg}", 'info')
        self.running = False

    def on_open(self, ws):
        self.log("WebSocket连接已建立", 'info')
        self.running = True

        join_msg = {
            'type': 'join',
            'roomId': self.room_id
        }
        ws.send(json.dumps(join_msg))

    def start(self):
        self.log(f"开始抓取淘宝直播 {self.room_id} 的弹幕", 'info')

        wss_url, token = self.get_websocket_url()

        if not wss_url:
            self.log("无法获取WebSocket地址，尝试备用方案", 'info')
            wss_url = f"wss://gate.taobao.com/ws?roomId={self.room_id}"

        if token:
            wss_url = f"{wss_url}&token={token}"

        self.log(f"连接WebSocket: {wss_url[:80]}...", 'info')

        ws = websocket.WebSocketApp(
            wss_url,
            on_message=self.on_message,
            on_error=self.on_error,
            on_close=self.on_close,
            on_open=self.on_open
        )

        self.ws = ws

        while self.running:
            try:
                ws.run_forever(ping_interval=30, ping_timeout=10)
                if self.running:
                    self.log("连接断开，尝试重连...", 'info')
                    time.sleep(3)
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

    # 提取实际的 roomId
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
