import React, { useState } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  Input,
  Button,
  useToast,
  FormControl,
  FormLabel,
  FormHelperText,
  Image,
  Flex,
  Icon,
  HStack,
  Badge
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaShieldAlt } from 'react-icons/fa';
import { apiPost } from '../api/client';

const PLATFORM_PATTERNS = {
  douyin: {
    name: '抖音',
    patterns: [/live\.douyin\.com/, /v\.douyin\.com/],
    example: 'https://live.douyin.com/房间号'
  },
  bilibili: {
    name: 'Bilibili',
    patterns: [/live\.bilibili\.com/, /bilibili\.com\/live/],
    example: 'https://live.bilibili.com/房间号'
  },
  taobao: {
    name: '淘宝直播',
    patterns: [/taobao\.com\/live/, /taobaolive\.taobao\.com/, /tbzb\.taobao\.com/],
    example: 'https://tbzb.taobao.com/live?liveId=房间号'
  }
};

function detectPlatform(url) {
  const trimmed = url.trim();
  for (const [key, config] of Object.entries(PLATFORM_PATTERNS)) {
    for (const pattern of config.patterns) {
      if (pattern.test(trimmed)) {
        return { key, ...config };
      }
    }
  }
  
  if (/^\d+$/.test(trimmed)) {
    return { key: 'bilibili', ...PLATFORM_PATTERNS.bilibili };
  }
  
  if (/^[a-zA-Z0-9]+$/.test(trimmed)) {
    return { key: 'douyin', ...PLATFORM_PATTERNS.douyin };
  }
  
  return null;
}

function isValidLiveUrl(url) {
  const trimmed = url.trim();
  if (!trimmed) return false;
  
  for (const config of Object.values(PLATFORM_PATTERNS)) {
    for (const pattern of config.patterns) {
      if (pattern.test(trimmed)) {
        return true;
      }
    }
  }
  
  if (/^\d{6,}$/.test(trimmed)) {
    return true;
  }
  
  if (/^[a-zA-Z0-9]{6,}$/.test(trimmed)) {
    return true;
  }
  
  return false;
}

const InputPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [liveUrl, setLiveUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [detectedPlatform, setDetectedPlatform] = useState(null);

  const handleUrlChange = (e) => {
    const value = e.target.value;
    setLiveUrl(value);
    
    if (value.trim()) {
      const platform = detectPlatform(value);
      setDetectedPlatform(platform);
    } else {
      setDetectedPlatform(null);
    }
  };

  const handleAnalyze = async () => {
    if (!liveUrl.trim()) {
      toast({
        title: '请输入直播间地址',
        status: 'warning',
        duration: 2000,
        isClosable: true,
        position: 'top'
      });
      return;
    }
    
    const trimmed = liveUrl.trim();
    if (!isValidLiveUrl(trimmed)) {
      toast({
        title: '无效的直播间地址',
        description: '支持：抖音、Bilibili、淘宝直播',
        status: 'warning',
        duration: 3000,
        isClosable: true,
        position: 'top'
      });
      return;
    }

    setLoading(true);
    try {
      const data = await apiPost('/analyze', { liveUrl: liveUrl.trim() });
      
      toast({
        title: '分析完成',
        description: `正在跳转到结果页面... (${data.platform || '未知平台'})`,
        status: 'success',
        duration: 2000,
        isClosable: true,
        position: 'top'
      });

      setTimeout(() => {
        navigate('/result', { state: { analysisData: data } });
      }, 500);
    } catch (error) {
      toast({
        title: '分析失败',
        description: error.message || '请稍后重试',
        status: 'error',
        duration: 3000,
        isClosable: true,
        position: 'top'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading) {
      handleAnalyze();
    }
  };

  return (
    <Box
      minH="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      position="relative"
      overflow="hidden"
    >
      <Box
        position="absolute"
        top="0"
        left="0"
        right="0"
        bottom="0"
        bgGradient="linear(135deg, var(--clay-bg) 0%, #FFE5E5 100%)"
        zIndex="-1"
      />

      <Container maxW="container.md" py={8}>
        <VStack spacing={8} className="fade-in">
          <Flex justify="center" align="center" className="float">
            <Image
              src="https://hpi-hub.tos-cn-beijing.volces.com/static/gif/15-12-51-616_512.gif"
              alt="弹幕侦探"
              boxSize="120px"
              objectFit="contain"
              filter="drop-shadow(0 8px 16px var(--clay-shadow))"
            />
          </Flex>

          <VStack spacing={3}>
            <Heading
              className="clay-title"
              fontSize={{ base: '2.5rem', md: '3rem' }}
              textAlign="center"
            >
              弹幕侦探
            </Heading>
            <Text
              fontSize={{ base: 'md', md: 'lg' }}
              color="var(--clay-text-light)"
              textAlign="center"
              fontWeight="600"
            >
              一键检测直播间虚假弹幕 🔍
            </Text>
          </VStack>

          <Box className="clay-card bounce-enter" w="full" maxW="600px">
            <VStack spacing={6}>
              <FormControl>
                <FormLabel
                  fontSize="lg"
                  fontWeight="700"
                  color="var(--clay-text)"
                  mb={3}
                >
                  <Flex align="center" gap={2}>
                    <Icon as={FaShieldAlt} color="var(--clay-pink)" />
                    直播间地址
                  </Flex>
                </FormLabel>
                <Input
                  className="clay-input"
                  placeholder="请输入直播间URL，支持抖音、Bilibili、淘宝直播"
                  value={liveUrl}
                  onChange={handleUrlChange}
                  onKeyPress={handleKeyPress}
                  size="lg"
                  fontSize="md"
                  _hover={{
                    borderColor: 'var(--clay-purple)',
                    transform: 'translateY(-2px)'
                  }}
                />
                <Flex justify="space-between" align="center" mt={2}>
                  <FormHelperText
                    fontSize="sm"
                    color="var(--clay-text-light)"
                  >
                    支持平台：抖音、Bilibili、淘宝直播
                  </FormHelperText>
                  {detectedPlatform && (
                    <Badge 
                      colorScheme={
                        detectedPlatform.key === 'douyin' ? 'pink' : 'blue'
                      }
                      fontSize="sm"
                      px={2}
                      py={1}
                      borderRadius="full"
                    >
                      {detectedPlatform.name}
                    </Badge>
                  )}
                </Flex>
              </FormControl>

              <Button
                className="clay-button"
                leftIcon={<FaSearch />}
                onClick={handleAnalyze}
                isLoading={loading}
                loadingText="分析中..."
                size="lg"
                w="full"
                h="60px"
                fontSize="xl"
                fontWeight="800"
              >
                开始分析
              </Button>

              <Box
                w="full"
                p={4}
                bg="var(--clay-yellow)"
                borderRadius="var(--border-radius-md)"
                boxShadow="0 4px 12px var(--clay-shadow)"
              >
                <VStack spacing={2} align="start">
                  <Text fontSize="sm" fontWeight="bold" color="var(--clay-text)">
                    💡 支持的平台
                  </Text>
                  <HStack wrap="wrap" spacing={2}>
                    <Badge colorScheme="pink" variant="subtle" px={2} py={1}>
                      抖音 live.douyin.com
                    </Badge>
                    <Badge colorScheme="blue" variant="subtle" px={2} py={1}>
                      Bilibili live.bilibili.com
                    </Badge>
                    <Badge colorScheme="orange" variant="subtle" px={2} py={1}>
                      淘宝直播 taobao.com/live
                    </Badge>
                  </HStack>
                  <Text fontSize="xs" color="var(--clay-text-light)" mt={2}>
                    ✓ 智能识别重复刷屏弹幕
                  </Text>
                  <Text fontSize="xs" color="var(--clay-text-light)">
                    ✓ 检测可疑账号行为模式
                  </Text>
                  <Text fontSize="xs" color="var(--clay-text-light)">
                    ✓ 分析IP地理分布异常
                  </Text>
                  <Text fontSize="xs" color="var(--clay-text-light)">
                    ✓ 生成可视化分析报告
                  </Text>
                </VStack>
              </Box>
            </VStack>
          </Box>

          <Text
            fontSize="xs"
            color="var(--clay-text-light)"
            textAlign="center"
            mt={4}
          >
            本工具仅供学习研究使用，请遵守相关法律法规
          </Text>

          <Box
            mt={6}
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
      </Container>
    </Box>
  );
};

export default InputPage;
