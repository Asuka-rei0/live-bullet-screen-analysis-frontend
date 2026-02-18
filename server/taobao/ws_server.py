import asyncio
import json
import websockets
import requests

connected_clients = set()
seen_messages = set()

SERVER_URL = "http://127.0.0.1:3000"

async def send_to_backend(bullet_data):
    """发送弹幕到 Node.js 后端"""
    try:
        requests.post(
            f"{SERVER_URL}/api/bullets/realtime",
            json=bullet_data,
            timeout=5
        )
    except Exception as e:
        pass

async def handle_client(websocket):
    client_id = id(websocket)
    print(f"[服务器] 客户端 {client_id} 已连接")
    connected_clients.add(websocket)

    room_id = None

    try:
        await websocket.send(json.dumps({
            "type": "connected",
            "message": "已连接到淘宝弹幕服务器"
        }))

        async for message in websocket:
            try:
                data = json.loads(message)
                msg_type = data.get('type', '')

                if msg_type == 'ping':
                    await websocket.send(json.dumps({"type": "pong"}))

                elif msg_type == 'status':
                    print(f"[服务器] 状态: {data.get('message', '')}")

                elif msg_type == 'join':
                    room_id = data.get('roomId', 'unknown')
                    print(f"[服务器] 客户端加入房间: {room_id}")
                    print(f"[服务器] URL: {data.get('url', '')}")

                elif msg_type == 'chat':
                    sender = data.get('sender', '匿名')
                    content = data.get('content', '')
                    uid = data.get('uid', '')
                    timestamp = data.get('timestamp', '')

                    msg_key = f"{timestamp}_{uid}_{content}"
                    if msg_key in seen_messages:
                        continue
                    seen_messages.add(msg_key)

                    bullet_data = {
                        'type': 'chat',
                        'sender': sender,
                        'content': content,
                        'uid': uid,
                        'timestamp': timestamp,
                        'roomId': room_id
                    }
                    print(json.dumps(bullet_data, ensure_ascii=False))

                    asyncio.create_task(send_to_backend(bullet_data))

                elif msg_type == 'like':
                    sender = data.get('sender', '点赞用户')
                    bullet_data = {
                        'type': 'like',
                        'sender': sender,
                        'content': '点赞',
                        'uid': data.get('uid', ''),
                        'timestamp': data.get('timestamp', ''),
                        'roomId': room_id
                    }
                    print(json.dumps(bullet_data, ensure_ascii=False))

                elif msg_type == 'gift':
                    sender = data.get('sender', '送礼用户')
                    bullet_data = {
                        'type': 'gift',
                        'sender': sender,
                        'content': data.get('content', ''),
                        'uid': data.get('uid', ''),
                        'timestamp': data.get('timestamp', ''),
                        'roomId': room_id
                    }
                    print(json.dumps(bullet_data, ensure_ascii=False))

            except json.JSONDecodeError:
                print(f"[服务器] 收到无效JSON: {message[:100]}")

    except Exception as e:
        print(f"[服务器] 客户端 {client_id} 断开: {e}")
    finally:
        connected_clients.remove(websocket)

async def main():
    host = '0.0.0.0'
    port = 8765

    print(f"[服务器] 启动 WebSocket 服务器 ws://{host}:{port}")
    print(f"[服务器] 等待 Chrome 扩展连接...")

    async with websockets.serve(handle_client, host, port):
        await asyncio.Future()

if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[服务器] 已停止")
