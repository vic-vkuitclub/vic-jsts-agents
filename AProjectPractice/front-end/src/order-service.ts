import type { OrderItem, OrderReceipt } from './contracts.js';

function isOrderReceipt(value: unknown): value is OrderReceipt {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.orderId === 'string' &&
    candidate.orderId.length > 0 &&
    typeof candidate.total === 'number' &&
    Number.isFinite(candidate.total)
  );
}

export async function submitOrder(items: readonly OrderItem[]): Promise<OrderReceipt> {
  let response: Response;
  try {
    response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ items }),
    });
  } catch {
    throw new Error('Không kết nối được POST /api/orders. Hãy chắc chắn backend đang chạy.');
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (response.ok && isJson) {
    const payload: unknown = await response.json();
    if (!isOrderReceipt(payload)) {
      throw new Error('Phản hồi từ POST /api/orders không đúng định dạng hợp đồng.');
    }
    return payload;
  }

  if (isJson) {
    const errBody = (await response.json()) as { error?: unknown };
    if (typeof errBody.error === 'string' && errBody.error.trim()) {
      throw new Error(errBody.error);
    }
  }

  throw new Error(`Đặt đơn thất bại (HTTP ${response.status}).`);
}
