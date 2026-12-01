import type { OrderItem, OrderReceipt } from '../shared/contracts.ts';
import { menu } from './menu.ts';

export class OrderValidationError extends Error {}

const orders: OrderReceipt[] = [];

/** Validate an untrusted request body, calculate prices from the server menu, and save the receipt in memory. */
export function createOrder(payload: unknown): OrderReceipt {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new OrderValidationError('Request body phải là một object.');
  }

  const items = (payload as { items?: unknown }).items;
  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderValidationError('Đơn hàng phải có ít nhất một món.');
  }

  const seenItemIds = new Set<string>();
  let total = 0;

  for (const item of items as unknown[]) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new OrderValidationError('Mỗi món hàng phải có mã món và số lượng hợp lệ.');
    }

    const { itemId, quantity } = item as Partial<OrderItem>;
    if (typeof itemId !== 'string' || itemId.trim() === '') {
      throw new OrderValidationError('Mã món không hợp lệ.');
    }
    if (seenItemIds.has(itemId)) {
      throw new OrderValidationError(`Mã món "${itemId}" bị lặp.`);
    }
    seenItemIds.add(itemId);

    if (!Number.isSafeInteger(quantity) || (quantity as number) <= 0) {
      throw new OrderValidationError('Số lượng phải là số nguyên dương.');
    }

    const drink = menu.find((menuItem) => menuItem.id === itemId);
    if (!drink) {
      throw new OrderValidationError(`Không tìm thấy món có mã "${itemId}".`);
    }

    total += drink.price * (quantity as number);
    if (!Number.isSafeInteger(total)) {
      throw new OrderValidationError('Tổng tiền vượt quá giới hạn hỗ trợ.');
    }
  }

  const receipt: OrderReceipt = {
    orderId: `ORD-${String(orders.length + 1).padStart(3, '0')}`,
    total,
  };
  orders.push(receipt);
  return receipt;
}
