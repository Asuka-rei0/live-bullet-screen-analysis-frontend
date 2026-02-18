#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
抖音直播弹幕抓取脚本 - 输出 JSON 到 stdout
依赖: 需先克隆 DouyinLiveWebFetcher 到 ./lib 目录
"""
import sys
import json
import os

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "请提供 live_id 参数"}), file=sys.stderr)
        sys.exit(1)
    live_id = sys.argv[1].strip()
    if not live_id:
        print(json.dumps({"error": "live_id 不能为空"}), file=sys.stderr)
        sys.exit(1)

    lib_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib")
    if not os.path.isdir(lib_path):
        print(json.dumps({"error": "未找到 DouyinLiveWebFetcher，请先运行: git clone https://github.com/saermart/DouyinLiveWebFetcher.git lib"}), file=sys.stderr)
        sys.exit(1)

    sys.path.insert(0, lib_path)
    os.chdir(lib_path)

    try:
        from liveMan import DouyinLiveWebFetcher
    except ImportError as e:
        print(json.dumps({"error": f"导入失败: {e}，请确保 lib 目录包含 DouyinLiveWebFetcher 并安装其依赖"}), file=sys.stderr)
        sys.exit(1)

    # 导入 protobuf 类
    from protobuf.douyin import ChatMessage, MemberMessage, GiftMessage

    class JsonOutputFetcher(DouyinLiveWebFetcher):
        def _parseChatMsg(self, payload):
            try:
                message = ChatMessage().parse(payload)
                user_name = message.user.nick_name if message.user else ''
                content = message.content or ''
                # best-effort：从用户资料中取“地区”字段（注意：不是 IP）
                province = ''
                city = ''
                if message.user:
                    # 字段名随上游库/协议可能变化，需容错
                    for key in ("province", "province_name", "provinceName", "region", "region_name", "regionName"):
                        if hasattr(message.user, key):
                            v = getattr(message.user, key)
                            if v:
                                province = str(v)
                                break
                    for key in ("city", "city_name", "cityName"):
                        if hasattr(message.user, key):
                            v = getattr(message.user, key)
                            if v:
                                city = str(v)
                                break
                    # 有些协议会把地理信息放在 location / signature / extra 里，这里不强行解析

                obj = {
                    "type": "chat",
                    "sender": user_name,
                    "content": content,
                    "province": province,
                    "city": city,
                }
                print(json.dumps(obj, ensure_ascii=False), flush=True)
            except Exception as e:
                print(json.dumps({"error": f"parseChatMsg: {e}"}), file=sys.stderr, flush=True)

        def _parseMemberMsg(self, payload):
            try:
                message = MemberMessage().parse(payload)
                user_name = message.user.nick_name if message.user else ''
                obj = {"type": "member", "sender": user_name}
                print(json.dumps(obj, ensure_ascii=False), flush=True)
            except Exception as e:
                pass  # 进场消息可忽略错误

        def _parseGiftMsg(self, payload):
            try:
                message = GiftMessage().parse(payload)
                user_name = message.user.nick_name if message.user else ''
                gift_name = message.gift.name if message.gift else ''
                gift_cnt = message.combo_count or 1
                obj = {"type": "gift", "sender": user_name, "content": f"送出 {gift_name}x{gift_cnt}"}
                print(json.dumps(obj, ensure_ascii=False), flush=True)
            except Exception as e:
                pass  # 礼物消息可忽略错误

    print(json.dumps({"status": "connecting", "liveId": live_id}), flush=True)
    room = JsonOutputFetcher(live_id)
    room.start()

if __name__ == "__main__":
    main()
