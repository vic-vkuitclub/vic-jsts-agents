import type { CategoryFilter, Drink, MenuApiResponse, MenuFetchResult } from './contracts.js';
import { findFallbackMenu } from './menu-data.js';

export interface FetchMenuOptions {
  signal?: AbortSignal;
  allowFallback?: boolean;
  simulateError?: boolean;
}

const VALID_CATEGORIES = new Set(['tra', 'ca-phe', 'da-xay']);

export function buildMenuUrl(query: string, category: CategoryFilter): string {
  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed) {
    params.set('q', trimmed);
  }
  if (category) {
    params.set('category', category);
  }
  const search = params.toString();
  return search ? `/api/menu?${search}` : '/api/menu';
}

function isDrink(value: unknown): value is Drink {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.category === 'string' &&
    VALID_CATEGORIES.has(candidate.category) &&
    typeof candidate.price === 'number' &&
    Number.isFinite(candidate.price)
  );
}

function isMenuApiResponse(payload: unknown): payload is MenuApiResponse {
  if (!payload || typeof payload !== 'object') return false;
  const items = (payload as Record<string, unknown>).items;
  return Array.isArray(items) && items.every(isDrink);
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function fetchMenu(
  query: string,
  category: CategoryFilter,
  options: FetchMenuOptions = {},
): Promise<MenuFetchResult> {
  const { signal, allowFallback = true, simulateError = false } = options;
  const requestUrl = buildMenuUrl(query, category);

  if (simulateError) {
    await delay(220, signal);
    throw new Error('Máy chủ menu không phản hồi (chế độ giả lập lỗi 503).');
  }

  try {
    const response = await fetch(requestUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (response.ok && isJson) {
      const payload: unknown = await response.json();
      if (!isMenuApiResponse(payload)) {
        throw new Error('Dữ liệu từ GET /api/menu không đúng định dạng hợp đồng.');
      }
      return {
        items: payload.items,
        source: 'api',
        requestUrl,
      };
    }

    // Khi mở frontend trên static server chưa gắn backend (/api/menu trả 404 HTML),
    // fallback sang 6 món mẫu của menu.ts để Team 1 & QA vẫn test được toàn bộ luồng UI.
    if (allowFallback && (response.status === 404 || !isJson)) {
      await delay(140, signal);
      return {
        items: findFallbackMenu(query, category),
        source: 'fallback',
        requestUrl,
      };
    }

    let serverMessage = `Lỗi máy chủ (${response.status}).`;
    if (isJson) {
      const errBody = (await response.json()) as { error?: unknown };
      if (typeof errBody.error === 'string' && errBody.error.trim()) {
        serverMessage = errBody.error;
      }
    }
    throw new Error(serverMessage);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    if (allowFallback && error instanceof TypeError) {
      await delay(140, signal);
      return {
        items: findFallbackMenu(query, category),
        source: 'fallback',
        requestUrl,
      };
    }
    throw error instanceof Error ? error : new Error('Không thể kết nối đến máy chủ thực đơn.');
  }
}
