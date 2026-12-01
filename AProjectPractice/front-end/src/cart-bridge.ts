import type { CartDispatchEntry } from './contracts.js';

const dispatchHistory: CartDispatchEntry[] = [];
const countByItemId = new Map<string, number>();

export function dispatchAddToCart(itemId: string): {
  entry: CartDispatchEntry;
  itemCount: number;
  totalCount: number;
} {
  let handledBy: CartDispatchEntry['handledBy'] = 'local-mock';

  // Điểm tích hợp chính theo docs/API-CONTRACT.md: gọi addToCart(itemId) do Team 2 cung cấp.
  if (typeof window.addToCart === 'function') {
    window.addToCart(itemId);
    handledBy = 'team2-global';
  }

  // Phát thêm custom event để khung trang hoặc module giỏ hàng Team 2 có thể lắng nghe nếu cần.
  window.dispatchEvent(new CustomEvent('vic:add-to-cart', { detail: { itemId } }));

  const nextItemCount = (countByItemId.get(itemId) ?? 0) + 1;
  countByItemId.set(itemId, nextItemCount);

  const entry: CartDispatchEntry = {
    itemId,
    timestamp: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    handledBy,
  };
  dispatchHistory.unshift(entry);
  if (dispatchHistory.length > 20) {
    dispatchHistory.pop();
  }

  return {
    entry,
    itemCount: nextItemCount,
    totalCount: getTotalDispatchedCount(),
  };
}

export function undoLocalMockAdd(itemId: string): boolean {
  const current = countByItemId.get(itemId) ?? 0;
  if (current <= 0) return false;
  if (current === 1) {
    countByItemId.delete(itemId);
  } else {
    countByItemId.set(itemId, current - 1);
  }
  const index = dispatchHistory.findIndex(
    (entry) => entry.itemId === itemId && entry.handledBy === 'local-mock',
  );
  if (index >= 0) {
    dispatchHistory.splice(index, 1);
  }
  return true;
}

export function getTotalDispatchedCount(): number {
  let total = 0;
  for (const count of countByItemId.values()) {
    total += count;
  }
  return total;
}

export function getItemDispatchedCount(itemId: string): number {
  return countByItemId.get(itemId) ?? 0;
}

export function getDispatchHistory(): readonly CartDispatchEntry[] {
  return dispatchHistory;
}

export function resetCartBridgeState(): void {
  dispatchHistory.length = 0;
  countByItemId.clear();
}
