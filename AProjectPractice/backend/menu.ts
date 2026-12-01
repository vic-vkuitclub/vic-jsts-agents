import type { Drink } from '../shared/contracts.ts';

export const menu: readonly Drink[] = [
  { id: 'peach-tea', name: 'Trà đào', category: 'tra', price: 30000 },
  { id: 'lychee-tea', name: 'Trà vải', category: 'tra', price: 32000 },
  { id: 'iced-milk-coffee', name: 'Cà phê sữa đá', category: 'ca-phe', price: 28000 },
  { id: 'iced-black-coffee', name: 'Cà phê đen đá', category: 'ca-phe', price: 25000 },
  { id: 'matcha-frappe', name: 'Matcha đá xay', category: 'da-xay', price: 45000 },
  { id: 'cocoa-frost', name: 'Ca cao đá xay', category: 'da-xay', price: 42000 },
];

export function findMenu(query = '', category = '') {
  const keyword = query.trim().toLocaleLowerCase('vi');
  return menu.filter((drink) =>
    (!category || drink.category === category) &&
    drink.name.toLocaleLowerCase('vi').includes(keyword)
  );
}