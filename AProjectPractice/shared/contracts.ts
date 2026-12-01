export const categories = [
  { id: 'tra', label: 'Trà' },
  { id: 'ca-phe', label: 'Cà phê' },
  { id: 'da-xay', label: 'Đá xay' },
] as const;

export type Category = (typeof categories)[number]['id'];

export interface Drink {
  id: string;
  name: string;
  category: Category;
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