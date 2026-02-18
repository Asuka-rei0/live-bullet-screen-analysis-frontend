import { API_PREFIX } from './config';

/**
 * 解析错误响应（接口文档 1.2：Body 为 { error, message }）
 * @param {Response} response
 * @returns {Promise<{ error?: string, message?: string }>}
 */
export async function parseErrorResponse(response) {
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return {};
    }
  }
  return {};
}

/**
 * 统一 REST 请求：自动加前缀、失败时解析 message 并抛出
 * @param {string} path 路径，如 '/analyze' 或 '/stream/123'（不含 /api）
 * @param {RequestInit} options
 * @returns {Promise<Response>}
 */
export async function apiFetch(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_PREFIX}${path.startsWith('/') ? path : `/${path}`}`;
  const isJsonBody = options.body && typeof options.body === 'string';
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(isJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const data = await parseErrorResponse(response);
    const message = data.message || response.statusText || '请求失败';
    const err = new Error(message);
    err.error = data.error;
    err.status = response.status;
    throw err;
  }
  return response;
}

/**
 * GET JSON
 */
export async function apiGet(path) {
  const response = await apiFetch(path, { method: 'GET' });
  return response.json();
}

/**
 * POST JSON
 */
export async function apiPost(path, body) {
  const response = await apiFetch(path, {
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
  return response.json();
}

/**
 * 导出报告：GET 返回 blob，失败为 JSON
 */
export async function apiExport(analysisId) {
  const url = `${API_PREFIX}/export?analysisId=${encodeURIComponent(analysisId)}`;
  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    const data = await parseErrorResponse(response);
    const err = new Error(data.message || '导出失败');
    err.error = data.error;
    err.status = response.status;
    throw err;
  }
  return response.blob();
}
