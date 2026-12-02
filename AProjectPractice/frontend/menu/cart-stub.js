(function (root) {
  'use strict';

  // Stub giỏ hàng để thử giao diện. Team 2 thay bằng bản thật (giữ addToCart(itemId) và sự kiện
  // cart:changed) và xóa file này khi merge, để không có hai định nghĩa addToCart.

  // ── Trạng thái ──
  var MAX_QTY = 12;
  var order = [];
  var qty = {};
  var lastAdded = null;

  function count() {
    return order.reduce(function (sum, id) { return sum + qty[id]; }, 0);
  }

  function lines() {
    return order.map(function (id) { return { itemId: id, quantity: qty[id] }; });
  }

  function emit(itemId) {
    root.dispatchEvent(new CustomEvent('cart:changed', {
      detail: { itemId: itemId, count: count(), lines: lines() }
    }));
  }

  // ── Thao tác ──
  // Thêm một ly. Đã đủ MAX_QTY thì không đổi và không phát sự kiện; trả về tổng số ly.
  function add(itemId) {
    if (!qty[itemId]) {
      order.push(itemId);
      qty[itemId] = 0;
    }
    if (qty[itemId] >= MAX_QTY) return count();
    qty[itemId] += 1;
    lastAdded = itemId;
    emit(itemId);
    return count();
  }

  // Đặt số lượng 1..MAX_QTY cho món đã có trong giỏ. Giá trị ngoài khoảng bị từ chối.
  function setQuantity(itemId, n) {
    if (!qty[itemId]) return false;
    var q = Math.round(n);
    if (!(q >= 1 && q <= MAX_QTY)) return false;
    qty[itemId] = q;
    emit(itemId);
    return true;
  }

  function remove(itemId) {
    if (!qty[itemId]) return false;
    delete qty[itemId];
    order.splice(order.indexOf(itemId), 1);
    if (lastAdded === itemId) lastAdded = null;
    emit(itemId);
    return true;
  }

  root.VIC_CART = {
    MAX_QTY: MAX_QTY,
    add: add,
    setQuantity: setQuantity,
    remove: remove,
    lines: lines,
    count: count,
    lastAdded: function () { return lastAdded; }
  };
  root.addToCart = add;
})(window);
