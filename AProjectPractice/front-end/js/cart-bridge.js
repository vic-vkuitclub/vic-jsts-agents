const dispatchHistory = [];
const countByItemId = new Map();
export function dispatchAddToCart(itemId) {
    let handledBy = 'local-mock';
    // Điểm tích hợp chính theo docs/API-CONTRACT.md: gọi addToCart(itemId) do Team 2 cung cấp.
    if (typeof window.addToCart === 'function') {
        window.addToCart(itemId);
        handledBy = 'team2-global';
    }
    // Phát thêm custom event để khung trang hoặc module giỏ hàng Team 2 có thể lắng nghe nếu cần.
    window.dispatchEvent(new CustomEvent('vic:add-to-cart', { detail: { itemId } }));
    const nextItemCount = (countByItemId.get(itemId) ?? 0) + 1;
    countByItemId.set(itemId, nextItemCount);
    const entry = {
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
export function undoLocalMockAdd(itemId) {
    const current = countByItemId.get(itemId) ?? 0;
    if (current <= 0)
        return false;
    if (current === 1) {
        countByItemId.delete(itemId);
    }
    else {
        countByItemId.set(itemId, current - 1);
    }
    const index = dispatchHistory.findIndex((entry) => entry.itemId === itemId && entry.handledBy === 'local-mock');
    if (index >= 0) {
        dispatchHistory.splice(index, 1);
    }
    return true;
}
export function getTotalDispatchedCount() {
    let total = 0;
    for (const count of countByItemId.values()) {
        total += count;
    }
    return total;
}
export function getItemDispatchedCount(itemId) {
    return countByItemId.get(itemId) ?? 0;
}
export function getDispatchHistory() {
    return dispatchHistory;
}
export function resetCartBridgeState() {
    dispatchHistory.length = 0;
    countByItemId.clear();
}
