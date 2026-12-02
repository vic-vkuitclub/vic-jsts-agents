// Khớp hợp đồng dữ liệu dùng chung từ shared/contracts.ts và docs/API-CONTRACT.md.
export type DrinkCategory = 'tra' | 'ca-phe' | 'da-xay';

export type CategoryFilter = '' | DrinkCategory;

export interface Drink {
  id: string;
  name: string;
  category: DrinkCategory;
  price: number;
}

export interface OrderItem {
  itemId: string;
  quantity: number;
}

export interface OrderReceipt {
  orderId: string;
  total: number;
}

export interface CartLineItem {
  drink: Drink;
  quantity: number;
}

export interface CompletedOrderRecord {
  receipt: OrderReceipt;
  lines: CartLineItem[];
  createdAt: string;
}

export interface MenuApiResponse {
  items: Drink[];
}

export type MenuSource = 'api' | 'fallback';

export interface MenuFetchResult {
  items: Drink[];
  source: MenuSource;
  requestUrl: string;
}

export interface CartDispatchEntry {
  itemId: string;
  timestamp: string;
  handledBy: 'team2-global' | 'local-mock';
}

declare global {
  interface Window {
    addToCart?: (itemId: string) => void;
  }
}
