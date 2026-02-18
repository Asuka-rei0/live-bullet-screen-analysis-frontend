import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  Badge,
  Button,
  Grid,
  GridItem,
  List,
  ListItem,
  ListIcon,
  Divider,
  useToast,
  Spinner,
  Textarea,
  Wrap,
  WrapItem,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Icon,
  Flex,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Stat,
  StatLabel,
  StatNumber,
  Tooltip
} from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaExclamationTriangle, FaDownload, FaCommentDots, FaUsers, FaChartBar, FaPlay, FaVideo, FaExternalLinkAlt } from 'react-icons/fa';
import io from 'socket.io-client';
import { apiGet, apiPost, apiExport } from '../api/client';
import { SOCKET_ORIGIN } from '../api/config';

/** 合并并去重后的抖音/直播弹幕表情映射 */
const BULLET_EMOJI_MAP = {
  "玫瑰": "🌹", "赞": "👍", "爱心": "❤️", "心": "❤️", "鼓掌": "👏", "礼物": "🎁", "鲜花": "💐",
  "啤酒": "🍺", "蛋糕": "🎂", "烟花": "🎆", "钻石": "💎", "火箭": "🚀", "火焰": "🔥", "星星": "⭐",
  "太阳": "☀️", "月亮": "🌙", "钱": "💰", "红包": "🧧", "抱拳": "🙏", "呲牙": "😁", "偷笑": "😏",
  "酷": "😎", "发怒": "😠", "难过": "😢", "害羞": "😳", "闭嘴": "🤐", "睡": "😴", "大哭": "😭",
  "尴尬": "😅", "吐": "🤮", "笑": "😄", "可爱": "😊", "色": "😍", "亲亲": "😘", "生病": "🤒",
  "骷髅": "💀", "便便": "💩", "猪头": "🐷", "狗头": "🐶", "猫": "🐱", "凋谢": "🥀", "心碎": "💔",
  "炸弹": "💣", "拳头": "✊", "胜利": "✌️", "强": "💪", "握手": "🤝", "再见": "👋", "咖啡": "☕",
  "茶": "🍵", "饭": "🍚", "西瓜": "🍉", "OK": "👌", "ok": "👌", "亮": "💡", "福": "🧧", "666": "👏",
  "6666": "👏", "66666": "👏", "233": "😂", "2333": "😂", "23333": "😂", "流泪": "😭", "哭泣": "😭",
  "感谢": "🙏", "谢谢": "🙏", "谢谢老板": "🙏", "谢谢大哥": "🙏", "谢谢大哥大嫂": "🙏", "谢谢大哥大嫂们": "🙏", "谢谢大哥大嫂们": "🙏",
  "泪奔": "😭", "泪目": "😭", "泪流满面": "😭", 
  "捂脸":"🤭",
  // 数字/特殊组合
  "100": "💯", "100分": "💯", "88": "👋", "886": "👋", "520": "💘", "521": "💘", "1314": "💞", "1314520": "💍",
  "999": "🔁", "777": "🍀", "666666": "👏",

  // 感叹/情绪
  "哈哈": "😄", "哈哈哈": "😄", "笑死": "😂", "哭了": "😭", "扎心了": "💔", "扎心": "💔",
  "惊了": "😲", "卧槽": "😱", "我震惊了": "😳", "震惊": "😱", "无语": "😶", "好家伙": "🤯",
  "好可爱": "🥰", "太甜了": "🍬", "甜到蛀牙": "🍭", "酸了": "😏", "我酸了": "😒", "泪": "😂",
  "笑哭": "😂", "惊喜": "🎊", "震惊": "😱",

  // 支持/互动
  "点赞": "👍", "点个赞": "👍", "点 赞": "👍", "打call": "📣", "打call了": "📣", "应援": "🎌",
  "上车": "🚗", "坐等": "⌛", "排队": "📋", "围观": "👀", "看热闹": "👀", "互动": "🤝",
  "关注": "🔔", "订阅": "🔔", "收藏": "⭐", "投票": "🗳️", "投一票": "🗳️", "支持": "👍",

  // 礼物/榜单
  "送礼": "🎁", "刷礼物": "🎁", "送花": "💐", "送钻": "💎", "上榜": "📈", "榜一": "🥇",
  "榜二": "🥈", "榜三": "🥉", "礼物到": "🎉", "大礼": "🎊", "豪刷": "🏦", "礼物箱": "🎁", "送你": "🎁",

  // 行为/请求类
  "求带": "🙏", "带飞": "🚁", "带我": "🪂", "教我": "📚", "求教程": "📘", "求链接": "🔗",
  "下播": "🔚", "开播": "🔴", "开始": "▶️", "结束": "⏹️", "回放": "🔁", "回看": "🔁",
  "举报": "🚨", "禁言": "🔇", "封禁": "⛔", "求婚": "💍",

  // 人称/称呼类
  "主播": "🎙️", "小姐姐": "👧", "小哥哥": "👦", "帅哥": "🧑‍🎤", "美女": "👩", "老铁": "🤝",
  "老板": "🧑‍💼", "群主": "👑", "管理员": "🔧", "粉丝": "🫶", "粉丝团": "👥",

  // 颜值/声线/夸赞
  "颜值": "✨", "颜值在线": "✨", "颜值爆表": "🌟", "声音好听": "🎶", "声线甜": "🍯",
  "声控": "🎧", "好听": "🎵", "实力唱将": "🎤", "厉害": "🔥", "给力": "🔥", "牛": "🐂",
  "牛逼": "🚀", "太棒了": "🙌", "棒": "👍", "绝了": "🤯", "强": "💪",

  // 美食/饮品
  "泡面": "🍜", "小吃": "🍢", "烤串": "🍢", "小龙虾": "🦐", "火锅": "🍲", "奶茶": "🧋",
  "奶茶一杯": "🧋", "蛋挞": "🥧", "糖葫芦": "🍡", "外卖": "🥡", "披萨": "🍕", "汉堡": "🍔",
  "鸡腿": "🍗", "冰淇淋": "🍦", "咖啡": "☕", "饮料": "🥤", "饭": "🍚", "西瓜": "🍉",

  // 场景/活动
  "演唱会": "🎫", "演出": "🎭", "比赛": "🏆", "抽奖": "🎟️", "庆祝": "🎉", "派对": "🥳",
  "节日快乐": "🎊", "送上花束": "💐", "演出中": "🎭",

  // 调侃/吐槽
  "尬": "😬", "尴尬": "😅", "辣眼睛": "👀", "皮": "😜", "皮一下": "😏", "尬聊": "🙃",
  "老实人": "🧑‍🌾", "翻车": "🚗💥", "辣眼": "👀",

  // 网络用语/缩写/符号
  "lol": "😆", "GG": "💀", "NB": "🔥", "orz": "🙇", "xd": "😆", "ok了": "👌", "ok": "👌",
  ":)": "🙂", ":-)": "🙂", ":D": "😄", ":-D": "😄", ":(": "☹️", "T_T": "😭", "QAQ": "😭",
  "O(∩_∩)O": "😊", "(～￣▽￣)～": "😌",

  // 表情组合 / 手势
  "比心": "💓", "比心心": "💓", "双手比心": "🫶", "双手鼓掌": "👏", "挥手": "👋", "举手": "✋",
  "敬礼": "🫡", "握爪": "🤝", "抱抱": "🤗", "握手": "🤝", "掌声": "👏", "欢呼": "📣",

  // 旅行/周边/打卡
  "旅行": "✈️", "旅游": "🧳", "打卡": "📌", "签到": "📍", "机票": "🎫", "度假": "🏖️",

  // 商务/支付
  "付钱": "💸", "刷卡": "💳", "支付宝": "🧾", "微信": "💬", "微信支付": "💬", "红包雨": "🧧",
  "拆红包": "🧧", "钱包": "👛", "支付": "💳", "刷单": "🏷️",

  // 音乐 / 媒体
  "bgm": "🎵", "音符": "🎶", "音响": "🔊", "麦克风": "🎙️", "直播中": "🔴", "回放": "🔁",

  // 游戏 / 竞技
  "开黑": "🎮", "组队": "🧑‍🤝‍🧑", "carry": "🛡️", "神操作": "🪄",

  // 其它常用
  "星星眼": "🤩", "睡觉": "😴", "困了": "😪", "打瞌睡": "😴", "发呆": "😵‍💫",
  "放烟花": "🎆", "收藏": "⭐", "关注我": "🔔", "关注一下": "🔔", "划重点": "🔎",
  "公告": "📢", "提醒": "🔔", "问题": "❓", "答案": "✅", "手机": "📱", "投票": "🗳️"
};


function renderBulletContent(text) {
  if (typeof text !== 'string') return text || '';
  return text.replace(/\[([^\]]+)\]/g, (_, name) => BULLET_EMOJI_MAP[name?.trim()] ?? `[${name}]`);
}

const ResultPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const socketRef = useRef(null);
  const liveAreaRef = useRef(null);
  const liveContentBoxRef = useRef(null);
  const livePopupRef = useRef(null);
  const liveCardRef = useRef(null); // 引用整个直播内容卡片
  
  const [analysisData, setAnalysisData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [realtimeBullets, setRealtimeBullets] = useState([]);
  // 统计值：不受展示列表(最多50条)影响
  const [totalBulletCount, setTotalBulletCount] = useState(0);
  const [suspiciousBulletCount, setSuspiciousBulletCount] = useState(0);
  const [streamData, setStreamData] = useState(null);
  const [bulletLoading, setBulletLoading] = useState(true);
  const [livePopupOpen, setLivePopupOpen] = useState(false);
  const [livePopupRect, setLivePopupRect] = useState(null);

  // 实时分析数据
  const [realtimeAnalysis, setRealtimeAnalysis] = useState(null);
  const [riskLevel, setRiskLevel] = useState('low');

  // 弹幕流相关状态
  const bulletListRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);
  const isHoveringRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false); // 新增：暂停状态（点击后才恢复）
  const isPausedRef = useRef(false);
  const isAutoScrollingRef = useRef(false); // 新增：标记是否正在自动滚动
  const autoScrollEndTimeRef = useRef(0); // 新增：自动滚动结束的时间戳
  const [newBulletCount, setNewBulletCount] = useState(0);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const isAtBottomRef = useRef(true);
  const newBulletsBufferRef = useRef([]);
  const [showScrollbar, setShowScrollbar] = useState(false);
  const [isScrollbarActive, setIsScrollbarActive] = useState(false);
  const lastScrollTimeRef = useRef(0);
  const lastAutoScrollTimeRef = useRef(0);
  const consecutiveFailCountRef = useRef(0);
  const batchUpdateRef = useRef({ count: 0, suspicious: 0, timer: null });
  const autoScrollMonitorRef = useRef(null);
  const isUserInteractingRef = useRef(false);
  const bulletBufferRef = useRef([]);
  const bulletFlushTimerRef = useRef(null);
  const VISIBLE_BULLETS = 30; // 可见弹幕数量

  // 同步ref和state
  useEffect(() => {
    isHoveringRef.current = isHovering;
  }, [isHovering]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    isAtBottomRef.current = isAtBottom;
  }, [isAtBottom]);

  // 弹窗状态
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [selectedSender, setSelectedSender] = useState(null);
  const [senderBullets, setSenderBullets] = useState([]);
  const {
    isOpen: isClusterModalOpen,
    onOpen: onClusterModalOpen,
    onClose: onClusterModalClose
  } = useDisclosure();
  const {
    isOpen: isSenderModalOpen,
    onOpen: onSenderModalOpen,
    onClose: onSenderModalClose
  } = useDisclosure();

  const feedbackTags = ['分析准确', '分析有误', '改进建议', '非常有用', '需要更多证据'];

  // 重置所有状态（用于新分析开始时）
  const resetAllState = () => {
    console.log('[ResultPage] 重置所有状态');
    setRealtimeBullets([]);
    setTotalBulletCount(0);
    setSuspiciousBulletCount(0);
    setRealtimeAnalysis(null);
    setRiskLevel('low');
    setSelectedCluster(null);
    setSelectedSender(null);
    setSenderBullets([]);
    setStreamData(null);
    setBulletLoading(true);
  };

  useEffect(() => {
    const data = location.state?.analysisData;
    if (data) {
      // 新分析开始，重置所有状态
      resetAllState();
      setAnalysisData(data);
      if (data.liveId) {
        fetchStreamData(data.liveId);
        fetchInitialBullets(data.liveId);
        connectWebSocket(data.liveUrl);
      }
    } else {
      toast({
        title: '无分析数据',
        description: '请先进行弹幕分析',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      navigate('/');
    }

    // 启动自动滚动监控（每10秒检查一次）
    autoScrollMonitorRef.current = setInterval(() => {
      if (isPausedRef.current || isScrollbarActive || !bulletListRef.current) return;

      requestAnimationFrame(() => {
        if (!bulletListRef.current) return;
        const { scrollTop, scrollHeight, clientHeight } = bulletListRef.current;
        const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
        const isActuallyAtBottom = distanceFromBottom < 50;

        if (isActuallyAtBottom) {
          lastAutoScrollTimeRef.current = Date.now();
          consecutiveFailCountRef.current = 0;
          return;
        }

        if (isAtBottomRef.current && !isActuallyAtBottom) {
          consecutiveFailCountRef.current += 1;
          if (consecutiveFailCountRef.current >= 2) {
            bulletListRef.current.scrollTop = bulletListRef.current.scrollHeight;
            lastAutoScrollTimeRef.current = Date.now();
            consecutiveFailCountRef.current = 0;
          }
        }
      });
    }, 10000);

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (autoScrollMonitorRef.current) {
        clearInterval(autoScrollMonitorRef.current);
        autoScrollMonitorRef.current = null;
      }
      if (batchUpdateRef.current.timer) {
        clearTimeout(batchUpdateRef.current.timer);
        batchUpdateRef.current.timer = null;
      }
      if (bulletFlushTimerRef.current) {
        clearTimeout(bulletFlushTimerRef.current);
        bulletFlushTimerRef.current = null;
      }
    };
  }, [location.state, navigate, toast]);

  // 监听路由变化，离开当前页面时关闭直播弹窗
  useEffect(() => {
    console.log('[Route] 当前路径:', location.pathname);
    
    return () => {
      console.log('[Route] 组件卸载，关闭直播弹窗');
      // 组件卸载时（离开页面）关闭直播弹窗
      const popup = livePopupRef.current;
      if (popup && !popup.closed) {
        try { 
          popup.close(); 
          console.log('[Route] 直播弹窗已关闭');
        } catch (e) {
          console.log('[Route] 关闭弹窗失败:', e.message);
        }
        livePopupRef.current = null;
      } else {
        console.log('[Route] 弹窗不存在或已关闭');
      }
    };
  }, [location.pathname]);
  
  // 页面关闭或刷新时关闭直播弹窗
  useEffect(() => {
    const onBeforeUnload = () => {
      const popup = livePopupRef.current;
      if (popup && !popup.closed) {
        try { popup.close(); } catch (_) {}
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  // 直播弹窗：主窗口获焦或点击时把弹窗重新置顶，避免直播窗口被盖住
  useEffect(() => {
    const bringPopupToFront = () => {
      const popup = livePopupRef.current;
      if (popup && !popup.closed) {
        try {
          popup.focus();
        } catch (_) {}
      }
    };
    window.addEventListener('focus', bringPopupToFront);
    document.addEventListener('mousedown', bringPopupToFront);
    return () => {
      window.removeEventListener('focus', bringPopupToFront);
      document.removeEventListener('mousedown', bringPopupToFront);
    };
  }, []);

  // 轮询检测弹窗是否被关闭，关闭后恢复布局并解锁滚动
  useEffect(() => {
    if (!livePopupOpen) return;
    document.body.style.overflow = 'hidden';
    const tid = setInterval(() => {
      const popup = livePopupRef.current;
      if (popup?.closed) {
        livePopupRef.current = null;
        setLivePopupOpen(false);
        setLivePopupRect(null);
        document.body.style.overflow = '';
      }
    }, 300);
    return () => {
      clearInterval(tid);
      document.body.style.overflow = '';
    };
  }, [livePopupOpen]);

  const scrollToTopIfNeeded = async () => {
    // 获取所有可能的滚动位置
    const windowY = window.scrollY ?? window.pageYOffset ?? 0;
    const docElY = document.documentElement.scrollTop ?? 0;
    const bodyY = document.body.scrollTop ?? 0;
    const y = Math.max(windowY, docElY, bodyY);
    
    // 查找所有可能滚动的父元素
    const scrollableParents = [];
    let el = liveAreaRef.current;
    while (el && el !== document.body) {
      const style = window.getComputedStyle(el);
      if (style.overflow === 'auto' || style.overflow === 'scroll' || 
          style.overflowY === 'auto' || style.overflowY === 'scroll') {
        scrollableParents.push(el);
      }
      el = el.parentElement;
    }
    
    // 如果 window 没有滚动，且没有可滚动的父元素，无需处理
    if (y <= 0 && scrollableParents.length === 0) {
      return;
    }
    
    // 禁用平滑滚动
    const html = document.documentElement;
    const originalScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    
    // 滚动 window
    if (y > 0) {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    
    // 滚动所有父元素到顶部
    scrollableParents.forEach(parent => {
      parent.scrollTop = 0;
    });
    
    // 等待一小段时间确保渲染完成
    await new Promise(resolve => setTimeout(resolve, 150));
    
    // 再次滚动确保生效
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    scrollableParents.forEach(parent => {
      parent.scrollTop = 0;
    });
    
    // 恢复设置
    html.style.scrollBehavior = originalScrollBehavior;
  };

  const fetchStreamData = async (liveId) => {
    try {
      const data = await apiGet(`/stream/${liveId}`);
      setStreamData(data);
    } catch (error) {
      if (error?.status !== 404) {
        console.error('获取直播流失败:', error);
        toast({
          title: '获取直播流失败',
          description: error.message || '请稍后重试',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      }
      // 404 时保持 streamData 为 null，页面仍用 analysisData.liveId 展示直播区
    }
  };



  const fetchInitialBullets = async (liveId) => {
    try {
      setBulletLoading(true);
      const data = await apiGet(`/bullets/${liveId}?limit=20`);
      setRealtimeBullets(data.bullets || []);
      const total = typeof data.total === 'number' ? data.total : (data.bullets || []).length;
      const suspiciousTotal = typeof data.suspiciousTotal === 'number'
        ? data.suspiciousTotal
        : (data.bullets || []).filter((b) => b.isSuspicious).length;
      setTotalBulletCount(total);
      setSuspiciousBulletCount(suspiciousTotal);
    } catch (error) {
      console.error('获取弹幕失败:', error);
      toast({
        title: '获取弹幕失败',
        description: error.message || '请稍后重试',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setBulletLoading(false);
    }
  };

  const connectWebSocket = (liveUrl) => {
    if (!SOCKET_ORIGIN) return;
    try {
      socketRef.current = io(SOCKET_ORIGIN, {
        transports: ['websocket', 'polling'],
      });

      socketRef.current.on('connect', () => {
        console.log('[WebSocket] 已连接，发送订阅请求:', liveUrl);
        socketRef.current.emit('subscribe', { liveUrl });
      });

      socketRef.current.on('bullet', (bullet) => {
        // 将弹幕加入缓冲区，批量处理
        bulletBufferRef.current.push(bullet);
        
        // 批量更新计数
        batchUpdateRef.current.count += 1;
        if (bullet?.isSuspicious) {
          batchUpdateRef.current.suspicious += 1;
        }

        // 如果暂停状态，加入新消息缓冲区
        const currentlyPaused = isPausedRef.current;
        const currentlyAtBottom = isAtBottomRef.current;
        if (currentlyPaused || !currentlyAtBottom) {
          newBulletsBufferRef.current.push(bullet);
          setNewBulletCount(prev => prev + 1);
        }

        // 设置批量刷新定时器（200ms刷新一次，减少重渲染）
        if (!bulletFlushTimerRef.current) {
          bulletFlushTimerRef.current = setTimeout(() => {
            const bullets = bulletBufferRef.current;
            bulletBufferRef.current = [];
            bulletFlushTimerRef.current = null;

            if (bullets.length > 0) {
              setRealtimeBullets(prev => {
                const MAX_BULLETS = 100;
                const newBullets = [...prev, ...bullets];
                if (newBullets.length > MAX_BULLETS) {
                  return newBullets.slice(newBullets.length - MAX_BULLETS);
                }
                return newBullets;
              });

              // 批量更新计数
              const { count, suspicious } = batchUpdateRef.current;
              if (count > 0) {
                setTotalBulletCount(n => n + count);
                if (suspicious > 0) {
                  setSuspiciousBulletCount(n => n + suspicious);
                }
                batchUpdateRef.current.count = 0;
                batchUpdateRef.current.suspicious = 0;
              }

              // 自动滚动
              if (!isPausedRef.current && isAtBottomRef.current && bulletListRef.current) {
                const now = Date.now();
                if (now >= autoScrollEndTimeRef.current) {
                  autoScrollEndTimeRef.current = now + 300;
                  requestAnimationFrame(() => {
                    if (bulletListRef.current && !isPausedRef.current && isAtBottomRef.current) {
                      bulletListRef.current.scrollTop = bulletListRef.current.scrollHeight;
                      lastAutoScrollTimeRef.current = Date.now();
                    }
                  });
                }
              }
            }
          }, 300);
        }
      });

      // 监听实时分析更新
      socketRef.current.on('analysisUpdate', (payload) => {
        if (payload?.type === 'realtimeAnalysis' && payload?.data) {
          setRealtimeAnalysis(payload.data);
          setRiskLevel(payload.data.riskLevel);

          // 更新总体结论（如果风险等级变化）
          if (payload.data.conclusion) {
            setAnalysisData(prev => prev ? {
              ...prev,
              conclusion: payload.data.conclusion,
              clusters: payload.data.clusters || prev.clusters,
              suspiciousAccounts: payload.data.suspiciousAccounts || prev.suspiciousAccounts,
            } : prev);
          }
        }
      });

      socketRef.current.on('error', (payload) => {
        const msg = payload?.message || '实时弹幕连接异常';
        toast({
          title: '实时弹幕',
          description: msg,
          status: 'warning',
          duration: 3000,
          isClosable: true,
        });
      });

      socketRef.current.on('disconnect', () => {
        // 可做日志或提示
      });
    } catch (error) {
      console.error('WebSocket连接失败:', error);
    }
  };

  const handleExport = async () => {
    if (!analysisData?.analysisId) return;
    
    setLoading(true);
    try {
      const blob = await apiExport(analysisData.analysisId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analysis_${analysisData.analysisId}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: '导出成功',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: '导出失败',
        description: error.message || '请稍后重试',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  // 处理聚类点击
  const handleClusterClick = (cluster) => {
    setSelectedCluster(cluster);
    onClusterModalOpen();
  };

  // 处理可疑用户点击
  const handleSenderClick = (sender) => {
    setSelectedSender(sender);
    // 优先使用后端传来的弹幕数据，如果没有则从实时弹幕中筛选
    const bullets = sender.bullets?.length > 0
      ? sender.bullets.map(b => ({
          content: b.content,
          timestamp: b.timestamp,
          isSuspicious: b.isSuspicious,
          detectionDetails: { reasons: b.reasons },
        }))
      : realtimeBullets.filter(b => {
          const senderName = sender.sender;
          if (senderName && senderName.match(/\*$/)) {
            return b.uid === sender.uid;
          }
          return b.sender === senderName;
        });
    setSenderBullets(bullets);
    onSenderModalOpen();
  };

  const handleFeedback = async () => {
    if (!feedbackText.trim()) {
      toast({
        title: '请输入反馈内容',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      });
      return;
    }
    
    setLoading(true);
    try {
      await apiPost('/feedback', {
        analysisId: analysisData.analysisId,
        feedback: feedbackText.trim().slice(0, 500),
        tags: selectedTags,
      });
      
      toast({
        title: '反馈提交成功',
        description: '感谢您的反馈！',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      
      setFeedbackText('');
      setSelectedTags([]);
      onClose();
    } catch (error) {
      toast({
        title: '提交失败',
        description: error.message || '请稍后重试',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (tag) => {
    if (tag === '分析准确' || tag === '分析有误') {
      const oppositeTag = tag === '分析准确' ? '分析有误' : '分析准确';
      if (selectedTags.includes(oppositeTag)) {
        toast({
          title: '只能选择一项',
          description: '"分析准确"和"分析有误"不能同时选中',
          status: 'warning',
          duration: 2000,
          isClosable: true,
          position: 'top'
        });
        return;
      }
    }
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  if (!analysisData) {
    return (
      <Flex justify="center" align="center" minH="100vh">
        <Spinner size="xl" color="pink.400" thickness="4px" />
      </Flex>
    );
  }

  const isSuspicious = analysisData.conclusion?.includes('风险') || analysisData.conclusion?.includes('虚假');

  return (
    <Box minH="100vh" py={8}>
      <Container maxW="container.xl">
        <VStack spacing={6} align="stretch">
          <Flex justify="space-between" align="center">
            <Heading className="clay-title" size="xl">
              弹幕侦探分析报告
            </Heading>
            <Button
              onClick={() => navigate('/')}
              className="clay-button"
              size="md"
              colorScheme="pink"
              variant="outline"
            >
              返回首页
            </Button>
          </Flex>

          <Grid
            templateColumns={{ base: '1fr', lg: '2.3fr 1fr' }}
            gap={6}
            className="fade-in"
          >
            <GridItem>
              {analysisData.liveId && (
                <Box className="clay-card bounce-enter" h="full">
                  <VStack spacing={4} align="stretch" h="full">
                    <HStack>
                      <Icon as={FaVideo} boxSize={7} color="pink.400" />
                      <Heading size="md" className="clay-subtitle">
                        直播内容
                      </Heading>
                    </HStack>
                    
                    <Box w="full" flex="1" position="relative" sx={{ paddingBottom: '56.25%' }}>
                      <Box ref={liveAreaRef} position="absolute" inset={0}>
                        {livePopupOpen && livePopupRect && (
                          <Box w="full" h="full" aria-hidden pointerEvents="none" />
                        )}
                        <Box
                          ref={liveContentBoxRef}
                          bg="gray.900"
                          borderRadius="var(--border-radius-lg)"
                          overflow="hidden"
                          position="absolute"
                          inset={0}
                          boxShadow="0 8px 32px var(--clay-shadow)"
                        >
                          <Flex
                            direction="column"
                            justify="center"
                            align="center"
                            h="full"
                            gap={4}
                            p={6}
                            bg="gray.800"
                          >
                            <Icon as={FaVideo} boxSize={10} color="pink.400" opacity={0.9} />
                            <Text color="white" fontSize="sm" fontWeight="600" textAlign="center">
                              点击下方按钮，弹窗将按本区域大小打开并覆盖；打开后页面将锁定滚动
                            </Text>
                            <Button
                              leftIcon={<FaExternalLinkAlt />}
                              colorScheme="pink"
                              size="lg"
                              borderRadius="var(--border-radius-md)"
                              onClick={async (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                
                                const el = liveAreaRef.current;
                                if (!el) return;
                                
                                // 先滚动到顶部，等待滚动完全完成
                                await scrollToTopIfNeeded();
                                
                                // 额外等待，确保布局完全稳定
                                await new Promise(resolve => setTimeout(resolve, 200));
                                
                                // 滚动完成后，获取最新的元素位置（滚动后位置会变化）
                                // 获取外层卡片容器（包含标题和黑色区域）
                                const cardEl = el.closest('.clay-card');
                                if (!cardEl) return;
                                
                                const cardRect = cardEl.getBoundingClientRect();
                                
                                // 弹窗大小与整个卡片区域相同
                                const w = Math.max(400, Math.round(cardRect.width));
                                const h = Math.max(225, Math.round(cardRect.height));
                                
                                // 弹窗位置与卡片区域对齐，向下偏移浏览器标题栏高度
                                // 使得弹窗内容区域与卡片内容区域对齐
                                const titleBarHeight = 38; // 浏览器标题栏估算高度
                                const screenLeft = Math.round(window.screenX + cardRect.left);
                                const screenTop = Math.round(window.screenY + cardRect.top + titleBarHeight);
                                
                                // 注意：现代浏览器已忽略 resizable=no，窗口始终可调整大小
                                const features = `width=${w},height=${h},left=${screenLeft},top=${screenTop},menubar=no,toolbar=no,location=no,status=no,scrollbars=no,resizable=no`;
                                const platform = analysisData.platform || 'douyin';
                                let liveUrl = '';
                                switch (platform) {
                                  case 'bilibili':
                                    liveUrl = `https://live.bilibili.com/${analysisData.liveId}`;
                                    break;
                                  case 'taobao':
                                    liveUrl = `https://tbzb.taobao.com/live?liveId=${analysisData.liveId}`;
                                    break;
                                  case 'douyin':
                                  default:
                                    liveUrl = `https://live.douyin.com/${analysisData.liveId}`;
                                    break;
                                }
                                const popup = window.open(
                                  liveUrl,
                                  'liveWindow',
                                  features
                                );
                                if (popup) {
                                  livePopupRef.current = popup;
                                  setLivePopupRect({ left: cardRect.left, top: cardRect.top + titleBarHeight, width: cardRect.width, height: cardRect.height });
                                  setLivePopupOpen(true);
                                }
                              }}
                            >
                              打开直播间
                            </Button>
                          </Flex>
                        </Box>
                      </Box>
                    </Box>
                  </VStack>
                </Box>
              )}
            </GridItem>

            <GridItem>
              <Box
                className="clay-card"
                h={{ base: '520px', md: '600px' }}
                minH="420px"
                maxH="80vh"
                display="flex"
                flexDirection="column"
                overflow="hidden"
              >
                <VStack spacing={4} align="stretch" flex="1" minH={0} overflow="hidden">
                  <HStack justify="space-between" flexShrink={0}>
                    <HStack>
                      <Icon as={FaCommentDots} boxSize={6} color="pink.400" />
                      <Heading size="sm" className="clay-subtitle">
                        实时弹幕流
                      </Heading>
                    </HStack>
                    <Badge 
                      colorScheme="green" 
                      fontSize="md" 
                      px={4} 
                      py={2}
                      borderRadius="var(--border-radius-md)"
                      boxShadow="0 2px 8px rgba(180, 248, 200, 0.3)"
                    >
                      ⚡ 实时
                    </Badge>
                  </HStack>
                  
                  {bulletLoading ? (
                    <Flex justify="center" py={8} flex="1" minH={0}>
                      <Spinner color="pink.400" size="lg" thickness="3px" />
                    </Flex>
                  ) : (
                    <Box position="relative" flex="1" minH={0}>
                      <Box
                        ref={bulletListRef}
                        h="100%"
                        overflowY="auto"
                        overflowX="hidden"
                        onMouseEnter={() => {
                          setIsHovering(true);
                        }}
                        onMouseLeave={() => {
                          setIsHovering(false);
                          setIsScrollbarActive(false);
                          isUserInteractingRef.current = false;
                        }}
                        onMouseDown={() => {
                          setIsScrollbarActive(true);
                          isUserInteractingRef.current = true;
                        }}
                        onMouseUp={() => {
                          setIsScrollbarActive(false);
                          setTimeout(() => {
                            isUserInteractingRef.current = false;
                          }, 100);
                        }}
                        onWheel={() => {
                          isUserInteractingRef.current = true;
                          setTimeout(() => {
                            isUserInteractingRef.current = false;
                          }, 200);
                        }}
                        onKeyDown={(e) => {
                          // 键盘滚动（上下箭头、PageUp/Down等）时标记为用户主动交互
                          if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
                            isUserInteractingRef.current = true;
                            setTimeout(() => {
                              isUserInteractingRef.current = false;
                            }, 200);
                          }
                        }}
                        tabIndex={0}
                        onScroll={(e) => {
                          const { scrollTop, scrollHeight, clientHeight } = e.target;
                          const isBottom = scrollHeight - scrollTop - clientHeight < 30;
                          const now = Date.now();

                          // 保护期内忽略
                          if (now < autoScrollEndTimeRef.current) return;

                          // 最近自动滚动后忽略
                          if (now - lastAutoScrollTimeRef.current < 300) return;

                          // 节流
                          if (now - lastScrollTimeRef.current < 150) return;
                          lastScrollTimeRef.current = now;

                          // 只有用户主动交互才处理
                          if (!isUserInteractingRef.current) return;

                          const currentPaused = isPausedRef.current;
                          const currentAtBottom = isAtBottomRef.current;

                          if (isBottom !== currentAtBottom) {
                            setIsAtBottom(isBottom);
                            isAtBottomRef.current = isBottom;
                          }

                          if (!isBottom && !showScrollbar) {
                            setShowScrollbar(true);
                          } else if (isBottom && showScrollbar) {
                            setShowScrollbar(false);
                            setIsScrollbarActive(false);
                          }

                          if (!currentPaused && !isBottom) {
                            setIsPaused(true);
                            isPausedRef.current = true;
                            return;
                          }

                          if (isBottom && !currentAtBottom && currentPaused) {
                            setIsPaused(false);
                            isPausedRef.current = false;
                            setNewBulletCount(0);
                            newBulletsBufferRef.current = [];
                          }
                        }}
                        css={{
                          // 根据 showScrollbar 状态控制滚动条显示/隐藏
                          '&::-webkit-scrollbar': {
                            width: showScrollbar ? '8px' : '0px',
                            opacity: showScrollbar ? 1 : 0,
                            transition: 'all 0.3s ease',
                          },
                          '&::-webkit-scrollbar-track': {
                            background: showScrollbar ? 'var(--clay-bg)' : 'transparent',
                            borderRadius: 'var(--border-radius-sm)',
                            transition: 'all 0.3s ease',
                          },
                          '&::-webkit-scrollbar-thumb': {
                            background: showScrollbar ? (isScrollbarActive ? '#ff69b4' : 'var(--clay-pink)') : 'transparent',
                            borderRadius: 'var(--border-radius-sm)',
                            transition: 'all 0.3s ease',
                            boxShadow: isScrollbarActive ? '0 0 8px rgba(255, 105, 180, 0.8)' : 'none',
                          },
                          '&::-webkit-scrollbar-thumb:hover': {
                            background: '#ff69b4',
                            boxShadow: '0 0 10px rgba(255, 105, 180, 0.9)',
                          },
                          // Firefox 支持
                          scrollbarWidth: showScrollbar ? 'thin' : 'none',
                        }}
                      >
                        <List spacing={1} p={1}>
                          {realtimeBullets.length > 0 ? (
                            // 虚拟滚动：只渲染最后30条弹幕
                            realtimeBullets.slice(-VISIBLE_BULLETS).map((bullet) => (
                              <ListItem
                                key={bullet.id}
                                p={2}
                                bg={bullet.isSuspicious ? 'red.50' : 'pink.50'}
                                borderRadius="var(--border-radius-sm)"
                                fontSize="sm"
                                borderLeft={bullet.isSuspicious ? '3px solid' : 'none'}
                                borderLeftColor="red.400"
                              >
                                <Flex justify="space-between" align="center" gap={2}>
                                  <HStack flex={1} spacing={2}>
                                    <ListIcon
                                      as={bullet.isSuspicious ? FaExclamationTriangle : FaCommentDots}
                                      color={bullet.isSuspicious ? 'red.400' : 'pink.400'}
                                    />
                                    <Text
                                      flex={1}
                                      noOfLines={2}
                                      wordBreak="break-all"
                                      overflowWrap="break-word"
                                    >
                                      {renderBulletContent(bullet.content)}
                                    </Text>
                                  </HStack>
                                  {bullet.isSuspicious && (
                                    <Badge colorScheme="red" fontSize="xs">
                                      可疑
                                    </Badge>
                                  )}
                                </Flex>
                                <HStack justify="space-between" mt={1}>
                                  <Text fontSize="xs" color="var(--clay-text-light)">
                                    {bullet.sender && !bullet.sender.match(/\*$/) 
                                      ? bullet.sender 
                                      : bullet.uid 
                                        ? `UID:${bullet.uid}` 
                                        : (bullet.sender || '匿名')} · {new Date(bullet.timestamp).toLocaleTimeString('zh-CN')}
                                  </Text>
                                  {bullet.isSuspicious && bullet.detectionDetails?.score && (
                                    <Badge size="xs" colorScheme="red" variant="outline">
                                      评分: {bullet.detectionDetails.score}
                                    </Badge>
                                  )}
                                </HStack>
                              </ListItem>
                            ))
                          ) : (
                            <VStack py={6} spacing={2}>
                              <Text color="gray.500" fontSize="sm" textAlign="center">
                                暂无弹幕数据
                              </Text>
                              <Text color="gray.400" fontSize="xs" textAlign="center" maxW="240px">
                                实时弹幕需后端已安装抖音抓取环境且直播间在线时才会推送
                              </Text>
                            </VStack>
                          )}
                        </List>
                      </Box>

                      {/* 新消息提示 */}
                      {newBulletCount > 0 && (
                        <Box
                          position="absolute"
                          bottom={4}
                          left="0"
                          right="0"
                          display="flex"
                          justifyContent="center"
                          zIndex={10}
                          pointerEvents="none"
                        >
                          <Badge
                            colorScheme="pink"
                            fontSize="md"
                            px={4}
                            py={2}
                            borderRadius="full"
                            cursor="pointer"
                            boxShadow="0 4px 12px rgba(255, 179, 217, 0.5)"
                            _hover={{
                              transform: 'scale(1.05)',
                              boxShadow: '0 6px 16px rgba(255, 179, 217, 0.6)',
                            }}
                            transition="all 0.2s"
                            pointerEvents="auto"
                            onClick={() => {
                              if (bulletListRef.current) {
                                // 设置保护期，阻止任何 onScroll 事件处理
                                autoScrollEndTimeRef.current = Date.now() + 1000;
                                lastAutoScrollTimeRef.current = Date.now();

                                // 解除暂停状态
                                setIsPaused(false);
                                isPausedRef.current = false;

                                // 设置到底部状态
                                setIsAtBottom(true);
                                isAtBottomRef.current = true;

                                // 清除新消息计数
                                setNewBulletCount(0);
                                newBulletsBufferRef.current = [];

                                // 隐藏滚动条
                                setShowScrollbar(false);
                                setIsScrollbarActive(false);

                                requestAnimationFrame(() => {
                                  if (bulletListRef.current) {
                                    bulletListRef.current.scrollTop = bulletListRef.current.scrollHeight;
                                    lastAutoScrollTimeRef.current = Date.now();
                                    isAtBottomRef.current = true;
                                  }
                                });
                              }
                            }}
                          >
                            <HStack spacing={2}>
                              <Text>⬇</Text>
                              <Text>{newBulletCount} 条新弹幕</Text>
                            </HStack>
                          </Badge>
                        </Box>
                      )}

                      {/* 暂停提示 - 只要处于暂停状态就显示 */}
                      {isPaused && (
                        <Box
                          position="absolute"
                          top={2}
                          right={2}
                          zIndex={10}
                        >
                          <Badge
                            colorScheme="blue"
                            fontSize="xs"
                            px={2}
                            py={1}
                            borderRadius="full"
                            opacity={0.9}
                          >
                            已暂停
                          </Badge>
                        </Box>
                      )}
                    </Box>
                  )}
                </VStack>
              </Box>
            </GridItem>
          </Grid>

          <Grid
            templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }}
            gap={6}
            className="fade-in"
          >
            <GridItem>
              <Box className="clay-card" h="full">
                <VStack spacing={4} align="stretch">
                  <HStack justify="space-between">
                    <HStack>
                      <Icon
                        as={isSuspicious ? FaExclamationTriangle : FaCheckCircle}
                        boxSize={8}
                        color={isSuspicious ? 'red.400' : 'green.400'}
                      />
                      <Heading size="md" className="clay-subtitle">
                        总体结论
                      </Heading>
                    </HStack>
                    {realtimeAnalysis && (
                      <Badge
                        colorScheme={riskLevel === 'high' ? 'red' : riskLevel === 'medium' ? 'orange' : 'green'}
                        fontSize="md"
                        px={3}
                        py={1}
                        borderRadius="full"
                      >
                        风险{realtimeAnalysis.riskRatio}%
                      </Badge>
                    )}
                  </HStack>
                  
                  <Alert
                    status={isSuspicious ? 'warning' : 'success'}
                    borderRadius="var(--border-radius-md)"
                    variant="subtle"
                  >
                    <AlertIcon />
                    <Box>
                      <AlertTitle>检测结果</AlertTitle>
                      <AlertDescription>{analysisData.conclusion}</AlertDescription>
                    </Box>
                  </Alert>

                  {/* 实时风险指标 */}
                  {realtimeAnalysis && (
                    <Box
                      p={3}
                      bg={`${riskLevel === 'high' ? 'red' : riskLevel === 'medium' ? 'orange' : 'green'}.50`}
                      borderRadius="var(--border-radius-md)"
                      borderLeft="4px solid"
                      borderLeftColor={`${riskLevel === 'high' ? 'red' : riskLevel === 'medium' ? 'orange' : 'green'}.400`}
                    >
                      <VStack spacing={2} align="stretch">
                        <HStack justify="space-between">
                          <Text fontSize="xs" fontWeight="600" color="var(--clay-text)">
                            实时风险等级
                          </Text>
                          <Badge
                            size="sm"
                            colorScheme={riskLevel === 'high' ? 'red' : riskLevel === 'medium' ? 'orange' : 'green'}
                          >
                            {riskLevel === 'high' ? '高风险' : riskLevel === 'medium' ? '中风险' : '低风险'}
                          </Badge>
                        </HStack>
                        <Box w="full" h="8px" bg="gray.200" borderRadius="full" overflow="hidden">
                          <Box
                            h="full"
                            w={`${realtimeAnalysis.riskRatio}%`}
                            bg={`${riskLevel === 'high' ? 'red' : riskLevel === 'medium' ? 'orange' : 'green'}.400`}
                            transition="all 0.5s ease"
                          />
                        </Box>
                      </VStack>
                    </Box>
                  )}

                  <Divider className="clay-divider" />

                  <VStack spacing={3} align="stretch">
                    <Stat>
                      <StatLabel>分析ID</StatLabel>
                      <StatNumber fontSize="sm">{analysisData.analysisId?.slice(0, 8)}...</StatNumber>
                    </Stat>
                    <HStack justify="space-between" w="full">
                      <Text fontSize="sm" color="var(--clay-text-light)">总弹幕数</Text>
                      <Badge colorScheme="pink" fontSize="sm">{totalBulletCount}</Badge>
                    </HStack>
                    <HStack justify="space-between" w="full">
                      <Text fontSize="sm" color="var(--clay-text-light)">可疑弹幕</Text>
                      <Badge colorScheme="red" fontSize="sm">
                        {suspiciousBulletCount}
                      </Badge>
                    </HStack>
                    {realtimeAnalysis && (
                      <>
                        <HStack justify="space-between" w="full">
                          <Text fontSize="sm" color="var(--clay-text-light)">检测到的聚类</Text>
                          <Badge colorScheme="blue" fontSize="sm">
                            {realtimeAnalysis.clusterDetails?.length || 0}
                          </Badge>
                        </HStack>
                        <HStack justify="space-between" w="full">
                          <Text fontSize="sm" color="var(--clay-text-light)">可疑账号数</Text>
                          <Badge colorScheme="purple" fontSize="sm">
                            {realtimeAnalysis.suspiciousAccounts?.length || 0}
                          </Badge>
                        </HStack>
                      </>
                    )}
                  </VStack>
                </VStack>
              </Box>
            </GridItem>

            <GridItem>
              <Box className="clay-card" h="500px" display="flex" flexDirection="column">
                <VStack spacing={4} align="stretch" flex="1" minH={0}>
                  <HStack justify="space-between" flexShrink={0}>
                    <HStack>
                      <Icon as={FaChartBar} boxSize={6} color="green.400" />
                      <Heading size="sm" className="clay-subtitle">
                        文本聚类分析
                      </Heading>
                    </HStack>
                    {realtimeAnalysis?.clusterDetails?.length > 0 && (
                      <Badge colorScheme="blue" fontSize="xs">
                        {realtimeAnalysis.clusterDetails.length} 个聚类
                      </Badge>
                    )}
                  </HStack>
                  
                  {realtimeAnalysis?.clusterDetails?.length > 0 ? (
                    <Box flex="1" overflowY="auto" minH={0}
                      css={{
                        '&::-webkit-scrollbar': {
                          width: '6px',
                        },
                        '&::-webkit-scrollbar-track': {
                          background: 'var(--clay-bg)',
                          borderRadius: '3px',
                        },
                        '&::-webkit-scrollbar-thumb': {
                          background: 'var(--clay-pink)',
                          borderRadius: '3px',
                        },
                      }}
                    >
                      <List spacing={3}>
                      {realtimeAnalysis.clusterDetails.map((cluster, index) => (
                        <ListItem
                          key={index}
                          p={4}
                          bg={cluster.isSuspicious ? 'red.50' : 'green.50'}
                          borderRadius="var(--border-radius-md)"
                          fontSize="sm"
                          borderLeft="4px solid"
                          borderLeftColor={cluster.isSuspicious ? 'red.400' : 'green.400'}
                          border="1px solid"
                          borderColor={cluster.isSuspicious ? 'red.200' : 'green.200'}
                          cursor="pointer"
                          transition="all 0.3s ease"
                          _hover={{
                            transform: 'translateY(-2px) scale(1.02)',
                            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                            bg: cluster.isSuspicious ? 'red.100' : 'green.100'
                          }}
                          onClick={() => handleClusterClick(cluster)}
                          position="relative"
                          overflow="hidden"
                        >
                          {/* 背景装饰 */}
                          <Box
                            position="absolute"
                            top="-10px"
                            right="-10px"
                            w="60px"
                            h="60px"
                            borderRadius="full"
                            bg={cluster.isSuspicious ? 'red.200' : 'green.200'}
                            opacity="0.3"
                          />

                          <VStack align="stretch" spacing={2} position="relative" zIndex={1}>
                            <HStack justify="space-between">
                              <HStack flex={1}>
                                <Text fontSize="lg">
                                  {cluster.isSuspicious ? '🚨' : '📊'}
                                </Text>
                                <Text fontWeight="700" fontSize="md" noOfLines={1} flex={1} color="gray.800">
                                  {cluster.pattern}
                                </Text>
                              </HStack>
                              <Badge
                                size="md"
                                colorScheme={cluster.isSuspicious ? 'red' : 'green'}
                                px={2}
                                py={1}
                                borderRadius="full"
                              >
                                {cluster.count} 次
                              </Badge>
                            </HStack>

                            <HStack justify="space-between" fontSize="xs">
                              <HStack spacing={3}>
                                <Text color="gray.600">
                                  <strong>{cluster.uniqueSenders}</strong> 个用户
                                </Text>
                                <Text color="gray.400">|</Text>
                                <Text color="gray.500">
                                  密度: {((cluster.count / cluster.uniqueSenders) || 0).toFixed(1)}条/人
                                </Text>
                              </HStack>
                              {cluster.isSuspicious && (
                                <Badge size="sm" colorScheme="red" variant="solid" px={2} py={0.5} borderRadius="full">
                                  ⚠️ 可疑聚类
                                </Badge>
                              )}
                            </HStack>

                            {cluster.examples?.length > 0 && (
                              <Box
                                mt={2}
                                p={2}
                                bg="whiteAlpha.600"
                                borderRadius="var(--border-radius-sm)"
                              >
                                <Text fontSize="xs" color="gray.500" mb={1} fontWeight="600">
                                  示例内容:
                                </Text>
                                <VStack align="stretch" spacing={1}>
                                  {cluster.examples.slice(0, 2).map((example, idx) => (
                                    <Text key={idx} fontSize="xs" color="gray.600" noOfLines={1}>
                                      • {example}
                                    </Text>
                                  ))}
                                  {cluster.examples.length > 2 && (
                                    <Text fontSize="xs" color="gray.400">
                                      ...还有 {cluster.examples.length - 2} 条
                                    </Text>
                                  )}
                                </VStack>
                              </Box>
                            )}

                            <Text fontSize="xs" color="blue.500" textAlign="center" mt={1}>
                              点击查看详情 →
                            </Text>
                          </VStack>
                        </ListItem>
                      ))}
                      </List>
                    </Box>
                  ) : analysisData.clusters?.length > 0 ? (
                    <Box flex="1" overflowY="auto" minH={0}>
                      <List spacing={2}>
                        {analysisData.clusters.map((cluster, index) => (
                          <ListItem
                            key={index}
                            p={3}
                            bg="green.50"
                            borderRadius="var(--border-radius-sm)"
                            fontSize="sm"
                            transition="all 0.3s"
                            _hover={{ transform: 'translateX(2px)', bg: 'green.100' }}
                          >
                            📊 {cluster}
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  ) : (
                    <Flex justify="center" align="center" flex="1">
                      <Text color="gray.500" fontSize="sm" textAlign="center">
                        ✓ 未检测到明显的文本簇
                      </Text>
                    </Flex>
                  )}
                </VStack>
              </Box>
            </GridItem>

            <GridItem>
              <Box className="clay-card" h="500px" display="flex" flexDirection="column">
                <VStack spacing={4} align="stretch" flex="1" minH={0}>
                  <HStack justify="space-between" flexShrink={0}>
                    <HStack>
                      <Icon as={FaUsers} boxSize={6} color="purple.400" />
                      <Heading size="sm" className="clay-subtitle">
                        可疑账号
                      </Heading>
                    </HStack>
                    {(realtimeAnalysis?.suspiciousAccounts?.length > 0 || analysisData.suspiciousAccounts?.length > 0) && (
                      <Badge colorScheme="purple" fontSize="xs">
                        {realtimeAnalysis?.suspiciousAccounts?.length || analysisData.suspiciousAccounts?.length} 个
                      </Badge>
                    )}
                  </HStack>

                  {realtimeAnalysis?.suspiciousAccounts?.length > 0 ? (
                    <Box flex="1" overflowY="auto" minH={0}
                      css={{
                        '&::-webkit-scrollbar': {
                          width: '6px',
                        },
                        '&::-webkit-scrollbar-track': {
                          background: 'var(--clay-bg)',
                          borderRadius: '3px',
                        },
                        '&::-webkit-scrollbar-thumb': {
                          background: 'var(--clay-pink)',
                          borderRadius: '3px',
                        },
                      }}
                    >
                      <List spacing={3}>
                        {realtimeAnalysis.suspiciousAccounts.map((senderName, index) => {
                          // 从topSenders中查找完整的sender信息
                          const sender = realtimeAnalysis.topSenders?.find(s => s.sender === senderName) || {
                            sender: senderName,
                            count: 0,
                            suspiciousScore: 1,
                          };
                          return (
                        <ListItem
                          key={index}
                          p={4}
                          bg={sender.suspiciousScore >= 3 ? 'red.50' : 'orange.50'}
                          borderRadius="var(--border-radius-md)"
                          fontSize="sm"
                          borderLeft="4px solid"
                          borderLeftColor={sender.suspiciousScore >= 3 ? 'red.400' : 'orange.400'}
                          border="1px solid"
                          borderColor={sender.suspiciousScore >= 3 ? 'red.200' : 'orange.200'}
                          cursor="pointer"
                          transition="all 0.3s ease"
                          _hover={{
                            transform: 'translateY(-2px) scale(1.02)',
                            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                            bg: sender.suspiciousScore >= 3 ? 'red.100' : 'orange.100'
                          }}
                          onClick={() => handleSenderClick(sender)}
                          position="relative"
                          overflow="hidden"
                        >
                          {/* 背景装饰 */}
                          <Box
                            position="absolute"
                            top="-10px"
                            right="-10px"
                            w="60px"
                            h="60px"
                            borderRadius="full"
                            bg={sender.suspiciousScore >= 3 ? 'red.200' : 'orange.200'}
                            opacity="0.3"
                          />

                          <VStack align="stretch" spacing={2} position="relative" zIndex={1}>
                            <HStack justify="space-between">
                              <HStack flex={1}>
                                <Text fontSize="lg">
                                  {sender.suspiciousScore >= 3 ? '🚨' : '⚠️'}
                                </Text>
                                <VStack align="start" spacing={0} flex={1}>
                                  <Text fontWeight="700" fontSize="md" noOfLines={1} color="gray.800">
                                    {sender.sender}
                                  </Text>
                                  <Text fontSize="xs" color="gray.500">
                                    排名 #{index + 1}
                                  </Text>
                                </VStack>
                              </HStack>
                              <VStack spacing={1} align="flex-end">
                                <Badge
                                  size="md"
                                  colorScheme="purple"
                                  px={2}
                                  py={0.5}
                                  borderRadius="full"
                                >
                                  {sender.count} 条弹幕
                                </Badge>
                                <Badge
                                  size="sm"
                                  colorScheme={sender.suspiciousScore >= 3 ? 'red' : 'orange'}
                                  variant="solid"
                                  px={2}
                                  py={0.5}
                                  borderRadius="full"
                                >
                                  可疑度 {sender.suspiciousScore}/5
                                </Badge>
                              </VStack>
                            </HStack>

                            {/* 可疑原因指示器 */}
                            <HStack spacing={1} mt={1}>
                              {[...Array(5)].map((_, i) => (
                                <Box
                                  key={i}
                                  w="8px"
                                  h="8px"
                                  borderRadius="full"
                                  bg={i < sender.suspiciousScore ? (sender.suspiciousScore >= 3 ? 'red.400' : 'orange.400') : 'gray.200'}
                                />
                              ))}
                            </HStack>

                            <Text fontSize="xs" color="blue.500" textAlign="center" mt={1}>
                              点击查看详情 →
                            </Text>
                          </VStack>
                        </ListItem>
                        );
                      })}
                      </List>
                    </Box>
                  ) : analysisData.suspiciousAccounts?.length > 0 ? (
                    <Box flex="1" overflowY="auto" minH={0}>
                      <List spacing={2}>
                        {analysisData.suspiciousAccounts.map((account, index) => (
                          <ListItem
                            key={index}
                            p={3}
                            bg="purple.50"
                            borderRadius="var(--border-radius-sm)"
                            fontSize="sm"
                            borderLeft="3px solid"
                            borderLeftColor="purple.400"
                            _hover={{ bg: 'purple.100' }}
                          >
                            <HStack>
                              <Text>⚠️</Text>
                              <Text fontWeight="600">{account}</Text>
                            </HStack>
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  ) : (
                    <Flex justify="center" align="center" flex="1">
                      <Text color="gray.500" fontSize="sm" textAlign="center">
                        ✓ 未检测到可疑账号
                      </Text>
                    </Flex>
                  )}
                </VStack>
              </Box>
            </GridItem>
          </Grid>

          <Box className="clay-card">
            <VStack spacing={5} align="stretch">
              <HStack>
                <Icon as={FaDownload} boxSize={6} color="pink.400" />
                <Heading size="sm" className="clay-subtitle">
                  操作面板
                </Heading>
              </HStack>
              
              <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
                <Button
                  leftIcon={<FaDownload />}
                  onClick={handleExport}
                  isLoading={loading}
                  loadingText="导出中..."
                  size="lg"
                  h="56px"
                  fontSize="md"
                  fontWeight="700"
                  bg="linear-gradient(135deg, #FFB3D9 0%, #FFCBB3 100%)"
                  color="white"
                  borderRadius="var(--border-radius-md)"
                  boxShadow="0 4px 16px rgba(255, 179, 217, 0.4)"
                  _hover={{
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(255, 179, 217, 0.5)',
                  }}
                  transition="all 0.3s"
                >
                  导出完整报告
                </Button>
                
                <Button
                  leftIcon={<FaCommentDots />}
                  onClick={onOpen}
                  size="lg"
                  h="56px"
                  fontSize="md"
                  fontWeight="700"
                  bg="linear-gradient(135deg, #D4BAFF 0%, #A0E7FF 100%)"
                  color="white"
                  borderRadius="var(--border-radius-md)"
                  boxShadow="0 4px 16px rgba(212, 186, 255, 0.4)"
                  _hover={{
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(212, 186, 255, 0.5)',
                  }}
                  transition="all 0.3s"
                >
                  提交反馈意见
                </Button>
              </Grid>

              <Box
                p={5}
                bg="linear-gradient(135deg, #FFF5BA 0%, #FFE5B4 100%)"
                borderRadius="var(--border-radius-md)"
                boxShadow="0 4px 12px var(--clay-shadow)"
              >
                <VStack spacing={2} align="start">
                  <Text fontSize="sm" fontWeight="800" color="var(--clay-text)">
                    💡 使用指南
                  </Text>
                  <VStack spacing={1} align="start">
                    <Text fontSize="xs" color="var(--clay-text-light)" lineHeight="1.8">
                      • 虚假弹幕在实时流中高亮显示
                    </Text>
                    <Text fontSize="xs" color="var(--clay-text-light)" lineHeight="1.8">
                      • 点击导出按钮下载CSV报告
                    </Text>
                    <Text fontSize="xs" color="var(--clay-text-light)" lineHeight="1.8">
                      • 发现问题请提交反馈
                    </Text>
                  </VStack>
                </VStack>
              </Box>

              {/* 友情链接 */}
              <Box
                pt={4}
                borderTop="1px solid"
                borderColor="var(--clay-pink)"
                textAlign="center"
              >
                <Text fontSize="xs" color="var(--clay-text-light)" mb={2}>
                  友情链接
                </Text>
                <a
                  href="https://apxsfofgjnzj.sealosbja.site"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: 'var(--clay-purple)',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    textDecoration: 'none',
                    transition: 'all 0.3s',
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.color = 'var(--clay-pink)';
                    e.target.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.color = 'var(--clay-purple)';
                    e.target.style.textDecoration = 'none';
                  }}
                >
                  🔍 直播乱象监察平台 - 共建清朗网络空间
                </a>
              </Box>
            </VStack>
          </Box>
        </VStack>
      </Container>

      <Modal isOpen={isOpen} onClose={onClose} size="xl">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent 
          borderRadius="var(--border-radius-lg)"
          boxShadow="0 12px 48px var(--clay-shadow-hover)"
        >
          <ModalHeader 
            className="clay-subtitle"
            borderBottom="2px solid"
            borderColor="pink.100"
            pb={4}
          >
            📝 提交反馈
          </ModalHeader>
          <ModalCloseButton 
            borderRadius="var(--border-radius-sm)"
            _hover={{ bg: 'pink.100', transform: 'rotate(90deg)' }}
            transition="all 0.3s"
          />
          <ModalBody pb={6} pt={6}>
            <VStack spacing={5} align="stretch">
              <Box>
                <HStack mb={3} spacing={2}>
                  <Text fontSize="sm" fontWeight="700" color="var(--clay-text)">
                    🏷️ 快速标签
                  </Text>
                  {selectedTags.length > 0 && (
                    <Badge 
                      colorScheme="pink" 
                      fontSize="xs"
                      borderRadius="full"
                    >
                      已选 {selectedTags.length}
                    </Badge>
                  )}
                </HStack>
                <Text fontSize="xs" color="var(--clay-text-light)" mb={3}>
                  点击标签快速分类您的反馈（可多选，"分析准确"和"分析有误"只能选其一）
                </Text>
                <Wrap spacing={3}>
                  {feedbackTags.map(tag => (
                    <WrapItem key={tag}>
                      <Badge
                        as="button"
                        cursor="pointer"
                        onClick={() => toggleTag(tag)}
                        bg={selectedTags.includes(tag) ? 'linear-gradient(135deg, #FFB3D9 0%, #D4BAFF 100%)' : 'white'}
                        color={selectedTags.includes(tag) ? 'white' : 'var(--clay-text)'}
                        border="2px solid"
                        borderColor={selectedTags.includes(tag) ? 'transparent' : 'var(--clay-pink)'}
                        px={4}
                        py={2}
                        fontSize="sm"
                        fontWeight="600"
                        borderRadius="var(--border-radius-md)"
                        transition="all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)"
                        boxShadow={selectedTags.includes(tag) ? '0 4px 12px rgba(255, 179, 217, 0.4)' : '0 2px 6px var(--clay-shadow)'}
                        _hover={{
                          transform: 'translateY(-2px) scale(1.05)',
                          boxShadow: '0 6px 16px rgba(255, 179, 217, 0.5)',
                        }}
                        _active={{
                          transform: 'scale(0.95)',
                        }}
                      >
                        {selectedTags.includes(tag) && '✓ '}{tag}
                      </Badge>
                    </WrapItem>
                  ))}
                </Wrap>
              </Box>

              <Divider borderColor="pink.100" />

              <Box>
                <Text mb={3} fontSize="sm" fontWeight="700" color="var(--clay-text)">
                  💬 详细反馈
                </Text>
                <Text fontSize="xs" color="var(--clay-text-light)" mb={3}>
                  请详细描述您的意见或建议，帮助我们改进产品
                </Text>
                <Textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="例如：分析结果很准确，但希望能增加导出PDF格式的功能..."
                  rows={6}
                  borderRadius="var(--border-radius-md)"
                  border="2px solid"
                  borderColor="var(--clay-pink)"
                  bg="white"
                  fontSize="sm"
                  resize="vertical"
                  _hover={{
                    borderColor: 'var(--clay-purple)',
                    transform: 'translateY(-2px)',
                  }}
                  _focus={{
                    borderColor: 'var(--clay-purple)',
                    boxShadow: '0 4px 16px rgba(212, 186, 255, 0.3)',
                    transform: 'translateY(-2px)',
                  }}
                  transition="all 0.3s"
                />
                <Flex justify="space-between" mt={2}>
                  <Text fontSize="xs" color="var(--clay-text-light)">
                    {feedbackText.length} / 500 字
                  </Text>
                  {feedbackText.length > 0 && (
                    <Text fontSize="xs" color="green.500" fontWeight="600">
                      ✓ 内容已填写
                    </Text>
                  )}
                </Flex>
              </Box>

              <Box
                p={3}
                bg="linear-gradient(135deg, #FFF5BA 0%, #FFE5B4 100%)"
                borderRadius="var(--border-radius-md)"
                boxShadow="0 2px 8px var(--clay-shadow)"
              >
                <Text fontSize="xs" color="var(--clay-text)" fontWeight="600">
                  💡 温馨提示：您的反馈对我们非常重要，我们会认真对待每一条意见！
                </Text>
              </Box>

              <HStack spacing={3} pt={2}>
                <Button
                  onClick={handleFeedback}
                  isLoading={loading}
                  loadingText="提交中..."
                  flex={1}
                  h="48px"
                  bg="linear-gradient(135deg, #FFB3D9 0%, #D4BAFF 100%)"
                  color="white"
                  fontSize="md"
                  fontWeight="700"
                  borderRadius="var(--border-radius-md)"
                  boxShadow="0 4px 16px rgba(255, 179, 217, 0.4)"
                  _hover={{
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(255, 179, 217, 0.5)',
                  }}
                  _active={{
                    transform: 'scale(0.98)',
                  }}
                  transition="all 0.3s"
                >
                  🚀 提交反馈
                </Button>
                <Button 
                  onClick={onClose} 
                  flex={1}
                  h="48px"
                  variant="outline"
                  fontSize="md"
                  fontWeight="600"
                  borderRadius="var(--border-radius-md)"
                  border="2px solid"
                  borderColor="var(--clay-pink)"
                  color="var(--clay-text)"
                  _hover={{
                    bg: 'pink.50',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 4px 12px rgba(255, 179, 217, 0.3)',
                  }}
                  _active={{
                    transform: 'scale(0.98)',
                  }}
                  transition="all 0.3s"
                >
                  取消
                </Button>
              </HStack>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* 聚类详情弹窗 */}
      <Modal isOpen={isClusterModalOpen} onClose={onClusterModalClose} size="xl">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent
          borderRadius="var(--border-radius-lg)"
          boxShadow="0 12px 48px var(--clay-shadow-hover)"
          maxH="80vh"
        >
          <ModalHeader
            className="clay-subtitle"
            borderBottom="2px solid"
            borderColor={selectedCluster?.isSuspicious ? 'red.200' : 'green.200'}
            pb={4}
            bg={selectedCluster?.isSuspicious ? 'red.50' : 'green.50'}
          >
            <HStack>
              <Text fontSize="2xl">{selectedCluster?.isSuspicious ? '🚨' : '📊'}</Text>
              <VStack align="start" spacing={0}>
                <Text>文本聚类详情</Text>
                <Text fontSize="sm" fontWeight="normal" color="gray.600">
                  {selectedCluster?.pattern}
                </Text>
              </VStack>
            </HStack>
          </ModalHeader>
          <ModalCloseButton
            borderRadius="var(--border-radius-sm)"
            _hover={{ bg: selectedCluster?.isSuspicious ? 'red.100' : 'green.100', transform: 'rotate(90deg)' }}
            transition="all 0.3s"
          />
          <ModalBody pb={6} pt={6} overflowY="auto">
            {selectedCluster && (
              <VStack spacing={6} align="stretch">
                {/* 统计概览 */}
                <Grid templateColumns="repeat(3, 1fr)" gap={4}>
                  <Stat
                    p={4}
                    bg="blue.50"
                    borderRadius="var(--border-radius-md)"
                    border="1px solid"
                    borderColor="blue.200"
                  >
                    <StatLabel fontSize="sm" color="gray.600">出现次数</StatLabel>
                    <StatNumber fontSize="2xl" color="blue.600">{selectedCluster.count}</StatNumber>
                  </Stat>
                  <Stat
                    p={4}
                    bg="purple.50"
                    borderRadius="var(--border-radius-md)"
                    border="1px solid"
                    borderColor="purple.200"
                  >
                    <StatLabel fontSize="sm" color="gray.600">涉及用户</StatLabel>
                    <StatNumber fontSize="2xl" color="purple.600">{selectedCluster.uniqueSenders}</StatNumber>
                  </Stat>
                  <Stat
                    p={4}
                    bg={selectedCluster.isSuspicious ? 'red.50' : 'green.50'}
                    borderRadius="var(--border-radius-md)"
                    border="1px solid"
                    borderColor={selectedCluster.isSuspicious ? 'red.200' : 'green.200'}
                  >
                    <StatLabel fontSize="sm" color="gray.600">风险评级</StatLabel>
                    <StatNumber fontSize="2xl" color={selectedCluster.isSuspicious ? 'red.600' : 'green.600'}>
                      {selectedCluster.isSuspicious ? '⚠️ 可疑' : '✓ 正常'}
                    </StatNumber>
                  </Stat>
                </Grid>

                {/* 分析结果 */}
                <Box
                  p={4}
                  bg={selectedCluster.isSuspicious ? 'red.50' : 'green.50'}
                  borderRadius="var(--border-radius-md)"
                  borderLeft="4px solid"
                  borderLeftColor={selectedCluster.isSuspicious ? 'red.400' : 'green.400'}
                >
                  <Text fontWeight="700" mb={2} color="gray.800">
                    🔍 分析结果
                  </Text>
                  <VStack align="start" spacing={2}>
                    <Text fontSize="sm">
                      <strong>聚类模式:</strong> {selectedCluster.pattern}
                    </Text>
                    <Text fontSize="sm">
                      <strong>发送密度:</strong> {(selectedCluster.count / selectedCluster.uniqueSenders).toFixed(2)} 条/人
                      {selectedCluster.count / selectedCluster.uniqueSenders > 2 && (
                        <Badge ml={2} colorScheme="red" size="sm">异常高</Badge>
                      )}
                    </Text>
                    <Text fontSize="sm">
                      <strong>判断依据:</strong>{' '}
                      {selectedCluster.isSuspicious
                        ? '该聚类中大量相似内容由少数用户重复发送，疑似机器刷屏或水军行为'
                        : '该聚类内容分布正常，由不同用户自然发送'}
                    </Text>
                  </VStack>
                </Box>

                {/* 示例内容 */}
                {selectedCluster.examples?.length > 0 && (
                  <Box>
                    <Text fontWeight="700" mb={3} color="gray.800">
                      📝 示例内容 ({selectedCluster.examples.length} 条)
                    </Text>
                    <VStack align="stretch" spacing={2} maxH="200px" overflowY="auto">
                      {selectedCluster.examples.map((example, idx) => (
                        <Box
                          key={idx}
                          p={3}
                          bg="gray.50"
                          borderRadius="var(--border-radius-sm)"
                          border="1px solid"
                          borderColor="gray.200"
                        >
                          <HStack>
                            <Badge size="sm" colorScheme="gray">#{idx + 1}</Badge>
                            <Text fontSize="sm">{example}</Text>
                          </HStack>
                        </Box>
                      ))}
                    </VStack>
                  </Box>
                )}

                {/* 发送用户列表 */}
                <Box>
                  <Text fontWeight="700" mb={3} color="gray.800">
                    👥 发送用户 ({selectedCluster.uniqueSenders} 人)
                  </Text>
                  <Text fontSize="xs" color="gray.500" mb={2}>
                    注：显示参与该聚类的发送用户（实时更新）
                  </Text>
                  <Wrap spacing={2}>
                    {selectedCluster.senders?.length > 0 ? (
                      selectedCluster.senders.map((sender, idx) => (
                        <WrapItem key={idx}>
                          <Badge
                            colorScheme="blue"
                            variant="outline"
                            px={3}
                            py={1}
                            borderRadius="full"
                            cursor="pointer"
                            _hover={{
                              bg: 'blue.50',
                              transform: 'scale(1.05)',
                            }}
                            transition="all 0.2s"
                            onClick={() => {
                              // 查找该发送者的完整信息并打开详情
                              const senderInfo = realtimeAnalysis?.topSenders?.find(s => s.sender === sender);
                              if (senderInfo) {
                                handleSenderClick(senderInfo);
                                onClusterModalClose();
                              }
                            }}
                          >
                            {sender}
                          </Badge>
                        </WrapItem>
                      ))
                    ) : (
                      <Text fontSize="sm" color="gray.500">
                        暂无发送者数据
                      </Text>
                    )}
                  </Wrap>
                </Box>
              </VStack>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* 可疑用户详情弹窗 */}
      <Modal isOpen={isSenderModalOpen} onClose={onSenderModalClose} size="xl">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent
          borderRadius="var(--border-radius-lg)"
          boxShadow="0 12px 48px var(--clay-shadow-hover)"
          maxH="80vh"
        >
          <ModalHeader
            className="clay-subtitle"
            borderBottom="2px solid"
            borderColor={selectedSender?.suspiciousScore >= 3 ? 'red.200' : 'orange.200'}
            pb={4}
            bg={selectedSender?.suspiciousScore >= 3 ? 'red.50' : 'orange.50'}
          >
            <HStack>
              <Text fontSize="2xl">{selectedSender?.suspiciousScore >= 3 ? '🚨' : '⚠️'}</Text>
              <VStack align="start" spacing={0}>
                <Text>可疑用户详情</Text>
                <Text fontSize="sm" fontWeight="normal" color="gray.600">
                  {selectedSender?.sender}
                </Text>
              </VStack>
            </HStack>
          </ModalHeader>
          <ModalCloseButton
            borderRadius="var(--border-radius-sm)"
            _hover={{ bg: selectedSender?.suspiciousScore >= 3 ? 'red.100' : 'orange.100', transform: 'rotate(90deg)' }}
            transition="all 0.3s"
          />
          <ModalBody pb={6} pt={6} overflowY="auto">
            {selectedSender && (
              <VStack spacing={6} align="stretch">
                {/* 统计概览 */}
                <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                  <Stat
                    p={4}
                    bg="purple.50"
                    borderRadius="var(--border-radius-md)"
                    border="1px solid"
                    borderColor="purple.200"
                  >
                    <StatLabel fontSize="sm" color="gray.600">发送弹幕</StatLabel>
                    <StatNumber fontSize="2xl" color="purple.600">{selectedSender.count}</StatNumber>
                  </Stat>
                  <Stat
                    p={4}
                    bg={selectedSender.suspiciousScore >= 3 ? 'red.50' : 'orange.50'}
                    borderRadius="var(--border-radius-md)"
                    border="1px solid"
                    borderColor={selectedSender.suspiciousScore >= 3 ? 'red.200' : 'orange.200'}
                  >
                    <StatLabel fontSize="sm" color="gray.600">可疑度评分</StatLabel>
                    <StatNumber fontSize="2xl" color={selectedSender.suspiciousScore >= 3 ? 'red.600' : 'orange.600'}>
                      {selectedSender.suspiciousScore}/5
                    </StatNumber>
                  </Stat>
                </Grid>

                {/* 额外信息 */}
                <HStack spacing={4}>
                  <Badge colorScheme="blue" px={3} py={1} borderRadius="full">
                    风险等级: {selectedSender.suspiciousScore >= 3 ? '🔴 高危' : selectedSender.suspiciousScore >= 2 ? '🟠 中危' : '🟡 低危'}
                  </Badge>
                  {selectedSender.firstSeen && (
                    <Badge colorScheme="gray" px={3} py={1} borderRadius="full">
                      首次出现: {new Date(selectedSender.firstSeen).toLocaleTimeString('zh-CN')}
                    </Badge>
                  )}
                </HStack>

                {/* 可疑原因 */}
                <Box
                  p={4}
                  bg={selectedSender.suspiciousScore >= 3 ? 'red.50' : 'orange.50'}
                  borderRadius="var(--border-radius-md)"
                  borderLeft="4px solid"
                  borderLeftColor={selectedSender.suspiciousScore >= 3 ? 'red.400' : 'orange.400'}
                >
                  <Text fontWeight="700" mb={3} color="gray.800">
                    🚨 可疑原因分析
                  </Text>
                  <VStack align="start" spacing={2}>
                    {selectedSender.suspiciousReasons?.length > 0 ? (
                      selectedSender.suspiciousReasons.map((reason, idx) => (
                        <HStack key={idx}>
                          <Badge colorScheme={selectedSender.suspiciousScore >= 4 ? 'red' : selectedSender.suspiciousScore >= 3 ? 'orange' : selectedSender.suspiciousScore >= 2 ? 'yellow' : 'blue'}>
                            {idx + 1}
                          </Badge>
                          <Text fontSize="sm">{reason}</Text>
                        </HStack>
                      ))
                    ) : (
                      <>
                        {selectedSender.suspiciousScore >= 4 && (
                          <HStack>
                            <Badge colorScheme="red">严重</Badge>
                            <Text fontSize="sm">发送频率异常高，疑似机器刷屏</Text>
                          </HStack>
                        )}
                        {selectedSender.suspiciousScore >= 3 && (
                          <HStack>
                            <Badge colorScheme="orange">高</Badge>
                            <Text fontSize="sm">内容重复度极高，可能使用复制粘贴</Text>
                          </HStack>
                        )}
                        {selectedSender.suspiciousScore >= 2 && (
                          <HStack>
                            <Badge colorScheme="yellow">中</Badge>
                            <Text fontSize="sm">发送间隔规律，不符合人工操作特征</Text>
                          </HStack>
                        )}
                        {selectedSender.suspiciousScore >= 1 && (
                          <HStack>
                            <Badge colorScheme="blue">低</Badge>
                            <Text fontSize="sm">新注册账号或默认用户名</Text>
                          </HStack>
                        )}
                      </>
                    )}
                  </VStack>
                </Box>

                {/* 发送的弹幕内容 */}
                <Box>
                  <Text fontWeight="700" mb={3} color="gray.800">
                    💬 发送的弹幕内容 ({senderBullets.length} 条)
                  </Text>
                  {senderBullets.length > 0 ? (
                    <VStack align="stretch" spacing={2} maxH="300px" overflowY="auto">
                      {senderBullets.map((bullet, idx) => {
                        // 处理时间戳格式
                        const timestamp = bullet.timestamp
                          ? typeof bullet.timestamp === 'number'
                            ? bullet.timestamp
                            : new Date(bullet.timestamp).getTime()
                          : Date.now();
                        return (
                          <Box
                            key={idx}
                            p={3}
                            bg={bullet.isSuspicious ? 'red.50' : 'gray.50'}
                            borderRadius="var(--border-radius-sm)"
                            border="1px solid"
                            borderColor={bullet.isSuspicious ? 'red.200' : 'gray.200'}
                            borderLeft={bullet.isSuspicious ? '3px solid' : 'none'}
                            borderLeftColor="red.400"
                          >
                            <HStack justify="space-between" mb={1}>
                              <Badge size="sm" colorScheme="gray">
                                {new Date(timestamp).toLocaleTimeString('zh-CN')}
                              </Badge>
                              {bullet.isSuspicious && (
                                <Badge size="sm" colorScheme="red">⚠️ 可疑</Badge>
                              )}
                            </HStack>
                            <Text fontSize="sm">{renderBulletContent(bullet.content)}</Text>
                            {bullet.detectionDetails?.reasons?.length > 0 && (
                              <Text fontSize="xs" color="red.500" mt={1}>
                                原因: {bullet.detectionDetails.reasons.join(', ')}
                              </Text>
                            )}
                          </Box>
                        );
                      })}
                    </VStack>
                  ) : (
                    <Alert status="info" borderRadius="var(--border-radius-md)">
                      <AlertIcon />
                      <Text fontSize="sm">暂无该用户的弹幕记录（可能已被过滤或未加载）</Text>
                    </Alert>
                  )}
                </Box>

                {/* 建议操作 */}
                <Box
                  p={4}
                  bg="yellow.50"
                  borderRadius="var(--border-radius-md)"
                  border="1px solid"
                  borderColor="yellow.200"
                >
                  <Text fontWeight="700" mb={2} color="gray.800">
                    💡 建议操作
                  </Text>
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm">• 持续监控该用户的发送行为</Text>
                    <Text fontSize="sm">• 检查是否存在相似账号（昵称、头像相似）</Text>
                    {selectedSender.suspiciousScore >= 4 && (
                      <Text fontSize="sm" color="red.600" fontWeight="600">
                        • 建议立即限制该账号或加入黑名单
                      </Text>
                    )}
                  </VStack>
                </Box>
              </VStack>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default ResultPage;