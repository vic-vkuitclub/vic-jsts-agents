import type { Drink } from '../shared/contracts.ts';

export const menu: readonly Drink[] = [
  { id: 'peach-tea', name: 'Trà đào', category: 'tra', price: 30000 },
  { id: 'lychee-tea', name: 'Trà vải', category: 'tra', price: 32000 },
  { id: 'iced-milk-coffee', name: 'Cà phê sữa đá', category: 'ca-phe', price: 28000 },
  { id: 'iced-black-coffee', name: 'Cà phê đen đá', category: 'ca-phe', price: 25000 },
  { id: 'matcha-frappe', name: 'Matcha đá xay', category: 'da-xay', price: 45000 },
  { id: 'cocoa-frost', name: 'Ca cao đá xay', category: 'da-xay', price: 42000 },
];

function normalizeSpaces(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

function stripVietnameseAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd');
}

/**
 * Filter the shared menu by search keyword and optional category.
 * Unaccented queries match accent-insensitively, while accented queries match exact Vietnamese diacritics.
 */
export function findMenu(query = '', category = ''): Drink[] {
  const normalizedCategory = category.trim().toLocaleLowerCase('vi');
  const activeCategory = normalizedCategory === 'all' ? '' : normalizedCategory;

  const rawKeyword = normalizeSpaces(query);
  const plainKeyword = stripVietnameseAccents(rawKeyword);
  const isAccentInsensitive = rawKeyword === plainKeyword;

  return menu.filter((drink) => {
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