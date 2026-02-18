/**
 * API 配置：优先使用 index.html 中的 window.__API_BASE__（运行时），其次构建时 VITE_API_BASE
 */
function getApiBase() {
  if (typeof window !== 'undefined' && window.__API_BASE__ !== undefined && window.__API_BASE__ !== '')
    return window.__API_BASE__.replace(/\/$/, '');
  return (import.meta.env.VITE_API_BASE ?? 'https://dacuneossgeq.sealosbja.site').replace(/\/$/, '');
}
export const API_BASE = getApiBase();

/** REST 基础路径（API_BASE + /api） */
export const API_PREFIX = API_BASE ? `${API_BASE.replace(/\/$/, '')}/api` : '/api';

/** WebSocket 连接地址（与 API 同源） */
export const SOCKET_ORIGIN = API_BASE ? API_BASE.replace(/\/$/, '') : (typeof window !== 'undefined' ? window.location.origin : '');
