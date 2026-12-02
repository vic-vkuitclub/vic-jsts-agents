import type { CategoryFilter, Drink, DrinkCategory } from './contracts.js';

// Dữ liệu 6 món mẫu đồng bộ tuyệt đối với backend/menu.ts.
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

function normalizeSpaces(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

function stripVietnameseAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

// Giữ đúng thuật toán lọc của backend/menu.ts (hỗ trợ cả tìm có dấu và không dấu).
export function findFallbackMenu(query = '', category: CategoryFilter = ''): Drink[] {
  const normalizedCategory = category.trim().toLocaleLowerCase('vi');
  const activeCategory = normalizedCategory === 'all' ? '' : normalizedCategory;

  const rawKeyword = normalizeSpaces(query);
  const plainKeyword = stripVietnameseAccents(rawKeyword);
  const isAccentInsensitive = rawKeyword === plainKeyword;

  return FALLBACK_MENU.filter((drink) => {
    if (activeCategory && drink.category !== activeCategory) {
      return false;
    }
    if (!rawKeyword) {
      return true;
    }
    const lowerName = normalizeSpaces(drink.name);
    if (isAccentInsensitive) {
      return stripVietnameseAccents(lowerName).includes(plainKeyword);
    }
    return lowerName.includes(rawKeyword);
  });
}

export function formatVnd(price: number): string {
  return `${price.toLocaleString('vi-VN')}đ`;
}
