// Khớp hợp đồng dữ liệu dùng chung từ shared/contracts.ts và docs/API-CONTRACT.md.
export type DrinkCategory = 'tra' | 'ca-phe' | 'da-xay';

export type CategoryFilter = '' | DrinkCategory;

export interface Drink {
  id: string;
  name: string;
  category: DrinkCategory;
  price: number;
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
