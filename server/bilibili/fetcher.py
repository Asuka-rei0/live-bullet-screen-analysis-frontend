#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Bilibili 直播弹幕抓取脚本 - 输出 JSON 到 stdout
使用 blivedm 库: https://github.com/xfgryujk/blivedm
"""
import sys
import json
import asyncio
import logging

logging.basicConfig(level=logging.WARNING)

def debug(msg):
    print(json.dumps({"debug": msg}), file=sys.stderr, flush=True)

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "请提供 room_id"}), file=sys.stderr)
        sys.exit(1)
    
    room_id = sys.argv[1].strip()
    if not room_id:
        print(json.dumps({"error": "room_id 不能为空"}), file=sys.stderr)
        sys.exit(1)
    
    try:
        import blivedm
        import blivedm.models.web as web_models
    except ImportError:
        print(json.dumps({"error": "请安装 blivedm: pip install blivedm"}), file=sys.stderr)
        sys.exit(1)
    
    print(json.dumps({"status": "connecting", "liveId": room_id}), flush=True)
    
    class MyHandler(blivedm.BaseHandler):
        def _on_danmaku(self, client: blivedm.BLiveClient, message: web_models.DanmakuMessage):
            danmu = {
                'type': 'chat',
                'sender': message.uname or '匿名',
                'content': message.msg,
                'uid': message.uid,
                'timestamp': message.timestamp,
                'province': '',
                'city': ''
            }
            print(json.dumps(danmu, ensure_ascii=False), flush=True)
        
        def _on_gift(self, client: blivedm.BLiveClient, message: web_models.GiftMessage):
            gift = {
                'type': 'gift',
                'sender': message.uname or '匿名',
                'content': f'送出 {message.gift_name}x{message.num}',
                'uid': message.uid,
                'gift_id': message.gift_id,
                'gift_name': message.gift_name,
                'num': message.num,
                'price': message.price,
                'coin_type': message.coin_type
            }
            print(json.dumps(gift, ensure_ascii=False), flush=True)
        
        def _on_buy_guard(self, client: blivedm.BLiveClient, message: web_models.GuardBuyMessage):
            member = {
                'type': 'member',
                'sender': message.username or '匿名',
                'uid': message.uid,
                'gift_name': message.gift_name,
                'num': message.num,
                'price': message.price,
                'guard_level': message.guard_level
            }
            print(json.dumps(member, ensure_ascii=False), flush=True)
        
        def _on_super_chat(self, client: blivedm.BLiveClient, message: web_models.SuperChatMessage):
            sc = {
                'type': 'super_chat',
                'sender': message.uname or '匿名',
                'content': message.message,
                'uid': message.uid,
                'price': message.price,
                'background_bottom_color': message.background_bottom_color,
                'background_color': message.background_color
            }
            print(json.dumps(sc, ensure_ascii=False), flush=True)
        
        def _on_interact_word_v2(self, client: blivedm.BLiveClient, message: web_models.InteractWordV2Message):
            interact = {
                'type': 'enter',
                'sender': message.username or '匿名',
                'uid': message.uid,
                'timestamp': message.timestamp
            }
            print(json.dumps(interact, ensure_ascii=False), flush=True)
    
    async def run():
        client = blivedm.BLiveClient(int(room_id))
        client.set_handler(MyHandler())
        
        debug(f"创建 BLiveClient 成功, room_id: {room_id}")
        print(json.dumps({"status": "connected", "liveId": room_id}), flush=True)
        
        client.start()
        
        try:
            while True:
                await asyncio.sleep(1)
        except asyncio.CancelledError:
            pass
        finally:
            client.stop()
    
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        pass
    except Exception as e:
        debug(f"运行错误: {e}")
        print(json.dumps({"error": str(e)}), file=sys.stderr, flush=True)

if __name__ == "__main__":
    main()
