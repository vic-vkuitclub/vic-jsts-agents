import type { CartDispatchEntry } from './contracts.js';

const dispatchHistory: CartDispatchEntry[] = [];

export function dispatchAddToCart(itemId: string): CartDispatchEntry {
  let handledBy: CartDispatchEntry['handledBy'] = 'local-mock';

  // Điểm tích hợp chính theo docs/API-CONTRACT.md: gọi addToCart(itemId).
  if (typeof window.addToCart === 'function') {
    window.addToCart(itemId);
    handledBy = 'team2-global';
  }

  // Phát thêm custom event để khung trang hoặc module giỏ hàng có thể lắng nghe nếu cần.
  window.dispatchEvent(new CustomEvent('vic:add-to-cart', { detail: { itemId } }));

  const entry: CartDispatchEntry = {
    itemId,
    timestamp: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    handledBy,
  };
  dispatchHistory.unshift(entry);
  if (dispatchHistory.length > 20) {
    dispatchHistory.pop();
  }
  return entry;
}

export function getDispatchHistory(): readonly CartDispatchEntry[] {
  return dispatchHistory;
}

export function clearDispatchHistory(): void {
  dispatchHistory.length = 0;
}
