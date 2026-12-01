import type { CategoryFilter, Drink, DrinkCategory } from './contracts.js';

// Dữ liệu 6 món mẫu đồng bộ tuyệt đối với menu.ts trên backend.
export const FALLBACK_MENU: readonly Drink[] = [
  { id: 'peach-tea', name: 'Trà đào', category: 'tra', price: 30000 },
  { id: 'lychee-tea', name: 'Trà vải', category: 'tra', price: 32000 },
  { id: 'iced-milk-coffee', name: 'Cà phê sữa đá', category: 'ca-phe', price: 28000 },
  { id: 'iced-black-coffee', name: 'Cà phê đen đá', category: 'ca-phe', price: 25000 },
  { id: 'matcha-frappe', name: 'Matcha đá xay', category: 'da-xay', price: 45000 },
  { id: 'cocoa-frost', name: 'Ca cao đá xay', category: 'da-xay', price: 42000 },
];

export const CATEGORY_LABELS: Record<DrinkCategory, string> = {
  tra: 'Trà',
  'ca-phe': 'Cà phê',
  'da-xay': 'Đá xay',
};

export const CATEGORY_FILTERS: readonly { value: CategoryFilter; label: string }[] = [
  { value: '', label: 'Tất cả' },
  { value: 'tra', label: 'Trà' },
  { value: 'ca-phe', label: 'Cà phê' },
  { value: 'da-xay', label: 'Đá xay' },
];

export const DRINK_DESCRIPTIONS: Record<string, string> = {
  'peach-tea': 'Hồng trà ủ lạnh thanh mát cùng đào miếng giòn ngọt.',
  'lychee-tea': 'Trà đen thơm dịu kết hợp vải ngâm tươi mát lạnh.',
  'iced-milk-coffee': 'Cà phê phin đậm đà hòa quyện sữa đặc béo thơm.',
  'iced-black-coffee': 'Cà phê rang mộc nguyên chất, vị đắng thanh tỉnh táo.',
  'matcha-frappe': 'Bột trà xanh Nhật xay đá mịn, hậu vị thơm béo nhẹ.',
  'cocoa-frost': 'Ca cao nguyên chất xay mịn đậm vị sô-cô-la mát lạnh.',
};

// Giữ đúng thuật toán lọc của findMenu(query, category) trong menu.ts.
export function findFallbackMenu(query = '', category: CategoryFilter = ''): Drink[] {
  const keyword = query.trim().toLocaleLowerCase('vi');
  return FALLBACK_MENU.filter(
    (drink) =>
      (!category || drink.category === category) &&
      drink.name.toLocaleLowerCase('vi').includes(keyword),
  );
}

export function formatVnd(price: number): string {
  return `${price.toLocaleString('vi-VN')}đ`;
}
