import type { DrinkCategory } from './contracts.js';

export interface FlavorTheme {
  id: string;
  imageSrc: string;
  cutoutSrc: string;
  spotlightBgLight: string;
  spotlightBgDark: string;
  badgeText: string;
  badgeTone: 'mint' | 'butter' | 'pink';
  tastingNote: string;
}

export const HERO_IMAGE_SRC = './assets/drinks/hero-drinks.png';

export const FLAVOR_THEMES: Record<string, FlavorTheme> = {
  'peach-tea': {
    id: 'peach-tea',
    imageSrc: './assets/drinks/peach-tea.png',
    cutoutSrc: './assets/drinks/peach-tea-cutout.png',
    spotlightBgLight: '#FFE6D4',
    spotlightBgDark: '#261812',
    badgeText: 'Bán chạy',
    badgeTone: 'butter',
    tastingNote: 'Hồng trà ủ lạnh thanh mát quyện lát đào chín giòn ngọt và lá bạc hà tươi.',
  },
  'lychee-tea': {
    id: 'lychee-tea',
    imageSrc: './assets/drinks/lychee-tea.png',
    cutoutSrc: './assets/drinks/lychee-tea-cutout.png',
    spotlightBgLight: '#FFDCE6',
    spotlightBgDark: '#27131B',
    badgeText: 'Thanh mát',
    badgeTone: 'mint',
    tastingNote: 'Trà đen trong veo thơm dịu kết hợp những trái vải ngâm mọng nước mát lạnh.',
  },
  'iced-milk-coffee': {
    id: 'iced-milk-coffee',
    imageSrc: './assets/drinks/iced-milk-coffee.png',
    cutoutSrc: './assets/drinks/iced-milk-coffee-cutout.png',
    spotlightBgLight: '#F3E3D3',
    spotlightBgDark: '#221A13',
    badgeText: 'Quốc dân',
    badgeTone: 'butter',
    tastingNote: 'Cà phê phin đậm đà hòa quyện sữa đặc sánh béo, đánh thức năng lượng tức thì.',
  },
  'iced-black-coffee': {
    id: 'iced-black-coffee',
    imageSrc: './assets/drinks/iced-black-coffee.png',
    cutoutSrc: './assets/drinks/iced-black-coffee-cutout.png',
    spotlightBgLight: '#E8DFD7',
    spotlightBgDark: '#1C1917',
    badgeText: 'Đậm vị',
    badgeTone: 'mint',
    tastingNote: 'Cà phê rang mộc nguyên chất cùng lớp crema mỏng, đắng thanh hậu ngọt.',
  },
  'matcha-frappe': {
    id: 'matcha-frappe',
    imageSrc: './assets/drinks/matcha-frappe.png',
    cutoutSrc: './assets/drinks/matcha-frappe-cutout.png',
    spotlightBgLight: '#D5F3E3',
    spotlightBgDark: '#10261E',
    badgeText: 'Yêu thích',
    badgeTone: 'pink',
    tastingNote: 'Bột matcha Nhật xay đá mịn mượt, phủ kem tươi béo nhẹ và bột trà xanh.',
  },
  'cocoa-frost': {
    id: 'cocoa-frost',
    imageSrc: './assets/drinks/cocoa-frost.png',
    cutoutSrc: './assets/drinks/cocoa-frost-cutout.png',
    spotlightBgLight: '#EEDAD0',
    spotlightBgDark: '#231713',
    badgeText: 'Đậm đà',
    badgeTone: 'butter',
    tastingNote: 'Ca cao nguyên chất xay mịn mát lạnh, phủ kem tươi và sốt sô-cô-la thơm lừng.',
  },
};

const CATEGORY_FALLBACK: Record<DrinkCategory, FlavorTheme> = {
  tra: FLAVOR_THEMES['peach-tea'],
  'ca-phe': FLAVOR_THEMES['iced-milk-coffee'],
  'da-xay': FLAVOR_THEMES['matcha-frappe'],
};

export function getFlavorTheme(id: string, category: DrinkCategory): FlavorTheme {
  return FLAVOR_THEMES[id] ?? CATEGORY_FALLBACK[category];
}
